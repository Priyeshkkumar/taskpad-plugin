---
name: review
description: Review the Taskpad to-do list and suggest what to do next - a short summary of open tasks, the top three to focus on, and stale or duplicate tasks - and show the plan in the Taskpad window. Use when the user runs this command or asks what to work on, to plan their day, or for a summary of their tasks.
---
If native Taskpad MCP tools are missing, read [connection routing](../taskpad/references/connection.md) before continuing. It provides a bundled request runner only when local execution is allowed. Do not use a fallback after a permission denial or to override a disabled tool.

# Review the Taskpad list

Focus: $ARGUMENTS

If that line is empty or still shows a placeholder, use the user's message; it may give a time frame ("today", "this week") or an area ("work").

1. Call the tool ending in `list_tasks` with `status: "all"`.
2. Write a short review:
   - **Next up**: the three open tasks to do first. Order them by priority, then oldest first (`createdAt`), unless the user's focus says otherwise. Give one short reason each.
   - **Waiting a while**: open tasks older than 7 days, if any.
   - **Possible duplicates**: open tasks with very similar titles, if any.
   - One line of counts: open, done, high priority.
3. Call the tool ending in `show_message` with a one-line version of "Next up", e.g. `Next: #1 Buy milk · #4 Call plumber · #2 Write report`, kind `info`.
4. Offer the follow-ups in one line: mark one done, raise or lower a priority, or remove duplicates. Don't change anything without a yes.

If there are no open tasks, say the list is clear and stop.
