# Taskpad plugin

One plugin for both **Claude** and **ChatGPT** that connects them to the [Taskpad desktop app](https://github.com/Priyeshkkumar/taskpad). Once installed, you can ask *"Add 'Buy milk' as high priority in Taskpad"* or *"What's still open?"*, and the change shows up in the Taskpad window.

The same `plugin/` folder is read by both apps:

```
plugin/
  .claude-plugin/plugin.json   Claude's manifest
  plugin.json                  ChatGPT's manifest (agent-plugins format)
  .mcp.json                    Claude: start connector.js with node, plus the remote AWS Knowledge server
  mcp.json                     ChatGPT: start ./taskpad-connector, plus the remote AWS Knowledge server
  taskpad-connector            launcher for macOS/Linux (sh): finds Node, runs connector.js
  taskpad-connector.cmd        the same launcher for Windows
  connector.js                 the connector: plain Node, no dependencies
  taskpad-request.cjs           one-request runner using the same connector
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

### Static skills and dynamic MCP prompts

The skills above are files in the plugin. They are always listed, even when the tool they need is switched off. The Taskpad app also serves the same commands as **MCP prompts**, and those are dynamic:

- **Hidden when a tool is off.** A prompt is listed only while every tool it needs is on. Switching a tool off sends `prompts/list_changed`. For example, with `delete_task` off, `remove` disappears, and `clear-done` shows up only once `clear_completed` is on.
- **Built with live data.** The prompt text is made when you pick it and includes the current tasks, so "done milk" can be matched to an id straight away.

Where they show up:

| App | MCP prompts | Example |
|---|---|---|
| Claude Code | Slash commands | `/mcp__plugin_taskpad_taskpad__add Buy eggs urgent, call mom` |
| Claude Desktop | **+** menu → Taskpad, with a form for the argument | |
| ChatGPT desktop | **Not shown.** ChatGPT doesn't request MCP prompts yet ([openai/codex#5059](https://github.com/openai/codex/issues/5059)), so use the skills there | |

Each prompt takes one free-text argument, because Claude Code splits command arguments on spaces.

### Skills over MCP: `add-bold` and `add-italics`

Two skills aren't files in the plugin. The Taskpad app (1.3.0 or newer) serves them through the official [Skills extension](https://modelcontextprotocol.io/extensions/skills/overview) (`io.modelcontextprotocol/skills`). Because they exist in one place only, no chat app sees them twice.

| Skill | What it does | Example |
|---|---|---|
| `add-bold` | Puts a task, a word in it, or its notes in `**bold**` | `/plugin_taskpad_taskpad:add-bold #3` |
| `add-italics` | Puts it in `*italics*` | `/plugin_taskpad_taskpad:add-italics call plumber` |

The Taskpad window shows the formatting. Like the prompts, both skills are hidden while `list_tasks` or `update_task` is off.

Where they show up:

| App | Skills over MCP |
|---|---|
| Claude Code 2.1.331+ (terminal, JetBrains, Desktop app's Code tab) | ✅ `/plugin_taskpad_taskpad:add-bold`, or ask Claude. Public beta: needs a Pro, Max or Ultra login and a supported model; see [Claude Code: skills from MCP servers](https://code.claude.com/docs/en/mcp#use-skills-from-mcp-servers) |
| Claude Desktop chat, `.mcpb` | ❌ Not supported there |
| ChatGPT desktop, Codex | ❌ Planned by OpenAI, not available yet |

MCP skills need protocol revision `2026-07-28`. The connector speaks both eras: chat apps that start with `initialize` (2025-11-25 and older) work as before and see no skills; `2026-07-28` clients get `server/discover`, the skills extension and `subscriptions/listen` for change notifications.

`connector.js` has no tools of its own. It finds the running Taskpad app through `~/.taskpad/app.json` and forwards requests to it on `127.0.0.1`. When you switch a tool on or off in Taskpad, the app sends `tools/list_changed` (and `prompts/list_changed` when the prompt list changes) and the connector passes them on, so open chats update. If Taskpad isn't open, the connector offers only `get_app_status`, which says so. The tools come back when the app starts.

### Second MCP server: AWS Knowledge (remote)

Since 1.6.0 the plugin starts two MCP servers: the local `taskpad` connector over stdio, and [AWS Knowledge](https://knowledge-mcp.global.api.aws) over HTTP. AWS Knowledge is read-only, needs no login and doesn't touch any AWS account. It's there to test one plugin carrying both a local and a remote server; it isn't part of Taskpad.

| Tool | What it does |
|---|---|
| `aws___search_documentation` | Search AWS docs; results hold real page text |
| `aws___read_documentation` | Fetch a full docs page as markdown |
| `aws___list_regions` | List all AWS regions |
| `aws___get_regional_availability` | Which regions have a service, API or resource |
| `aws___retrieve_skill` | Fetch an AWS skill (workflows, references) |

Claude Code shows them as `mcp__plugin_taskpad_aws-knowledge__<tool>`.

The two config files spell the remote transport differently, and each app rejects the other's word:

| File | Read by | Remote server type |
|---|---|---|
| `.mcp.json` | Claude | `"http"` |
| `mcp.json` | ChatGPT (agent-plugins schema) | `"streamable-http"` |

With `"http"`, ChatGPT skips the server and logs `unknown variant http, expected one of stdio, streamable-http, sse`. `npm test` checks both files.

## Install

First install and open the [Taskpad app](https://github.com/Priyeshkkumar/taskpad).

### Claude Desktop (chat)
Customize → Plugins → Add marketplace → `Priyeshkkumar/taskpad-plugin`, then install **taskpad**. Or upload `dist/taskpad-plugin.zip`.

On the previously tested Mac, Claude Desktop started the plugin's MCP server and passed its tools to Chat. Its log showed `Connected to plugin:taskpad:taskpad (8 tools)`, then `localMcpBridge announcing plugin:taskpad:taskpad`. This is an observation, not a cross-version guarantee: Anthropic's current platform-support table marks plugin local MCP servers as ignored in Chat. Keep the desktop extension as an alternative when the plugin's tools are unavailable. The plugin's normal MCP configuration uses `node` (an nvm install worked on that Mac).

**`taskpad.mcpb` is optional.** It runs the same connector on Claude's built-in Node, including when a separate Node installation is unavailable or the plugin-only route does not expose tools. Use one native connector at a time to avoid duplicate tools.

### Claude Code
```bash
claude plugin marketplace add Priyeshkkumar/taskpad-plugin
claude plugin install taskpad@taskpad-plugins
```
The plugin brings the skills and starts the connector.

### ChatGPT desktop
Add this repo as a marketplace, then install **Taskpad** from it:

```bash
codex plugin marketplace add Priyeshkkumar/taskpad-plugin
```

The repo has `.agents/plugins/marketplace.json`, so the ChatGPT desktop app can add it from plugin settings without installing the Codex CLI. The plugin declares its MCP server and brings the skills. Native MCP tools work in local Codex threads. Some ChatGPT Work sessions load the skills without exposing the bundled tools, including after restart.

### Plugin-only fallback for missing native tools

Version 1.4.0 includes `taskpad-request.cjs`. If native Taskpad tools are absent and the host permits local script execution, the skills can run one request through the existing launcher with `TASKPAD_REQUEST_MODE=1`. The runner reuses the same connector, reads Taskpad's discovery file, checks the app's advertised tools and forwards the call to its authenticated loopback MCP server. It exits afterward; it does not create a background service.

There is **no setup step that edits ChatGPT or Claude configuration**, no global MCP registration and no Codex/Claude CLI dependency. Only the Node runtime is needed; the existing launcher can find the desktop app's bundled Node. Skills resolve the current installed plugin folder each time, rather than retaining a versioned cache path.

The fallback must not be used after a permission denial, host policy restriction or explicit tool-disable instruction. It cannot enable a switched-off tool. If local execution is unavailable, the plugin must report that limitation. This fallback does not fix native MCP discovery or supply persistent notifications. Its runner is tested on macOS; a fresh ChatGPT Work UI test and Windows verification remain pending.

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
- **Claude Desktop:** marketplaces you add are refreshed from GitHub. You can also update the plugin from Customize → Plugins. If you use the optional `taskpad.mcpb`, reinstall it when the connector changes; the CHANGELOG says when.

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
- that each MCP config uses only the server types its app accepts (`http` for Claude, `streamable-http` for ChatGPT)
- that every skill has valid frontmatter and names only tools the app really has
- that the launcher finds Node with an empty `PATH` and answers over stdio
- that the bundled one-request route enforces tool availability and works from a relocated installed plugin with no agent CLI or host-config changes

The full app-side tests live in the Taskpad repo.
