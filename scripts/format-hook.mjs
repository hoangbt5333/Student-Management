import fs from 'node:fs';
import path from 'node:path';
import prettier from 'prettier';
import { parseHookInput, respondPostTool } from '../orchestrator/hooks/hook-adapter.mjs';

const SUPPORTED_EXTENSIONS = new Set([
  '.ts',
  '.js',
  '.mjs',
  '.cjs',
  '.html',
  '.scss',
  '.css',
  '.json',
]);

async function getTargetContext() {
  // 1. Check CLI arguments (for manual testing: node scripts/format-hook.mjs <file>)
  if (process.argv[2]) {
    return {
      isAntigravity: false,
      filePath: process.argv[2],
      cwd: process.cwd(),
    };
  }

  // 2. Check environment variable if Claude Code sets it
  if (process.env.CLAUDE_FILE_PATH) {
    return {
      isAntigravity: false,
      filePath: process.env.CLAUDE_FILE_PATH,
      cwd: process.cwd(),
    };
  }

  // 3. Read JSON payload from stdin (Claude Code & Antigravity)
  if (!process.stdin.isTTY) {
    try {
      const chunks = [];
      for await (const chunk of process.stdin) {
        chunks.push(chunk);
      }
      const raw = Buffer.concat(chunks).toString('utf-8').trim();
      if (raw) {
        const payload = JSON.parse(raw);
        const normalized = parseHookInput(payload);
        return {
          isAntigravity: normalized.isAntigravity,
          filePath: normalized.filePath,
          cwd: normalized.cwd || normalized.root || process.cwd(),
        };
      }
    } catch {
      // Inconsequential parse failure, safely fail-open
    }
  }

  return { isAntigravity: false, filePath: null, cwd: process.cwd() };
}

async function formatFile(filePath, cwd, { isAntigravity = false } = {}) {
  try {
    const baseDir = cwd || process.cwd();
    const resolvedPath = path.resolve(baseDir, filePath);
    if (!fs.existsSync(resolvedPath)) {
      return;
    }

    const stat = fs.statSync(resolvedPath);
    if (!stat.isFile()) {
      return;
    }

    const ext = path.extname(resolvedPath).toLowerCase();
    if (!SUPPORTED_EXTENSIONS.has(ext)) {
      return;
    }

    // Skip git, node_modules, dist, and artifacts
    const normalized = resolvedPath.replace(/\\/g, '/');
    if (
      normalized.includes('/.git/') ||
      normalized.includes('/node_modules/') ||
      normalized.includes('/dist/') ||
      normalized.includes('/artifacts/')
    ) {
      return;
    }

    const content = fs.readFileSync(resolvedPath, 'utf-8');
    const options = (await prettier.resolveConfig(resolvedPath)) || {};

    const formatted = await prettier.format(content, {
      ...options,
      filepath: resolvedPath,
    });

    if (formatted !== content) {
      fs.writeFileSync(resolvedPath, formatted, 'utf-8');
      const msg = `[prettier-hook] Auto-formatted: ${path.relative(baseDir, resolvedPath)}`;
      if (isAntigravity) {
        console.error(msg);
      } else {
        console.log(msg);
      }
    }
  } catch (err) {
    // Never fail the tool execution due to formatting errors
    console.warn(`[prettier-hook] Skipped formatting: ${err.message}`);
  }
}

async function main() {
  const { isAntigravity, filePath, cwd } = await getTargetContext();
  if (filePath) {
    await formatFile(filePath, cwd, { isAntigravity });
  }
  respondPostTool({ isAntigravity });
}

main();
