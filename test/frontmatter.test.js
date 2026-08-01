import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseFrontmatter } from '../src/frontmatter.js';

test('parses simple scalars', () => {
  const { data } = parseFrontmatter('---\nname: my-skill\ndescription: Does a thing\n---\nBody');
  assert.equal(data.name, 'my-skill');
  assert.equal(data.description, 'Does a thing');
});

test('separates body from frontmatter', () => {
  const { body } = parseFrontmatter('---\nname: x\n---\nHello\nWorld');
  assert.equal(body, 'Hello\nWorld');
});

test('returns null raw when there is no frontmatter', () => {
  const { raw, body } = parseFrontmatter('Just a markdown file');
  assert.equal(raw, null);
  assert.equal(body, 'Just a markdown file');
});

test('handles CRLF line endings', () => {
  const { data } = parseFrontmatter('---\r\nname: my-skill\r\ndescription: Thing\r\n---\r\nBody');
  assert.equal(data.name, 'my-skill');
  assert.equal(data.description, 'Thing');
});

test('strips a UTF-8 BOM', () => {
  const { data } = parseFrontmatter('﻿---\nname: my-skill\n---\nBody');
  assert.equal(data.name, 'my-skill');
});

// Regression: `description: >` used to parse as the literal string ">", making
// every skill with a wrapped description look empty.
test('parses a folded block scalar', () => {
  const source = ['---', 'description: >', '  first line', '  second line', '---', 'Body'].join('\n');
  const { data } = parseFrontmatter(source);
  assert.equal(data.description, 'first line second line');
});

test('parses a literal block scalar preserving newlines', () => {
  const source = ['---', 'description: |', '  line one', '  line two', '---', 'Body'].join('\n');
  const { data } = parseFrontmatter(source);
  assert.equal(data.description, 'line one\nline two');
});

test('treats a blank line in a folded scalar as a paragraph break', () => {
  const source = ['---', 'description: >', '  para one', '', '  para two', '---', ''].join('\n');
  const { data } = parseFrontmatter(source);
  assert.equal(data.description, 'para one\npara two');
});

test('parses quoted values containing colons', () => {
  const { data } = parseFrontmatter('---\ndescription: "Use when: the user asks"\n---\n');
  assert.equal(data.description, 'Use when: the user asks');
});

test('parses inline lists', () => {
  const { data } = parseFrontmatter('---\nallowed-tools: [Read, Write, Bash]\n---\n');
  assert.deepEqual(data['allowed-tools'], ['Read', 'Write', 'Bash']);
});

test('parses block lists', () => {
  const source = ['---', 'tools:', '  - Read', '  - Write', '---', ''].join('\n');
  const { data } = parseFrontmatter(source);
  assert.deepEqual(data.tools, ['Read', 'Write']);
});

test('parses nested maps', () => {
  const source = ['---', 'metadata:', '  category: seo', '  version: 2', '---', ''].join('\n');
  const { data } = parseFrontmatter(source);
  assert.deepEqual(data.metadata, { category: 'seo', version: 2 });
});

test('coerces booleans and numbers', () => {
  const { data } = parseFrontmatter('---\nenabled: true\ncount: 42\nratio: 1.5\n---\n');
  assert.equal(data.enabled, true);
  assert.equal(data.count, 42);
  assert.equal(data.ratio, 1.5);
});
