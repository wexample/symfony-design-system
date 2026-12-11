import AgentToolError from '@wexample/symfony-loader/js/Class/AgentToolError';
import { agentMatchAny } from '@wexample/symfony-loader/js/Helper/AgentMatchHelper';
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

  const key = String(asked ?? '').trim();

  if (rows.some((row) => row.row === key)) {
    return key;
  }

  throw new AgentToolError('row_not_shown', { row: asked });
}
