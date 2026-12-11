import AgentToolError from '@wexample/symfony-loader/js/Class/AgentToolError';
import { agentMatch, agentNormalize } from '@wexample/symfony-loader/js/Helper/AgentMatchHelper';

// The one of a list an agent named — by its name, whatever the case, the
// accents and the punctuation around it, or by its id —, as a contract names
// what it lists: an unknown name answered with the names there are
// (`unknown_<kind>`) and those a slip off it (`near`) — never acted on
// without the agent naming one —, a name several share with their ids, to
// name one by (`<kind>_name_shared`).
export function agentNamed<T>(
  items: T[],
  wanted: unknown,
  kind: string,
  nameOf: (item: T) => string,
  idOf?: (item: T) => string
): T {
  const asked = String(wanted ?? '').trim();
  const byId = idOf ? items.find((item) => idOf(item) === asked) : undefined;

  if (byId) {
    return byId;
  }

  const named = items.filter((item) => agentNormalize(nameOf(item)) === agentNormalize(asked));

  if (named.length > 1) {
    throw new AgentToolError(`${kind}_name_shared`, { [kind]: asked, ...(idOf ? { ids: named.map(idOf) } : { count: named.length }) });
  }

  if (!named.length) {
    const near = items.map(nameOf).filter((name) => agentMatch(name, asked)?.near !== undefined);

    throw new AgentToolError(`unknown_${kind}`, { [kind]: asked, [`${kind}s`]: items.map(nameOf), ...(near.length ? { near } : {}) });
  }

  return named[0];
}
