<script>
import { rippleAgentPress } from '../../js/Helper/RippleHelper';
import AgentNavigation from '@wexample/symfony-loader/js/Class/AgentNavigation';
import { loadIntoTarget } from '../../js/Helper/TargetHelper';
import IconService from '@wexample/symfony-loader/js/Services/IconService';
import { filterTextMatches } from '../../js/Helper/FilterHelper';
import { floatingBounds } from '../../js/Helper/FloatingHelper';
import AgentToolError from '@wexample/symfony-loader/js/Class/AgentToolError';

// The twin of components/button-menu: same classes, same panel, and above all
// the same item shape — { type, icon, label, trailingIcon, count, href,
// newWindow, target, method, token, confirm, busy, checked, box, radio, tone,
// items, class } — so a menu written for one side can be
// handed to the other without being rewritten. What an item is follows from
// what it carries: a target makes a link, a state makes a toggle, children make
// a branch. What this adds over the server is the events, because in a vue page
// an item does something rather than leading somewhere.
export default {
  template: '#vue-template-wexample-symfony-design-system-bundle-components-button-menu-button-menu',

  props: {
    icon: {
      type: String,
      default: null
    },
    label: {
      type: String,
      default: null
    },
    items: {
      type: Array,
      default: () => []
    },
    // Which edge of the button the panel lines up with, and which side of it the
    // panel opens on. Both are starting points: a panel that would leave the
    // window flips to the other side.
    menuAlign: {
      type: String,
      default: 'left'
    },
    // Attributes of the button opening the menu, as the twig twin's `attr`:
    // the name of a menu shown as an icon alone, its tooltip.
    attr: {
      type: Object,
      default: () => ({})
    },
    menuVertical: {
      type: String,
      default: 'bottom'
    },
    itemsAlign: {
      type: String,
      default: 'left'
    },
    // An icon on its own says it opens something by what it is; anything with a
    // word keeps a caret. Null follows that rule, a boolean overrides it.
    caret: {
      type: Boolean,
      default: null
    },
    // Initials standing for a person, in place of the icon: the menu of their
    // account.
    avatar: {
      type: String,
      default: null
    },
    buttonClass: {
      type: String,
      default: null
    },
    wrapperClass: {
      type: String,
      default: null
    },
    // Splits the button: { href } leads somewhere, anything else is a button
    // emitting `action` — held back while `disabled`. The caret stuck to its
    // end alone opens the menu.
    action: {
      type: Object,
      default: null
    },
    // From how many items the panel scrolls under a field narrowing it — for
    // the long list that asks for it; 0, the default, never.
    filterFrom: {
      type: Number,
      default: 0
    }
  },

  emits: ['select', 'toggle', 'open', 'close', 'action'],

  data() {
    return {
      isOpen: false,
      // Which branch is held open by a click. Hovering and tabbing open one
      // through the stylesheet alone; this is for the touch that has neither.
      openSubmenu: null,
      // What the panel resolved to this time round, which is not always what the
      // props asked for.
      align: this.menuAlign,
      vertical: this.menuVertical,
      filterQuery: ''
    };
  },

  beforeUnmount() {
    this.unwatchDocument();
    this.lower();
  },

  computed: {
    wrapperClasses() {
      return ['button-menu', this.action ? 'button-menu--split' : null, this.wrapperClass, this.isOpen ? 'is-open' : null];
    },

    buttonClasses() {
      return ['button', 'button--menu', this.buttonClass];
    },

    panelClasses() {
      return [
        'button-menu--panel',
        `button-menu--panel--${this.align}`,
        this.vertical === 'top' ? 'button-menu--panel--top' : null,
        this.filterable ? 'button-menu--panel--long' : null
      ];
    },

    // Where the panel stands, when it is not under its button — a menu opened
    // where the pointer is (context-menu). Nothing here.
    panelStyle() {
      return null;
    },

    filterable() {
      return this.filterFrom > 0
        && this.items.filter((item) => this.itemType(item) !== 'separator').length >= this.filterFrom;
    },

    anyVisible() {
      return this.items.some((item) => this.itemType(item) !== 'separator' && this.itemVisible(item));
    },

    listClasses() {
      return ['button-menu--list', `button-menu--list--items-${this.itemsAlign}`];
    },

    iconHtml() {
      return this.icon ? this.renderIcon(this.icon) : null;
    },

    hasCaret() {
      return this.caret ?? (Boolean(this.label) && !this.avatar);
    },

    // Drawn once and handed to every checked toggle, the mark being the same
    // one on all of them.
    checkGlyph() {
      return this.renderIcon('ph:bold/check');
    }
  },

  created() {
    // What the template hands over of each item, by its place: its row, what
    // is pressed in it, the branch it opens. Not reactive: read as asked.
    this.rows = {};
    this.presses = {};
    this.sublists = {};
  },

  methods: {
    setRow(key, el) {
      if (el) {
        this.rows[key] = el;
      } else {
        delete this.rows[key];
      }
    },

    setPress(key, el) {
      if (el) {
        this.presses[key] = el;
      } else {
        delete this.presses[key];
      }
    },

    setSublist(key, el) {
      if (el) {
        this.sublists[key] = el;
      } else {
        delete this.sublists[key];
      }
    },

    renderIcon(name) {
      return this.app.getServiceOrFail(IconService).icon(name);
    },

    // What an item is, out of what it carries. The caller may say it outright
    // with `type`; it never has to.
    itemType(item) {
      if (item.type) {
        return item.type;
      }

      if (item.separator) {
        return 'separator';
      }

      if (item.items && item.items.length) {
        return 'submenu';
      }

      return item.checked === undefined ? 'link' : 'toggle';
    },

    // A link goes somewhere and is an anchor; a toggle and a branch go nowhere
    // and are buttons, which is also what makes them reachable by keyboard
    // without a target to pretend to have.
    itemTag(item) {
      return this.isAnchor(item) ? 'a' : 'button';
    },

    // A link, or a toggle keeping its state in the address it leads to — a
    // filter of a server table — as its twig twin draws it.
    isAnchor(item) {
      const type = this.itemType(item);

      return type === 'link' || (type === 'toggle' && Boolean(item.href));
    },

    itemRole(item) {
      return this.itemType(item) === 'toggle' ? 'menuitemcheckbox' : 'menuitem';
    },

    itemClasses(item, index) {
      return [
        'button-menu--item',
        this.itemType(item) === 'submenu' ? 'button-menu--item--submenu' : null,
        this.openSubmenu === index ? 'is-open' : null
      ];
    },

    linkClasses(item) {
      const type = this.itemType(item);

      return [
        'button-menu--link',
        type === 'toggle' ? 'button-menu--toggle' : null,
        type === 'toggle' && item.checked ? 'is-checked' : null,
        // A box drawn before it is ticked, round for a choice of one, coloured
        // by a tone — the twig twin's same three.
        type === 'toggle' && (item.box || item.radio) ? 'button-menu--toggle--box' : null,
        type === 'toggle' && item.radio ? 'button-menu--toggle--radio' : null,
        type === 'toggle' && item.tone ? `button-menu--toggle--${item.tone}` : null,
        type === 'submenu' ? 'button-menu--submenu' : null,
        item.class
      ];
    },

    itemHref(item) {
      return item.href ?? '#';
    },

    itemAttributes(item) {
      return item.newWindow
        ? { target: '_blank', rel: 'noopener noreferrer', ...(item.attr ?? {}) }
        : (item.attr ?? {});
    },

    toggle() {
      return this.isOpen ? this.close() : this.open();
    },

    // What an agent reads and does (`button-menu.ai.yml`). An item is named
    // by its label or its value, as `items` returned them; chosen, it is
    // pressed as the reader presses it, so whatever it does follows.
    getAgentLabel() {
      return this.label || this.$refs.button?.getAttribute('aria-label') || undefined;
    },

    getAgentState() {
      return { open: this.isOpen };
    },

    getAgentFrameElement() {
      return this.$refs.button ?? this.$el;
    },

    getAgentActions() {
      return {
        // Answered with what it holds: what to press next is read in the same turn.
        open: async () => {
          if (!this.isOpen) {
            await rippleAgentPress(this.app, this.$refs.button);
            this.open();
          }

          return { open: true, items: this.agentItems() };
        },
        close: () => {
          this.close();

          return { open: false };
        },
        items: () => this.agentItems(),
        select: async ({ item }) => {
          const { entry, el } = this.findAgentItem(item);

          if (!this.isOpen) {
            this.open();
            await this.$nextTick();
          }

          const pressed = this.presses[this.items.indexOf(entry)] ?? el;
          await rippleAgentPress(this.app, pressed);

          // An item leading somewhere is answered from the page reached: the
          // press is left to whoever holds the answer (AgentNavigation).
          if (pressed instanceof HTMLAnchorElement && pressed.href && pressed.target !== '_blank') {
            return new AgentNavigation(() => pressed.click(), { item: this.agentItemName(entry), href: pressed.href });
          }

          pressed.click();

          return {
            item: this.agentItemName(entry),
            ...(this.itemType(entry) === 'toggle' ? { checked: Boolean(entry.checked) } : {})
          };
        },
        point: async (args, context) => {
          const { el } = this.findAgentItem(args.item);

          if (!this.isOpen) {
            this.open();
            await this.$nextTick();
          }

          this.app.services.agentTools?.pointer.point([el], context);

          return { pointed: 1 };
        }
      };
    },

    // Its items as an agent reads them: each named, its value, ticked or not, its link.
    agentItems() {
      return this.items
        .filter((item) => this.itemType(item) !== 'separator')
        .map((item) => ({
          item: this.agentItemName(item),
          ...(item.value !== undefined ? { value: String(item.value) } : {}),
          ...(this.itemType(item) === 'toggle' ? { checked: Boolean(item.checked) } : {}),
          ...(item.href ? { href: item.href } : {}),
          ...(item.disabled ? { disabled: true } : {})
        }));
    },

    agentItemName(item) {
      return String(item.label ?? item.value ?? '');
    },

    findAgentItem(name) {
      const wanted = String(name ?? '').toLowerCase();
      const index = this.items.findIndex((item) => this.itemType(item) !== 'separator'
        && (this.agentItemName(item).toLowerCase() === wanted || String(item.value ?? '').toLowerCase() === wanted));
      const el = index >= 0 ? this.rows[index] ?? null : null;

      if (!el) {
        throw new AgentToolError('unknown_item', { item: name, items: this.items.filter((item) => this.itemType(item) !== 'separator').map((item) => this.agentItemName(item)) });
      }

      return { entry: this.items[index], el };
    },

    open() {
      this.isOpen = true;
      // A long menu opens on its field: the visitor types before they scroll.
      this.filterQuery = '';
      this.$nextTick(() => this.$refs.filter?.focus());
      document.addEventListener('pointerdown', this.onDocumentPointerDown);
      document.addEventListener('keydown', this.onDocumentKeyDown);
      // Measured once it is on screen, since a hidden panel has no size.
      this.$nextTick(() => this.updatePlacement());
      this.$emit('open');
    },

    close() {
      if (!this.isOpen) {
        return;
      }

      this.isOpen = false;
      this.openSubmenu = null;
      this.unwatchDocument();
      this.lower();
      this.align = this.physicalAlign();
      this.vertical = this.menuVertical;
      this.$emit('close');
    },

    unwatchDocument() {
      document.removeEventListener('pointerdown', this.onDocumentPointerDown);
      document.removeEventListener('keydown', this.onDocumentKeyDown);
    },

    onDocumentPointerDown(event) {
      if (!this.$el?.contains(event.target)) {
        this.close();
      }
    },

    onDocumentKeyDown(event) {
      if (event.key === 'Escape') {
        this.close();
        this.$refs.button?.focus();
      }
    },

    // An item leading nowhere is an action: the click is stopped and handed to
    // whoever placed the menu. A toggle and a branch keep the panel open — a
    // menu of filters is read by the handful, not one at a time, and a branch
    // that closed what it opens would open nothing.
    onItemClick(item, index, event) {
      const type = this.itemType(item);

      if (!this.isAnchor(item) || !item.href) {
        event.preventDefault();
      }

      if (item.disabled) {
        return;
      }

      if (type === 'submenu') {
        this.openSubmenu = this.openSubmenu === index ? null : index;
        this.$nextTick(() => this.placeSubmenu(index));

        return;
      }

      // An action and not a page: sent as the twig twin's form would be, through
      // the same submit — the confirm service asks first when it says so.
      if (String(item.method ?? 'get').toLowerCase() === 'post' && item.href) {
        event.preventDefault();
        this.close();
        this.submitItem(item);

        return;
      }

      // A link with a target opens its page there — a panel, a modal — as the
      // twig twin does; a modified click still opens a tab.
      if (item.target && item.href && !(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)) {
        event.preventDefault();
        loadIntoTarget(this.app, item.target, this.itemHref(item), {});
        this.close();

        return;
      }

      // Followed, not flipped: the page it leads to comes back with the state.
      if (type === 'toggle' && item.href) {
        this.close();

        return;
      }

      if (type === 'toggle') {
        // Flipped here and said out loud after: a menu that waited for its
        // owner to hand the state back would leave the mark behind the click.
        item.checked = !item.checked;
        this.$emit('toggle', { item, checked: item.checked });

        return;
      }

      this.$emit('select', item);
      this.logAgentEvent(`Chose "${item.label ?? item.value ?? ''}" in the menu "${this.getAgentLabel() ?? 'menu'}"`, { key: 'select', detail: { item: item.value ?? item.label } });
      this.close();
    },

    submitItem(item) {
      const form = document.createElement('form');
      form.method = 'post';
      form.action = this.itemHref(item);
      form.hidden = true;

      if (item.token) {
        const token = document.createElement('input');
        token.type = 'hidden';
        token.name = '_token';
        token.value = item.token;
        form.append(token);
      }

      if (item.confirm?.message) {
        form.dataset.confirmMessage = item.confirm.message;
        if (item.confirm.title) form.dataset.confirmTitle = item.confirm.title;
        if (item.confirm.accept) form.dataset.confirmAccept = item.confirm.accept;
      }

      // `busy`: the answer is a whole new page, slow to come — the page is held
      // under the overlay's spinner meanwhile, once the form really goes (a
      // question asked first holds it back).
      if (item.busy) {
        form.addEventListener('submit', (event) => {
          if (!event.defaultPrevented) {
            this.app.services.overlay?.waitWhileLoading();
          }
        });
      }

      document.body.append(form);
      form.requestSubmit();
    },

    // A branch opens to the right of the panel unless the window ends there.
    placeSubmenu(index) {
      const list = this.sublists[index];

      if (!list) {
        return;
      }

      // Toward the end of the line, unless the window ends there.
      const rtl = this.isRtl();
      list.classList.toggle('button-menu--sublist--left', rtl);

      const rect = list.getBoundingClientRect();

      if (!rtl && rect.right > window.innerWidth) {
        list.classList.add('button-menu--sublist--left');
      } else if (rtl && rect.left < 0) {
        list.classList.remove('button-menu--sublist--left');
      }
    },

    // The asked-for side is kept unless it is the only one that does not fit.
    updatePlacement() {
      // A split button's panel lines up with the whole of it, not its caret.
      const button = this.$refs.group || this.$refs.button;
      const panel = this.$refs.panel;

      if (!button || !panel) {
        return;
      }

      const lifted = this.lift(button, panel);
      const buttonRect = button.getBoundingClientRect();
      const panelRect = panel.getBoundingClientRect();

      // Lifted, the window is its room. Otherwise the zone the menu opens
      // in: a zone that clips cuts a panel the window would still have shown.
      const bounds = lifted
        ? { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight }
        : floatingBounds(this.$el);
      const fitsLeft = buttonRect.left + panelRect.width <= bounds.right;
      const fitsRight = buttonRect.right - panelRect.width >= bounds.left;
      const fitsBottom = buttonRect.bottom + panelRect.height <= bounds.bottom;
      const fitsTop = buttonRect.top - panelRect.height >= bounds.top;

      this.align = this.resolveSide(this.physicalAlign(), 'left', 'right', fitsLeft, fitsRight);
      this.vertical = this.resolveSide(this.menuVertical, 'bottom', 'top', fitsBottom, fitsTop);

      if (lifted) {
        this.pin();
      }
    },

    // The panel opened in the top layer (a manual `popover`): out of whatever
    // clips or scrolls around its button — a zone's body, a block —, followed
    // while the page scrolls or the window changes size. False where the
    // browser has no top layer: the panel stays under its button, absolute.
    lift(button, panel) {
      if (!panel.showPopover) {
        return false;
      }

      if (!panel.hasAttribute('popover')) {
        panel.setAttribute('popover', 'manual');
      }

      if (!panel.matches(':popover-open')) {
        panel.showPopover();
        window.addEventListener('scroll', this.onFollowedScroll, true);
        window.addEventListener('resize', this.pin);
      }

      // As wide as its button at least — not the window, its block now.
      panel.style.minWidth = `${button.getBoundingClientRect().width}px`;

      return true;
    },

    // Against the button's edge and side resolved, as the absolute panel
    // stands under it.
    pin() {
      const button = this.$refs.group || this.$refs.button;
      const panel = this.$refs.panel;

      if (!button || !panel?.matches(':popover-open')) {
        return;
      }

      const rect = button.getBoundingClientRect();
      panel.style.left = `${this.align === 'right' ? rect.right - panel.offsetWidth : rect.left}px`;
      panel.style.top = `${this.vertical === 'top' ? rect.top - panel.offsetHeight + 1 : rect.bottom - 1}px`;
    },

    // The page scrolling moves the button; the panel's own list, nothing.
    onFollowedScroll(event) {
      if (!(event.target instanceof Node && this.$refs.panel?.contains(event.target))) {
        this.pin();
      }
    },

    lower() {
      window.removeEventListener('scroll', this.onFollowedScroll, true);
      window.removeEventListener('resize', this.pin);
      const panel = this.$refs.panel;

      if (panel?.matches(':popover-open')) {
        panel.hidePopover();
      }
    },

    onAction(event) {
      this.close();
      this.$emit('action', event);
    },

    itemVisible(item) {
      return filterTextMatches(this.filterQuery, item.label, item.attr?.['data-filter']);
    },

    // Enter in the field follows the first item left.
    followFirstVisible() {
      const index = this.items.findIndex((item) => this.itemType(item) !== 'separator' && this.itemVisible(item));

      this.presses[index]?.click();
    },

    // The alignment asked for is along the line; the placement is measured
    // in screen coordinates, so a page read from the right turns it.
    physicalAlign() {
      if (!this.isRtl()) {
        return this.menuAlign;
      }

      return this.menuAlign === 'right' ? 'left' : 'right';
    },

    isRtl() {
      return Boolean(this.$el) && getComputedStyle(this.$el).direction === 'rtl';
    },

    resolveSide(asked, first, second, firstFits, secondFits) {
      if (asked === first) {
        return firstFits || !secondFits ? first : second;
      }

      return secondFits || !firstFits ? second : first;
    }
  }
};
</script>
