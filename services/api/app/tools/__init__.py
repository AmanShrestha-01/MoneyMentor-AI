"""Approved tools: plain, deterministic Python functions.

Tools here must not import FastAPI, the database, or any LLM client. The REST API and,
later, the MCP server are thin adapters that validate identity and consent, then call
these functions. See docs/ARCHITECTURE.md §6.
"""
