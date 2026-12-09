// What a table answers an agent reading its rows (`rows`, data-table.ai.yml),
// written once for both twins: the rows asked for — those whose cell in a
// column holds some words (`where`) —, how many they are, and, when the
// table shows only some of its rows (a page), how many it shows of how many
// (`partial`): what is said of these rows is said of those shown.
export type AgentTableRow = { row: string; [column: string]: string };

export type AgentTableRows = {
  rows: AgentTableRow[];
  count: number;
  partial?: { shown: number; total: number; page?: number; pages?: number };
};

// `where`: a column — its key, found by `columnKey` from a key or a label —
// and the words its cell holds (`contains`), whatever their case. `paging`:
// how many rows the table holds in all, and its page when it pages them
// itself.
export function agentTableRows(
  rows: AgentTableRow[],
  where: { column?: unknown; contains?: unknown } | null | undefined,
  columnKey: (column: string) => string,
  paging: { total?: number | null; page?: number; pages?: number } = {}
): AgentTableRows {
  const key = where?.column ? columnKey(String(where.column)) : null;
  const words = String(where?.contains ?? '').toLowerCase();
  const kept = key ? rows.filter((row) => String(row[key] ?? '').toLowerCase().includes(words)) : rows;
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
