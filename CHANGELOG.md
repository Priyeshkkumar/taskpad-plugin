# Changelog

## 1.1.0

- **Commands:** added seven command skills: `add`, `list`, `done`, `edit`, `remove`, `clear-done` and `review`. In Claude Code they are `/taskpad:add` and so on. Claude chat and ChatGPT pick them by name or by what you ask.
- **Launcher:** ChatGPT now starts the connector through `./taskpad-connector`. The launcher finds Node even when the app's `PATH` is minimal, and falls back to the Node bundled in ChatGPT. `taskpad-connector.cmd` does the same on Windows (untested).
- **Install:** the `install-chatgpt` script is gone. Install from the marketplace instead.
- **Connector:** unchanged, so there's no need to reinstall `taskpad.mcpb`.

## 1.0.0

- One plugin folder for Claude and ChatGPT. It contains the `taskpad` skill and a stdio connector to the Taskpad app on `127.0.0.1`. The connector passes the app's `tools/list_changed` on to the chat app.
- `taskpad.mcpb` gives Claude Desktop chat the tools.
