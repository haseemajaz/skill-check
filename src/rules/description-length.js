import { lineOfKey } from '../frontmatter.js';

const MIN = 40;
const MAX = 1024;

export default {
  id: 'description-length',
  severity: 'warning',
  docs: 'Descriptions that are too short do not carry enough signal to trigger; too long and they crowd the context window.',

  check(skill, report) {
    const { description } = skill.data;
    if (description === undefined || description === null) return;

    const value = String(description).trim();
    if (value === '') return;

    const line = lineOfKey(skill.raw, 'description');

    if (value.length < MIN) {
      report(`Description is only ${value.length} characters (aim for ${MIN}+).`, {
        line,
        hint: 'Add the trigger conditions: what is the user doing or saying when this should fire?',
      });
      return;
    }

    if (value.length > MAX) {
      report(`Description is ${value.length} characters (keep under ${MAX}).`, {
        line,
        hint: 'Every skill description sits in context permanently. Move detail into the body.',
      });
    }
  },
};
