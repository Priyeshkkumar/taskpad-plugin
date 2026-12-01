---
name: add
description: Add one or more tasks to the Taskpad to-do list. Use when the user runs this command or asks to add, note down, or remember a task or to-do in Taskpad.
---
If native Taskpad MCP tools are missing, read [connection routing](../taskpad/references/connection.md) before continuing. It provides a bundled request runner only when local execution is allowed. Do not use a fallback after a permission denial or to override a disabled tool.

# Add tasks to Taskpad

Tasks to add: $ARGUMENTS

If that line is empty or still shows a placeholder, take the tasks from the user's message. If there are none, ask what to add.

1. Split the input into separate tasks on new lines, commas, semicolons or "and" between clearly separate things. "Buy milk, call mom" is two tasks; "fix the bug in login and signup" is one.
2. For each task, call the tool ending in `add_task`:
   - `title`: short and starting with a verb when natural ("Buy milk"). Keep the user's wording and language.
   - `priority`: `high` for words like urgent, asap, important, today, "!" or "p1"; `low` for someday, maybe, later, "p3"; otherwise leave it out (normal). Remove these words from the title.
   - `notes`: details after a colon, dash or in brackets, e.g. "Call plumber - kitchen tap leaking" → notes "kitchen tap leaking".
3. Reply in one line per task with its id: `Added #5 Buy milk (high)`.

Don't add duplicates: if a task with the same title is already open (check with the tool ending in `list_tasks` when adding more than one), say so instead.

If the tools are missing or say the app isn't running, follow the `taskpad` skill's notes on connecting.
