---
name: False positive
about: A rule fired on something legitimate
labels: ['bug', 'false-positive']
---

## Which rule

<!-- e.g. description-triggers -->

## The SKILL.md it fired on

```markdown
---
...
---
```

## Why this is legitimate

<!-- What made you write it this way on purpose? -->

## Output you got

```
```

---

False positives are treated as bugs here, not as debatable taste. A linter people
mute is worse than no linter, so this is a useful report to file.
