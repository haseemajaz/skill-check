import { lineOfKey } from '../frontmatter.js';

const KEBAB = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const MAX_LENGTH = 64;

export default {
  id: 'name-format',
  severity: 'error',
  docs: 'Skill names must be lowercase kebab-case so they are unambiguous to type and to match.',

  check(skill, report) {
    const { name } = skill.data;
    if (name === undefined || name === null || String(name).trim() === '') return;

    const value = String(name).trim();
    const line = lineOfKey(skill.raw, 'name');

    if (!KEBAB.test(value)) {
      report(`Name "${value}" is not lowercase kebab-case.`, {
        line,
        hint: `Use: ${toKebab(value)}`,
      });
      return;
    }

    if (value.length > MAX_LENGTH) {
      report(`Name is ${value.length} characters; keep it under ${MAX_LENGTH}.`, {
        line,
        hint: 'Long names are hard to invoke. Trim to the essential noun.',
      });
    }
  },
};

function toKebab(value) {
  return value
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/[\s_]+/g, '-')
    .replace(/[^a-zA-Z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase();
}
