#!/usr/bin/env node
// Hook PreToolUse (matcher: read_file|view_file|read_text_file|read_multiple_files|Read).
// FAIL-CLOSED: mọi lỗi nội bộ hoặc payload thiếu trường đều chặn đọc để bảo vệ tệp nhạy cảm (.env*, **/*.pem).
import { readFileSync } from 'node:fs';
import { loadConfig } from '../config.mjs';
import { findMainRoot } from './repo-root.mjs';
import { evaluateRead } from './guard-read-policy.mjs';
import { logDenied } from './hook-log.mjs';
import { parseHookInput, respondPreTool } from './hook-adapter.mjs';

const READ_TOOLS = new Set([
  'Read',
  'read_file',
  'view_file',
  'read_text_file',
  'read_multiple_files',
]);

let isAntigravity = false;

try {
  const raw = readFileSync(0, 'utf8');
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('JSON không hợp lệ');
  }

  const normalized = parseHookInput(parsed);
  isAntigravity = normalized.isAntigravity;

  if (!isAntigravity && typeof parsed?.tool_name !== 'string') {
    throw new Error('payload thiếu tool_name');
  }

  if (!READ_TOOLS.has(normalized.toolName)) {
    respondPreTool({ isAntigravity, allow: true });
  }

  const filePaths = normalized.filePaths?.length
    ? normalized.filePaths
    : (typeof normalized.filePath === 'string' && normalized.filePath ? [normalized.filePath] : []);

  if (filePaths.length === 0) {
    throw new Error(isAntigravity ? 'thiếu đường dẫn file trong toolCall.args' : 'thiếu đường dẫn file trong tool_input');
  }

  const cwd = normalized.cwd ?? process.cwd();
  let mainRoot = normalized.root;
  try {
    mainRoot = mainRoot ? findMainRoot(mainRoot) : findMainRoot(cwd);
  } catch {
    mainRoot = findMainRoot(cwd);
  }

  const config = loadConfig(mainRoot);
  const verdict = evaluateRead({ filePaths, cwd, mainRoot, config });

  if (!verdict.allow) {
    logDenied(mainRoot, process.env.AGENT_EXEC_ID || 'none', {
      hook: 'guard-read',
      tool: normalized.toolName,
      target: verdict.target || filePaths.join(', '),
      reason: verdict.reason,
      cwd,
    });
    respondPreTool({
      isAntigravity,
      allow: false,
      reason: `[guard-read] BỊ CHẶN: ${verdict.reason}`,
    });
  }

  respondPreTool({ isAntigravity, allow: true });
} catch (e) {
  respondPreTool({
    isAntigravity,
    allow: false,
    reason: `[guard-read] lỗi nội bộ, chặn để an toàn (fail-closed): ${e.message}`,
  });
}
