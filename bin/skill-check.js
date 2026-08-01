#!/usr/bin/env node

import { relative } from 'node:path';
import { validatePath, summarize } from '../src/index.js';
import { rules } from '../src/rules/index.js';

const HELP = `
skill-check - lint Claude Code SKILL.md files

Usage:
  skill-check [path]              Validate a file, skill dir, or dir of skills
  skill-check --list-rules        Show every rule and what it checks
  skill-check --disable <ids>     Comma-separated rule ids to skip
  skill-check --quiet             Only report errors, not warnings
  skill-check --json              Machine-readable output
  skill-check --help

Exit codes:
  0  no errors
  1  at least one error
  2  bad usage

Defaults to the current directory.
`.trim();

const COLOR = process.stdout.isTTY && !process.env.NO_COLOR;
const paint = (code, text) => (COLOR ? `[${code}m${text}[0m` : text);
const red = (t) => paint('31', t);
const yellow = (t) => paint('33', t);
const green = (t) => paint('32', t);
const dim = (t) => paint('2', t);
const bold = (t) => paint('1', t);

main().catch((error) => {
  console.error(red(`skill-check: ${error.message}`));
  process.exit(2);
});

async function main() {
  const argv = process.argv.slice(2);
  const options = { disable: [], quiet: false, json: false };
  const paths = [];

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];

    if (arg === '--help' || arg === '-h') {
      console.log(HELP);
      return;
    }

    if (arg === '--list-rules') {
      listRules();
      return;
    }

    if (arg === '--quiet' || arg === '-q') {
      options.quiet = true;
      continue;
    }

    if (arg === '--json') {
      options.json = true;
      continue;
    }

    if (arg === '--disable') {
      const value = argv[++i];
      if (!value) fail('--disable needs a comma-separated list of rule ids');
      options.disable = value.split(',').map((id) => id.trim()).filter(Boolean);
      continue;
    }

    if (arg.startsWith('-')) fail(`Unknown flag: ${arg}`);
    paths.push(arg);
  }

  if (paths.length === 0) paths.push('.');

  let results = [];
  for (const path of paths) {
    try {
      results.push(...(await validatePath(path, { disable: options.disable })));
    } catch (error) {
      if (error.code === 'ENOENT') fail(`No such file or directory: ${path}`);
      throw error;
    }
  }

  if (options.quiet) {
    results = results.map((result) => ({
      ...result,
      findings: result.findings.filter((finding) => finding.severity === 'error'),
    }));
  }

  if (options.json) {
    console.log(JSON.stringify({ results, summary: summarize(results) }, null, 2));
  } else {
    printHuman(results);
  }

  process.exit(summarize(results).errors > 0 ? 1 : 0);
}

function printHuman(results) {
  const cwd = process.cwd();

  if (results.length === 0) {
    console.log(yellow('No SKILL.md files found.'));
    return;
  }

  for (const result of results) {
    if (result.findings.length === 0) continue;

    console.log(`\n${bold(relative(cwd, result.path) || result.path)}`);

    for (const finding of result.findings) {
      const tag = finding.severity === 'error' ? red('error') : yellow('warn ');
      console.log(`  ${dim(String(finding.line).padStart(4))}  ${tag}  ${finding.message}  ${dim(finding.rule)}`);
      if (finding.hint) console.log(`        ${dim('-> ' + finding.hint)}`);
    }
  }

  const { files, errors, warnings, clean } = summarize(results);
  const parts = [
    `${files} file${files === 1 ? '' : 's'}`,
    errors > 0 ? red(`${errors} error${errors === 1 ? '' : 's'}`) : green('0 errors'),
    warnings > 0 ? yellow(`${warnings} warning${warnings === 1 ? '' : 's'}`) : `0 warnings`,
  ];

  console.log(`\n${parts.join('  ')}`);
  if (errors === 0 && warnings === 0) {
    console.log(green(clean === 1 ? 'The skill passed.' : `All ${clean} skills passed.`));
  }
}

function listRules() {
  const width = Math.max(...rules.map((rule) => rule.id.length));

  for (const rule of rules) {
    const tag = rule.severity === 'error' ? red('error') : yellow('warn ');
    console.log(`${tag}  ${bold(rule.id.padEnd(width))}  ${dim(rule.docs)}`);
  }
}

function fail(message) {
  console.error(red(`skill-check: ${message}`));
  console.error(`\n${HELP}`);
  process.exit(2);
}
