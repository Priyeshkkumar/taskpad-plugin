---
name: list
description: Show the tasks on the Taskpad to-do list - open ones by default, or done or all. Use when the user runs this command or asks what's on their list, what's left, what's pending, or what they finished.
---
If native Taskpad MCP tools are missing, read [connection routing](../taskpad/references/connection.md) before continuing. It provides a bundled request runner only when local execution is allowed. Do not use a fallback after a permission denial or to override a disabled tool.

# Show Taskpad tasks

Filter: $ARGUMENTS

If that line is empty or still shows a placeholder, use the user's message. Words like "done", "finished" or "completed" mean `status: "done"`; "all" or "everything" mean `status: "all"`; anything else means `status: "open"`. Words like "high" or "urgent" mean only high-priority tasks; any other word filters titles and notes containing it.

1. Call the tool ending in `list_tasks` with that status.
2. Show a compact table, high priority first, then normal, then low, each by id:

   | # | Task | Priority | Notes |

   Leave out the Notes column if no task has notes. Mark done tasks with ✓ when showing all.
3. End with one line of counts from the result, e.g. `4 open · 2 done`.

If there are no tasks, say so in one line and suggest the `add` command.
