import { lineOfKey } from '../frontmatter.js';

export default {
  id: 'name-required',
  severity: 'error',
  docs: 'The name field is how the skill is invoked. Without it the skill is unusable.',

  check(skill, report) {
    if (skill.raw === null) return; // frontmatter-present already reported this

    const { name } = skill.data;

    if (name === undefined || name === null || String(name).trim() === '') {
      report('Missing required frontmatter field: name', {
        line: lineOfKey(skill.raw, 'name'),
        hint: `Add: name: ${skill.slug}`,
      });
    }
  },
};
