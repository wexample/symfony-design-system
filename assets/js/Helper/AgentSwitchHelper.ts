import AgentToolError from '@wexample/symfony-loader/js/Class/AgentToolError';

// What an agent reads and does of a switch (switch.ai.yml), for both twins.
// A switch saying what it stands for when on and when off (`on_value`,
// `off_value` — `light`, `dark`) is read and set by those words (`state`):
// on or off means nothing of itself, and a label read the other way round
// turns it around. One saying nothing is read and set as on or off
// (`checked`).
export type AgentSwitchValues = { on: string | null; off: string | null };

function named(values: AgentSwitchValues): values is { on: string; off: string } {
  return Boolean(values.on && values.off);
}

// What it holds at a glance, in the page's frame (`overview`): its words,
// when it has them — what `set` takes.
export function agentSwitchOverview(values: AgentSwitchValues): Record<string, unknown> | undefined {
  return named(values) ? { states: [values.on, values.off] } : undefined;
}

// What it is: on or off, and the word it stands for when it says one.
export function agentSwitchState(checked: boolean, values: AgentSwitchValues): Record<string, unknown> {
  return named(values)
    ? { checked, state: checked ? values.on : values.off, states: [values.on, values.off] }
    : { checked };
}

// Whether to turn it on, from what was asked: its word (`state`), or on or
// off (`checked`, `"true"` read as on).
export function agentSwitchWanted(asked: { checked?: unknown; state?: unknown }, values: AgentSwitchValues): boolean {
  if (asked.state !== undefined && asked.state !== null && asked.state !== '') {
    const state = String(asked.state).trim().toLowerCase();

    if (named(values) && state === values.on.toLowerCase()) {
      return true;
    }

    if (named(values) && state === values.off.toLowerCase()) {
      return false;
    }

    throw new AgentToolError('unknown_state', { state: asked.state, ...(named(values) ? { states: [values.on, values.off] } : {}) });
  }

  if (asked.checked === undefined || asked.checked === null) {
    throw new AgentToolError('argument_missing', { action: 'set', missing: [named(values) ? 'state' : 'checked'] });
  }

  return typeof asked.checked === 'string' ? asked.checked.trim().toLowerCase() === 'true' : asked.checked === true;
}
