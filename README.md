# Taskpad plugin

One plugin for both **Claude** and **ChatGPT** that connects them to the [Taskpad desktop app](https://github.com/Priyeshkkumar/taskpad). Once installed, you can ask *"Add 'Buy milk' as high priority in Taskpad"* or *"What's still open?"*, and the change shows up in the Taskpad window.

The same `plugin/` folder is read by both apps:

```
plugin/
  .claude-plugin/plugin.json   Claude's manifest
  plugin.json                  ChatGPT's manifest (agent-plugins format)
  .mcp.json                    Claude: start connector.js with node
  mcp.json                     ChatGPT: start ./taskpad-connector
  taskpad-connector            launcher for macOS/Linux (sh): finds Node, runs connector.js
  taskpad-connector.cmd        the same launcher for Windows
  connector.js                 the connector: plain Node, no dependencies
  skills/                      the skills, shared by both (see Commands)
```

## Commands

Each command is a skill, because ChatGPT reads only skills, so the same files work in both apps:

| Command | What it does | Example |
|---|---|---|
| `add` | Add one or more tasks; picks up priority words and notes | `/taskpad:add Buy milk urgent, call plumber - kitchen tap leaking` |
| `list` | Show open tasks (or `done` / `all`), high priority first | `/taskpad:list all` |
| `done` | Mark tasks done by id or name; `undo` re-opens | `/taskpad:done milk` |
| `edit` | Rename, change notes or priority | `/taskpad:edit #3 high priority` |
| `remove` | Delete tasks; asks first unless you gave ids | `/taskpad:remove #2` |
| `clear-done` | Delete all completed tasks (turn on `clear_completed` in Taskpad first) | `/taskpad:clear-done` |
| `review` | Top three to do next, stale and duplicate tasks, and a banner in the app | `/taskpad:review today` |
| `taskpad` | General skill for anything else (theme, messages, connection help) | |

How each app runs them:
- **Claude Code:** slash commands such as `/taskpad:add`.
- **Claude chat and ChatGPT:** ask for the command by name ("use taskpad add: …"), or just say what you want. The skill descriptions tell the model when each one fits.

When a command needs a tool that is switched off in Taskpad, it says so and tells you how to turn the tool on. It doesn't work around it.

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
Add this repo as a marketplace, then install **Taskpad** from it:

```bash
codex plugin marketplace add Priyeshkkumar/taskpad-plugin
```

The repo has `.agents/plugins/marketplace.json`, so the ChatGPT desktop app can also add it from its plugin settings. The plugin brings the skill and starts the connector. It works in local (desktop) threads.

### Why ChatGPT goes through a launcher
Desktop apps start plugins with a minimal `PATH` (`/usr/bin:/bin:...`). A bare `node` command then fails when Node was installed with nvm, Homebrew, Volta or fnm ([openai/codex#58004](https://github.com/openai/codex/issues/58004)). The plugin loader also rejects absolute command paths. It only accepts a bare name or a contained `./` path.

So `mcp.json` runs `./taskpad-connector`, which looks for Node in this order:
1. `$TASKPAD_NODE`
2. `node` on `PATH`
3. nvm and fnm (newest version first)
4. Volta, asdf, Homebrew, `/usr/local`, `/usr/bin`
5. The Node.js that ships inside the ChatGPT / Codex desktop app, for example `/Applications/ChatGPT.app/Contents/Resources/cua_node/bin/node`

It needs Node 18 or newer, so on a Mac with ChatGPT installed you don't have to install Node at all.

On Windows, `taskpad-connector.cmd` does the same job. It checks `%TASKPAD_NODE%`, `node` on `PATH`, then the Node.js installer, nvm-windows, Volta and Scoop folders.

**Windows hasn't been tested yet.** Whether ChatGPT for Windows resolves `./taskpad-connector` to the `.cmd` file is unverified. If it doesn't start, please open an issue.

## Updating

Each release bumps `version` in both `plugin/.claude-plugin/plugin.json` and `plugin/plugin.json` (a test keeps them equal), and adds an entry to [CHANGELOG.md](CHANGELOG.md).

- **ChatGPT desktop:** ChatGPT keeps installed plugins in `~/.codex/plugins/cache/<marketplace>/<plugin>/<version>/`. Refresh the marketplace, then restart the app:
  ```bash
  codex plugin marketplace upgrade taskpad-plugins
  ```
- **Claude Code:**
  ```bash
  claude plugin marketplace update taskpad-plugins
  claude plugin update taskpad@taskpad-plugins
  ```
- **Claude Desktop:** marketplaces you add are refreshed from GitHub. You can also update the plugin from Customize → Plugins. Install a new `taskpad.mcpb` only when the connector changes; the CHANGELOG says when.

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
- that every skill has valid frontmatter and names only tools the app really has
- that the launcher finds Node with an empty `PATH` and answers over stdio

The full app-side tests live in the Taskpad repo.
