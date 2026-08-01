---
name: commit-helper
description: >
  Use when the user asks to write a commit message, says "commit this", or wants
  help describing a set of staged changes. Reads the staged diff and produces a
  conventional-commit subject plus a body explaining why the change was made.
allowed-tools: [Bash, Read, Grep]
---

# commit-helper

Write the commit message from what the diff actually does, not from what the user said they were doing.

## Steps

1. Run `git diff --staged` to see the change. If nothing is staged, say so and stop.
2. Identify the single primary change. If there are several unrelated changes, say so and suggest splitting the commit.
3. Write the subject line: `type(scope): summary`, imperative mood, under 72 characters.
4. Write the body only when the change needs a why. Skip it for obvious changes.

## Types

`feat` `fix` `refactor` `docs` `test` `perf` `build` `chore`

## Rules

- The subject describes the effect, not the mechanism. "fix crash on empty input" beats "add null check".
- Never claim a change was tested unless the diff includes tests.
- Do not commit. Print the message and let the user run it.
