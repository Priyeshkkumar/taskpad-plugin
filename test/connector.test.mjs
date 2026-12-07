#!/usr/bin/env node
// Checks the plugin on its own, without the real Taskpad app:
//   - both manifests (Claude and ChatGPT) describe the same plugin
//   - the connector, started the way Claude and ChatGPT start it, works against a small
//     stand-in app: offline mode, forwarding, tools/list_changed relay, app restart
// Uses a temporary data folder and random ports.
import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'taskpad-plugin-test-'));
const discoveryFile = path.join(dataDir, 'app.json');
const read = (...p) => JSON.parse(fs.readFileSync(path.join(ROOT, ...p), 'utf8'));

let passed = 0;
function check(condition, message) {
  if (!condition) throw new Error(`FAIL: ${message}`);
  passed++;
  console.log(`  ok  ${message}`);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(test, what, timeoutMs = 5000) {
  const end = Date.now() + timeoutMs;
  for (;;) {
    const v = await test();
    if (v) return v;
    if (Date.now() > end) throw new Error(`timed out waiting for ${what}`);
    await sleep(30);
  }
}

// ------------------------------------------------------------ manifests ---
function checkManifests() {
  const claude = read('plugin', '.claude-plugin', 'plugin.json');
  const openai = read('plugin', 'plugin.json');
  check(claude.name === openai.name && claude.version === openai.version, 'Claude and ChatGPT manifests share name and version');
  const cm = read('plugin', '.mcp.json').mcpServers.taskpad;
  const om = read('plugin', 'mcp.json').mcpServers.taskpad;
  check(cm.args[0] === '${CLAUDE_PLUGIN_ROOT}/connector.js', 'Claude MCP config starts connector.js with node');
  check(
    om.command === './taskpad-connector' && om.cwd === '${PLUGIN_ROOT}' && (fs.statSync(path.join(ROOT, 'plugin', 'taskpad-connector')).mode & 0o111) !== 0,
    'ChatGPT MCP config uses the contained, executable ./taskpad-connector launcher',
  );
  // ChatGPT (agent-plugins schema) rejects "http"; Claude's .mcp.json rejects "streamable-http".
  const types = (f) => Object.values(read('plugin', f).mcpServers).map((s) => s.type ?? 'stdio');
  check(types('mcp.json').every((t) => ['stdio', 'streamable-http', 'sse'].includes(t)), 'ChatGPT MCP config uses only stdio, streamable-http or sse');
  check(types('.mcp.json').every((t) => ['stdio', 'http', 'sse'].includes(t)), 'Claude MCP config uses only stdio, http or sse');
  const cmd = fs.readFileSync(path.join(ROOT, 'plugin', 'taskpad-connector.cmd'), 'utf8');
  check(cmd.includes('"%~dp0connector.js"'), 'Windows launcher (taskpad-connector.cmd) starts the same connector.js');
  const ext = read('extension', 'manifest.json');
  check(ext.name !== claude.name, '.mcpb extension name differs from the plugin name (they would collide in Claude)');
  // Every skill: frontmatter name matches its folder, and it only names tools the app has.
  const APP_TOOLS = ['get_app_status', 'list_tasks', 'add_task', 'complete_task', 'update_task', 'delete_task', 'clear_completed', 'set_theme', 'show_message'];
  const skillsDir = path.join(ROOT, 'plugin', 'skills');
  const skills = fs.readdirSync(skillsDir).filter((d) => fs.statSync(path.join(skillsDir, d)).isDirectory());
  const bad = [];
  for (const name of skills) {
    const text = fs.readFileSync(path.join(skillsDir, name, 'SKILL.md'), 'utf8');
    const fm = /^---\nname: ([a-z0-9-]+)\ndescription: (.+)\n---\n/.exec(text);
    if (!fm || fm[1] !== name || fm[2].length > 1024) bad.push(`${name}: frontmatter`);
    for (const [, tool] of text.matchAll(/`([a-z]+_[a-z_]+)`/g)) if (!APP_TOOLS.includes(tool)) bad.push(`${name}: unknown tool ${tool}`);
  }
  check(bad.length === 0, `${skills.length} skills have valid frontmatter and only name real app tools${bad.length ? ` (${bad.join('; ')})` : ''}`);
  check(['taskpad', 'add', 'list', 'done', 'remove', 'edit', 'clear-done', 'review'].every((s) => skills.includes(s)), 'command skills present: add, list, done, remove, edit, clear-done, review');
  const cmk = read('.claude-plugin', 'marketplace.json').plugins[0];
  const omk = read('.agents', 'plugins', 'marketplace.json').plugins[0];
  check(cmk.source === './plugin' && omk.source.path === './plugin' && cmk.name === omk.name, 'Claude and ChatGPT marketplaces point at the same ./plugin folder');
}

// ------------------------------------------------------------- launcher ---
// Starts the sh launcher with an empty PATH and HOME, like a desktop app with a minimal
// environment, pointing TASKPAD_NODE at this Node so the check works on any machine.
function checkLauncher() {
  if (process.platform === 'win32') {
    console.log('  --  sh launcher check skipped on Windows');
    return Promise.resolve();
  }
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'taskpad-home-'));
  return new Promise((resolve, reject) => {
    const proc = spawn(path.join(ROOT, 'plugin', 'taskpad-connector'), [], {
      cwd: '/',
      env: { PATH: '', HOME: home, TASKPAD_NODE: process.execPath, TASKPAD_DATA_DIR: dataDir },
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    let out = '';
    let err = '';
    proc.stdout.on('data', (d) => {
      out += d;
      if (out.includes('\n')) {
        proc.kill();
        try {
          check(JSON.parse(out.split('\n')[0]).result.serverInfo.name === 'taskpad' && err.includes(`using node at ${process.execPath}`), 'sh launcher finds Node with an empty PATH and answers over stdio');
          resolve();
        } catch (e) {
          reject(e);
        }
      }
    });
    proc.stderr.on('data', (d) => (err += d));
    proc.on('error', reject);
    proc.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 't' } } })}\n`);
  }).finally(() => fs.rmSync(home, { recursive: true, force: true }));
}

// ------------------------------------------------- stand-in Taskpad app ---
function startFakeApp() {
  const token = crypto.randomBytes(16).toString('hex');
  const streams = new Set();
  let tools = ['get_app_status', 'list_tasks', 'add_task'];
  const seenClients = [];
  const server = http.createServer((req, res) => {
    if (req.headers.authorization !== `Bearer ${token}`) {
      res.writeHead(401).end();
      return;
    }
    if (req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'text/event-stream' });
      res.write(': connected\n\n');
      streams.add(res);
      req.on('close', () => streams.delete(res));
      return;
    }
    seenClients.push(req.headers['x-taskpad-client']);
    let body = '';
    req.on('data', (c) => (body += c));
    req.on('end', () => {
      const msg = JSON.parse(body);
      if (msg.id === undefined) {
        res.writeHead(202).end();
        return;
      }
      let result;
      if (msg.method === 'initialize') result = { protocolVersion: '2025-06-18', capabilities: { tools: { listChanged: true }, prompts: { listChanged: true } }, serverInfo: { name: 'fake' } };
      else if (msg.method === 'prompts/list') result = { prompts: [{ name: 'add', arguments: [{ name: 'tasks', required: true }] }] };
      else if (msg.method === 'prompts/get') result = { messages: [{ role: 'user', content: { type: 'text', text: `fake prompt ${msg.params.name}: ${msg.params.arguments.tasks}` } }] };
      else if (msg.method === 'tools/list') result = { tools: tools.map((name) => ({ name, inputSchema: { type: 'object' } })) };
      else if (msg.method === 'skills/list') result = { skills: [{ uri: 'skill://add-bold/SKILL.md', frontmatter: { name: 'add-bold', description: 'd' }, resources: [] }], ttlMs: 0, cacheScope: 'private', resultType: 'complete' };
      else if (msg.method === 'tools/call') {
        const data = { from: 'fake app', tool: msg.params.name, args: msg.params.arguments };
        result = { content: [{ type: 'text', text: JSON.stringify(data) }], structuredContent: data, isError: false };
      } else result = {};
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ jsonrpc: '2.0', id: msg.id, result }));
    });
  });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      fs.writeFileSync(discoveryFile, JSON.stringify({ url: `http://127.0.0.1:${port}/mcp`, token, pid: process.pid }), { mode: 0o600 });
      resolve({
        setTools(next) {
          tools = next;
          for (const s of streams) s.write(`event: message\ndata: ${JSON.stringify({ jsonrpc: '2.0', method: 'notifications/tools/list_changed' })}\n\n`);
        },
        streams: () => streams.size,
        seenClients: () => seenClients,
        stop() {
          for (const s of streams) s.destroy();
          server.close();
          server.closeAllConnections?.();
          fs.rmSync(discoveryFile, { force: true });
        },
      });
    });
  });
}

// ------------------------------------------------------------ connector ---
function startConnector() {
  const proc = spawn(process.execPath, [path.join(ROOT, 'plugin', 'connector.js')], {
    env: { ...process.env, TASKPAD_DATA_DIR: dataDir, TASKPAD_CONNECTOR_RETRY_MS: '100' },
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  let stderr = '';
  proc.stderr.on('data', (d) => (stderr += d));
  proc.on('exit', (code) => {
    if (code && !proc.killed) {
      console.error(`connector exited with ${code}:\n${stderr}`);
      process.exit(1);
    }
  });
  const pending = new Map();
  let changes = 0;
  let promptChanges = 0;
  const subscribed = [];
  let buf = '';
  let id = 1;
  proc.stdout.on('data', (chunk) => {
    buf += chunk;
    let nl;
    while ((nl = buf.indexOf('\n')) !== -1) {
      const msg = JSON.parse(buf.slice(0, nl));
      buf = buf.slice(nl + 1);
      const sub = msg.params && msg.params._meta && msg.params._meta['io.modelcontextprotocol/subscriptionId'];
      if (sub !== undefined && !msg.id) subscribed.push(msg);
      else if (pending.has(msg.id)) {
        pending.get(msg.id)(msg);
        pending.delete(msg.id);
      } else if (msg.method === 'notifications/tools/list_changed') changes++;
      else if (msg.method === 'notifications/prompts/list_changed') promptChanges++;
    }
  });
  const request = (method, params) =>
    new Promise((resolve) => {
      const n = id++;
      pending.set(n, resolve);
      proc.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id: n, method, params })}\n`);
    });
  return {
    proc,
    request,
    initialized: () => proc.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' })}\n`),
    toolNames: async () => (await request('tools/list')).result.tools.map((t) => t.name),
    changes: () => changes,
    promptChanges: () => promptChanges,
    subscribed: () => subscribed,
  };
}

// A 2026-07-28 client: no initialize, version in every request's _meta, notifications only
// through subscriptions/listen.
async function checkModern() {
  const c = startConnector();
  const meta = { 'io.modelcontextprotocol/protocolVersion': '2026-07-28', 'io.modelcontextprotocol/clientInfo': { name: 'claude-code', version: '2.1.337' }, 'io.modelcontextprotocol/clientCapabilities': {} };
  const modern = (method, params = {}) => c.request(method, { ...params, _meta: meta });

  const d = (await modern('server/discover')).result;
  check(d.resultType === 'complete' && d.supportedVersions[0] === '2026-07-28' && d.capabilities.extensions['io.modelcontextprotocol/skills'] && d.capabilities.resources && d._meta['io.modelcontextprotocol/serverInfo'].name === 'taskpad' && d.ttlMs === 0, 'modern: server/discover advertises 2026-07-28, resources and the skills extension');
  const bad = await c.request('server/discover', { _meta: { 'io.modelcontextprotocol/protocolVersion': '2099-01-01' } });
  check(bad.error.code === -32022 && bad.error.data.supported.includes('2026-07-28'), 'modern: unsupported version -> -32022 with the supported list');
  const offlineSkills = (await modern('skills/list')).result;
  check(offlineSkills.skills.length === 0 && offlineSkills.resultType === 'complete' && offlineSkills.cacheScope === 'private', 'modern: app not running -> no skills, with resultType and cache hints');
  check((await modern('skills/get', { uri: 'skill://add-bold/SKILL.md' })).error.code === -32602, 'modern: app not running -> skills/get is -32602');

  // Notifications reach a modern client only through its subscription, tagged with its id.
  c.proc.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id: 'sub-1', method: 'subscriptions/listen', params: { _meta: meta, notifications: { toolsListChanged: true, resourcesListChanged: true, bogus: true } } })}\n`);
  const ack = await until(() => c.subscribed().find((m) => m.method === 'notifications/subscriptions/acknowledged'), 'subscription acknowledged');
  check(ack.params._meta['io.modelcontextprotocol/subscriptionId'] === 'sub-1' && ack.params.notifications.toolsListChanged && ack.params.notifications.resourcesListChanged && !ack.params.notifications.bogus && !ack.params.notifications.promptsListChanged, 'modern: subscriptions/listen is acknowledged with the filter it honours');
  const app = await startFakeApp();
  await until(() => c.subscribed().some((m) => m.method === 'notifications/tools/list_changed'), 'tools list_changed on the subscription');
  check(c.subscribed().some((m) => m.method === 'notifications/resources/list_changed') && !c.subscribed().some((m) => m.method === 'notifications/prompts/list_changed') && c.changes() === 0, 'modern: app appears -> only the subscribed list_changed, tagged with the subscription id');
  const online = (await modern('skills/list')).result;
  check(online.skills[0].frontmatter.name === 'add-bold' && online._meta['io.modelcontextprotocol/serverInfo'].name === 'taskpad', "modern: skills/list is forwarded to the app");
  check(app.seenClients().at(-1) === 'claude-code 2.1.337', 'modern: the chat app is named from _meta clientInfo');
  const tools = (await modern('tools/list')).result;
  check(tools.resultType === 'complete' && tools.ttlMs === 0 && tools.tools.length === 3, 'modern: forwarded results from an older app get resultType and cache hints');

  c.proc.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', method: 'notifications/cancelled', params: { requestId: 'sub-1' } })}\n`);
  await modern('tools/list');
  const seen = c.subscribed().length;
  app.setTools(['get_app_status']);
  await sleep(200);
  check(c.subscribed().length === seen, 'modern: a cancelled subscription gets no more notifications');
  app.stop();
  c.proc.kill();
}

async function main() {
  checkManifests();
  await checkLauncher();

  const c = startConnector();
  const init = await c.request('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'claude-ai', version: '0.14.3' } });
  c.initialized();
  check(init.result.serverInfo.name === 'taskpad' && init.result.capabilities.tools.listChanged && init.result.capabilities.prompts.listChanged, 'connector starts over stdio and advertises tools and prompts listChanged');
  check((await c.request('prompts/list')).result.prompts.length === 0, 'app not running -> no prompts');
  check((await c.toolNames()).join() === 'get_app_status', 'app not running -> only get_app_status');
  const offline = await c.request('tools/call', { name: 'get_app_status', arguments: {} });
  check(offline.result.structuredContent.appRunning === false, "get_app_status says the app isn't running");

  let before = c.changes();
  const app = await startFakeApp();
  await until(() => c.changes() > before, 'list_changed when the app appears');
  check((await c.toolNames()).length === 3, 'app appears -> connector notifies and lists its tools');
  const call = await c.request('tools/call', { name: 'add_task', arguments: { title: 'x' } });
  check(call.result.structuredContent.from === 'fake app' && call.result.structuredContent.args.title === 'x', 'tool calls are forwarded to the app');
  check(app.seenClients().length > 0 && app.seenClients().every((h) => h === 'claude-ai 0.14.3'), "every forwarded request names the chat app (X-Taskpad-Client from its clientInfo)");
  check(c.promptChanges() > 0 && (await c.request('prompts/list')).result.prompts[0].name === 'add', "app appears -> prompts/list_changed, and the app's prompts are listed");
  const got = await c.request('prompts/get', { name: 'add', arguments: { tasks: 'milk' } });
  check(got.result.messages[0].content.text === 'fake prompt add: milk', 'prompts/get is forwarded to the app');

  await until(() => app.streams() > 0, 'notification stream');
  before = c.changes();
  app.setTools(['get_app_status', 'list_tasks']);
  await until(() => c.changes() > before, 'relayed list_changed');
  check((await c.toolNames()).length === 2, "app's tools/list_changed is relayed (tool switched off)");

  before = c.changes();
  app.stop();
  await until(() => c.changes() > before, 'list_changed when the app stops');
  check((await c.toolNames()).join() === 'get_app_status', 'app stops -> back to offline mode');

  c.proc.kill();
  await checkModern();
  console.log(`\n${passed} checks passed`);
}

main()
  .catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  })
  .finally(() => {
    fs.rmSync(dataDir, { recursive: true, force: true });
    setTimeout(() => process.exit(), 50);
  });
