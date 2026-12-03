import AgentToolError from '@wexample/symfony-loader/js/Class/AgentToolError';

// The form standing in an element — the panel a contract just opened —,
// filled and sent through the form's own contract (`fill`, then `submit`), as
// the agent would do it in two calls: what lets a contract take a task whole —
// create a thing with what it holds — the way the user asks it.
export async function agentFormFillIn(app: any, root: Element | null, values: Record<string, unknown>): Promise<Record<string, any>> {
  const form = app.services.agentTools.page().within(root).find((component: any) => {
    const actions = component.getAgentActions?.() ?? {};

    return actions.fill && actions.submit;
  });

  if (!form) {
    throw new AgentToolError('form_not_found');
  }

  const actions = form.getAgentActions();
  await actions.fill({ values });

  return actions.submit({});
}

// The panel opened last: where what a contract opened stands.
export function agentLastPanel(): Element | null {
  return Array.from(document.querySelectorAll('.panel')).pop() ?? null;
}
