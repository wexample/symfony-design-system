import AgentToolError from '@wexample/symfony-loader/js/Class/AgentToolError';
import { agentMatchAny } from '@wexample/symfony-loader/js/Helper/AgentMatchHelper';
import { agentPartText } from '@wexample/symfony-loader/js/Helper/AgentPartHelper';
import type { AgentTableRow } from './AgentTableRowsHelper';

// A row an agent acts on (`row`, data-table.ai.yml), found the same way by
// both twins among the rows shown, as `rows` gives them. Designated, or
// searched — never guessed:
// - a string is the row's key, nothing else;
// - `{ search, strict }` looks for words in every cell of the row, as
//   `find_text` reads them (exact first, a slip or two off unless `strict`):
//   acted on only when one row holds them as written. Several holding them,
//   or one only a slip off, is said, with the rows, and nothing is done.
export type AgentTableRowAsked = string | { search?: unknown; strict?: unknown };

// The row's own words to search: its cells, not its key nor its actions.
const NOT_CELLS = ['row', 'actions'];

// The rows said back when the search is not settled: enough to choose from.
const SAID_MAX = 10;

function cellsOf(row: AgentTableRow): string[] {
  return Object.entries(row)
    .filter(([name]) => !NOT_CELLS.includes(name))
    .map(([, text]) => String(text ?? ''));
}

function said(rows: AgentTableRow[]): Record<string, unknown>[] {
  return rows.slice(0, SAID_MAX).map(({ actions, ...row }) => row);
}

// A row as a part of its table (getAgentPartAction): `row:<key>`, acted on
// by the id find_text gives it — `table/row:<key>`.
const KIND = 'row';
const PART = `${KIND}:`;

// The rows as find_text reads them: each a part of the table, acted on by its
// own id, its actions named as `act` takes them (AgentPartHelper).
export function agentTableRowText(rows: AgentTableRow[]): Record<string, unknown>[] {
  return rows.map(({ row, actions, ...cells }) => agentPartText(KIND, row, cells, Array.isArray(actions) ? actions : []));
}

// The table's own actions taking a row: asked of a row by its id, run on it.
const ROW_TAKING = ['point_row', 'point_cell', 'row_actions', 'run_row_action'];

// An action asked of a row by its id: one of the table's taking a row, on
// that row; any other, the row's own action of that name (run_row_action).
export function agentTableRowPartAction(part: string, action: string): { action: string; arguments: Record<string, unknown> } | null {
  if (!part.startsWith(PART)) {
    return null;
  }

  const row = part.slice(PART.length);

  return ROW_TAKING.includes(action) ? { action, arguments: { row } } : { action: 'run_row_action', arguments: { row, action } };
}

// The key a row's part names, null for another part.
export function agentTableRowPartKey(part: string): string | null {
  return part.startsWith(PART) ? part.slice(PART.length) : null;
}

// The key of the row asked for, among those shown.
export function agentTableRowFind(rows: AgentTableRow[], asked: unknown): string {
  if (asked && typeof asked === 'object' && !Array.isArray(asked)) {
    const { search, strict } = asked as { search?: unknown; strict?: unknown };
    const queries = (Array.isArray(search) ? search : [search]).filter((query) => String(query ?? '').trim() !== '');

    if (!queries.length) {
      throw new AgentToolError('row_search_empty', {});
    }

    const exact: AgentTableRow[] = [];
    const near: { row: AgentTableRow; near: string }[] = [];

    for (const row of rows) {
      let slip: string | undefined;

      for (const cell of cellsOf(row)) {
        const match = agentMatchAny(cell, queries, strict === true);

        if (match && match.near === undefined) {
          slip = undefined;
          exact.push(row);
          break;
        }

        slip ??= match?.near;
      }

      if (slip !== undefined && !exact.includes(row)) {
        near.push({ row, near: slip });
      }
    }

    if (exact.length === 1) {
      return exact[0].row;
    }

    if (exact.length > 1) {
      throw new AgentToolError('row_search_shared', { search: queries, count: exact.length, rows: said(exact) });
    }

    if (near.length) {
      throw new AgentToolError('row_search_near', {
        search: queries,
        rows: near.slice(0, SAID_MAX).map(({ row, near: words }) => ({ ...said([row])[0], near: words })),
      });
    }

    throw new AgentToolError('row_not_found', { search: queries });
  }

  // The key, or the row's id as find_text gives it (`table/row:<key>`).
  const given = String(asked ?? '').trim();
  const at = given.indexOf(`/${PART}`);
  const key = at >= 0 ? given.slice(at + PART.length + 1) : given;

  if (rows.some((row) => row.row === key)) {
    return key;
  }

  throw new AgentToolError('row_not_shown', { row: asked });
}
