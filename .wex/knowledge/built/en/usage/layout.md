## What a page tells the layout

A page sets these variables at the top of its template, outside any block; an application layout sets them the same way for all its pages.

| Variable | Values | What it does |
|---|---|---|
| `page_title` | text | The page's title; its translation `@page::page_title` otherwise. |
| `page_show_title` | bool | The title drawn in the page; the actions of `page_title_actions` in the bar under the header, at its end — with the way back when there is one, alone otherwise —, never beside the title. |
| `page_body_mode` | `default`, `large`, `wide` | `default` holds the page to the reading measure: a page read. `large` holds it to the room of a full HD screen (`--content-size-xxl`, 120rem), never more: a page of tables, lists, cards — wide content that a 4K screen must not stretch. `wide` fills the window, its zones scrolling on their own: a workspace, an editor. |
| `page_trail` | `back`, `breadcrumb` | Above the title: the way back to the page above, or the whole trail — which the footer then no longer repeats. Read from the controller's place under `Controller\Pages`; a page writes its own with `breadcrumb_append_route()`. |
| `page_focus` | bool | One thing to do and nothing around it — signing in, a code, terms: no menu, a narrow column under the application's mark. |
| `layout_navigation` | `side`, `top` | Where the application's sections stand (dashboard layout). |
| `header_menu_overflow_fold` | `small`, `always` | When the header's fold (`header_menu_overflow`) is folded behind its button: on a phone or a tablet only; or whatever the width — a header keeping in its bar only what it puts forward. Its button's icon: `header_menu_overflow_icon` (`ph:bold/dots-three`). |
| `layout_navigation_row` | `inline`, `below` | On top, where the sections' tabs stand: in the header, after the mark; or on a row of their own under it (`layout--sections`, `--layout-sections-height`) — a header holding much, sections many. |
| `layout_footer` | `fixed`, `page` | Where the footer stands (dashboard layout): under the body, always in view; or at the end of the page, never above the foot of the window. |
| `page_align` | `start`, `center` | Where the page held to a width stands in its row: against its start, what is left after it; or centred, what is left shared on both sides. Not a `wide` page, which takes the row whole. |
| `layout_measure` | `xxs` to `xxl` | The application's measure, one of the content sizes (`l`: 80rem): its pages held to it rather than to the reading measure — a `large` page keeps its own —, and its bars' content too when they say so. Set once by the application's layout (`--layout-measure`). |
| `layout_scroll` | `body`, `window` | What scrolls (dashboard layout): the body alone, between a header and a footer that stand still — an application, its tools always at hand, a wide page sliding under them —; or the window, the header and the footer going with the page and the scrollbar the window's, the whole height of it — a site read through. |
| `layout_bars` | `full`, `measure` | What the bars hold — the header, the page's navigation, the toolbar, the footer — across the window, or held to the application's measure and centred, lined up with a page centred under them; their grounds still the window's width (dashboard layout). |
| `page_measure` | bool, `'keep'` | `false` drops the reading measure without filling the window: a table page that scrolls with the page. `'keep'` holds the page to the measure for good: it never gives way, the row scrolls past the window instead. |

## A centred column

A site read rather than worked in — a media, a documentation — stands in one column down the middle of the window, its bars lined up with it. No option does that alone: three, each its own say, set by the application's layout.

```twig
{%- set layout_measure = 'l' -%}             {#- the column: 80rem, a content size -#}
{%- set layout_bars = 'measure' -%}          {#- the bars' content held to it -#}
{%- set page_align = page_align ?? 'center' -%} {#- the pages centred, a page may say otherwise -#}
```

Each stands without the others: a page centred under bars running the window's width, a page against the start of a column its bars keep. Where the body scrolls alone, it keeps the room of its scrollbar on both sides, so a page that scrolls stays under bars that do not; a site read through rather lets the window scroll (`layout_scroll: 'window'`), its scrollbar then moving the bars and the page alike.

## A page's actions

What can be done from a page — a new one, launch, hold — stands in one place on every page: the bar under the header, at its end (`page_title_actions`, or `page_bar_actions` as a list, gathered in ⋮ on a phone). Never beside the title, never a bar of the page's own. They are the bar's buttons, never `button--invert`: the filled button is a form's submit alone, the one expected of it.

## Key figures

`key_figure(label, value, { unit, trend, sub, href, chart })` draws a key figure in a card of its own: its label, its value, then the way it went (`trend`, a percent, signed and in the colour of where it went) or what it is measured against (`sub`), and a small chart at its foot (`chart`, a `chart_sparkline()`). A row of them stands in a `grid` — `grid--5` for five or so on a line. A trend the page words itself — « +12 % vs the period before », good when a cost goes down — is `trend_text` with `trend_way` (`up`, `down`) for its colour; an empty one keeps its line, so a row of cards stays aligned.

The value is as large as its card holds and never wraps: the card is the container it is sized by, the function telling it how many characters the value and its unit take (`--figure-chars`). Full size while it fits, smaller in a narrow card or for a long value — `11 463.06` and `5` side by side, each as large as it can be. A figure written by hand (`block--figure`) gets the same, counting eight characters.

## How a mode reaches the page

Every mode of a layout runs the same three links, so an application's choices read the same from one to the next — no central configuration, each application sets its variables in its own layout:

1. **The variable**, set once by the application layout or by a page.
2. **The block** it makes the layout draw, and where.
3. **The class** the layout puts on what it drew, which the stylesheet reads — never the place in the document alone.

| Variable | Value | Block drawn | Class read by the CSS |
|---|---|---|---|
| `layout_navigation` | `side` | `page_menu` beside the body, `page_toolbar` above it | `menu--vertical--left`, `toolbar--top` |
| | `top` | `page_menu_links` as tabs in the header | `header--tabs` |
| `layout_footer` | `fixed` | `layout_footer` under the body that scrolls | `footer--fixed` |
| | `page` | `layout_footer` inside `page_foot`, under the row of zones and across all of them | `footer--page` |
| `page_body_mode` | `large` | the page zone held to 120rem, the page scrolling as one | `zone--measure zone--measure--large` |
| `page_body_mode` | `wide` | the page zone fills the window, its zones scroll on their own | `layout--body--wide` |
| `page_focus` | true | `page_body` alone in a narrow column, the focus header and footer | `layout--focus` |

In use: the design system's demo and app-board keep the defaults (`side`, `fixed`); Sapiens runs `top` and `page`.

## What stands still and what scrolls

A row never leaves the window's edge bare: after the page held to a width (the reading measure) and whatever narrow column stands beside it, the layout adds a zone that takes what is left (`zone--filler`), the gap between the two showing the page under them. It holds nothing and does not count as a neighbour, so the page still scrolls as one; it keeps no floor, so it goes to nothing first when the window narrows, before any region gives way; and it steps aside where a zone of the row already takes what is left.

The dashboard layout holds three things still — the header, the page's own navigation (`page_tabs`), the footer — around the one thing that scrolls: the body, on both axes. A page wider than the window (`page_measure: false` under a table of many columns) widens its row to the table and slides under the bars, its scrollbar at the foot of the window; the bars keep the window's width without being told. Nothing of this is measured by a script: put a bar inside the scroller and it will travel with the page.

## A cover at the head of a page

`cover` is the band a page opens on, made to hold a picture, a video or an animation, cropped to fill it: a third of the window, between 14 and 26rem (`--cover-height`, or `height`); it covers — out of the zone's padding, edge to edge, up to the zone's top when it opens it, no corner — and `cover--inset` keeps it inside, rounded as a block is; with nothing in it, the design system's missing picture — a faint grid, a picture glyph — in the theme's colours. `title` and `subtitle` lie over its foot, on a shade that keeps them readable.

```twig
{{ component(render_pass, '@WexampleSymfonyDesignSystemBundle/components/cover', { src: project.cover, title: project.title }) }}
{{ component(render_pass, '@WexampleSymfonyDesignSystemBundle/components/cover', { video: '/clip.mp4', src: '/poster.jpg' }) }}

{% embed '@WexampleSymfonyDesignSystemBundle/components/cover/cover.html.twig' %}
    {% block cover_media %}<canvas class="cover--fill"></canvas>{% endblock %}
{% endembed %}
```

A video plays muted, looping, its `src` as its poster. In vue the default slot holds what the band shows, the `words` slot its words.

## Sections in the header

`layout_navigation: 'top'` draws the entries of `page_menu_links` as tabs in the header, after the application's mark (`page_menu_logo`), instead of a menu down the side. It suits an application with a handful of sections, whose side menu would stand mostly empty.

- The page's title moves into the page (`page_show_title`). The way back (`page_trail: 'back'` unless the page says otherwise) stands in a bar under the header, with what `page_toolbar_left` and `page_toolbar_right` held at its far end — the same bar as a record's tabs (`page_tabs`), which a page drawing its own `page_navigation` replaces. A page with no way back keeps its actions beside its title. The footer no longer carries the trail.
- A single section draws no tab: the mark leads home.
- `layout_navigation_row: 'below'` moves the tabs out of the header onto a row of their own under it, on the shell's ground, held to the measure with the bars (`layout_bars: 'measure'`): the header keeps its room for the mark, a slogan beside it (`header_tagline`) and its controls.
- Too narrow for the row, the tabs fold into one button opening them as a list — a native `popover`, no script.
- A menu entry is lit on its own page and on the pages under its address: `/dashboard` stays lit on `/dashboard/patients/12`. `/` is lit on itself only; `active` on the entry overrides.

```twig
{%- extends '@WexampleSymfonyDesignSystemBundle/layouts/dashboard/layout.html.twig' -%}

{%- set layout_navigation = 'top' -%}

{%- block page_menu_links -%}
    {{ menu_item_link('ph:bold/heartbeat', 'Patients', path('dashboard_index')) }}
    {{ menu_item_link('ph:bold/users', 'Users', path('users_index')) }}
{%- endblock -%}
```

## Tabs of the header, as the page chooses

`header_tabs` — `[{ label, href, icon, active }]` — draws tabs in the header whatever the navigation: where one is, the context the page stands in — a project, then its scenario —, named for whoever reads them aloud by `header_tabs_label`. With a side menu they take the title's place; on top they replace the sections, which are what top draws unsaid. The page's own views stay under the header (`page_tabs`): the header says where one is, the bar under it what one looks at there. Too narrow, they fold into one button, as the sections do.

```twig
{%- set header_tabs = [
    { label: project.title, href: path('project_home_index', { project: project.id }) },
    { label: scenario.title, icon: 'ph:bold/flow-arrow', href: path('project_scenario_home_index', { project: project.id, scenario: scenario.id }), active: true },
] -%}
```

## A record's pages

Every page about one record — an account, a model — says the same three things in the same three places, so a reader knows where to look and a page written tomorrow reads like the others:

- **The header says what kind of thing it is** (`header_title`): « Account », « Model » — the record page's own `page_title` translated, never the record's name.
- **The page names the one opened** (`page_title` set to the record's name, `page_show_title: true`): it is also the document's title, which is what a browser tab and the history show.
- **The way back is the layout's** — never a link written in the page: a record with tabs draws them with `page_tabs(…, { back: true })`, the list at their start; a record without sets `page_trail: 'back'`, which draws the same « ← list » in the bar under the header. Its label is the title of the page above, read from where the controller stands.

What qualifies the record — its family, its state, a version — stands beside the header's title (`header_title_aside`, a marker mostly) or in the page, never in the title itself.

## A bundle's screen in the application's layout

A bundle cannot know the layout its screens belong in: the members of a project sit in the project's pages, with its menu, its header and its urls, which no bundle has heard of. So a bundle ships a screen as a **component** drawn by a twig function, `memberships(group)`, extending `AbstractTemplateExtension`: the function builds what the screen shows and hands it to the component, which loads its own stylesheet, script and translations wherever it is drawn. The application draws it in a page of its own, under its own layout:

```twig
{%- extends '@front/layouts/project/layout.html.twig' -%}

{%- block page_body -%}
    {{ memberships(project) }}
{%- endblock -%}
```

A page the bundle ships beside it — `/memberships/team:…` extending `@front/layouts/private` — is a default host and nothing more: it holds the call above, for an application with no page of its own. Where the screen leads somewhere afterwards — a form reloading the list, a menu linking to it —, the bundle asks the application for its page through an interface the application implements (`HostsMembershipsInterface::getMembershipsUrl()`), and sends its own page's visitors there: an application hosting the screen never shows the bundle's page, which can go once every application hosts it.

A bundle writing a page for a screen, instead of a component a page draws, has chosen a layout for every application using it.


`breadcrumb_render({ back: true })` draws the page above the current one alone, as « ← its title »; nothing when there is none. The layout draws it above the title with `page_trail: 'back'`, the full trail with `page_trail: 'breadcrumb'`.

The trail the layout draws for the page — above the title, or in the footer — is also told to the search engines, as a schema.org `BreadcrumbList` (`structured_data: true`): the labels and addresses drawn, whole even where only the way back is shown, once a page and only from two steps on.

## A region beside the page

`page_zones_before` and `page_zones_after` add regions to the left and right of the page's own. With a neighbour, the body fills the window and each region scrolls down on its own; a row wider than the window scrolls sideways as one, its scrollbar at the foot of the window.

`zone--fit-content` makes a region as wide as what it holds — a table of many columns — instead of the room left to it, so the row overflows and the whole row scrolls rather than the table alone:

```twig
{%- block page_zones_after -%}
    <div class="zone zone--panel zone--fit-content">
        <div class="zone zone--scrollable">
            <div class="zone--content">{{ data_table(columns, rows) }}</div>
        </div>
    </div>
{%- endblock -%}
```

The same blocks are drawn when the page is loaded into an embed — the detail of
a file read in an explorer's pane: the row then fills the embed instead of the
window, and a page asking for no region keeps the single column it always had.
A panel, a modal and the dock draw no regions: a page meant to be opened in one
too puts beside it only what it can also stack, and reads
`render_pass.layoutBase` to tell the two apart.

## A list read one at a time

A list whose rows are read one at a time beside it — a mail client's mails, a scenario's cases, its runs — is a `list-detail` before the page: the list in a narrow region (`page_zones_before`), sized by the visitor (`state`), scrolling on its own; the one chosen read in the page's own region, in the address, so a link opens it, its row marked (`current`). Nothing chosen, the page says so (`.empty`). The rows are `items` — `{ title, subtitle, meta, trailing, icon, href, current }`, drawn as bars — or `body`, rows a vue draws (bars in a `.block.block--rows.list-detail--rows`, `aria-current` on the one read). The region is a region of the page as the one beside it, its ground and no frame; the rows one block as long as they are:

```twig
{%- block page_zones_before -%}
    {{ component(render_pass, '@WexampleSymfonyDesignSystemBundle/components/list-detail', {
        items: runs|map(run => { title: run.title, trailing: marker('success', run.result), href: path('run_show', { id: run.id }), current: run == selected }),
        empty: 'No run yet.',
        state: 'runs.list',
    }) }}
{%- endblock -%}

{%- block page_body -%}
    {{ include('@WexampleSymfonyDesignSystemBundle/components/list-detail/list-detail-back.html.twig', { href: path('run_index'), label: 'Runs' }) }}
    …
{%- endblock -%}
```

The page reading one puts at its top the way back (`list-detail-back`): on a narrow screen there is room for one region, the list while nothing is read, the one read else with that way back above it. Tabs over both — the list's kinds — are `page_tabs` in `page_navigation`, the tab's actions at their end; a vue's actions reach them through `zone-head-actions` (`data-zone-head-actions` in the tabs' `actions`). symfony-mail-ds's mailbox is one.

## A block is a ground, not a padding

A page's body, an overlay's body and a zone's content all give the same three
things already: the room around what they hold (`--space-4`), the rhythm
between what they hold (`stack--vertical`), and a ground to hold it on. A page
drawn in a modal, a panel or a zone therefore writes its content and nothing
around it.

A `block` adds a **ground of its own**, one step lighter than what is under it,
and the frame that goes with it. It earns that where the ground means
something:

- a card among its peers in a grid, each needing its own edge;
- a figure set in a flow of text — a chart, a map — which must read as an
  object and not as page showing through;
- a summary of a record, pressed as one thing.

It earns nothing wrapping the only content of a modal, a panel or a zone: the
room is already there, and the second ground reads as a frame inside a frame.
A page written that way is also a page that cannot forget to import the shape
it draws — the commonest way a modal came out unstyled.

```twig
{# In a modal: the body is the ground, the room and the rhythm. #}
{%- block page_body -%}
    <p class="lead">{{ '@page::lead' | trans }}</p>
    {{ form_load(render_pass, form_edit, '@front/forms/edit_form.html.twig') }}
{%- endblock -%}
```

A `lead` is two things by where it stands. In an interface, the note at the
head of a page — what it is for —, in italics inside a dotted frame. In a text
read through (`.content`), its standfirst: no frame, two steps larger than the
text, in the face
of its prose (`--font-family-prose`), held to the reading size of the content
scale (`--content-size-s`) — an article's summary opening its text. A theme
sets its size (`--lead-content-font-size`), on the type scale.

The text itself (`.content`) runs the room it is given, unless a theme holds
its lines to a reading length (`--content-measure`, one of the content sizes):
a site read through, one narrow column and nothing beside it.

## The styles a page brings

A component drawn through `component()` — or a function of the system calling it: `properties()`, `marker()`, `bar()`, `data_table()`, `chart()`… — brings its own stylesheet, on a page as in a panel or a modal: the page does not import it again. A shape (`css/shapes/*`: block, grid, empty, cluster, form…) is no component: the page drawing its classes imports it (`@use '@wexample/symfony-design-system/css/shapes/block';`), and so does a vue whose template draws them. What the layout loads for every page is not imported again by an application's own page: the zones, the stack, the toolbar, the lead, the page and its actions, the header, the menu, the footer, the tooltip, the marker, the bar, the button, the breadcrumb, the overlay. A page of a bundle, meant for any application's layout, may import them all the same. `doc` (the two columns of a documentation page) is a page's, imported where it is drawn.

## Tools beside the page

The bar of icons at the window's end (`tool_dock()`, the dashboard layout) holds the application's tools — `layout_dock_tools`, written once by its layout — and those a page adds for itself — `page_dock_tools`. One list of `{ name, label, icon, … }`: where each stands, whether it is open and the width it was left at are the dock's to keep. A tool opens a zone holding a page loaded the first time it opens (`url`), what the page drew (`content`), or a block of the page drawn with the dock (`content_block`) — the way to put a vue or a component there, which a value set at the top of the template cannot render. An `href` makes it a link of the bar instead.

```twig
{%- set page_dock_tools = [{ name: 'steps', label: 'Steps', icon: 'ph:bold/list-numbers', content_block: 'dock_steps' }] -%}

{%- block dock_steps -%}
    {{ vue(render_pass, '@front/vue/step-list', { steps: steps }) }}
{%- endblock -%}
```

## A side menu widened by its edge

`menu_left_resizable` and `menu_right_resizable`, set by a layout or a page, give the side menu an invisible handle on its edge against the page: the cursor turns to `col-resize` over the seam, the menu follows the pointer — or the arrow keys once the handle has the focus —, and a double click gives it back its own width. The width is kept in the interface's state (`ui.layout.menu.left.size`) as the menu being open is, and comes back with the next page. Folded, the menu has no handle.

The handle is the `zone-resizer` a zone uses; any region can carry one by naming the key its size is kept under (`data-resize-state`) and the property it reads it from (`data-resize-property`).

## In a narrow window

The widths a layout answers to are named as the loader names them
(`loader.usages.responsive`: s 576, m 768, l 992, xl 1200 px) — a phone below `m`, a tablet
upright below `l` — and live in one place, `css/mixins/_window.scss`: a rule says
`@include window.below(window.$window-l)`, never a width of its own, so what changes at a
size changes together. Media queries rather than the loader's per-size files (`name-m.scss`,
`responsive-*` classes): with scripts on, the loader adds those only once its script has
measured, so a phone would see the wide layout first and then jump; and it sizes a component
by its own width, so a side menu is always `xs`.

- **The side menus become drawers** below `l`, the left one and a page's right one
  alike. Out of the row, off their edge, they slide over the page from the header's toggle,
  which is always shown there; the page is dimmed under them. Escape, a press on the dimmed
  page or a link followed close them; meanwhile Tab stays inside, and the focus goes back
  to the toggle. Their state there is the moment's and is never kept: the reader's choice
  for a wide window (`ui.layout.menu.<id>`) is left as it was. The stylesheet decides when
  the menu is a drawer (`--menu-drawer: 1`), the script reads it: no width written twice.
- **The header's controls give up their words** below `m` — a language, a theme: the icon
  stays, the word is still read by screen readers, the caret goes —, and the title is cut
  short rather than run under them. The sections drawn in the header (`layout_navigation:
  'top'`) fold into their popover at the same width.
- The toggles are named (`frontend.menu.open_left`, `close_left`, `open_right`,
  `close_right`) and say whether their menu shows (`aria-expanded`).

What a page holds reflows by its own shapes: `grid` and `zone--split--wrap` go to the next
line, a table scrolls in its frame, `page_tabs` folds into icons then into menus.

## On paper

Every layout prints what the page holds and nothing it is used with (`css/partials/_print.scss`):

- **Gone**: the side menus, the header's controls and whatever an application added beside
  its title, the page's own navigation, the toolbar, the page's actions, the footer, what
  floats over the page; in a table, its bar, its pages, the columns of boxes and arrows, the
  actions of a row.
- **Kept**: the header's title and what stands beside it, as the sheet's heading.
- **Unrolled**: nothing scrolls on paper; every frame that did prints its whole height, and a
  table's head comes again on each sheet, a row never cut in two.
- **Ink on white**, whatever the scheme and the palette: what a colour said is said again by
  a word or a sign, the rule the design system keeps on screen.

A page says what else is not for paper with `print-hidden`, and what is for paper only — a
heading naming the list and the date it was drawn at — with `print-only`. A print button is
`window.print()`, nothing more.

The loader writes its stylesheets for every medium (`media="all"`): held to the screen, as
they were, nothing applied to a printed page.

## How a zone takes its room

Two questions, answered apart (`css/shapes/_zone.scss`, its last block).

What a zone asks — its own class:

| Class | Asks |
|---|---|
| (none) | what is left, shared with the other plain zones |
| `zone--narrow` | its size (`zone--size-N`), or its content's |
| `zone--measure` | the reading measure, giving way below it |
| `zone--rigid` | with any of the others: never giving way, the row scrolling instead |
| `zone--fit-content` | as wide as what it holds |
| resized | the size it was left at (`--zone-size`, written inline by the resizer) |

`--zone-min` (`zone--min-N`) is a floor of its own, under which it is never squeezed.

What its row does when the asks do not fit — the row's class:

| Class | Does |
|---|---|
| (none) | the zones that may give way do, down to their floor |
| `zone--split--scroll` | nothing gives way, the row scrolls sideways |
| `zone--split--floor` | plain zones keep `--zone-floor` (20rem); past it the row scrolls. Any row laid straight in a page's body has it once it holds two zones. |
| `zone--split--wrap` | below their floor, the zones go to the next line |

A row holding a `zone--fit-content` scrolls of itself. Every rule of the block weighs the same, so the order of the file is the order of precedence — the asks, then the rows, which have the last word — and the block closes the file so that no rule written after it overrules a zone's place in its row.

## Zones the reader cuts

`zone-tiling` (vue) is a screen the reader composes: one zone at first, split side by side or one above the other, or closed, while the screen is arranged (`editing`: every zone hides what it shows — kept mounted —, and shows instead a transparent bar — its name, `zoneLabel(zone)`, and a pencil at its end opening what can be done to it — over the `edit` slot, what the page offers to put in it); every zone split again, every seam dragged (arrows on a focused seam, a double click evens the pair out). The arrangement is a tree in `v-model` — a split `{ id, split: 'h' | 'v', size, children }`, a zone `{ id, size, … }` — `size` a weight among siblings, so it holds on any screen; whatever else a zone carries is the page's and kept as it is. What a zone shows is the `zone` slot's (`{ zone, tiling }`), an empty zone says so otherwise. `zoneMenu(zone, items, tiling)` adds the page's own actions (an item's `run(zone, tiling)`); `tiling.update(id, patch)`, `split(id, dir)`, `close(id)` change the tree. `flush` lays the zones as a wall of screens. A node naming a `toolbar` — a zone, or a split: a section — gets a bar over it, drawn by the `toolbar` slot (`{ node, tiling }`); `tiling.sectionOf(id)` is the split holding a zone, or the zone at the top. The design system knows nothing of widgets: `symfony-workspace`'s board is built on it.

## The regions an agent reads

An agent reading the page (symfony-loader, *Regions of the screen* in `usage/agent-tools`) is told where each component stands by the regions the layout marks (`data-agent-zone`): the dashboard's `header`, `menu-left`, `menu-right`, `footer`, its dock (`dock`, `tool_dock(…, { zone: 'dock' })`), each panel of a dock (`dock-panel`, labelled with its name — never `tool`, which a model reads as its own tools: the dock's own component is `dock-panels`, its actions `panels`, `open({panel})`, `close({panel})`), and the page's body (`body`, drawn by the default layout, whatever `page_body_mode`). A region not drawn — `menu_left_format: 'none'`, the focus layout's missing menus — is not read. Whether the user sees one is said by the component drawing it: the side menu folded, a tool closed. An application marks its own regions the same way. The body says how deep the page's frame shows it whole (`data-agent-zone-outlined="2"`: its components, fields and buttons included, two levels down): it holds the page's own content; the other regions, the same on every page, stay folded — read part by part (`find_components` with a component's id).

## The development menu

Outside production, every page's footer — the focus layout's too — carries the « dev » marker, naming the environment. When the installed bundles offer anything to whoever develops, the marker opens a menu, upwards, in the dev tone. Nothing of it is drawn in production.

A bundle, or the app, adds its entries by implementing `DevMenuProviderInterface`; the tag follows the interface, nothing else to register:

```php
use Wexample\SymfonyDesignSystem\Interface\DevMenuProviderInterface;

class ApiDocDevMenuProvider implements DevMenuProviderInterface
{
    public function getDevMenuItems(): array
    {
        return [['icon' => 'ph:bold/plugs-connected', 'label' => 'front.layouts.private.layout::menu.api_doc', 'href' => '/api/doc', 'new_window' => true]];
    }
}
```

- Each provider says itself whether its entry exists — a route routed in dev only, a firewall allowing it — and returns nothing otherwise: the menu holds only what can be reached.
- The entries are `button_menu` items; `label` is translated.
- Already provided: the mailbox (symfony-mail-ds), switching account (symfony-user-ds). The account's menu no longer has a development section.
