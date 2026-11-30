#!/usr/bin/env node
// Kiểm tra định dạng Conventional Commits bằng script thuần Node (không thêm dependency).
// Dùng:
//   node scripts/check-commit-msg.mjs --file .git/COMMIT_EDITMSG
//   node scripts/check-commit-msg.mjs --msg "feat(students): add csv export"
//   node scripts/check-commit-msg.mjs   (kiểm tra commit HEAD gần nhất)
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';

const ALLOWED_TYPES = ['feat', 'fix', 'refactor', 'style', 'test', 'chore', 'docs', 'ci', 'build', 'perf'];
const CONVENTIONAL_RE = new RegExp(
  `^(${ALLOWED_TYPES.join('|')})(?:\\(([a-z0-9._-]+)\\))?(!)?:\\s+(.+)$`
);
const MAX_SUBJECT_LEN = 100;

export function validateCommitMessage(rawMessage) {
  const lines = String(rawMessage ?? '')
    .replace(/\r/g, '')
    .split('\n')
    .filter((line) => !line.startsWith('#'));

  const subject = (lines[0] ?? '').trim();
  if (!subject) {
    return { ok: false, reason: 'Commit message rỗng.' };
  }

  if (subject.startsWith('Merge ') || subject.startsWith('Revert ')) {
    return { ok: true, subject };
  }

  if (subject.length > MAX_SUBJECT_LEN) {
    return {
      ok: false,
      subject,
      reason: `Dòng tiêu đề commit quá dài (${subject.length} > ${MAX_SUBJECT_LEN} ký tự).`,
    };
  }

  const match = CONVENTIONAL_RE.exec(subject);
  if (!match) {
    return {
      ok: false,
      subject,
      reason:
        `Commit message "${subject}" không đúng chuẩn Conventional Commits: ` +
        `<type>(<scope>): <description> với type thuộc [${ALLOWED_TYPES.join(', ')}].`,
    };
  }

  const description = match[4].trim();
  if (description.length < 3) {
    return {
      ok: false,
      subject,
      reason: `Mô tả commit quá ngắn ("${description}").`,
    };
  }

  return { ok: true, subject, type: match[1], scope: match[2] ?? null };
}

function readSubjectFromCli() {
  const { values } = parseArgs({
    options: {
      file: { type: 'string' },
      msg: { type: 'string' },
    },
  });

  if (values.msg !== undefined) {
    return values.msg;
  }
  if (values.file) {
    return readFileSync(values.file, 'utf8');
  }
  return execFileSync('git', ['log', '-1', '--pretty=%B'], { encoding: 'utf8' });
}

if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` || process.argv[1]?.endsWith('check-commit-msg.mjs')) {
  try {
    const raw = readSubjectFromCli();
    const res = validateCommitMessage(raw);
    if (!res.ok) {
      console.error(`[check-commit-msg] FAIL: ${res.reason}`);
      process.exit(1);
    }
    console.log(`[check-commit-msg] OK: ${res.subject}`);
    process.exit(0);
  } catch (err) {
    console.error(`[check-commit-msg] ERROR: ${err.message}`);
    process.exit(1);
  }
}
