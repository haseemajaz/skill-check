import { lineOfKey } from '../frontmatter.js';

export default {
  id: 'name-matches-directory',
  severity: 'error',
  docs: 'The name field must match the containing directory, or the skill resolves inconsistently.',

  check(skill, report) {
    const { name } = skill.data;
    if (name === undefined || name === null) return;
    if (!skill.slug) return;

    const value = String(name).trim();

    if (value !== skill.slug) {
      report(`Name "${value}" does not match its directory "${skill.slug}".`, {
        line: lineOfKey(skill.raw, 'name'),
        hint: `Either rename the directory to ${value}/ or set name: ${skill.slug}`,
      });
    }
  },
};
