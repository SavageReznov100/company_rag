"""LangSmith traceability wiring for the company RAG service.

This module centralises LangSmith configuration and tracing helpers:

* :func:`init_langsmith` — one-time startup setup that validates the LangSmith
  environment variables and (optionally) verifies connectivity with a
  :class:`langsmith.Client`. Safe to call even when no API key is configured;
  tracing simply degrades to a no-op.
* :func:`trace_run` — decorator factory around :func:`langsmith.traceable` so
  custom functions (agent nodes, retrieval, reranking helpers…) become named,
  tagged child runs inside a LangSmith trace.
* :func:`langgraph_run_config` — builds the LangGraph ``config`` dict that
  threads ``thread_id``/``conversation_id``/``user_id`` into every run spawned
  by an invocation so runs are groupable and filterable in the LangSmith UI.
"""

from __future__ import annotations

import os
from typing import Optional

from loguru import logger

_PROJECT_DEFAULT = "company-rag"


def init_langsmith(project_name: Optional[str] = None) -> None:
    """Initialise LangSmith tracing from environment variables.

    Reads (and, when missing, sets) the standard LangChain environment
    variables so that ``langchain-core`` / ``langsmith`` auto-instrument every
    LangChain Runnable and LangGraph execution:

    * ``LANGCHAIN_TRACING_V2`` — must be ``"true"`` for tracing to emit.
    * ``LANGCHAIN_ENDPOINT`` — LangSmith API endpoint.
    * ``LANGCHAIN_API_KEY`` — your LangSmith API key.
    * ``LANGCHAIN_PROJECT`` — project the runs are written to.

    When ``LANGCHAIN_API_KEY`` is missing or a placeholder, a warning is logged
    and tracing silently degrades to a no-op so local development is not
    blocked.

    Args:
        project_name: Override for the ``LANGCHAIN_PROJECT`` value. Defaults
            to ``LANGCHAIN_PROJECT`` from the environment or ``company-rag``.
    """
    project_name = project_name or os.getenv("LANGCHAIN_PROJECT") or _PROJECT_DEFAULT

    os.environ.setdefault("LANGCHAIN_TRACING_V2", "true")
    os.environ.setdefault("LANGCHAIN_ENDPOINT", "https://api.smith.langchain.com")
    os.environ.setdefault("LANGCHAIN_PROJECT", project_name)

    api_key = os.getenv("LANGCHAIN_API_KEY")
    if not api_key or api_key.startswith("ls__your_") or api_key == "your-langsmith-api-key-here":
        logger.warning(
            "LangSmith LANGCHAIN_API_KEY not configured — tracing will be a "
            f"no-op. Set LANGCHAIN_API_KEY in .env and restart (project={project_name})."
        )
        return

    try:
        from langsmith import Client  # type: ignore

        Client(api_key=api_key)
        logger.info(
            f"LangSmith tracing enabled (project={project_name}, "
            f"endpoint={os.environ['LANGCHAIN_ENDPOINT']})"
        )
    except Exception as exc:  # pragma: no cover - defensive
        logger.warning(f"Failed to initialise LangSmith client: {exc}. Tracing disabled.")


def trace_run(
    name: Optional[str] = None,
    project_name: Optional[str] = None,
    tags: Optional[list[str]] = None,
):
    """Decorator factory that marks a function as a LangSmith traceable run.

    Thin wrapper around :func:`langsmith.traceable`. Use it on custom code that
    is not already a LangChain Runnable (e.g. plain helper functions, raw HTTP
    rerank calls, non-LangChain LLM wrappers) so its inputs, outputs, latency
    and errors are captured as child runs inside the current LangSmith trace.

    Example::

        @trace_run(name="jina_rerank", tags=["rerank"])
        def rerank(query: str, documents: list[str]) -> list[str]:
            ...

    Args:
        name: Display name for the run. Defaults to the function name.
        project_name: Project override (rarely needed; uses the global project).
        tags: Optional list of tags attached to the run for filtering.

    Returns:
        A decorator that wraps ``func`` with :func:`langsmith.traceable`.
    """
    try:
        from langsmith import traceable  # type: ignore
    except ImportError as exc:  # pragma: no cover - langsmith is a dependency
        logger.warning(f"langsmith not importable: {exc}; @trace_run is a no-op.")

        def _noop_decorator(func):
            return func

        return _noop_decorator

    return traceable(
        name=name,
        project_name=project_name,
        tags=tags,
    )


def langgraph_run_config(
    thread_id: str,
    user_id: Optional[str] = None,
    conversation_id: Optional[str] = None,
    extra_metadata: Optional[dict] = None,
    extra_tags: Optional[list[str]] = None,
) -> dict:
    """Build a LangGraph invoke ``config`` that threads context into traces.

    The returned dict merges the LangGraph ``configurable`` mapping
    (``thread_id`` used by the Postgres checkpointer) with ``metadata`` and
    ``tags``. LangSmith picks up ``metadata``/``tags`` from the run config and
    attaches them to every run spawned by that invocation, which lets you filter
    the LangSmith project by conversation, thread, or user.

    Args:
        thread_id: Conversation thread identifier (also the checkpointer key).
        user_id: Optional user identifier attached as metadata/tag.
        conversation_id: Optional conversation identifier (defaults to
            ``thread_id`` when not supplied).
        extra_metadata: Additional key/value metadata attached to runs.
        extra_tags: Additional tags attached to runs.

    Returns:
        A dict suitable for passing as the second argument to
        ``agent.ainvoke(input, config)``.
    """
    conversation_id = conversation_id or thread_id

    metadata: dict = {
        "thread_id": thread_id,
        "conversation_id": conversation_id,
    }
    if user_id:
        metadata["user_id"] = user_id
    if extra_metadata:
        metadata.update(extra_metadata)

    tags: list[str] = [f"thread:{thread_id}", f"conversation:{conversation_id}"]
    if user_id:
        tags.append(f"user:{user_id}")
    if extra_tags:
        tags.extend(extra_tags)

    return {
        "configurable": {"thread_id": thread_id},
        "metadata": metadata,
        "tags": tags,
    }

