/**
 * Minimal YAML frontmatter parser.
 *
 * Deliberately not a full YAML implementation. SKILL.md frontmatter is a small,
 * predictable shape: scalars, nested maps, and inline or block lists. Keeping
 * this dependency-free means `skill-check` installs instantly and has no supply
 * chain, which matters for a tool people run against untrusted repos.
 *
 * If you hit frontmatter this cannot parse, that is a bug worth reporting --
 * open an issue with the failing block rather than reaching for a YAML library.
 */

const FRONTMATTER_RE = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n([\s\S]*))?$/;

/**
 * Split a SKILL.md into frontmatter and body.
 * @param {string} source
 * @returns {{ raw: string|null, data: object, body: string, endLine: number }}
 */
export function parseFrontmatter(source) {
  const normalized = source.replace(/^﻿/, '');
  const match = normalized.match(FRONTMATTER_RE);

  if (!match) {
    return { raw: null, data: {}, body: normalized, endLine: 0 };
  }

  const raw = match[1];
  const body = match[2] ?? '';
  // +2 for the opening and closing --- lines.
  const endLine = raw.split('\n').length + 2;

  return { raw, data: parseBlock(raw), body, endLine };
}

/**
 * Parse an indentation-structured YAML block into a plain object.
 *
 * Blank lines are kept: they are significant inside block scalars, where they
 * mark a paragraph break. Comment lines are dropped.
 *
 * @param {string} text
 * @returns {object}
 */
function parseBlock(text) {
  const lines = text.split(/\r?\n/).filter((line) => !/^\s*#/.test(line));

  const [result] = consumeMap(lines, 0, 0);
  return result;
}

/**
 * Consume lines at a given indent level into a map.
 * Returns the map and the index of the first unconsumed line.
 */
function consumeMap(lines, start, indent) {
  const map = {};
  let i = start;

  while (i < lines.length) {
    const line = lines[i];

    if (line.trim() === '') {
      i++;
      continue;
    }

    const currentIndent = line.match(/^\s*/)[0].length;

    if (currentIndent < indent) break;
    if (currentIndent > indent) {
      // Shouldn't happen at a well-formed boundary; skip rather than throw so
      // one malformed key doesn't discard the whole file.
      i++;
      continue;
    }

    const trimmed = line.trim();

    // List item at map level means this block was actually a list.
    if (trimmed.startsWith('- ')) break;

    const colonAt = findKeySeparator(trimmed);
    if (colonAt === -1) {
      i++;
      continue;
    }

    const key = trimmed.slice(0, colonAt).trim();
    const rest = trimmed.slice(colonAt + 1).trim();

    // Block scalar: `key: >` or `key: |`, with optional chomping indicator.
    const blockMatch = rest.match(/^([|>])([+-]?)\d*$/);
    if (blockMatch) {
      const [value, consumed] = consumeBlockScalar(lines, i + 1, indent, blockMatch[1], blockMatch[2]);
      map[key] = value;
      i = consumed;
      continue;
    }

    if (rest !== '') {
      map[key] = parseScalar(rest);
      i++;
      continue;
    }

    // Empty value: look ahead past blanks for a nested block or list.
    let peek = i + 1;
    while (peek < lines.length && lines[peek].trim() === '') peek++;

    const nextIndent = peek < lines.length ? lines[peek].match(/^\s*/)[0].length : -1;

    if (nextIndent > indent) {
      if (lines[peek].trim().startsWith('- ')) {
        const [list, consumed] = consumeList(lines, peek, nextIndent);
        map[key] = list;
        i = consumed;
      } else {
        const [nested, consumed] = consumeMap(lines, peek, nextIndent);
        map[key] = nested;
        i = consumed;
      }
    } else {
      map[key] = null;
      i++;
    }
  }

  return [map, i];
}

/**
 * Consume `- item` lines at a given indent into an array.
 */
function consumeList(lines, start, indent) {
  const list = [];
  let i = start;

  while (i < lines.length) {
    const line = lines[i];

    if (line.trim() === '') {
      i++;
      continue;
    }

    const currentIndent = line.match(/^\s*/)[0].length;
    const trimmed = line.trim();

    if (currentIndent !== indent || !trimmed.startsWith('- ')) break;

    list.push(parseScalar(trimmed.slice(2).trim()));
    i++;
  }

  return [list, i];
}

/**
 * Consume a YAML block scalar body.
 *
 * `style` is '>' (folded: newlines become spaces, blank line becomes a newline)
 * or '|' (literal: newlines preserved). `chomp` is '-' (strip trailing
 * newlines), '+' (keep them), or '' (clip to a single trailing newline).
 *
 * These are common in SKILL.md frontmatter because descriptions are long enough
 * to want wrapping, so treating `description: >` as the literal string ">" makes
 * every such skill look broken.
 */
function consumeBlockScalar(lines, start, parentIndent, style, chomp) {
  let i = start;

  // The block's indentation is set by its first non-blank line.
  let blockIndent = null;
  const collected = [];

  while (i < lines.length) {
    const line = lines[i];

    if (line.trim() === '') {
      collected.push('');
      i++;
      continue;
    }

    const currentIndent = line.match(/^\s*/)[0].length;
    if (currentIndent <= parentIndent) break;

    if (blockIndent === null) blockIndent = currentIndent;

    collected.push(line.slice(blockIndent));
    i++;
  }

  // Drop trailing blank lines that belong to the document, not the scalar.
  while (collected.length > 0 && collected[collected.length - 1] === '') collected.pop();

  let value;
  if (style === '|') {
    value = collected.join('\n');
  } else {
    // Folded: consecutive non-blank lines join with a space. A run of N blank
    // lines becomes N newlines, so a single blank is one paragraph break -- not
    // two, which is what a naive join produces.
    const parts = [];
    let blanks = 0;

    for (const line of collected) {
      if (line === '') {
        blanks++;
        continue;
      }

      if (parts.length === 0) {
        parts.push(line);
      } else if (blanks > 0) {
        for (let n = 1; n < blanks; n++) parts.push('');
        parts.push(line);
      } else {
        parts[parts.length - 1] += ` ${line}`;
      }

      blanks = 0;
    }

    value = parts.join('\n').trim();
  }

  if (chomp === '+') value += '\n';

  return [value, i];
}

/**
 * Find the colon that separates key from value, ignoring colons inside quotes.
 */
function findKeySeparator(text) {
  let quote = null;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];

    if (quote) {
      if (char === quote) quote = null;
      continue;
    }

    if (char === '"' || char === "'") {
      quote = char;
      continue;
    }

    if (char === ':' && (i + 1 === text.length || /\s/.test(text[i + 1]))) {
      return i;
    }
  }

  return -1;
}

/**
 * Coerce a scalar string into its typed value.
 */
function parseScalar(value) {
  // Inline list: [a, b, c]
  if (value.startsWith('[') && value.endsWith(']')) {
    const inner = value.slice(1, -1).trim();
    if (inner === '') return [];
    return splitInline(inner).map((item) => parseScalar(item.trim()));
  }

  if (
    (value.startsWith('"') && value.endsWith('"') && value.length > 1) ||
    (value.startsWith("'") && value.endsWith("'") && value.length > 1)
  ) {
    return value.slice(1, -1);
  }

  if (value === 'true') return true;
  if (value === 'false') return false;
  if (value === 'null' || value === '~') return null;
  if (/^-?\d+$/.test(value)) return Number(value);
  if (/^-?\d*\.\d+$/.test(value)) return Number(value);

  return value;
}

/**
 * Split an inline list body on commas that are not inside quotes or brackets.
 */
function splitInline(text) {
  const parts = [];
  let depth = 0;
  let quote = null;
  let current = '';

  for (const char of text) {
    if (quote) {
      current += char;
      if (char === quote) quote = null;
      continue;
    }

    if (char === '"' || char === "'") {
      quote = char;
      current += char;
      continue;
    }

    if (char === '[') depth++;
    if (char === ']') depth--;

    if (char === ',' && depth === 0) {
      parts.push(current);
      current = '';
      continue;
    }

    current += char;
  }

  if (current.trim() !== '') parts.push(current);
  return parts;
}

/**
 * Locate the 1-indexed line of a top-level frontmatter key, for error reporting.
 * @returns {number} line number, or 1 if not found
 */
export function lineOfKey(raw, key) {
  if (!raw) return 1;
  const lines = raw.split(/\r?\n/);

  for (let i = 0; i < lines.length; i++) {
    if (new RegExp(`^\\s*${key}\\s*:`).test(lines[i])) {
      return i + 2; // +1 for 0-index, +1 for the opening --- line
    }
  }

  return 1;
}
