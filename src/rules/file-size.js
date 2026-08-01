const WARN_BYTES = 32 * 1024;

export default {
  id: 'file-size',
  severity: 'warning',
  docs: 'A large SKILL.md is loaded in full when invoked, so size is a direct context cost.',

  check(skill, report) {
    const bytes = Buffer.byteLength(skill.source, 'utf8');

    if (bytes > WARN_BYTES) {
      report(`SKILL.md is ${(bytes / 1024).toFixed(1)} KB (soft limit ${WARN_BYTES / 1024} KB).`, {
        line: 1,
        hint: 'Move reference material into separate files and link to them from the body.',
      });
    }
  },
};
