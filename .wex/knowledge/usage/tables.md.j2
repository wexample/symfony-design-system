The data table exists twice: `data_table(columns, rows, options)` drawn by the server, and
the `data-table` vue drawn in the browser. Both take the same column definitions and the
same row shapes, and a feature is added to both or to neither. The server one is for what
is known when the page is written; the vue one for rows that come from an api or change
while the page is open.

## Columns and cells

A column is `{ key, label, cell, align, width, className, secondary, unit, digits, negative, signed }`. `cell` says how a value is
drawn: `date`, `html`, `status` (a marker: a type name, or `{ type, count, title, label }`),
`progress` (how far a thing got: `{ current, total, type }`, the count beside a short bar on
the row's line — the compact `progress-bar`),
`path` (a file path: the name whole, the folders before it cut from their start — the
`file-path` component, `file_path()` in twig), `code` (an identifier — a reference, an
order number — in the mono face, never broken), `number` (a figure, see below), or nothing
for the value as text. A row
carrying only `{ group: 'Label' }` is the line between two runs of rows; with an `href`, its
label leads to the page of the group. Narrowed by a search or a filter, a vue table drops the
groups left with no row.

A table stands on the page, never inside a block: no `block--card` around it, no table in a card's body. Its title is a heading of the page above it (`h2`), its bar and its pagination its own; a table with too many columns for the room beside another block gets a section of its own rather than a card to squeeze into.

A table is as wide as its columns ask and no wider; the bar above it (search, total) takes the same width. `fill` (twig and vue) stretches it over the whole row — rarely wanted: columns spread apart read worse than a narrow table. A page's own table stretches to the page's measure, the room going to the columns free to take it; when every column is held to what it holds (`table--cell--nowrap`, `--fit`, the actions' `table--cell--actions`), none is, and the table keeps its columns' width instead — the actions never spread apart from the row.

`width` holds a column to a step of the scale — `xs`, `s`, `m`, `l`, `xl`, the
`--table-column-width-*` tokens — so that its cells may change, a state or a figure refreshed
in place, without the columns beside it moving. Columns left without one share what remains.

A header keeps to one line; the cells below wrap as their column's width asks. A date, a
figure, a code is read whole, never broken (`table--cell--nowrap`).

`unit` makes a column of quantities: the cell holds the figure — a number, which sorts as one
— and the table writes it in the page's locale, `digits` decimals at most (2 by default),
then the unit, set back (`table--unit`). A value already worded, « 124/75 », is kept as it
is. The cell never wraps. It is asked column by column, never guessed from the values.
`cell: 'number'` is the same figure with no unit after it — a count of pieces.

`negative: true` on a figure column draws a value below zero in the error tone
(`table--quantity--negative`), where the sign is news — a shortfall, a delay. The minus sign
says it as well, so the colour is never alone. Asked by the column: a temperature below zero
is no alarm.

`signed: true` makes a column of changes — a gain, a return, a move since yesterday: the sign
is written either way, + for a rise, and the figure toned either way, a rise in the success
tone (`table--quantity--up`), a fall in the error one (`table--quantity--down`). The two
colours are the `--color-trend-up` and `--color-trend-down` roles, which a sparkline's line
reads too: a public that reads them the other way round sets the two roles again. A figure that is not a change — a
worth, a count, a drawdown always below zero — is not signed: toned, every row of it would
shout the same thing.

## What changed

A vue table asked to (`light-changes`, an entity table's `lightChanges`) lights a cell a moment when a refresh changes what it says — a list read again live, prices or a deployment's worth, never every list. Only a table given a `rowKey` lights at all: by position, a row moving up would read as every cell of the rows it passed changing. The first rows light nothing.

The light is the design system's, not the table's (`shapes/changed`, `ChangedHelper`): `changedLight(element, way)` sets `is-changed` on the element itself — `is-changed--up`, `--down` for a figure that rose or fell — and takes it off once played; a refresh coming before restarts it, nothing stays lit. Its colours and length are roles (`mixins/roles`): `--color-changed` (the accent, faint, for a word), `--color-changed-up`, `--color-changed-down`, `--duration-changed`. Any live value — a key figure, a count — lights the same way. Without movement (`prefers-reduced-motion`), the light is held then dropped at once.

## On one line

A date, a figure, a code — and a column set to the right, which holds figures — reads whole, never broken over two lines: the row stays one line tall. A column of short words the page wants whole — a side, « sold short » — says so with `nowrap: true`. Long text stays free to wrap, or is held to a few lines (`cell: 'clamp'`).

## A map of results: `tint`

A cell can be tinted whole by which way it went — `up`, `down` — in the trend roles, its ground edge to edge rather than a patch behind its figure: a grid of results read at a glance. Twig: `tint` names the row's key holding the way (`{ key: 'long', tint: 'longTint' }`); vue: `tint: (row) => 'up' | 'down' | null`. The figure keeps its sign: the colour is never alone.

## Totals

`totals` (twig and vue) is a row of `{ key: value }` drawn under the others, in a `tfoot`
set apart by a rule: its figures follow their column — locale, unit, `negative` —, any other
value is written as it is, a label under the first column for instance. The page hands it
over; the table adds nothing up, since it holds one page of a list, or a list a filter
narrowed, and cannot know what the sum is of. Nothing is drawn under an empty table. The vue
table's `footer` slot draws the line itself instead, for a page wanting more than figures.

## The bar above the table

One bar, `table--bar`, holds what acts on the table rather than on a row, in this order:
the filters, the selection count and the bulk actions, and the total at its far end. It is
drawn only when one of them is asked for.

- **Selection** — `selectable` puts a box at the head of each row. `bulk_actions` /
  `bulkActions` are `{ label, icon, href, token, all, class }`: one with an `href` posts
  the ticked keys there (under `selection_name`, `ids[]` by default); the vue one also
  emits `bulk-action`. An action marked `all` works with nothing ticked and takes every
  row; `class` lets the one expected lead, `button--invert`.
- **Total** — `show_count` / `showCount` ends the bar on how many rows there are.
- **Filters** — see below.

## Filters

A filter is `{ key, label, options: [{ value, label, count }], multiple }`. Each one is a
discreet menu in the bar, named after the filter while it narrows nothing and after what it
narrows to once it does — "Owner: Design +1", worded by `frontend.filter.summary`. The bar
is the `filter-bar` component, usable on its own.

A filter holds no rows: it produces a value, `{ key: value | [values] }`. What narrows the
rows depends on where they come from.

- **Server table** — the value lives in the page's query (`?owner[0]=design`). Each option
  is a link to the same page with that option turned, and the page number dropped. The
  controller reads the same query to narrow what it lists; in twig, `filter_selected(key)`
  gives what a filter holds.
- **Vue table fed by an api** — the default. `filters` and `v-model:filter-values`: the page
  asks its api with the value and hands back rows already narrowed.
  A table extending `abstract-entity-table` sets `barFilters` instead (in `created()`): its
  values are sent with the query, each under its filter's key, and the list is read again
  from its first page. Its `filters` prop stays what the page narrows to, out of the reader's
  hands. A filter of several values (`multiple`) goes as one, its values joined by commas
  (`status=active,archived`), which the api splits. Its starting values are the component's
  `barFilterValues` — `{ status: ['active'] }`: one box ticked, the other not.
- **Kept state** — a table extending `abstract-entity-table` whose `getStateKey()` names a key
  keeps its order, its filters and its page in the interface's state (`ui_state`, in the
  session, under `ui.table.<key>`): the reader finds the list as they left it, for the
  session — never handed to the next one on a shared workstation. The address keeps nothing.
- **Vue table holding its rows** — `filter-rows` makes the table narrow them itself, a row
  passing when its field of the filter's key is one of the values (or, for a list, holds
  one). The table goes back to its first page, and ticked rows a filter hides are unticked.

## Sorting

A column is sorted on when it says `sortable`, never by default: an actions, a selection or
a computed status column has no order of its own. It sorts on `sort_key` / `sortKey`, which
may not be what it shows — a date shown worded sorts on its ISO value, a name shown "First
Last" on the last name, a link cell on `source.label` (dots reach into a value). The vue
one also takes `sortValue(row)`, for an order the row does not hold as such.

`default_sort` / `defaultSort` is `{ key, direction }`, `asc` or `desc`: the order the list
opens on, and the one its header shows from the start. Its key need not be a column's.
Pressing a header sorts ascending, then descending, then back to the default — never to an
order nobody declared; on the column the default already sorts, a press turns it and the
next one comes back. With no default, the third press gives the rows their order back.

Whatever sorts, the same rules: empty values (`null`, `''`) go last both ways; numbers and
dates compare as quantities; words compare the way the page's locale orders them
(`Intl.Collator` / `Collator`, numeric) — « Élodie » with the E's, « Room 9 » before
« Room 10 »; rows comparing equal keep their order; a group row stays where it is, the rows
under it sorted among themselves.

- **Server table** — each sortable header is a link to the same page with
  `?sort=<key>&direction=<asc|desc>`, the filters kept and the page number dropped; back to
  the default, both keys go. The controller reads the order with
  `SortHelper::fromQuery($request->query->all(), $allowedKeys, $default)`, which lets
  through only the keys it was given — the one to call before an `ORDER BY`.
  `sort_rows: true` makes the table order the rows itself, for a list handed over whole.
- **Vue table fed by an api** — the default. The table only says what was pressed, through
  `v-model:sort` (always a state, the default once the presses come back to it); the page
  asks its api again, and goes back to its own first page.
- **Vue table holding its rows** — `sort-rows` makes it sort them itself, all of them
  before paging, and go back to its first page. `sort-locale` overrides the page's locale.

The header is a button (a link on the server), reached and pressed from the keyboard,
carrying `aria-sort`; the vue one says each new order aloud through a `role="status"`
region. Ticked rows stay ticked: they are named by `rowKey`, or by their place among the
rows given, which no order moves. The vue table sorts only with `show-header`.

## Search

`searchable` puts a search box at the head of a vue table holding its whole list: the rows
narrow to those whose shown text holds what is typed — case and accents aside, "elodie"
finds "Élodie" — with the filters, before the order and the pages. A column is searched
unless it says `searchable: false`; actions, status, date and html columns never are. The
table goes back to its first page, says how many it found in its `role="status"` region,
and a search finding nothing is the "nothing matches" state, whose button empties the
search and the filters.

A vue table fed by an api takes `:search-rows="false"`: it narrows nothing itself and only
says what was typed, through `update:search`, for the page to ask its api with — a table
holding one page of a list cannot search the list. A table drawn by the server has no search
box yet.

## Wider than the room

A table is drawn at the width its columns need. It has no scrollbar of its own: wider than
the room, it overflows to whatever scrolls around it — a scrollable zone, the page — which
moves it with everything else, rather than a second scrollbar inside the first. `scroll`
(twig `scroll: true`, vue `:scroll`) gives it a frame that scrolls sideways on its own, for a
table among other things in a container that does not scroll. A sticky table never scrolls on
its own: its header sticks to the page.

On a phone (under `window-m`) a table is never squeezed into the screen, its columns folded word by word: they keep the width of what they hold — a long text wrapping past a reading line only — and the table scrolls sideways in its own frame, the page staying put.

`natural` (twig `natural: true`, vue `:natural`) holds every column to the width of what it
holds, on one line: the table is neither stretched to the room nor squeezed into it, and what
holds it scrolls it when it is wider.

## A zone given to a table

`<div class="zone zone--table">` gives a region to a table whole, server or vue alike: what
drives it — search, filters, bulk actions — at the top and its pages at the foot, both out of
what scrolls; between them the table's ground runs to the bottom of the zone however few rows
there are, scrolling both ways under a header that stays.

## A twig table drawn by vue

`data_table(columns, rows, { vue: true, … })` hands the same columns and rows to the vue
twin: it sorts (`sortable`, `default_sort`), searches (`searchable`), filters and pages
(`page_size`) the whole list in the browser, with no page load. The options keep their twig
names; an actions cell takes the same ready-made actions per row — `{ href, icon, label,
method, token, target, target_options }`. For a list the page holds whole: a short one, or one
no api serves. A list too long to hand over whole is an entity table.

## Entity tables

`abstract-entity-table` is the vue table of an api collection: the page, the order and the
search are the api's, the table only asks. A subclass sets `searchable`, `defaultSort` and
`sortable` columns; the reading is sent through `fetchListPaginated` as query parameters:

- `page`, `length` — the page, counted from 0;
- `search` — the words typed, sent once the typing pauses;
- `sort` — the key, with a leading `-` when it runs down: `-createdAt`.

The endpoint must declare all three (an undeclared parameter is a `400`) and allow only
the sort keys it knows. A new order or a new search reads again from the first page. A
collection adds its own parameters by overriding `getCollectionQuery()`.

Its first read is `startCollection()`: the collection as it stands, or — overridden — once
what it follows says so, the page's period at each change of it. `lazy` holds that first read
until the table is seen: a dashboard's tables below the fold or in a closed tab ask nothing
until they are looked at, as its charts do. What the api computes long answers "being
computed" and is asked again by the client itself (symfony-api, `usage/computed-data`): the
table only shows it loading the while.

What a row computes rather than stores — a gain, a count of what it holds — comes in its
`metadata` (the normalizer's `normalizeMetadata()`), read by a column's dotted key:
`{ key: 'metadata.gain', sortable: true }`, the api sorting it by its declared expression
(symfony-api, `usage/list-endpoints`).

Its row actions are a column's `actions`, each its `route` and `params(row)` — page routes
`expose`d to the scripts —, posted with the page's token when `method: 'post'`
(`usage/table-row-actions`); one given `when(row)` is offered by the rows it holds for only:
closing what is open. Its `label` and its `confirm` may be functions of the row, to name what it acts on. A cell it draws itself fills the template's `entity_table_slots`
block: `<template #cell:side="{ row }">…</template>`, handed to the data-table as is.

Rows set in runs under a heading — a family's strategies — are `groupBy(entity)`, the
heading drawn where it changes and again at the head of a page. The api orders the runs
first: `groupSort` names the sortable key put before the order the reader asks
(`sort=family,-created`), so a run holds together across pages, and the count and the pages
stay the api's. The reader still sorts by any column — within each run. Ticked rows and what
is done to them from the bar are `selectable` and `bulkActions`, as on a twig table: the
ticked keys posted to the action's `href`, with the page's token.

## The other readings of a collection

The same mixin, the same three ways of keeping up, and shapes beside the table for what a
table fits badly. `abstract-entity-bar-list` reads one line per row — a title, what
qualifies it, an icon, where it leads — for what has a name rather than figures.
`abstract-entity-console` reads one line per event, as they arrive: what a run writes of
itself, what a job answered. Monospace, one notch down, a tone on the kind and that is all;
a line keeps to one line, the whole read in the detail it leads to. A subclass says what to
read on a line in `getLineConfiguration(entity)` — `{ time, tone, id, kind, ref, text,
end, href, onClick }`, each part a string or `{ label, href, onClick }` when it leads somewhere:
a slot's id opening the slot. Latest first by default, the api's freshest page first and
more under the last line held; `isNewestFirst()` returning false reads it as a thread does,
the api sorted oldest first, the console standing at its foot. Where more is past, a line says
« Loading… » as a terminal would, and the next part is read as that edge is scrolled to — or
at once while the lines do not fill the room —; once there is none, « - End - » says the last
line is the last.

`abstract-entity-timeline` reads one item of the timeline per entity — a journal, a log of
decisions, the events of a record: what is read at length rather than compared. It asks the
api as a table does — words searched, filters of its bar, order, page, kept under
`getStateKey()` —, through the same mixin (`AbstractEntityCollectionQueryVueMixin`), the
table and the timeline differing only in what they draw. A subclass says what an item reads
in `getTimelineItem(entity)` — `{ title, meta, icon, tone, state, text, markdown, links,
actions, class }`: `markdown` drawn as prose with nothing in it let through to run, `links`
markers leading elsewhere, `actions` the items of a menu (`usage/table-row-actions`) — opened
in a modal, posted with the page's token —, `state: 'muted'` for what no longer holds. What
it draws besides under an item fills its template's `entity_timeline_item` block.

## Two versions of a text

`diff_text(before, after, { mode, context, words, before_label, after_label })` compares two versions of a text line by line — a template, a prompt, a content read from its history —: the lines kept, removed and added, their numbers in either text, the words changed marked in a line that faces its old form; the lines further than `context` (3) from any change folded, how many said. `mode: 'split'` sets them side by side, a removal facing the line that replaced it. Its vue (`components/diff-text`, `before`, `after`, the same options) compares them in the page — a version against the draft — and opens a fold when pressed. The rows are `DiffTextHelper`'s, written twice (PHP, TS) and tested on the same cases: the two faces draw the same lines. The field diff (`diff()`) compares values field by field and is another element.

## Several tables on one page

A server table keeps its filters and its order at the top of the page's query, which suits a
page holding one table. Given `query_key: 'patients'`, it keeps them all under that key
instead — `?patients[sort]=last&patients[owner][0]=a` — so two tables on one page each keep
their own, and a link of one leaves the other's part of the query as it is. The page number
dropped on a change is the one under the key. The controller reads the table's part with
`$request->query->all('patients')`, and hands it to `SortHelper::fromQuery()`; in twig,
`filter_selected(key, 'patients')`. The vue table holds its state in the page, and has no
need of it.

## From a list to a record

A row opens — a record in a modal, most often — through a visible action of its own
(`{ icon, label, href, target: 'modal' }`): reached by Tab and pressed by Enter like any link,
it is the keyboard's path and the pointer's alike. The modal takes the focus, keeps Tab
inside, closes on Escape and gives the focus back to the action; see *Overlays* below.

A row changed by an action comes back in the rows the page hands over again: with a
`rowKey`, it is patched in place, and the order, the page and the ticked rows stay as they
were. Asking before an irreversible action, and saying it is done, are the `confirm` and
`toast` services' — the page's to call.

## States in place of the rows

- **Loading** — `loading`: rows already there are dimmed under a spinner, the table keeping
  its height; none yet, a spinner row. The spinner is a `role="status"` region, named by
  `loading-label`.
- **Nothing because of the filters** — told apart from nothing at all: when a filter holds
  something — or a search, see below — the table says `frontend.table.empty_filtered`
  (`empty-filtered-label` / `empty_filtered_label`) with a button clearing every filter — on the server, a link to
  the same page without them, the order kept.
- **Nothing at all** — `empty_label` / `empty-label`. The action adding the first one belongs
  in the page's toolbar, where it is whatever the list holds.
- **Failed** — vue only: `error` holds why, shown in place of the rows as an alert with a
  "Try again" button emitting `retry`. A server table either has its rows or its page failed.

## Columns a reader may not see

A column the reader is not entitled to is left out of the columns **and** of the rows the
page sends — built on the server, never hidden by CSS or by the browser: what is sent can be
read. The table draws the columns it is given and nothing else, leaving no gap. A default
order on a field the reader is not shown still orders the rows, with no header claiming
it; give such a reader a default order on a column they see.

## Overlays

A modal or a panel is a `role="dialog"` with `aria-modal`, named by the first heading of the
page it holds (`h1`–`h3`, or `[data-dialog-title]`). Opening moves the keyboard onto it, Tab
and Shift+Tab go round inside, Escape closes it, and closing gives the focus back where it
was taken from. A `confirm` is a `role="alertdialog"`, named by its title and described by
its message, with the same trap and return. Its focus and Enter start on the answer that
backs out when another is `destructive` (drawn `button--danger`), on the primary one
otherwise; Escape always backs out. The traps go through the `keyboard` service, so the
overlay on top is the one holding Tab.

## Rows shown

`striped` and `hover` for tables read across. `page_size` does not exist on the server,
where the controller pages; `pageSize` on the vue one pages the rows it holds, with the
design system's pagination under the table.

## The way on from a short list

A list often shows the first of a set — the recent projects, the last sessions — and leads to the rest on another page. `more-link` says so under it: a quiet link, muted, its chevrons after it, taking the end of the line it stands on by itself — under a list, in a grid's cell, in a `block--footer--end` —, with nothing to add around it; `href` and `label`, in twig as in vue. It is not `load-more`, which brings the rest here, nor `text-link`, which sits in running text, nor a toolbar's link, which has a toolbar's padding and ground.
