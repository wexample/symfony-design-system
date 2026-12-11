// What a table answers an agent reading its rows (`rows`, data-table.ai.yml),
// written once for both twins: the rows asked for — those whose cell in a
// column holds some words (`where`) —, how many they are, and, when the
// table shows only some of its rows (a page), how many it shows of how many
// (`partial`): what is said of these rows is said of those shown.
export type AgentTableRow = { row: string; [column: string]: string };

// A bound given — a number, or one written as text —, null when none is.
function agentTableBound(bound: unknown): number | null {
  return bound === undefined || bound === null || bound === '' ? null : agentTableNumber(String(bound));
}

// The number a cell shows, as the reader reads it — « 1,985,318 », « 2.61 USD »,
// « 42 % » —; null when it shows none.
export function agentTableNumber(text: string): number | null {
  const found = text.replace(/[\s\u00a0\u202f]/g, '').match(/-?\d[\d,]*(\.\d+)?/);

  return found ? Number(found[0].replace(/,/g, '')) : null;
}

export type AgentTableRows = {
  rows: AgentTableRow[];
  count: number;
  partial?: { shown: number; total: number; page?: number; pages?: number };
};

// `where`: a column — its key, found by `columnKey` from a key or a label —
// and the words its cell holds (`contains`), whatever their case, or the
// bounds of the number it shows (`at_least`, `at_most`): « more than 5 »
// read by the table, never counted by whoever asks. `paging`: how many rows
// the table holds in all, and its page when it pages them itself.
export function agentTableRows(
  rows: AgentTableRow[],
  where: { column?: unknown; contains?: unknown; at_least?: unknown; at_most?: unknown } | null | undefined,
  columnKey: (column: string) => string,
  paging: { total?: number | null; page?: number; pages?: number } = {}
): AgentTableRows {
  const key = where?.column ? columnKey(String(where.column)) : null;
  const words = String(where?.contains ?? '').toLowerCase();
  const least = agentTableBound(where?.at_least);
  const most = agentTableBound(where?.at_most);
  const holds = (row: AgentTableRow): boolean => {
    const cell = String(row[key as string] ?? '');

    if (null !== least || null !== most) {
      const value = agentTableNumber(cell);

      if (null === value || (null !== least && value < least) || (null !== most && value > most)) {
        return false;
      }
    }

    return cell.toLowerCase().includes(words);
  };
  const kept = key ? rows.filter(holds) : rows;
  const total = paging.total ?? rows.length;

  return {
    rows: kept,
    count: kept.length,
    ...(total > rows.length
      ? {
        partial: {
          shown: rows.length,
          total,
          ...((paging.pages ?? 1) > 1 ? { page: paging.page, pages: paging.pages } : {}),
        },
      }
      : {}),
  };
}
