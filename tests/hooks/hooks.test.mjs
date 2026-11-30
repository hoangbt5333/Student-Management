import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const REPO_ROOT = resolve(import.meta.dirname, '..', '..');
const HOOKS_DIR = join(REPO_ROOT, 'orchestrator', 'hooks');
const AGENT_RUNNER = join(REPO_ROOT, '.agents', 'hook-runner.mjs');
const FORMAT_HOOK = join(REPO_ROOT, 'scripts', 'format-hook.mjs');

function runHook(scriptPath, args = [], { stdin = '', cwd = REPO_ROOT, env = {} } = {}) {
  return spawnSync(process.execPath, [scriptPath, ...args], {
    cwd,
    input: stdin,
    encoding: 'utf8',
    env: { ...process.env, AGENT_EXEC_ID: 'test-hooks', ...env },
  });
}

describe('Claude Code & Antigravity Hooks', () => {
  let tempRoot;

  before(() => {
    tempRoot = mkdtempSync(join(tmpdir(), 'um-hooks-test-'));
    spawnSync('git', ['init'], { cwd: tempRoot, stdio: 'ignore' });
    cpSync(join(REPO_ROOT, 'project.config.json'), join(tempRoot, 'project.config.json'));
    mkdirSync(join(tempRoot, '.agents'), { recursive: true });
    mkdirSync(join(tempRoot, 'state'), { recursive: true });
  });

  after(() => {
    rmSync(tempRoot, { recursive: true, force: true });
  });

  describe('guard-bash (PreToolUse: Bash / run_command)', () => {
    const script = join(HOOKS_DIR, 'guard-bash.mjs');

    it('allows safe git status on Claude payload', () => {
      const payload = {
        hook_event_name: 'PreToolUse',
        tool_name: 'Bash',
        tool_input: { command: 'git status --short --branch' },
        tool_use_id: 'call_claude_bash_1',
        session_id: 'e9788b89-4b80-4842-87bd-483958cbf1f4',
        cwd: tempRoot,
      };
      const res = runHook(script, [], { stdin: JSON.stringify(payload), cwd: tempRoot });
      assert.equal(res.status, 0);
    });

    it('allows safe git status on Antigravity payload (via hook-runner from .agents)', () => {
      const payload = {
        hookEventName: 'PreToolUse',
        conversationId: 'bc46e67d-28d0-4d09-945a-ae2469d31d59',
        workspacePaths: [tempRoot],
        cwd: tempRoot,
        stepIdx: 6,
        toolCall: {
          id: 'toolu_agy_bash_1',
          name: 'run_command',
          args: { CommandLine: 'git status' },
        },
      };
      const res = runHook(AGENT_RUNNER, ['guard-bash'], {
        stdin: JSON.stringify(payload),
        cwd: join(REPO_ROOT, '.agents'),
      });
      assert.equal(res.status, 0);
      assert.deepEqual(JSON.parse(res.stdout), { decision: 'allow' });
    });

    it('blocks git push on Claude payload (exit 2)', () => {
      const payload = {
        hook_event_name: 'PreToolUse',
        tool_name: 'Bash',
        tool_input: { command: 'git push origin main' },
        cwd: tempRoot,
      };
      const res = runHook(script, [], { stdin: JSON.stringify(payload), cwd: tempRoot });
      assert.equal(res.status, 2);
      assert.match(res.stderr, /git push/i);
    });

    it('blocks git push on Antigravity payload (decision: deny)', () => {
      const payload = {
        hookEventName: 'PreToolUse',
        conversationId: 'bc46e67d-28d0-4d09-945a-ae2469d31d59',
        workspacePaths: [tempRoot],
        cwd: tempRoot,
        toolCall: {
          name: 'run_command',
          args: { CommandLine: 'git push --force' },
        },
      };
      const res = runHook(AGENT_RUNNER, ['guard-bash'], {
        stdin: JSON.stringify(payload),
        cwd: join(REPO_ROOT, '.agents'),
      });
      assert.equal(res.status, 0);
      const out = JSON.parse(res.stdout);
      assert.equal(out.decision, 'deny');
      assert.match(out.reason, /git push/i);
    });

    it('fails closed when payload is missing command field', () => {
      const claudeMissing = { hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: {}, cwd: tempRoot };
      const resC = runHook(script, [], { stdin: JSON.stringify(claudeMissing), cwd: tempRoot });
      assert.equal(resC.status, 2);

      const agyMissing = {
        hookEventName: 'PreToolUse',
        conversationId: 'conv-1',
        cwd: tempRoot,
        toolCall: { name: 'run_command', args: {} },
      };
      const resA = runHook(script, [], { stdin: JSON.stringify(agyMissing), cwd: tempRoot });
      assert.equal(resA.status, 0);
      assert.equal(JSON.parse(resA.stdout).decision, 'deny');
    });

    it('fails closed on invalid JSON', () => {
      const res = runHook(script, [], { stdin: '{not-json', cwd: tempRoot });
      assert.equal(res.status, 2);
    });
  });

  describe('guard-edit (PreToolUse: Edit/Write / write_file/edit_file)', () => {
    const script = join(HOOKS_DIR, 'guard-edit.mjs');

    it('allows editing src file in main checkout on both platforms', () => {
      const claudePayload = {
        hook_event_name: 'PreToolUse',
        tool_name: 'Edit',
        tool_input: { file_path: join(tempRoot, 'src', 'app', 'app.ts') },
        cwd: tempRoot,
      };
      assert.equal(runHook(script, [], { stdin: JSON.stringify(claudePayload), cwd: tempRoot }).status, 0);

      const agyPayload = {
        hookEventName: 'PreToolUse',
        conversationId: '65e41eef-a121-4ccb-8428-e1a54b4ddad5',
        workspacePaths: [tempRoot],
        cwd: tempRoot,
        toolCall: {
          name: 'edit_file',
          args: { Path: join(tempRoot, 'src', 'app', 'app.ts') },
        },
      };
      const resA = runHook(script, [], { stdin: JSON.stringify(agyPayload), cwd: tempRoot });
      assert.equal(resA.status, 0);
      assert.deepEqual(JSON.parse(resA.stdout), { decision: 'allow' });
    });

    it('blocks manual edit of state/ on both platforms', () => {
      const claudePayload = {
        hook_event_name: 'PreToolUse',
        tool_name: 'Write',
        tool_input: { file_path: join(tempRoot, 'state', 'EXEC-1.json') },
        cwd: tempRoot,
      };
      assert.equal(runHook(script, [], { stdin: JSON.stringify(claudePayload), cwd: tempRoot }).status, 2);

      const agyPayload = {
        hookEventName: 'PreToolUse',
        conversationId: 'conv-1',
        workspacePaths: [tempRoot],
        cwd: tempRoot,
        toolCall: {
          name: 'write_file',
          args: { Path: join(tempRoot, 'state', 'EXEC-1.json') },
        },
      };
      const resA = runHook(script, [], { stdin: JSON.stringify(agyPayload), cwd: tempRoot });
      assert.equal(resA.status, 0);
      assert.equal(JSON.parse(resA.stdout).decision, 'deny');
    });

    it('fails closed when file path is missing', () => {
      const agyMissing = {
        hookEventName: 'PreToolUse',
        conversationId: 'conv-1',
        workspacePaths: [tempRoot],
        cwd: tempRoot,
        toolCall: { name: 'write_file', args: {} },
      };
      const resA = runHook(script, [], { stdin: JSON.stringify(agyMissing), cwd: tempRoot });
      assert.equal(resA.status, 0);
      assert.equal(JSON.parse(resA.stdout).decision, 'deny');
    });
  });

  describe('guard-read (PreToolUse: Read / read_file / view_file)', () => {
    const script = join(HOOKS_DIR, 'guard-read.mjs');

    it('allows reading normal files on both platforms', () => {
      const claudePayload = {
        hook_event_name: 'PreToolUse',
        tool_name: 'Read',
        tool_input: { file_path: join(tempRoot, 'project.config.json') },
        cwd: tempRoot,
      };
      assert.equal(runHook(script, [], { stdin: JSON.stringify(claudePayload), cwd: tempRoot }).status, 0);

      const agyPayload = {
        hookEventName: 'PreToolUse',
        conversationId: 'bc46e67d-28d0-4d09-945a-ae2469d31d59',
        workspacePaths: [tempRoot],
        cwd: tempRoot,
        toolCall: {
          name: 'read_file',
          args: { Path: join(tempRoot, 'project.config.json') },
        },
      };
      const resA = runHook(AGENT_RUNNER, ['guard-read'], {
        stdin: JSON.stringify(agyPayload),
        cwd: join(REPO_ROOT, '.agents'),
      });
      assert.equal(resA.status, 0);
      assert.deepEqual(JSON.parse(resA.stdout), { decision: 'allow' });
    });

    it('blocks reading .env* and **/*.pem on Antigravity & Claude payloads', () => {
      for (const secretRel of ['.env', '.env.local', 'certs/private.pem']) {
        const agyPayload = {
          hookEventName: 'PreToolUse',
          conversationId: 'conv-secret',
          workspacePaths: [tempRoot],
          cwd: tempRoot,
          toolCall: {
            name: 'read_file',
            args: { Path: join(tempRoot, secretRel) },
          },
        };
        const resA = runHook(AGENT_RUNNER, ['guard-read'], {
          stdin: JSON.stringify(agyPayload),
          cwd: join(REPO_ROOT, '.agents'),
        });
        assert.equal(resA.status, 0);
        const out = JSON.parse(resA.stdout);
        assert.equal(out.decision, 'deny', `Expected deny for ${secretRel}`);
        assert.match(out.reason, /deny_read/i);

        const claudePayload = {
          hook_event_name: 'PreToolUse',
          tool_name: 'Read',
          tool_input: { file_path: join(tempRoot, secretRel) },
          cwd: tempRoot,
        };
        assert.equal(runHook(script, [], { stdin: JSON.stringify(claudePayload), cwd: tempRoot }).status, 2);
      }
    });

    it('blocks read_multiple_files when any path matches deny_read', () => {
      const agyPayload = {
        hookEventName: 'PreToolUse',
        conversationId: 'conv-multi',
        workspacePaths: [tempRoot],
        cwd: tempRoot,
        toolCall: {
          name: 'read_multiple_files',
          args: { paths: [join(tempRoot, 'package.json'), join(tempRoot, '.env.production')] },
        },
      };
      const res = runHook(script, [], { stdin: JSON.stringify(agyPayload), cwd: tempRoot });
      assert.equal(res.status, 0);
      assert.equal(JSON.parse(res.stdout).decision, 'deny');
    });

    it('fails closed when payload is missing path or malformed JSON', () => {
      const missingPath = {
        hookEventName: 'PreToolUse',
        conversationId: 'conv-missing',
        workspacePaths: [tempRoot],
        cwd: tempRoot,
        toolCall: { name: 'read_file', args: {} },
      };
      const resMissing = runHook(script, [], { stdin: JSON.stringify(missingPath), cwd: tempRoot });
      assert.equal(resMissing.status, 0);
      assert.equal(JSON.parse(resMissing.stdout).decision, 'deny');

      const resInvalid = runHook(script, [], { stdin: 'bad-json', cwd: tempRoot });
      assert.equal(resInvalid.status, 2);
    });
  });

  describe('format-hook (PostToolUse: Edit/Write / write_file/edit_file)', () => {
    it('formats file via Claude payload and Antigravity payload (from .agents cwd) with clean {} stdout', () => {
      const sampleFile = join(tempRoot, 'sample.ts');
      const unformatted = 'export const   x:number=1\n';

      writeFileSync(sampleFile, unformatted, 'utf8');
      const claudePayload = {
        hook_event_name: 'PostToolUse',
        tool_name: 'Write',
        tool_input: { file_path: sampleFile },
        cwd: tempRoot,
      };
      const resC = runHook(FORMAT_HOOK, [], { stdin: JSON.stringify(claudePayload), cwd: tempRoot });
      assert.equal(resC.status, 0);
      assert.equal(readFileSync(sampleFile, 'utf8'), 'export const x: number = 1;\n');

      writeFileSync(sampleFile, unformatted, 'utf8');
      const agyPayload = {
        hookEventName: 'PostToolUse',
        conversationId: '37809d04-05b9-4776-97ae-c66454d2ee56',
        workspacePaths: [tempRoot],
        cwd: tempRoot,
        stepIdx: 86,
        toolCall: {
          name: 'write_file',
          args: { Path: 'sample.ts' },
        },
      };
      const resA = runHook(FORMAT_HOOK, [], {
        stdin: JSON.stringify(agyPayload),
        cwd: join(REPO_ROOT, '.agents'),
      });
      assert.equal(resA.status, 0);
      assert.deepEqual(JSON.parse(resA.stdout.trim()), {});
      assert.equal(readFileSync(sampleFile, 'utf8'), 'export const x: number = 1;\n');
    });

    it('fails open when payload is missing path or malformed JSON', () => {
      const resBad = runHook(FORMAT_HOOK, [], { stdin: '{broken', cwd: tempRoot });
      assert.equal(resBad.status, 0);

      const agyNoPath = {
        hookEventName: 'PostToolUse',
        conversationId: 'conv-1',
        cwd: tempRoot,
        toolCall: { name: 'edit_file', args: {} },
      };
      const resNoPath = runHook(FORMAT_HOOK, [], { stdin: JSON.stringify(agyNoPath), cwd: tempRoot });
      assert.equal(resNoPath.status, 0);
      assert.deepEqual(JSON.parse(resNoPath.stdout.trim()), {});
    });
  });

  describe('log-event (PostToolUse)', () => {
    const script = join(HOOKS_DIR, 'log-event.mjs');

    it('logs both Claude and Antigravity events idempotently and fails open on bad input', () => {
      const claudePayload = {
        hook_event_name: 'PostToolUse',
        tool_name: 'Bash',
        tool_input: { command: 'git status' },
        tool_use_id: 'call_dedupe_1',
        session_id: 'sess-1',
        cwd: tempRoot,
      };
      assert.equal(runHook(script, [], { stdin: JSON.stringify(claudePayload), cwd: tempRoot }).status, 0);
      assert.equal(runHook(script, [], { stdin: JSON.stringify(claudePayload), cwd: tempRoot }).status, 0);

      const agyPayload = {
        hookEventName: 'PostToolUse',
        conversationId: 'conv-log-1',
        workspacePaths: [tempRoot],
        cwd: tempRoot,
        stepIdx: 46,
        toolCall: {
          name: 'invoke_subagent',
          args: { Role: 'Coder', TypeName: 'self' },
        },
      };
      const resA = runHook(script, [], { stdin: JSON.stringify(agyPayload), cwd: tempRoot });
      assert.equal(resA.status, 0);
      assert.deepEqual(JSON.parse(resA.stdout), {});

      const logFile = join(tempRoot, 'logs', 'test-hooks', 'hooks.jsonl');
      assert.equal(existsSync(logFile), true);
      const lines = readFileSync(logFile, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
      assert.equal(lines.filter((e) => e.dedupe === 'PostToolUse:call_dedupe_1').length, 1);
      assert.equal(lines.some((e) => e.tool === 'invoke_subagent' && e.dedupe === 'PostToolUse:step:46'), true);

      // Fail-open on malformed JSON
      assert.equal(runHook(script, [], { stdin: 'not-json', cwd: tempRoot }).status, 0);
    });
  });

  describe('guard-handoff (Stop / SubagentStop)', () => {
    const script = join(HOOKS_DIR, 'guard-handoff.mjs');

    it('allows stopping when no active task / outside worktree, and blocks active coder without report', () => {
      const agyMain = {
        terminationReason: 'NO_TOOL_CALL',
        conversationId: 'conv-stop-1',
        workspacePaths: [tempRoot],
        cwd: tempRoot,
      };
      const resAllow = runHook(script, [], { stdin: JSON.stringify(agyMain), cwd: tempRoot });
      assert.equal(resAllow.status, 0);
      assert.deepEqual(JSON.parse(resAllow.stdout), {});

      // Active task in state/ without .task-report.json in worktree
      writeFileSync(
        join(tempRoot, 'state', 'EXEC-T1.json'),
        JSON.stringify({
          exec_id: 'EXEC-T1',
          tasks: [{ id: 'TASK-901', status: 'in_progress', owned_files: ['src/a.ts'] }],
        }),
        'utf8'
      );

      const claudeCoder = {
        hook_event_name: 'SubagentStop',
        agent_type: 'coder',
        session_id: 'sess-coder',
        cwd: tempRoot,
      };
      const resBlockC = runHook(script, [], {
        stdin: JSON.stringify(claudeCoder),
        cwd: tempRoot,
        env: { AGENT_TASK_ID: 'TASK-901', AGENT_EXEC_ID: 'EXEC-T1' },
      });
      assert.equal(resBlockC.status, 2);
      assert.match(resBlockC.stderr, /guard-handoff/);

      const agyCoder = {
        terminationReason: 'NO_TOOL_CALL',
        conversationId: 'conv-coder',
        workspacePaths: [tempRoot],
        cwd: tempRoot,
      };
      const resBlockA = runHook(script, [], {
        stdin: JSON.stringify(agyCoder),
        cwd: tempRoot,
        env: { AGENT_TASK_ID: 'TASK-901', AGENT_EXEC_ID: 'EXEC-T1' },
      });
      assert.equal(resBlockA.status, 0);
      assert.equal(JSON.parse(resBlockA.stdout).decision, 'continue');

      // Fail-open when malformed JSON
      assert.equal(runHook(script, [], { stdin: 'bad', cwd: tempRoot }).status, 0);
    });
  });
});
