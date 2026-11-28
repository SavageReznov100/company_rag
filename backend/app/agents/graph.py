
from langgraph.graph import END, START, MessagesState, StateGraph
from langgraph.errors import NodeError
from langgraph.types import RetryPolicy, TimeoutPolicy
from langchain.messages import AIMessage
from loguru import logger

from app.agents.node import initialNode ,nextNode,outOfScopeNode, queryRewriteNode , retrieverNode , agentNode , conversationNode


class State(MessagesState):
    rewriteQueries: list[str]
    nextNode: str | None
    retrievedDocuments: list
    status: str | None
    department: str | None
    # Per-turn projection of the user's profile facts (UserMemory), rendered as
    # a prompt block. Rebuilt by /chat every turn.
    userContext: str | None


DEFAULT_TIMEOUT = TimeoutPolicy(run_timeout=60)
RAG_TIMEOUT = TimeoutPolicy(run_timeout=120)


async def default_error_handler(state: State, error: NodeError) -> State:
    """Surface node failures as an assistant turn so the UI never goes silent."""
    detail = str(error.error) if getattr(error, "error", None) else str(error)
    # Full detail goes to logs/status only; users get a generic message so
    # provider errors (quotas, keys, internals) are never exposed.
    logger.error("Agent node failed: {}", detail)
    return {
        "status": f"handled: {detail}",
        "messages": [
            AIMessage(
                content=(
                    "Sorry, something went wrong while processing your request. "
                    "Please try again in a moment."
                )
            )
        ],
    }

def build_agent(checkpointer=None):
    agent_builder = StateGraph(State).set_node_defaults(
        retry_policy=RetryPolicy(max_attempts=2),
        error_handler=default_error_handler,
        timeout=DEFAULT_TIMEOUT,
    )

    agent_builder.add_node("initialNode", initialNode)
    agent_builder.add_node("outOfScopeNode", outOfScopeNode)
    agent_builder.add_node("conversationNode", conversationNode)
    agent_builder.add_node(
        "queryRewriteNode", queryRewriteNode, timeout=RAG_TIMEOUT
    )
    agent_builder.add_node("retrieverNode", retrieverNode, timeout=RAG_TIMEOUT)
    agent_builder.add_node("agentNode", agentNode, timeout=RAG_TIMEOUT)

    agent_builder.add_edge(START, "initialNode")
    agent_builder.add_conditional_edges(
        "initialNode",
        nextNode,
        ["queryRewriteNode", "outOfScopeNode", "conversationNode", END],
    )

    agent_builder.add_edge("outOfScopeNode", END)
    agent_builder.add_edge("conversationNode", END)
    agent_builder.add_edge("queryRewriteNode", "retrieverNode")
    agent_builder.add_edge("retrieverNode", "agentNode")
    agent_builder.add_edge("agentNode", END)

    return agent_builder.compile(checkpointer=checkpointer)
