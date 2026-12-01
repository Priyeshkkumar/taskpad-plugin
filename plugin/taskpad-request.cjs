#!/usr/bin/env node
'use strict';
// One request through the shared connector for hosts with local execution but no
// discovered Taskpad MCP tools. No configuration writes, installation or daemon.
const { INFO, handleRequest } = require('./connector.js');
const MAX_INPUT = 4 * 1024 * 1024;

async function input() {
  const chunks = [];
  let size = 0;
  for await (const chunk of process.stdin) {
    size += chunk.length;
    if (size > MAX_INPUT) throw new Error('Request exceeds 4 MiB.');
    chunks.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); }
  catch { throw new Error('Provide one JSON object on stdin.'); }
}

async function main() {
  const request = await input();
  if (!request || typeof request !== 'object' || Array.isArray(request) ||
      Object.keys(request).some((key) => !['tool', 'arguments', 'action', 'client'].includes(key))) {
    throw new Error('Request must contain tool/arguments or action: "list", with an optional client name.');
  }
  const list = request.action === 'list';
  if ((request.action !== undefined && !list) || (list && request.tool !== undefined) ||
      (!list && (typeof request.tool !== 'string' || !/^[a-z][a-z0-9_]{0,63}$/.test(request.tool)))) {
    throw new Error('Provide a valid tool name, or action: "list".');
  }
  if (request.client !== undefined && (typeof request.client !== 'string' || request.client.length > 100)) {
    throw new Error('client must be a short string.');
  }
  await handleRequest({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {
    protocolVersion: '2025-06-18', capabilities: {},
    clientInfo: { name: request.client || 'taskpad-plugin-script', version: INFO.version },
  } });
  const catalog = await handleRequest({ jsonrpc: '2.0', id: 2, method: 'tools/list' });
  if (catalog.error) throw new Error(catalog.error.message);
  const tools = catalog.result.tools;
  if (list) return { tools };
  if (!tools.some((tool) => tool.name === request.tool)) {
    throw new Error(`Tool ${request.tool} is unavailable or disabled. Check get_app_status; do not override tool switches.`);
  }
  const response = await handleRequest({ jsonrpc: '2.0', id: 3, method: 'tools/call', params: {
    name: request.tool, arguments: request.arguments === undefined ? {} : request.arguments,
  } });
  if (response.error) throw new Error(response.error.message);
  const result = response.result;
  let data = result.structuredContent;
  if (data === undefined) {
    const text = result.content?.find((part) => part.type === 'text')?.text || '';
    try { data = JSON.parse(text); } catch { data = { message: text }; }
  }
  if (result.isError) throw new Error(data?.error || 'Taskpad refused the request.');
  return data;
}

main().then((data) => {
  process.stdout.write(JSON.stringify({ ok: true, data }) + '\n');
}).catch((error) => {
  process.stdout.write(JSON.stringify({ ok: false, error: error.message }) + '\n');
  process.exitCode = 1;
});
