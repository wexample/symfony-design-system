import AgentToolError from '@wexample/symfony-loader/js/Class/AgentToolError';
import { agentMatchAny, agentNormalize } from '@wexample/symfony-loader/js/Helper/AgentMatchHelper';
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

// An action asked of a row by its id: the row's own action of that name,
// pressed through the table (run_row_action).
export function agentTableRowPartAction(part: string, action: string): { action: string; arguments: Record<string, unknown> } | null {
  return part.startsWith(PART) ? { action: 'run_row_action', arguments: { row: part.slice(PART.length), action } } : null;
}

// The key a row's part names, null for another part.
export function agentTableRowPartKey(part: string): string | null {
  return part.startsWith(PART) ? part.slice(PART.length) : null;
}

// A column as a part of its table, shown by its header: `column:<its key or
// label>` — never acted on, its actions being the table's.
const COLUMN_PART = 'column:';

// The column a column's part names, null for another part.
export function agentTableColumnPartName(part: string): string | null {
  return part.startsWith(COLUMN_PART) ? part.slice(COLUMN_PART.length) : null;
}

// What a link a cell holds is named, as the row's actions are: by what it
// does, never by the data it shows — « Open » when it is the row's one
// way in, « Open <its column> » beside others (`open_project`).
export function agentTableCellLinkNames(columns: string[], taken: string[]): string[] {
  const open = columns.length === 1 && !taken.some((name) => agentNormalize(name) === 'open');

  return columns.map((column) => (open ? 'Open' : `Open ${column}`));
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
