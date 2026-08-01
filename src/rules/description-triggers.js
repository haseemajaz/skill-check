import { lineOfKey } from '../frontmatter.js';

/**
 * The most common reason a working skill never fires: its description explains
 * what the skill IS rather than WHEN to reach for it. The model matches on
 * trigger conditions, so a description without any is close to invisible.
 */
const TRIGGER_SIGNALS = [
  'when ',
  'whenever ',
  'if the user',
  'use this',
  'use when',
  'triggers on',
  'invoke',
  'asks',
  'wants',
  'requests',
  'mentions',
  'before ',
  'after ',
];

export default {
  id: 'description-triggers',
  severity: 'warning',
  docs: 'A description with no trigger condition rarely gets invoked, however good the skill body is.',

  check(skill, report) {
    const { description } = skill.data;
    if (description === undefined || description === null) return;

    const value = String(description).trim();
    if (value === '') return;

    const lowered = value.toLowerCase();
    const hasTrigger = TRIGGER_SIGNALS.some((signal) => lowered.includes(signal));

    if (!hasTrigger) {
      report('Description does not state when the skill should be used.', {
        line: lineOfKey(skill.raw, 'description'),
        hint: 'Start with "Use when..." or "When the user...". Name the words a user would actually say.',
      });
    }
  },
};
