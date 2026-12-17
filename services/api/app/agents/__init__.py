"""Agent layer: typed contracts, the application-owned tool gateway, and graphs.

Workers *propose* (structured results, tool requests, profile updates). Application code
in this package and in the API *validates and executes*. Nothing here may grant a worker
more authority than ``contracts.ROLE_SPECS`` and ``tool_gateway`` allow.
"""
