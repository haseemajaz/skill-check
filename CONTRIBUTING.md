# Contributing

Adding a rule is the most useful thing you can do here, and it's designed to take about 20 minutes.

**One rule is one file.** Your PR touches a new file plus two lines in existing ones, so it will not conflict with anyone else's in-flight work.

## Setup

```bash
git clone https://github.com/raginii4guptaa/skill-check
cd skill-check
node --test        # no install step; there are no dependencies
```

Node 18+. That's the whole toolchain.

## Adding a rule

**1. Create `src/rules/your-rule.js`:**

```js
export default {
  id: 'your-rule',          // must match the filename
  severity: 'warning',      // 'error' if the skill is broken, 'warning' if it's suboptimal
  docs: 'One line: why this rule exists.',

  check(skill, report) {
    if (somethingIsWrong) {
      report('What is wrong, stated plainly.', {
        line: 3,
        hint: 'How to fix it.',
      });
    }
  },
};
```

**2. Register it in `src/rules/index.js`** — an import, and an entry in the `rules` array.

**3. Add tests to `test/rules.test.js`** — one that triggers the rule, one that doesn't:

```js
test('flags the bad thing', () => {
  assert.ok(has(lint('name: my-skill\ndescription: ...'), 'your-rule'));
});

test('accepts the good thing', () => {
  assert.ok(!has(lint(GOOD), 'your-rule'));
});
```

**4. Run `node --test` and open the PR.**

### What `check` receives

`skill` is:

| Field | What it is |
|---|---|
| `path` | Full path to the `SKILL.md` |
| `dir` | Its directory |
| `slug` | Directory name — what `name` should equal |
| `source` | Full file contents |
| `raw` | Raw frontmatter text, or `null` if there is none |
| `data` | Parsed frontmatter object |
| `body` | Everything after the closing `---` |
| `endLine` | Line number of the closing `---` |

`report(message, { line, hint })` records a finding. Call it zero or more times.

Use `lineOfKey(skill.raw, 'name')` from `../frontmatter.js` to point at a frontmatter key.

## Rule guidelines

1. **Bail early if the data isn't there.** If `name` is missing, `name-required` already reported it — your rule should return, not report a second time about the same thing.
2. **`error` means the skill is broken.** `warning` means it works but will underperform. When unsure, use `warning`.
3. **Every finding needs an actionable hint.** "Description is bad" is not useful. "Start with 'Use when...'" is.
4. **No false positives.** A linter people mute is worse than no linter. If a rule can't distinguish a real problem from a deliberate choice, it doesn't belong — or it belongs as a `warning` with a narrow trigger.
5. **No dependencies.** This tool installs instantly and has no supply chain. Keep it that way.

## Other contributions

- **Bug reports** — especially frontmatter this parser can't handle. Paste the block that fails.
- **False positives** — if a rule fires on something legitimate, that's a bug. Tell us what it fired on.
- **Docs** — if something here was confusing, fix it.

## Before you open a PR

- [ ] `node --test` passes
- [ ] New rule has a passing and a failing test
- [ ] Rule `id` matches its filename
- [ ] Registered in `src/rules/index.js`
- [ ] Added to the rules table in `README.md`

Response time on PRs is usually under 48 hours. If it's been longer, comment on the PR — that's not you being annoying, that's a dropped ball on our end.
