---
name: edit
description: Change a Taskpad task's title, notes or priority. Use when the user runs this command or asks to rename a task, change or add its details, or make it high, normal or low priority.
---
If native Taskpad MCP tools are missing, read [connection routing](../taskpad/references/connection.md) before continuing. It provides a bundled request runner only when local execution is allowed. Do not use a fallback after a permission denial or to override a disabled tool.

# Edit a Taskpad task

Change: $ARGUMENTS

If that line is empty or still shows a placeholder, use the user's message. If it's unclear which task or what to change, ask.

1. Call the tool ending in `list_tasks` (status `all`) and find the task: `#3` or `3` means id 3, otherwise match words against titles. If several match or none do, ask.
2. Work out what changes:
   - "rename to X", "call it X", "change title to X" → `title`;
   - "note", "details", "add info" → `notes`. When the user says "add", append to the existing notes rather than replacing them;
   - urgent, important, asap, "high" → `priority: "high"`; "low", someday, later → `low`; "normal" or "reset priority" → `normal`.
3. Call the tool ending in `update_task` with the `id` and only the fields that change.
4. Reply in one line showing the result, e.g. `#3 Write Q4 report → high priority`.

To mark a task done use the `done` command; to delete it, `remove`.
