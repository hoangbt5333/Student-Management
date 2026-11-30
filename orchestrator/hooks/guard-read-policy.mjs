// Chính sách chặn đọc tệp nhạy cảm (tương đương permissions.deny Read(...) của Claude Code).
// Thuần hàm, dễ test. Dùng bởi guard-read.mjs (FAIL-CLOSED).
import { basename, isAbsolute, relative, resolve, sep } from 'node:path';
import { matchesAny, normalize } from '../ownership.mjs';
import { realResolve } from './repo-root.mjs';

const ALLOW = { allow: true };
const deny = (reason, target) => ({ allow: false, reason, target });

const isInside = (rel) => rel !== '' && rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel);

/**
 * Kiểm tra danh sách đường dẫn cần đọc có khớp security.deny_read không.
 * Khớp cả đường dẫn tương đối tính từ mainRoot lẫn tên tệp (basename) đối với pattern không chứa '/'.
 */
export function evaluateRead({ filePaths, cwd, mainRoot, config }) {
  const patterns = config?.security?.deny_read ?? [];
  if (!Array.isArray(patterns) || patterns.length === 0) {
    return ALLOW;
  }

  const resolvedMainRoot = realResolve(mainRoot);
  const resolvedCwd = realResolve(cwd);
  const basenamePatterns = patterns.filter((p) => !normalize(p).includes('/'));

  for (const fp of filePaths) {
    if (typeof fp !== 'string' || !fp.trim()) {
      return deny('đường dẫn file đọc không hợp lệ', String(fp ?? ''));
    }

    const absTarget = realResolve(resolve(resolvedCwd, fp));
    const relFromRoot = relative(resolvedMainRoot, absTarget);
    const relNorm = isInside(relFromRoot) ? normalize(relFromRoot) : normalize(fp);
    const base = basename(absTarget);

    if (matchesAny(relNorm, patterns) || (basenamePatterns.length > 0 && matchesAny(base, basenamePatterns))) {
      return deny(`"${relNorm}" khớp security.deny_read (${patterns.join(', ')}) — không được đọc tệp nhạy cảm.`, fp);
    }
  }

  return ALLOW;
}
