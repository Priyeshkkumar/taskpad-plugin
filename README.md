# Taskpad plugin

One plugin for both **Claude** and **ChatGPT** that connects them to the [Taskpad desktop app](https://github.com/Priyeshkkumar/taskpad). Once installed, you can ask *"Add 'Buy milk' as high priority in Taskpad"* or *"What's still open?"*, and the change shows up in the Taskpad window.

The same `plugin/` folder is read by both apps:

```
plugin/
  .claude-plugin/plugin.json   Claude's manifest
  plugin.json                  ChatGPT's manifest (agent-plugins format)
  .mcp.json                    Claude: start connector.js over stdio
  mcp.json                     ChatGPT: start connector.js over stdio
  connector.js                 the connector: plain Node, no dependencies
  skills/taskpad/SKILL.md      the skill, shared by both
```

`connector.js` has no tools of its own. It finds the running Taskpad app through `~/.taskpad/app.json` and forwards requests to it on `127.0.0.1`. When you switch a tool on or off in Taskpad, the app sends `tools/list_changed` and the connector passes it on, so open chats update. If Taskpad isn't open, the connector offers only `get_app_status`, which says so. The tools come back when the app starts.

## Install

First install and open the [Taskpad app](https://github.com/Priyeshkkumar/taskpad).

### Claude Desktop (chat)
1. **Plugin** (the skill): Customize → Plugins → Add marketplace → `Priyeshkkumar/taskpad-plugin`, then install **taskpad**. Or upload `dist/taskpad-plugin.zip`.
2. **Tools**: install `dist/taskpad.mcpb` (double-click it, or Settings → Extensions). Claude chat doesn't start a plugin's local MCP server, so this extension runs the same `connector.js` for it.

### Claude Code
```bash
claude plugin marketplace add Priyeshkkumar/taskpad-plugin
claude plugin install taskpad@taskpad-plugins
```
In Claude Code the plugin brings the skill and starts the connector, so you don't need the `.mcpb`.

### ChatGPT desktop
```bash
git clone https://github.com/Priyeshkkumar/taskpad-plugin && cd taskpad-plugin
npm run install-chatgpt
```
Restart ChatGPT and install **Taskpad** from your personal plugins. The plugin brings the skill and starts the connector. It works in local (desktop) threads.

What `install-chatgpt` does:
- Copies `plugin/` to `~/.codex/plugins/taskpad`.
- Adds the plugin to `~/.agents/plugins/marketplace.json`. Your other entries stay, and a `.bak` copy is written first.
- Writes the absolute path of your `node` into the installed `mcp.json`, because desktop apps start with a short `PATH` that doesn't include nvm's `node`.

You can also add this repo as a marketplace (`codex plugin marketplace add Priyeshkkumar/taskpad-plugin`; the repo has `.agents/plugins/marketplace.json`). That route runs plain `node`, which has to be on the app's `PATH`.

## Build the files

```bash
npm run build      # dist/taskpad-plugin.zip and dist/taskpad.mcpb
```

Needs Node 18 or newer. There are no npm dependencies.

## Not supported: web and mobile chat

claude.ai and chatgpt.com (web and mobile) can't use this. Their connectors run in the vendor's cloud and can't reach `127.0.0.1` on your laptop. To support them, the app would need a public HTTPS tunnel with OAuth.

## Test

```bash
npm test
```

The test runs the connector the way Claude and ChatGPT start it, against a small stand-in for the app. It checks:
- offline mode
- forwarding to the app
- that `tools/list_changed` is passed on
- that the app stopping is handled
- that both manifests and both marketplaces describe the same plugin

The full app-side tests live in the Taskpad repo.
