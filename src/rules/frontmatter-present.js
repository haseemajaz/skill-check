export default {
  id: 'frontmatter-present',
  severity: 'error',
  docs: 'A SKILL.md without YAML frontmatter is never loaded as a skill.',

  check(skill, report) {
    if (skill.raw === null) {
      report('No YAML frontmatter found.', {
        line: 1,
        hint: 'The file must open with a --- line, then name: and description:, then a closing --- line.',
      });
    }
  },
};
