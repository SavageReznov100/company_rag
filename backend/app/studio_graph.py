"""LangGraph Studio entrypoint.

Exposes a compiled ``CompiledGraph`` named ``chat`` so LangGraph Studio
(``langgraph dev`` / LangSmith Studio) can load and interact with the agent.

No custom checkpointer is passed here: LangGraph API / Studio handles
persistence automatically (in-memory by default in dev, or Postgres via
``POSTGRES_URI``). For production, the FastAPI app (``app/app.py``) uses
``AsyncPostgresSaver`` instead.
"""

from app.agents.graph import build_agent

chat = build_agent()