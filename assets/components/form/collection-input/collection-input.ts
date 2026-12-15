import Field from '../../../js/Class/Field';
import type { AgentActionsImplementation } from '@wexample/symfony-loader/js/Interfaces/AgentComponentInterface';
import { agentFieldCollectionActions, agentFieldCollectionState, type AgentFieldFacts } from '../../../js/Helper/AgentFieldHelper';
import AgentToolError from '@wexample/symfony-loader/js/Class/AgentToolError';

// The server field: each item posted under its index, as drawn. The script
// adds one from the prototype — its index put where the prototype holds
// `prototype_name` —, takes one off, moves one up or down; then posts every
// item again under its place in the order shown, so the list read back is
// the list seen. The arrows at either end do nothing, and say so.
//
// An item added is its entry's html: a field whose widget is a component of
// its own (a code editor) is drawn, not started — the vue field is the one
// for those.
export default class extends Field {
  private itemsEl: HTMLElement | null = null;

  protected async activateListeners(): Promise<void> {
    await super.activateListeners();

    this.itemsEl = this.el.querySelector('.collection-input--items');
    this.el.addEventListener('click', this.onClick);
    this.renumber();
  }

  protected async deactivateListeners(): Promise<void> {
    this.el.removeEventListener('click', this.onClick);

    await super.deactivateListeners();
  }

  private get items(): HTMLElement[] {
    return [...(this.itemsEl?.querySelectorAll<HTMLElement>(':scope > .collection-input--item') ?? [])];
  }

  private onClick = (event: Event): void => {
    const target = event.target as HTMLElement;

    if (target.closest('.collection-input--add')) {
      this.add();

      return;
    }

    const item = target.closest<HTMLElement>('.collection-input--item');

    if (!item || item.parentElement !== this.itemsEl) {
      return;
    }

    if (target.closest('.collection-input--remove')) {
      item.remove();
    } else if (target.closest('.collection-input--up')) {
      item.previousElementSibling?.before(item);
    } else if (target.closest('.collection-input--down')) {
      item.nextElementSibling?.after(item);
    } else {
      return;
    }

    this.renumber();
    this.notifyChanged(this.el);
  };

  private add(): void {
    const prototype = this.el.querySelector<HTMLElement>('.collection-input--prototype');
    const index = this.items.length;
    const html = prototype?.innerHTML.split(this.el.dataset.prototypeName ?? '__name__').join(String(index)) ?? '';
    const holder = document.createElement('div');

    holder.innerHTML = html.trim();

    const item = holder.firstElementChild as HTMLElement | null;

    if (!item || !this.itemsEl) {
      return;
    }

    item.dataset.index = String(index);
    this.itemsEl.append(item);
    this.renumber();
    item.querySelector<HTMLElement>('input, textarea, select')?.focus();
  }

  // Each item's names and ids moved to its place; the arrows of the ends
  // disabled, none while there is one.
  private renumber(): void {
    const name = this.el.dataset.name ?? '';
    const id = this.el.dataset.id ?? '';
    const items = this.items;

    items.forEach((item, index) => {
      const was = item.dataset.index ?? String(index);

      if (was !== String(index)) {
        // `x_1` and not `x_10`: an id's index ends where its digits do.
        const ids = new RegExp(`${id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}_${was}(?!\\d)`, 'g');

        item.querySelectorAll<HTMLElement>('*').forEach((el) => {
          ['name', 'id', 'for', 'aria-describedby', 'aria-labelledby'].forEach((attribute) => {
            const value = el.getAttribute(attribute);

            if (value !== null) {
              el.setAttribute(attribute, value
                .split(`${name}[${was}]`).join(`${name}[${index}]`)
                .replace(ids, `${id}_${index}`));
            }
          });
        });
        item.dataset.index = String(index);
      }

      // Its own actions, at its end or in its aside (`blocks`): never those
      // of a collection one of its fields would hold.
      const actions = item.querySelector<HTMLElement>(':scope > .collection-input--actions, :scope > .block--row > .collection-input--actions');
      const up = actions?.querySelector<HTMLButtonElement>('.collection-input--up') ?? null;
      const down = actions?.querySelector<HTMLButtonElement>('.collection-input--down') ?? null;

      [up, down].forEach((button) => button && (button.hidden = items.length < 2));
      up && (up.disabled = index === 0);
      down && (down.disabled = index === items.length - 1);
    });
  }

  // An item's controls by the name each holds under it — `[label]` read as
  // `label`; its value alone when it has one control of no name of its own.
  private itemControls(item: HTMLElement, index: number): Map<string, HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement> {
    const prefix = `${this.el.dataset.name ?? ''}[${index}]`;
    const controls = new Map();

    item.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>('input[name], select[name], textarea[name]').forEach((control) => {
      if ((control as HTMLInputElement).type === 'button' || (control as HTMLInputElement).type === 'submit') {
        return;
      }

      const own = control.name.startsWith(prefix) ? control.name.slice(prefix.length) : control.name;

      controls.set(own.replace(/^\[|\]$/g, '').replace(/\]\[/g, '.'), control);
    });

    return controls;
  }

  private readItems(): unknown[] {
    return this.items.map((item, index) => {
      const controls = this.itemControls(item, index);
      const value = (control: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement) => (control instanceof HTMLInputElement && control.type === 'checkbox' ? control.checked : control.value);

      if (controls.size === 1 && controls.has('')) {
        return value(controls.get('')!);
      }

      return Object.fromEntries([...controls].map(([name, control]) => [name, value(control)]));
    });
  }

  // An item written as its fields take it: each by its own contract when it
  // has one — a select by a label —, else in its control, as typed.
  private async writeItem(index: number, value: unknown): Promise<void> {
    const item = this.items[index];
    const controls = item ? this.itemControls(item, index) : new Map();
    const values: [string, unknown][] = value !== null && typeof value === 'object' && !Array.isArray(value)
      ? Object.entries(value as Record<string, unknown>)
      : [[[...controls.keys()][0] ?? '', value]];

    for (const [name, written] of values) {
      const control = controls.get(name);

      if (!control) {
        throw new AgentToolError('unknown_field', { field: name, fields: [...controls.keys()] });
      }

      const page = this.app.services.agentTools?.page();
      const field = page?.all().filter((component) => component.el?.contains(control) && /-field$/.test(page.statusOf(component)?.type ?? '')).pop();
      const set = field?.getAgentActions().set;

      if (set) {
        await set({ value: written });
        continue;
      }

      if (control instanceof HTMLInputElement && control.type === 'checkbox') {
        control.checked = Boolean(written);
      } else {
        control.value = String(written ?? '');
      }

      control.dispatchEvent(new Event('input', { bubbles: true }));
      control.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }

  private canAdd(): boolean {
    return Boolean(this.el.querySelector('.collection-input--add') && this.el.querySelector('.collection-input--prototype'));
  }

  private canRemove(): boolean {
    return Boolean(this.el.querySelector('.collection-input--remove')
      || this.el.querySelector('.collection-input--prototype')?.innerHTML.includes('collection-input--remove'));
  }

  // What an agent reads and does (`collection-input.ai.yml`): its items, as
  // the vue's field says them (AgentFieldHelper).
  protected agentFieldFacts(): AgentFieldFacts {
    return { ...super.agentFieldFacts(), value: this.readItems() };
  }

  public getAgentState(): Record<string, any> {
    return agentFieldCollectionState(this.agentFieldFacts(), { add: this.canAdd(), remove: this.canRemove() });
  }

  public getAgentActions(): AgentActionsImplementation {
    return agentFieldCollectionActions({
      read: () => this.readItems(),
      add: async (value) => {
        this.add();

        if (value !== undefined) {
          await this.writeItem(this.items.length - 1, value);
        }

        this.notifyChanged(this.el);
      },
      remove: (index) => {
        this.items[index]?.remove();
        this.renumber();
        this.notifyChanged(this.el);
      },
      move: (index, to) => {
        const item = this.items[index];
        const target = this.items[to];

        if (item && target && item !== target) {
          (to > index ? target.after(item) : target.before(item));
          this.renumber();
          this.notifyChanged(this.el);
        }
      },
      canAdd: () => this.canAdd(),
      canRemove: () => this.canRemove(),
      written: () => ({ ...this.agentValueState(), value: this.readItems() }),
    });
  }
}
