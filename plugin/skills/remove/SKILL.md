---
name: remove
description: Delete tasks from the Taskpad to-do list. Use when the user runs this command or asks to remove, delete, or drop a task (not to mark it done).
---
If native Taskpad MCP tools are missing, read [connection routing](../taskpad/references/connection.md) before continuing. It provides a bundled request runner only when local execution is allowed. Do not use a fallback after a permission denial or to override a disabled tool.

# Remove tasks from Taskpad

Which tasks: $ARGUMENTS

If that line is empty or still shows a placeholder, use the user's message. If no task is named, show the tasks and ask which to remove.

Deleting can't be undone, so:

1. Call the tool ending in `list_tasks` (status `all`) and match each request to one task: `#3` or `3` means id 3, otherwise match words against titles. If several tasks match or none do, ask.
2. If the user gave exact ids, delete straight away. If you matched by words, show the matched tasks (`#3 Write report`) and ask for a yes before deleting.
3. Call the tool ending in `delete_task` once per task, then reply one line per task: `Removed #3 Write report`.

If the user means "I finished it", use the `done` command instead.

`delete_task` can be switched off in Taskpad. If it isn't in your tools, tell the user it's off and that they can turn it on in Taskpad's **MCP tools** panel or with `taskpad tools enable delete_task`. Don't delete by other means.
