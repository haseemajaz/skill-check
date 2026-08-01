export default {
  id: 'body-not-empty',
  severity: 'error',
  docs: 'Frontmatter alone is not a skill. The body is the instructions the model actually follows.',

  check(skill, report) {
    const body = skill.body.trim();

    if (body === '') {
      report('Skill body is empty.', {
        line: skill.endLine + 1,
        hint: 'Write the instructions below the closing --- line.',
      });
      return;
    }

    const words = body.split(/\s+/).filter(Boolean).length;

    if (words < 30) {
      report(`Skill body is only ${words} words.`, {
        line: skill.endLine + 1,
        hint: 'Too thin to change behaviour. Add the concrete steps, rules, or examples.',
      });
    }
  },
};
