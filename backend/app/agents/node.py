
import json

import requests
from loguru import logger
from pydantic import BaseModel, Field
from langchain.agents import create_agent
from langgraph.graph import END
from langchain.messages import HumanMessage, AIMessage, SystemMessage
from app.agents.middleware import fallback
from app.llm.prompt.prompts import CATEGORIZATION_SYSTEM_PROMPT, QUERY_REWRITE_PROMPT , SYSTEM_PROMPT , CONVERSATION_SYSTEM_PROMPT
from app.llm.models.models import jina_reranker, model , model2,model3
from app.retrieval.retrieval import VectorDB
from langchain.agents.middleware import ModelCallLimitMiddleware
from app.observability.traceable import trace_run




class InitialNodeResponse(BaseModel):
    """Determine the next node to route to and, if possible, the user's department."""

    nextNode: str = Field(
        description="The node to route to next"
    )
    department: str | None = Field(
        default=None,
        description="The user's department inferred from the conversation, if determinable",
    )


# Built once and reused: constructing the agent per call adds latency to
# every turn.
classifier = create_agent(
    model=model3,
    tools=[],
    response_format=InitialNodeResponse,
    middleware=[
        ModelCallLimitMiddleware(
            thread_limit=10,
            run_limit=5,
            exit_behavior="end",
        ),fallback
    ],
)

# Plain chat model for free-text generation. `classifier` is an agent graph
# (dict in, state dict out) and must only be used by initialNode.
chat_model = model.with_fallbacks([model2])


async def initialNode(state):
    message_history = state["messages"]
    sys_msg = SystemMessage(CATEGORIZATION_SYSTEM_PROMPT)

    response = await classifier.ainvoke(
        {"messages": [sys_msg, *message_history]}
    )

    result = response["structured_response"]

    state_update = {"nextNode": result.nextNode}
    if result.department:
        state_update["department"] = result.department
    return state_update


async def nextNode(state):
    if state.get("status"):
        return END
    route = state.get("nextNode")
    if route == "QUERY_REWRITE":
        return "queryRewriteNode"
    if route == "OUT_OF_SCOPE":
        return "outOfScopeNode"
    if route == "CONVERSATION":
        return "conversationNode"
    raise ValueError(f"Unknown nextNode value: {route!r}")



def _with_user_context(prompt: str, state) -> str:
    """Append the per-turn user profile block (if any) to a system prompt."""
    context = state.get("userContext")
    return f"{prompt}\n\n{context}" if context else prompt


async def conversationNode(state):
    message_history = state["messages"]
    sys_msg = SystemMessage(_with_user_context(CONVERSATION_SYSTEM_PROMPT, state))
    response = await chat_model.ainvoke([sys_msg, *message_history])
    return {"messages": [response]}


async def queryRewriteNode(state):
    """Rewrite the user question into optimized search queries.

    Fills ``state["rewriteQueries"]`` with the rewritten queries produced by
    ``QUERY_REWRITE_PROMPT``. Retrieval/synthesis nodes will consume this
    state later.
    """
    question = state["messages"][-1].content

    response = await chat_model.ainvoke(
        QUERY_REWRITE_PROMPT.format(
            question=question, user_context=state.get("userContext") or ""
        )
    )

    content = response.text.strip()
    # The model may wrap the JSON in markdown fences; strip them if present.
    if content.startswith("```"):
        content = content.strip("`")
        if content.startswith("json"):
            content = content[4:].strip()

    try:
        payload = json.loads(content)
        questions = [str(q) for q in payload.get("questions", [])]
        logger.info(questions)
    except (json.JSONDecodeError, AttributeError):
        questions = []

    return {"rewriteQueries": questions or [question]}

async def retrieverNode(state):
    last_text = next(
    (m.content for m in reversed(state["messages"])
     if isinstance(m, HumanMessage)),
    ""
)
    retrievedDocs = []

    for q in state["rewriteQueries"]:
        result = await VectorDB(q, department=state.get("department"))
        retrievedDocs.append(result)

    flattened_docs = [
    doc
    for r in retrievedDocs
    for doc in r["validParentDocs"]
]    
    if not flattened_docs:
        logger.warning("No documents retrieved, skipping Jina rerank")
        return {"retrievedDocuments": []}

    reranked_docs = jina_rerank_documents(str(last_text), flattened_docs)

    return {"retrievedDocuments" : reranked_docs}


@trace_run(name="jina_rerank", tags=["rerank"])
def jina_rerank_documents(query: str, documents: list):
    """Rerank retrieved documents via the Jina AI rerank API.

    This is a plain HTTP call (``requests.post``) and therefore is not
    auto-instrumented by LangChain/LangGraph. Wrapping it with ``@trace_run``
    surfaces its inputs, outputs, latency and errors as a child run inside the
    current LangSmith trace.
    """
    # Jina rerank payload: base config + query + flattened docs.
    data = {
        **jina_reranker["data"],
        "query": query,
        "documents": [doc.page_content for doc in documents],
    }

    # Fail fast with an actionable message instead of Jina's cryptic 401.
    if not jina_reranker["headers"].get("Authorization"):
        raise RuntimeError(
            "JINA_API_KEY is not set. Add JINA_API_KEY=<your key> to .env "
            "and restart the app."
        )

    response = requests.post(
        jina_reranker["url"],
        headers=jina_reranker["headers"],
        data=json.dumps(data),
    )
    try:
        response.raise_for_status()
    except requests.HTTPError as exc:
        if response.status_code in (401, 403):
            raise RuntimeError(
                "Jina rerank authentication failed "
                f"(HTTP {response.status_code}). Check that JINA_API_KEY in "
                ".env is a valid key and restart the app."
            ) from exc
        raise

    # Jina returns {"results": [{"index": ..., "relevance_score": ...}, ...]}
    # already sorted by relevance; map indices back to the original documents.
    results = response.json().get("results", [])
    reranked_docs = [
        documents[result["index"]]
        for result in results
        if isinstance(result.get("index"), int)
        and 0 <= result["index"] < len(documents)
    ]

    if not reranked_docs:
        logger.warning("Jina rerank returned no usable results, keeping original order")
        reranked_docs = documents

    return reranked_docs


async def agentNode(state):
    def format_documents_as_string(documents: list) -> str:
        return "\n\n".join(
        doc.page_content
        for doc in documents
        if getattr(doc, "page_content", None)
        )
    
    retrieved_docs_to_string = format_documents_as_string(state["retrievedDocuments"])
    sys_msg = SystemMessage(_with_user_context(SYSTEM_PROMPT, state))

    human_msg = HumanMessage(f'''
      User Question:
      <user_question>
      {"\n".join(state["rewriteQueries"]) }
      Retrieved Data:
      <retrieved_chunks>
      {retrieved_docs_to_string}
        ''')

    # A raw chat model accepts a list of messages (not a graph-state dict).
    response = await chat_model.ainvoke([sys_msg, human_msg])
    return {"messages": [response]}

async def outOfScopeNode(state):
    ai_response = AIMessage(
        content="Sorry, I can't help you with that."
    )

    return {
        "messages": [ai_response]
    }
