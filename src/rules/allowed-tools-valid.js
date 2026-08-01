import { lineOfKey } from '../frontmatter.js';

/**
 * Known Claude Code tool names. A typo here silently strips the tool at runtime
 * rather than erroring, so the skill fails in a way that is hard to diagnose.
 */
const KNOWN_TOOLS = new Set([
  'Agent',
  'Bash',
  'Edit',
  'Glob',
  'Grep',
  'NotebookEdit',
  'Read',
  'Skill',
  'SlashCommand',
  'Task',
  'TaskCreate',
  'TaskUpdate',
  'TodoWrite',
  'WebFetch',
  'WebSearch',
  'Write',
]);

export default {
  id: 'allowed-tools-valid',
  severity: 'warning',
  docs: 'A misspelled tool in allowed-tools is dropped silently, so the skill breaks with no error.',

  check(skill, report) {
    const raw = skill.data['allowed-tools'] ?? skill.data.allowedTools;
    if (raw === undefined || raw === null) return;

    const tools = Array.isArray(raw)
      ? raw
      : String(raw)
          .split(',')
          .map((tool) => tool.trim())
          .filter(Boolean);

    const line = lineOfKey(skill.raw, 'allowed-tools');

    for (const tool of tools) {
      const name = String(tool).trim();
      if (name === '' || name === '*') continue;

      // MCP tools are namespaced and cannot be validated against a static list.
      if (name.startsWith('mcp__')) continue;

      // Bash(...) and similar scoped forms: validate the base tool only.
      const base = name.replace(/\(.*\)$/, '').trim();

      if (!KNOWN_TOOLS.has(base)) {
        report(`Unknown tool in allowed-tools: "${name}"`, {
          line,
          hint: `Tool names are case-sensitive. Did you mean one of: ${closest(base)}?`,
        });
      }
    }
  },
};

function closest(name) {
  const lowered = name.toLowerCase();
  const matches = [...KNOWN_TOOLS].filter(
    (tool) => tool.toLowerCase().startsWith(lowered.slice(0, 3)) || tool.toLowerCase() === lowered,
  );

  return (matches.length > 0 ? matches : ['Read', 'Write', 'Bash']).slice(0, 3).join(', ');
}
