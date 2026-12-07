# Changelog

## 1.6.1

- **ChatGPT:** the AWS Knowledge server now loads there too. ChatGPT's `mcp.json` (agent-plugins format) needs `"type": "streamable-http"`, and 1.6.0 used `"http"`, which ChatGPT rejected with `unknown variant http`. Claude's `.mcp.json` keeps `"http"`. A test now checks each file's types.
- **Connector:** unchanged apart from its version number.

## 1.6.0

- **Remote MCP server:** the plugin now also runs AWS Knowledge (`https://knowledge-mcp.global.api.aws`) over HTTP, next to the local Taskpad stdio connector. It's read-only and needs no login. Its tools (`search_documentation`, `read_documentation`, `list_regions`, `get_regional_availability`, `retrieve_skill`) show in Claude Code as `mcp__plugin_taskpad_aws-knowledge__…`. This tests one plugin carrying a local and a remote server.
- **Connector:** unchanged apart from its version number.

## 1.5.0

- **Skills over MCP:** two new skills, `add-bold` and `add-italics`, are served by the Taskpad app through the official Skills extension (`io.modelcontextprotocol/skills`), not as plugin files, so they never show twice. Claude Code 2.1.331+ shows them as `/plugin_taskpad_taskpad:add-bold` and `/plugin_taskpad_taskpad:add-italics`. They're hidden while `list_tasks` or `update_task` is off. Needs Taskpad app 1.3.0 or newer.
- **MCP 2026-07-28:** the connector is now dual-era. Legacy chat apps start with `initialize` as before. Modern ones get `server/discover`, per-request `_meta` versions, `resultType` and cache hints, and notifications through `subscriptions/listen`. Unsupported versions get `-32022`.
- **Connector:** changed. Reinstall `taskpad.mcpb` if you use it (it gains 2026-07-28 support, but Claude Desktop doesn't load MCP skills from extensions).

## 1.4.0

- **Plugin-only fallback:** when native Taskpad MCP tools are absent, skills can use the bundled `taskpad-request.cjs` runner through the existing Node launcher, provided the host permits local execution. The runner reuses the connector's MCP forwarding, checks advertised tools and exits after one request.
- **No host configuration changes:** no standalone MCP registration, setup command, TOML dependency, Codex/Claude CLI, or installation hook is required. The installed plugin location is resolved for each request, so reinstalling at a new cache path does not leave a pinned path.
- **Permissions:** native tools remain preferred. Skills must not use the runner after a permission denial, host policy restriction or explicit tool-disable instruction. The Taskpad app still enforces tool switches and argument validation.
- **Verification:** connector and runner tests cover offline behavior, authenticated forwarding, disabled-tool refusal, literal JSON input, empty PATH, installed paths with spaces and reinstall relocation. A fresh ChatGPT Work UI test of this new fallback and Windows end-to-end testing remain pending.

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
