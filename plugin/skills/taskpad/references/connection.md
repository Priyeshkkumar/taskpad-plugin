# Taskpad connection routing

Prefer the host's native Taskpad MCP tools. A loaded skill does not prove those
tools were discovered. Do not edit ChatGPT/Claude configuration, register an
additional MCP server, install a CLI, or create a background service.

When all native Taskpad tools are absent, and the local host permits script
execution, use the bundled one-request runner below. Do not use this route after
a permission denial, an explicit tool-disable instruction, or a host policy
restriction. If local execution is unavailable or denied, explain that limitation
and stop. This route does not repair native MCP discovery.

Resolve the plugin root from this installed file: it is three directories above
`references/connection.md`. Use that installed location, never a saved cache
version, developer checkout, or home-directory path from an earlier chat.

On macOS/Linux, invoke the existing launcher with `TASKPAD_REQUEST_MODE=1`, and
send a JSON request on stdin. It finds Node itself; no Codex/Claude CLI is used:

```sh
TASKPAD_REQUEST_MODE=1 "/absolute/installed/plugin/taskpad-connector" <<'TASKPAD_REQUEST'
{"tool":"get_app_status","arguments":{},"client":"chatgpt-plugin-script"}
TASKPAD_REQUEST
```

Replace only the example executable path with the resolved installed path. Use a
quoted heredoc or the execution tool's stdin API for JSON; do not interpolate
titles, notes, or other user input into shell command text. For a Claude host,
use `claude-code-plugin-script` or `claude-desktop-plugin-script` as appropriate.

The result is one JSON object: `{"ok":true,"data":...}` or
`{"ok":false,"error":"..."}`. First check `get_app_status`. If
`data.appRunning` is false, ask the user to open Taskpad and stop. The app's
`enabledTools` and the runner's `{"action":"list"}` catalog determine which
tools are on. A missing tool is disabled/unavailable; do not override switches.

Then use the same tool names and arguments required by the focused skill:

```json
{"tool":"list_tasks","arguments":{"status":"open"},"client":"chatgpt-plugin-script"}
```

Continue to honor the focused skill's duplicate checks, id lookup and deletion
confirmation rules. Each invocation exits after its request; it does not keep a
notification connection open. On Windows, the launcher also selects this mode
when that environment variable is set, but the end-to-end Windows path remains
unverified. If the environment cannot run the installed launcher, stop and say so.
