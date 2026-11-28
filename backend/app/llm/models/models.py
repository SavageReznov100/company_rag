import os
from pathlib import Path

from langchain_ollama import ChatOllama
from langchain_cohere import CohereEmbeddings, CohereRerank, ChatCohere
from langchain_google_genai import ChatGoogleGenerativeAI
from app.agents.ratelimiter import rate_limiter


model3 = ChatOllama(
    base_url="https://ollama.com",
    model="gemma4:cloud",
    temperature=0,
    client_kwargs={
        "headers": {"Authorization": f"Bearer {os.getenv('OLLAMA_API_KEY')}"},
    },
    rate_limiter=rate_limiter,
)


google_api_key = os.getenv("GOOGLE_API_KEY")
if not google_api_key:
    raise RuntimeError(
        "GOOGLE_API_KEY is not set. Start the service via `varlock run -- ...` "
        "so env is loaded from backend/.env.schema."
    )

model = ChatGoogleGenerativeAI(model="gemini-3.6-flash", google_api_key=google_api_key, rate_limiter=rate_limiter) 


cohere_api_key = os.getenv("COHERE_API_KEY")
if not cohere_api_key:
    raise RuntimeError(
        "COHERE_API_KEY is not set. Populate backend/.env (or the container "
        "environment) before starting the service."
    )

model2 = ChatCohere(
    cohere_api_key=cohere_api_key,
    model=os.getenv("COHERE_EMBED_MODEL", "command-r7b-12-2024"),
    rate_limiter=rate_limiter,
) 

embeddings = CohereEmbeddings(
    cohere_api_key=cohere_api_key,
    model=os.getenv("COHERE_EMBED_MODEL", "embed-english-v3.0"),
)

reranker = CohereRerank(
    cohere_api_key=cohere_api_key,
    model=os.getenv("COHERE_RERANKER_MODEL", "rerank-english-v2.0"),
    top_n=10,
)

jina_api_key = os.getenv("JINA_API_KEY")

jina_reranker ={"url" :"https://api.jina.ai/v1/rerank" , "headers" : {
    "Content-Type": "application/json",
    "Authorization": f"Bearer {jina_api_key}" if jina_api_key else ""
} , "data" : {"model" :"jina-reranker-v3.5" , "top_n": 3,}}



