---
name: clear-done
description: Delete every completed task from the Taskpad to-do list at once. Use when the user runs this command or asks to clear, clean up or remove finished/done tasks.
---
If native Taskpad MCP tools are missing, read [connection routing](../taskpad/references/connection.md) before continuing. It provides a bundled request runner only when local execution is allowed. Do not use a fallback after a permission denial or to override a disabled tool.

# Clear completed tasks in Taskpad

1. Call the tool ending in `list_tasks` with `status: "done"`. If there are none, say there's nothing to clear and stop.
2. Unless the user already clearly asked to clear completed tasks, list them and ask for a yes. Deleting can't be undone.
3. Call the tool ending in `clear_completed`, then reply: `Cleared 3 completed tasks · 4 open left`.

`clear_completed` is switched off by default in Taskpad. If it isn't in your tools, tell the user they can turn it on in Taskpad's **MCP tools** panel or with `taskpad tools enable clear_completed`. Don't delete tasks one by one as a workaround unless the user asks for that.
