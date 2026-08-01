import { readFile, readdir, realpath, stat } from 'node:fs/promises';
import { basename, dirname, join, resolve } from 'node:path';
import { parseFrontmatter } from './frontmatter.js';
import { rules as allRules } from './rules/index.js';

export { rules, rulesById } from './rules/index.js';
export { parseFrontmatter } from './frontmatter.js';

/**
 * Validate a single SKILL.md file.
 *
 * @param {string} path absolute or relative path to a SKILL.md
 * @param {object} [options]
 * @param {string[]} [options.disable] rule ids to skip
 * @returns {Promise<{ path: string, findings: Finding[] }>}
 */
export async function validateFile(path, options = {}) {
  const source = await readFile(path, 'utf8');
  return validateSource(source, path, options);
}

/**
 * Validate SKILL.md content that is already in memory.
 * Exported so editors and CI can lint a buffer without touching disk.
 */
export function validateSource(source, path, options = {}) {
  const disable = new Set(options.disable ?? []);
  const { raw, data, body, endLine } = parseFrontmatter(source);

  const skill = {
    path,
    dir: dirname(path),
    slug: basename(dirname(path)),
    source,
    raw,
    data,
    body,
    endLine,
  };

  const findings = [];

  for (const rule of allRules) {
    if (disable.has(rule.id)) continue;

    const report = (message, meta = {}) => {
      findings.push({
        rule: rule.id,
        severity: rule.severity,
        message,
        line: meta.line ?? 1,
        hint: meta.hint ?? null,
      });
    };

    try {
      rule.check(skill, report);
    } catch (error) {
      // A crashing rule must not take down the whole run -- report and continue.
      findings.push({
        rule: rule.id,
        severity: 'error',
        message: `Rule crashed: ${error.message}`,
        line: 1,
        hint: 'This is a skill-check bug. Please open an issue with the offending SKILL.md.',
      });
    }
  }

  findings.sort((a, b) => a.line - b.line);
  return { path, findings };
}

/**
 * Validate every SKILL.md found under a path.
 *
 * Accepts a SKILL.md directly, a skill directory, or a directory of skill
 * directories -- so `skill-check .` does the expected thing in all three cases.
 */
export async function validatePath(target, options = {}) {
  const resolved = resolve(target);
  const info = await stat(resolved);

  const files = info.isDirectory() ? await findSkillFiles(resolved) : [resolved];

  const results = [];
  for (const file of files) {
    results.push(await validateFile(file, options));
  }

  return results;
}

/**
 * Recursively locate SKILL.md files, skipping directories that never contain them.
 *
 * Symlinked entries are followed. Plugin and marketplace installs commonly link
 * each skill directory rather than copying it, so treating a symlink as "not a
 * directory" silently finds nothing. `seen` holds resolved real paths to stop a
 * symlink cycle from recursing forever.
 */
const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', 'build', 'coverage', '.next']);

async function findSkillFiles(dir, depth = 0, seen = new Set()) {
  if (depth > 6) return [];

  let key;
  try {
    key = await realpath(dir);
  } catch {
    return []; // broken link or unreadable
  }

  if (seen.has(key)) return [];
  seen.add(key);

  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return []; // permission denied; skip rather than abort the whole run
  }

  const found = [];

  for (const entry of entries) {
    const path = join(dir, entry.name);

    // A symlink reports neither isFile() nor isDirectory(), so resolve it.
    let isFile = entry.isFile();
    let isDirectory = entry.isDirectory();

    if (entry.isSymbolicLink()) {
      try {
        const target = await stat(path); // follows the link
        isFile = target.isFile();
        isDirectory = target.isDirectory();
      } catch {
        continue; // dangling symlink
      }
    }

    if (isFile && entry.name === 'SKILL.md') {
      found.push(path);
      continue;
    }

    if (isDirectory && !SKIP_DIRS.has(entry.name) && !entry.name.startsWith('.')) {
      found.push(...(await findSkillFiles(path, depth + 1, seen)));
    }
  }

  return found;
}

/**
 * Roll results up into the counts the CLI and CI need.
 */
export function summarize(results) {
  let errors = 0;
  let warnings = 0;

  for (const result of results) {
    for (const finding of result.findings) {
      if (finding.severity === 'error') errors++;
      else warnings++;
    }
  }

  return {
    files: results.length,
    errors,
    warnings,
    clean: results.filter((result) => result.findings.length === 0).length,
  };
}
