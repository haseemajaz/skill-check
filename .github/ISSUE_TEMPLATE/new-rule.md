---
name: Propose a rule
about: Suggest a new check for skill-check
labels: ['rule', 'good first issue']
---

## What the rule catches

<!-- One sentence. What is wrong with the SKILL.md? -->

## Why it matters

<!-- What actually breaks, or underperforms, when this goes unnoticed? -->

## Example that should fail

```yaml
---
name: example
description: ...
---
```

## Example that should pass

```yaml
---
name: example
description: ...
---
```

## Severity

- [ ] `error` — the skill is broken
- [ ] `warning` — the skill works but will underperform

## False positive risk

<!-- Is there a legitimate reason someone would write the failing example on purpose? -->
