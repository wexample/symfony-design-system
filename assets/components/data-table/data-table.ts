import AgentNavigation from '@wexample/symfony-loader/js/Class/AgentNavigation';
import Component from '@wexample/symfony-loader/js/Class/Component';
import type { AgentActionsImplementation } from '@wexample/symfony-loader/js/Interfaces/AgentComponentInterface';
import type { AgentCallContext } from '@wexample/symfony-loader/js/Interfaces/AgentToolInterface';
import { rippleAgentPress } from '../../js/Helper/RippleHelper';
import { agentTableRows, type AgentTableRow } from '../../js/Helper/AgentTableRowsHelper';
import { agentTableCellLinkNames, agentTableColumnPartName, agentTableRowFind, agentTableRowPartAction, agentTableRowPartKey, agentTableRowText } from '../../js/Helper/AgentTableRowHelper';
import { agentPartActionName } from '@wexample/symfony-loader/js/Helper/AgentPartHelper';
import { confirmAskFor } from '../../js/Helper/ConfirmHelper';
import { rowLinkClick } from '../../js/Helper/RowLinkHelper';
import AgentToolError from '@wexample/symfony-loader/js/Class/AgentToolError';
import { sortAgentDirection } from '../../js/Helper/SortHelper';
import { agentMatch, agentNormalize } from '@wexample/symfony-loader/js/Helper/AgentMatchHelper';

// What the server table needs of the browser once its rows can be ticked: the
// box in the header ticks them all, the count says how many, and an action
// cannot be pressed with nothing to act on. A table without the option has
// none of these. A row is pressed as a link only under the table's `row_link`.

// The server's table: the rows it holds are those of the page, and an order
// or a filter asked for is a page asked again. To an agent (`data-table.ai.yml`,
// shared with the vue twin) the rows read the same; sorting leaves the page,
// and what the page does not offer — a filter to clear — says so. Named by
// its columns, as tabs are by their tabs — « Project, Owner, Created » —, as
// the helper gave them (TableExtension, `agent_said`): the column `sort` and
// `rows` take is read in the page's outline, never guessed.
export default class extends Component {
  private formEl?: HTMLFormElement | null;
  private selectAllEl?: HTMLInputElement | null;

  protected async activateListeners(): Promise<void> {
    await super.activateListeners();

    this.formEl = this.el.querySelector('form.table--bar');
    this.selectAllEl = this.el.querySelector('.table--select-all');

    this.el.addEventListener('change', this.onChange);
    this.el.addEventListener('click', rowLinkClick);
    this.formEl?.addEventListener('submit', this.onSubmit);

    this.update();
  }

  protected async deactivateListeners(): Promise<void> {
    this.el.removeEventListener('change', this.onChange);
    this.el.removeEventListener('click', rowLinkClick);
    this.formEl?.removeEventListener('submit', this.onSubmit);

    await super.deactivateListeners();
  }

  private getRowBoxes(): HTMLInputElement[] {
    return Array.from(this.el.querySelectorAll<HTMLInputElement>('.table--select-row'));
  }

  private getSelectEl(): HTMLSelectElement | null {
    return this.el.querySelector<HTMLSelectElement>('.table--bulk-select');
  }

  private onChange = (event: Event): void => {
    const target = event.target as HTMLElement;

    if (target === this.selectAllEl) {
      const checked = this.selectAllEl.checked;
      this.getRowBoxes().forEach((box) => {
        box.checked = checked;
      });
    }

    this.update();
  };

  // A select says which action; the form learns where to post and with which
  // token only then, each action having its own.
  private onSubmit = (event: SubmitEvent): void => {
    const selectEl = this.getSelectEl();
    const option = selectEl?.selectedOptions[0];

    // An action on every row posts every row: the boxes are ticked on the way.
    if (event.submitter?.classList.contains('table--bulk-action--all') || option?.dataset.all !== undefined) {
      this.getRowBoxes().forEach((box) => {
        box.checked = true;
      });
    }

    if (!selectEl || !this.formEl) {
      return;
    }

    if (!option || option.value === '') {
      event.preventDefault();
      return;
    }

    this.formEl.action = option.dataset.href || '#';

    const tokenEl = this.formEl.querySelector<HTMLInputElement>('input[name="_token"]');
    if (tokenEl) {
      tokenEl.value = option.dataset.token || '';
    }
  };

  private update(): void {
    const boxes = this.getRowBoxes();
    const count = boxes.filter((box) => box.checked).length;

    if (this.selectAllEl) {
      this.selectAllEl.checked = boxes.length > 0 && count === boxes.length;
      this.selectAllEl.indeterminate = count > 0 && count < boxes.length;
    }

    if (!this.formEl) {
      return;
    }

    const countEl = this.formEl.querySelector<HTMLElement>('.table--bulk-count');
    if (countEl?.dataset.label) {
      countEl.textContent = countEl.dataset.label.replace('%count%', String(count));
    }

    const selectEl = this.getSelectEl();
    const option = selectEl?.selectedOptions[0];
    const optionAll = option !== undefined && option.value !== '' && option.dataset.all !== undefined;

    this.formEl.querySelectorAll<HTMLButtonElement>('.table--bulk-action, .table--bulk-apply').forEach((button) => {
      if (button.classList.contains('table--bulk-action--all')) {
        button.disabled = false;
        return;
      }

      if (button.classList.contains('table--bulk-apply')) {
        button.disabled = !selectEl || selectEl.value === '' || (count === 0 && !optionAll);
        return;
      }

      button.disabled = count === 0;
    });
  }

  public getAgentState(): Record<string, any> {
    const sorted = this.headers().find((th) => ['ascending', 'descending'].includes(th.getAttribute('aria-sort') ?? ''));

    return {
      rowsShown: this.rows().length,
      columns: this.headers().map((th) => ({
        key: th.dataset.columnKey,
        label: this.headerLabel(th),
        sortable: Boolean(th.querySelector('.table--sort')),
      })),
      sort: sorted
        ? { column: sorted.dataset.columnKey, direction: sorted.getAttribute('aria-sort') === 'ascending' ? 'asc' : 'desc' }
        : null,
    };
  }

  public getAgentActions(): AgentActionsImplementation {
    return {
      // What each row holds, by column: the data — never its actions' cell,
      // read and run through row_actions.
      rows: ({ where }: Record<string, any> = {}) => agentTableRows(
        this.agentRows(),
        where,
        (column) => this.columnName(this.findColumnHeader(column).dataset.columnKey as string),
      ),
      // The next order is a page: followed as the header's link is, which
      // cycles as a click does. A direction asked for is reached by following
      // it as many times as it takes, each a page — one at a time here.
      sort: async ({ column, direction: asked }) => {
        const th = this.findColumnHeader(column);
        const direction = sortAgentDirection(asked);
        const link = th.querySelector<HTMLAnchorElement>('a.table--sort');

        if (!link) {
          throw new AgentToolError('column_not_sortable', { column });
        }

        const current = th.getAttribute('aria-sort') === 'ascending' ? 'asc' : (th.getAttribute('aria-sort') === 'descending' ? 'desc' : null);

        if (direction && direction === current) {
          return { column: th.dataset.columnKey, direction };
        }

        await rippleAgentPress(this.app, link);

        return new AgentNavigation(link.href, { column: th.dataset.columnKey, direction: direction ?? 'next' });
      },
      reset_sort: () => {
        throw new AgentToolError('order_is_the_pages');
      },
      point_row: (args: Record<string, any>, context?: AgentCallContext) => this.pointAt([this.findRow(args.row)], context),
      point_cell: (args: Record<string, any>, context?: AgentCallContext) => this.pointAt(
        [this.findRow(args.row).querySelector<HTMLElement>(`td[data-column-key="${CSS.escape(this.findColumnHeader(args.column).dataset.columnKey)}"]`)],
        context
      ),
      point_column: (args: Record<string, any>, context?: AgentCallContext) => this.pointAt(
        Array.from(this.el.querySelectorAll<HTMLElement>(`[data-column-key="${CSS.escape(this.findColumnHeader(args.column).dataset.columnKey)}"]`)),
        context
      ),
      clear_filters: () => {
        throw new AgentToolError('no_filters');
      },
      row_actions: ({ row }: Record<string, any>) => this.readRowActions(this.findRow(row)).map(({ name, kind, el }) => ({
        action: name,
        ...(kind === 'post' ? { posts: true } : {}),
        ...((kind === 'post' ? el : el.closest('form'))?.dataset.confirmMessage || el.dataset.confirmMessage ? { confirms: true } : {}),
        ...(el.getAttribute('data-target') ? { opens: el.getAttribute('data-target') } : {}),
        ...(kind === 'link' && !el.getAttribute('data-target') ? { leaves: true } : {}),
      })),
      run_row_action: async ({ row, action }: Record<string, any>) => this.runRowAction(this.findRow(row), action),
    };
  }

  // What may be done to a row, read off its markup: the controls of its
  // action cells, named as the reader reads them, the row's own link, and a
  // cell leading somewhere of its own — named by its words.
  private readRowActions(tr: HTMLElement): { name: string; kind: 'post' | 'link' | 'handler' | 'none'; el: HTMLElement }[] {
    const controls = Array.from(tr.querySelectorAll<HTMLElement>('.table--actions > *, .table--row-open'));
    const read = controls.map((el) => {
      const pressed = el.tagName === 'FORM' ? el.querySelector<HTMLElement>('button') : el;
      const name = pressed?.getAttribute('aria-label') || pressed?.getAttribute('title') || pressed?.textContent?.trim() || '';
      const kind: 'post' | 'link' | 'handler' | 'none' = el.tagName === 'FORM' ? 'post' : (el.tagName === 'A' ? 'link' : (el.tagName === 'BUTTON' ? 'handler' : 'none'));

      return { name, kind, el };
    }).filter((entry) => entry.name);
    // A cell leading somewhere of its own: named by what it does, after its
    // column (agentTableCellLinkNames), never by the data it shows.
    const hrefs = new Set(read.map((entry) => entry.el.getAttribute('href')).filter(Boolean));
    const links = Array.from(tr.querySelectorAll<HTMLElement>('td[data-column-key] a.table--link'))
      .filter((el) => (el.textContent?.trim() ?? '') && !hrefs.has(el.getAttribute('href')));
    const names = agentTableCellLinkNames(
      links.map((el) => this.columnName(el.closest<HTMLElement>('td[data-column-key]')!.dataset.columnKey as string)),
      read.map((entry) => entry.name)
    );

    links.forEach((el, index) => read.push({ name: names[index], kind: 'link', el }));

    return read;
  }

  // The rows shown, as an agent reads them: each by its key, its words by
  // column, and what may be done to it by name — run_row_action takes them
  // as they are.
  private agentRows(): Record<string, any>[] {
    return this.rows().map((tr) => {
      const actions = this.readRowActions(tr).filter((entry) => entry.kind !== 'none').map((entry) => entry.name);

      return {
        row: tr.dataset.rowKey,
        ...Object.fromEntries(Array.from(tr.querySelectorAll<HTMLElement>('td[data-column-key]'))
          .filter((td) => !td.querySelector('.table--actions'))
          .map((td) => [this.columnName(td.dataset.columnKey as string), td.textContent?.trim() ?? ''])),
        ...(actions.length ? { actions } : {}),
      };
    });
  }

  // What it shows to be read (find_text): its rows, each acted on by its own id.
  public getAgentText(): Record<string, any>[] {
    return agentTableRowText(this.agentRows() as AgentTableRow[]);
  }

  // A row acted on by its own id (`table/row:<key>`): its action pressed.
  public getAgentPartAction(part: string, action: string): { action: string; arguments: Record<string, any> } | null {
    return agentTableRowPartAction(part, action);
  }

  // Where a row stands, for `show`, null for one not shown; a column, by its
  // header.
  public getAgentPartElement(part: string): HTMLElement | null {
    const column = agentTableColumnPartName(part);

    if (column !== null) {
      return this.findColumnHeader(column);
    }

    const key = agentTableRowPartKey(part);

    return key === null ? null : this.el.querySelector<HTMLElement>(`tbody tr[data-row-key="${CSS.escape(key)}"]`);
  }

  private async runRowAction(tr: HTMLElement, name: unknown): Promise<any> {
    const read = this.readRowActions(tr);
    const found = read.find((entry) => agentNormalize(entry.name) === agentNormalize(name));

    if (!found || found.kind === 'none') {
      // Those a slip off the name asked: named, never pressed in its stead.
      const near = read.map((entry) => entry.name).filter((candidate) => agentMatch(candidate, name)?.near !== undefined);

      throw new AgentToolError('unknown_row_action', { action: name, actions: read.filter((entry) => entry.kind !== 'none').map((entry) => agentPartActionName(entry.name)), ...(near.length ? { near } : {}) });
    }

    const { kind, el } = found;
    const pressed = (kind === 'post' ? el.querySelector<HTMLElement>('button') : el) ?? el;
    const result = { row: tr.dataset.rowKey, action: found.name };

    await rippleAgentPress(this.app, pressed);

    if (kind === 'post') {
      const form = el as HTMLFormElement;

      if (!(await confirmAskFor(this.app, pressed.dataset.confirmMessage ? pressed : form))) {
        return { ...result, refused: true };
      }

      return new AgentNavigation(() => {
        form.dataset.confirmState = 'confirmed';
        form.requestSubmit(pressed instanceof HTMLButtonElement ? pressed : undefined);
        delete form.dataset.confirmState;
      }, result);
    }

    const target = el.getAttribute('data-target');

    if (kind === 'link' && !target) {
      return new AgentNavigation(() => pressed.click(), result);
    }

    pressed.click();

    return { ...result, ...(target ? { opened: target } : {}) };
  }

  private headers(): HTMLElement[] {
    return Array.from(this.el.querySelectorAll<HTMLElement>('thead th[data-column-key]'));
  }

  // A column as an agent reads it: by the words its header shows — what the
  // user calls it —, by its key when it shows none.
  private columnName(key: string): string {
    const th = this.headers().find((candidate) => candidate.dataset.columnKey === key);

    return (th ? this.headerLabel(th) : '') || key;
  }

  private headerLabel(th: HTMLElement): string {
    return (th.querySelector('.table--sort > span') ?? th).textContent?.trim() ?? '';
  }

  private rows(): HTMLElement[] {
    return Array.from(this.el.querySelectorAll<HTMLElement>('tbody tr[data-row-key]'));
  }

  private findColumnHeader(name: unknown): HTMLElement {
    const wanted = String(name ?? '').toLowerCase();
    const th = this.headers().find((candidate) => candidate.dataset.columnKey?.toLowerCase() === wanted
      || this.headerLabel(candidate).toLowerCase() === wanted);

    if (!th) {
      throw new AgentToolError('unknown_column', { column: name });
    }

    return th;
  }

  // A row as an agent asks for it: its key, or the words of its cells
  // (`{ search }`) — AgentTableRowHelper.
  private findRow(asked: unknown): HTMLElement {
    const key = agentTableRowFind(this.agentRows() as AgentTableRow[], asked);

    return this.el.querySelector<HTMLElement>(`tbody tr[data-row-key="${CSS.escape(key)}"]`) as HTMLElement;
  }

  private pointAt(elements: (HTMLElement | null)[], context?: AgentCallContext): Record<string, any> {
    this.app.services.agentTools?.pointer.point(elements, context);

    return { pointed: elements.filter(Boolean).length };
  }
}
