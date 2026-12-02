// What an agent reads and does of a field of a form, written once for both
// of its drawings — the server's (js/Class/Field, select/select.ts) and the
// vue's (form-field.vue, select-input.vue) —: one contract (`.ai.yml`), one
// answer, whichever draws it.

export type AgentFieldFacts = {
  name: string;
  value: unknown;
  required: boolean;
  disabled: boolean;
  errors?: string[];
  // A password: what it holds is never told, only whether it holds something.
  secret?: boolean;
};

export type AgentFieldChoice = { value: string; label: string };

// How many of its choices a select tells at once: a list of models runs
// long, and the rest are found by naming one.
export const AGENT_FIELD_CHOICES_SHOWN = 40;

// What a field holds, as an agent may read it: its value — a secret's never,
// only whether it is filled.
export function agentFieldValue(value: unknown, secret: boolean = false): Record<string, any> {
  return secret ? { filled: value !== '' && value !== null && value !== undefined } : { value };
}

// What an agent reads of a field: its name, what it holds, whether it is
// wanted, what the form said of its last value.
export function agentFieldState(facts: AgentFieldFacts): Record<string, any> {
  const errors = (facts.errors ?? []).filter(Boolean);

  return {
    name: facts.name,
    ...agentFieldValue(facts.value, facts.secret),
    required: facts.required,
    disabled: facts.disabled,
    ...(errors.length ? { errors } : {}),
  };
}

// What a field holds once written — and, in a form, that nothing is saved
// until the form is sent.
export function agentFieldWritten(value: unknown, inForm: boolean, secret: boolean = false): Record<string, any> {
  return { ...agentFieldValue(value, secret), ...(inForm ? { saved: false } : {}) };
}

// A select's state: the field's, the label of its choice, its choices —
// `value (label)`, the value alone when it is its label —, the first ones
// when they are many, how many more.
export function agentFieldSelectState(facts: AgentFieldFacts, choices: AgentFieldChoice[]): Record<string, any> {
  const value = String(facts.value ?? '');
  const offered = choices.filter((choice) => choice.value !== '');
  const said = offered.map((choice) => (choice.label === choice.value ? choice.value : `${choice.value} (${choice.label})`));

  return {
    ...agentFieldState(facts),
    label: choices.find((choice) => choice.value === value)?.label ?? '',
    choices: said.slice(0, AGENT_FIELD_CHOICES_SHOWN),
    ...(said.length > AGENT_FIELD_CHOICES_SHOWN ? { moreChoices: said.length - AGENT_FIELD_CHOICES_SHOWN } : {}),
  };
}

// The choice named — its value or its label, whatever the case —, or an
// error naming some there are.
export function agentFieldChoiceFind(choices: AgentFieldChoice[], wanted: unknown): AgentFieldChoice {
  const needle = String(wanted ?? '').toLowerCase();
  const choice = choices.find((candidate) => candidate.value.toLowerCase() === needle || candidate.label.toLowerCase() === needle);

  if (!choice) {
    const named = choices.filter((candidate) => candidate.value !== '').slice(0, AGENT_FIELD_CHOICES_SHOWN).map((candidate) => candidate.label);

    throw new Error(`No choice "${wanted}": ${named.join(', ')}${choices.length > AGENT_FIELD_CHOICES_SHOWN ? '…' : ''}.`);
  }

  return choice;
}
