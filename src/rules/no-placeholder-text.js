const PLACEHOLDERS = [
  { pattern: /\bTODO\b/, label: 'TODO' },
  { pattern: /\bFIXME\b/, label: 'FIXME' },
  { pattern: /\bXXX\b/, label: 'XXX' },
  { pattern: /lorem ipsum/i, label: 'lorem ipsum' },
  { pattern: /\byour skill here\b/i, label: 'template placeholder' },
  { pattern: /<[A-Z_]{3,}>/, label: 'unfilled <PLACEHOLDER>' },
];

export default {
  id: 'no-placeholder-text',
  severity: 'warning',
  docs: 'Placeholder text means the skill was submitted before it was finished.',

  check(skill, report) {
    const lines = skill.source.split(/\r?\n/);
    let inFence = false;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];

      // A TODO inside a fenced example is usually deliberate, so only scan prose.
      if (/^\s*(```|~~~)/.test(line)) {
        inFence = !inFence;
        continue;
      }
      if (inFence) continue;

      for (const { pattern, label } of PLACEHOLDERS) {
        if (pattern.test(line)) {
          report(`Placeholder text found: ${label}`, {
            line: i + 1,
            hint: 'Replace it, or remove the line before submitting.',
          });
        }
      }
    }
  },
};
