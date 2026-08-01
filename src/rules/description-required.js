import { lineOfKey } from '../frontmatter.js';

export default {
  id: 'description-required',
  severity: 'error',
  docs: 'The description is the only thing the model sees when deciding whether to load the skill.',

  check(skill, report) {
    if (skill.raw === null) return;

    const { description } = skill.data;

    if (description === undefined || description === null || String(description).trim() === '') {
      report('Missing required frontmatter field: description', {
        line: lineOfKey(skill.raw, 'description'),
        hint: 'Describe WHEN to use this skill, not just what it does. That is what gets it invoked.',
      });
    }
  },
};
