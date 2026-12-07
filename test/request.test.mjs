#!/usr/bin/env node
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const VERSION = JSON.parse(fs.readFileSync(path.join(root, 'plugin', 'plugin.json'), 'utf8')).version;
const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'taskpad-request-'));
const token = crypto.randomBytes(16).toString('hex');
const called = [];
const clients = [];
let allowed = ['get_app_status', 'list_tasks', 'add_task'];
let gets = 0;
let count = 0;
const check = (value, label) => { assert.ok(value, label); count++; console.log(`  ok  ${label}`); };
const server = http.createServer(async (req, res) => {
  if (req.headers.authorization !== `Bearer ${token}`) return res.writeHead(401).end();
  if (req.method === 'GET') { gets++; return res.writeHead(405).end(); }
  let body = '';
  for await (const chunk of req) body += chunk;
  const message = JSON.parse(body);
  clients.push(req.headers['x-taskpad-client']);
  let result;
  if (message.method === 'tools/list') result = { tools: allowed.map((name) => ({ name })) };
  else if (message.method === 'tools/call') {
    called.push(message.params.name);
    const data = message.params.name === 'get_app_status' ? { appRunning: true, enabledTools: allowed } : { received: message.params.arguments };
    result = { content: [{ type: 'text', text: JSON.stringify(data) }], structuredContent: data };
  }
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ jsonrpc: '2.0', id: message.id, result }));
});
const run = (request, folder = path.join(root, 'plugin'), launcher = false) => new Promise((resolve, reject) => {
  const executable = launcher ? path.join(folder, 'taskpad-connector') : process.execPath;
  const args = launcher ? [] : [path.join(folder, 'taskpad-request.cjs')];
  const child = spawn(executable, args, { cwd: temporary, env: { ...process.env, PATH: '',
    TASKPAD_NODE: process.execPath, TASKPAD_DATA_DIR: temporary, TASKPAD_REQUEST_MODE: '1' }, stdio: ['pipe', 'pipe', 'pipe'] });
  let stdout = '', stderr = '';
  const timer = setTimeout(() => { child.kill(); reject(new Error('request runner did not exit')); }, 5000);
  child.stdout.on('data', (chunk) => stdout += chunk);
  child.stderr.on('data', (chunk) => stderr += chunk);
  child.on('error', reject);
  child.on('close', (code) => { clearTimeout(timer); resolve({ code, stdout, stderr, value: JSON.parse(stdout) }); });
  child.stdin.end(typeof request === 'string' ? request : JSON.stringify(request));
});

try {
  let result = await run({ tool: 'get_app_status' });
  check(result.code === 0 && result.value.data.appRunning === false, 'offline status works without native MCP tools');
  result = await run({ tool: 'add_task', arguments: { title: 'offline' } });
  check(result.code !== 0 && !result.value.ok, 'offline mutation is refused');
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  fs.writeFileSync(path.join(temporary, 'app.json'), JSON.stringify({ url: `http://127.0.0.1:${server.address().port}/mcp`, token, pid: process.pid }), { mode: 0o600 });
  result = await run({ tool: 'get_app_status', client: 'chatgpt-plugin-script' });
  check(result.code === 0 && result.value.data.appRunning === true, 'bundled runner reaches the authenticated app');
  check(clients.at(-1) === `chatgpt-plugin-script ${VERSION}`, 'activity attribution includes the script route');
  result = await run({ action: 'list' });
  check(result.value.data.tools.length === 3, 'catalog contains only advertised tools');
  const title = `Keep spaces, 'quotes', $() and backticks \` literal`;
  result = await run({ tool: 'add_task', arguments: { title } });
  check(result.code === 0 && result.value.data.received.title === title, 'JSON stdin reaches the existing tool unchanged');
  const before = called.length;
  allowed = ['get_app_status', 'list_tasks'];
  result = await run({ tool: 'add_task', arguments: { title: 'disabled' } });
  check(result.code !== 0 && result.value.error.includes('disabled') && called.length === before, 'disabled tools are refused before a tool call');
  result = await run('{bad json');
  check(result.code !== 0 && result.value.error === 'Provide one JSON object on stdin.', 'invalid JSON fails with a clean error');
  result = await run({ method: 'arbitrary_method' });
  check(result.code !== 0, 'arbitrary RPC method input is rejected');
  if (process.platform !== 'win32') {
    const installed = path.join(temporary, 'plugins', 'cache', 'taskpad-plugins', 'taskpad', '1.4.0 with spaces');
    fs.cpSync(path.join(root, 'plugin'), installed, { recursive: true });
    result = await run({ tool: 'list_tasks', arguments: { status: 'open' } }, installed, true);
    check(result.code === 0 && result.value.data.received.status === 'open', 'installed launcher supports one-request mode with an empty PATH');
    fs.rmSync(installed, { recursive: true, force: true });
    const reinstalled = path.join(temporary, 'plugins', 'cache', 'taskpad-plugins', 'taskpad', 'new-version');
    fs.cpSync(path.join(root, 'plugin'), reinstalled, { recursive: true });
    result = await run({ tool: 'get_app_status' }, reinstalled, true);
    check(result.code === 0 && result.value.data.appRunning, 'reinstalled copy uses its own files without a pinned cache path');
  }
  check(gets === 0, 'one-request mode opens no persistent notification stream');
  console.log(`\n${count} request-runner checks passed`);
} finally {
  server.closeAllConnections?.();
  server.close();
  fs.rmSync(temporary, { recursive: true, force: true });
}
