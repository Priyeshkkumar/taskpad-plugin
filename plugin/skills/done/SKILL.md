---
name: done
description: Mark Taskpad tasks as done (or re-open them). Use when the user runs this command or says they finished, completed, did, or ticked off a task, or wants to undo that.
---
If native Taskpad MCP tools are missing, read [connection routing](../taskpad/references/connection.md) before continuing. It provides a bundled request runner only when local execution is allowed. Do not use a fallback after a permission denial or to override a disabled tool.

# Mark tasks done in Taskpad

Which tasks: $ARGUMENTS

If that line is empty or still shows a placeholder, use the user's message. If no task is named, show the open tasks (tool ending in `list_tasks` with `status: "open"`) and ask which ones.

1. Call the tool ending in `list_tasks` (status `all`) and match each request to one task:
   - `#3` or `3` means id 3;
   - otherwise match words against titles, case-insensitive. If several tasks match, list them and ask which one; if none match, say so.
2. For each match, call the tool ending in `complete_task` with its `id`. If the user said undo, reopen or "not done", pass `done: false`.
3. Reply with one line per task (`✓ #3 Write report`) and the open count left, e.g. `2 open tasks left`. If nothing is open any more, say so.
