#!/usr/bin/env node
// Builds dist/:
//   taskpad-plugin.zip  the one plugin folder: upload it to Claude (Customize > Plugins >
//                       Upload plugin) or ChatGPT; both read the same files
//   taskpad.mcpb        Claude Desktop extension running the same connector (Claude chat
//                       ignores a plugin's local MCP server, so its tools come from this)
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const STAGE = path.join(DIST, '.mcpb');

function zip(cwd, out, entries) {
  fs.rmSync(out, { force: true });
  execFileSync('zip', ['-qrX', out, ...entries, '-x', '*.DS_Store'], { cwd });
}

fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(STAGE, { recursive: true });
zip(path.join(ROOT, 'plugin'), path.join(DIST, 'taskpad-plugin.zip'), ['.']);
fs.copyFileSync(path.join(ROOT, 'extension', 'manifest.json'), path.join(STAGE, 'manifest.json'));
fs.copyFileSync(path.join(ROOT, 'plugin', 'connector.js'), path.join(STAGE, 'connector.js'));
zip(STAGE, path.join(DIST, 'taskpad.mcpb'), ['manifest.json', 'connector.js']);
fs.rmSync(STAGE, { recursive: true });
for (const f of fs.readdirSync(DIST)) console.log(`built dist/${f}`);
