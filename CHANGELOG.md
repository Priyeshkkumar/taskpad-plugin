# Changelog

## 1.3.0

- **Activity log:** the connector now tells the Taskpad app which chat app it serves. It sends `X-Taskpad-Client: <name> <version>`, taken from the chat app's `initialize`. The app (1.2.0 or newer) logs every tool and prompt call with that name; see `taskpad logs`.
- **Claude Desktop:** the `.mcpb` is now optional. Current Claude Desktop runs the plugin's MCP server in Chat by itself. Use the `.mcpb` only on a Mac without Node.js, and don't install both, or the tools show twice.
- **Connector:** changed. Reinstall `taskpad.mcpb` if you use it.

## 1.2.0

- **MCP prompts:** the connector now passes on the Taskpad app's MCP prompts and `prompts/list_changed`, so the commands are dynamic in Claude.
  - They're hidden when the tool they need is off.
  - They're built with the current tasks.
  - Claude Code shows them as `/mcp__plugin_taskpad_taskpad__<name>`, Claude Desktop under **+**.
  - ChatGPT doesn't show MCP prompts yet; the skills cover it there.
  - Needs Taskpad app 1.1.0 or newer.
- **Connector:** changed, so **reinstall `taskpad.mcpb`** in Claude Desktop.

## 1.1.0

- **Commands:** added seven command skills: `add`, `list`, `done`, `edit`, `remove`, `clear-done` and `review`. In Claude Code they are `/taskpad:add` and so on. Claude chat and ChatGPT pick them by name or by what you ask.
- **Launcher:** ChatGPT now starts the connector through `./taskpad-connector`. The launcher finds Node even when the app's `PATH` is minimal, and falls back to the Node bundled in ChatGPT. `taskpad-connector.cmd` does the same on Windows (untested).
- **Install:** the `install-chatgpt` script is gone. Install from the marketplace instead.
- **Connector:** unchanged, so there's no need to reinstall `taskpad.mcpb`.

## 1.0.0

- One plugin folder for Claude and ChatGPT. It contains the `taskpad` skill and a stdio connector to the Taskpad app on `127.0.0.1`. The connector passes the app's `tools/list_changed` on to the chat app.
- `taskpad.mcpb` gives Claude Desktop chat the tools.
