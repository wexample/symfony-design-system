A theme is not one thing but five independent decisions, and the design
system keeps them apart so that any value of one composes with any value of
the others. Each is a loader *usage*: a body class `usage-<axis>-<value>`, a
CSS file per value (`layout.<axis>.<value>.scss`), switched at runtime and
remembered in session.

## The five axes

| Axis | The question it answers | What it owns |
|---|---|---|
| `palette` | What colours are there? | Every colour, as scales — an accent, a neutral, the states, the categories — for both faces |
| `color_scheme` | How much light is there? | Which face of the palette the page reads, and the roles that read it |
| `density` | How much fits on a screen? | `--space-*`, `--size-*`, `--font-size-*` |
| `skin` | How are things drawn? | Radii, shadow geometry, border width and style, separators, focus ring width |
| `fonts` | What is it set in? | The families and the four weights |
| `animations` | Does the page move of its own accord? | Motion tokens — declared, with no file yet: nothing in the system moves unasked |

## Moving from one value to another

Switching an axis is a clean cut, on purpose. The loader keeps the old
stylesheet on the document until the new one has loaded — so the page never
spends a frame wearing neither — and then swaps. There is no transition: one
was tried, a rule on the body for the length of the swap, and easing every
length and colour of a page at once reads worse than the cut it was hiding.
Should motion ever come back it belongs to the `animations` axis, not to the
swap.

The cut between them is what a shape reads. `--border-separator` is
`1px solid var(--border-color-discreet)`: the skin owns the `1px solid`, the
colour comes from the palette through a role, and a skin that wants no
separators writes `0 solid transparent` without knowing what colour the line
would have had.

## A theme for one layout

The application's theme is the default of each axis (`loader.usages.<axis>`).
A layout states another for the pages drawn on it — a back office beside a
public site:

```twig
{%- set layout_usages = { skin: 'basic', fonts: 'system' } -%}
```

It replaces the application's default and nothing else: an axis it does not
name keeps it, and what the visitor chose — dark — stays. Each value must be
in the axis' `list` in the application's parameters, else it is left aside;
`allow_switch: false` keeps visitors from switching to it.

The files follow the layout's own stack (*Where the files live*): a layout
built on the dashboard rather than on the site's finds the design system's
palette and schemes, not the site's. What is opened in a page already drawn —
a page in a modal — wears that page's theme, whatever its own layout says.

## Density: the page's, and a region's

Three densities, each giving the three scales their worth against the
roomiest (`css/mixins/density`, `$scales`): spacing gives up the most from one
to the next, sizes less, type least.

| Density | Spacing | Sizes | Type | For |
|---|---|---|---|---|
| `fat` | 1 | 1 | 1 | a page read from afar, or by a hand rather than a pointer |
| `default` | 0.75 | 0.875 | 0.9375 | a management screen: lists, forms, a record |
| `slim` | 0.5 | 0.75 | 0.875 | a board of many panels, a screen of figures |

The scales are custom properties, in `rem`: they reach everything under what
carries them and nothing beside it. So a density has two carriers, written
from the one mixin (`density-scale`):

- **the page** — the loader's usage, `usage-density-<name>` on the body, one
  file per value, chosen by the application or its theme;
- **a region** — `is-density-<name>` on any element (`css/utilities/density`,
  loaded with every layout): what it holds reads at that density whatever the
  page's. A board packed tight in a roomier page is
  `workspace_board(…, { density: 'slim' })`.

A carrier also sets the size of the text no shape sizes — a menu's words, a
paragraph — at the scale's own (`--font-size-3`): left at the browser's, it
would be the one thing on the page no density moves.

What a region opens stays in it and reads as it does — a menu, a select's
list, drawn in the top layer but children still. What stands for it elsewhere
follows it by a script: the page's one tooltip takes the density of what it
speaks for (`densityFollow`, `js/Helper/DensityHelper`). A modal or a panel is
the page's, and reads at the page's.

Two limits, both by construction. A token a skin derives from a scale
(`--tabs-inset: var(--space-1)`) is computed on the body, at the page's
density, and a region inherits it as computed. And a length written in a
stylesheet rather than spent from a scale moves with no density at all —
which is the reason a shape never writes one.

Apart from all this, how tightly a bar packs its controls is the region's
`--compact` (`css/mixins/density`, `density-compact`; `toolbar--compact`,
`is-compact`): a toolbar is compact at any density, and a density is never
reached by stacking `--compact` on what a screen holds.

## Colour: palette, scheme, roles

The split is the one Radix Themes and Material 3 make, and it is why a
palette, a scheme and a skin compose freely — a Windows 95 look is a palette
and a skin, and it has a light face and a dark one like any other.

- **The palette is the colour, and nothing else.** An accent (the brand, and
  what a field held by an agent wears), a neutral, `info`, `success`,
  `warning`, `error` and the categories — each a scale of twelve tones,
  `--<scale>-1` to `--<scale>-12` and `--<scale>-contrast` for the ink read on
  step 9. Every scale is given twice, once per face (`css/mixins/palette`).
  The neutral was measured on the system as it was drawn before scales
  existed, so moving to scales moved nothing on the page.
- **The colour scheme picks the face** — `light`, `dark`, or `default` for the
  system's — and declares the **roles** on it (`css/mixins/roles`). Its name is
  the CSS one, `color-scheme`, for exactly this.
- **A component reads a role, never a scale**: `--surface-*`, `--text-color-*`,
  `--border-color-*`, `--state-*`, `--color-link`… A role is one place on a
  scale, the same place on both faces. Where a component needs a colour no role
  names — a state's ground and ink, a category — it reads the step whose
  meaning it wants, never a hex.

What a place on a scale is for, on every scale and both faces:

| Step | For |
|---|---|
| 1 | the ground of a work region |
| 2 | the ground of the page, around and between regions |
| 3 | a field's ground; the faint ground a state sits on |
| 4 | a raised control; a hovered ground |
| 5 | a card, a block — and its discreet border |
| 6 | a border |
| 7 | a border between two regions |
| 8 | a strong border, a focus ring |
| 9 | the colour whole, filling what it marks |
| 10 | the same, hovered |
| 11 | the colour as ink, readable on the grounds |
| 12 | strong ink — for the neutral, the text itself |

An application brings its colours as a palette: its
`layout.palette.default.scss` configures the design system's palette module
with its accent (`@use '…/layouts/dashboard/palette' with ($accent: …)`) and
includes `palette-usage(default, …)`. Every scale follows from it. The colour
scheme files of an application only nuance roles — what goes in and out wears
the brand, say.

A test (`tests/Unit/Style/ColorRolesTest.php`) refuses any stylesheet still
reading the levels the system drew with before (`--color-invert-*`,
`--color-error-23`, `--color-info-fill`…): those no longer exist.

## Roles, not scales

A shape never reads the radius scale (`--radius-1`, `--radius-2`). It reads the
**role** it plays, and the skin decides *which step* that role gets — never
what a step is worth, which would make the scale mean two things at once:

- `--radius-control` — one line high, and pressed: buttons, pagination, toolbar actions
- `--radius-box` — holds something: blocks, fields, toasts, leads, modals, tables, dropdowns
- `--radius-media` — pictures and figures
- `--radius-pill` — what is read as a capsule

What separates two regions of a page — a zone, a column, the menu — is none of
these and rounds nothing.

Sizes work the same way. The header reads `--header-height`, a step of the
size scale — `--size-3` unless the skin says otherwise, the head of a side
menu taking the same so the two lines meet —, and spaces its controls by
`--header-menu-gap`, a step of the spacing scale; the logo in it is
`--header-logo-height`, the line's height less its room unless the skin
names a step of its own; a slogan beside the logo stands past a rule
inset from the line's edges by `--header-tagline-inset`, with
`--header-tagline-gap` on either side of it. A skin wanting a taller, airier header names the
steps, density still decides what they are worth.

The scale itself is geometric, each step twice the one below
(`0.125 / 0.25 / 0.5 / 1rem`), so that two steps apart is the same distance
wherever you stand on it.

The fonts axis works the same way: a shape names neither a family nor a
number. `--font-family-base`, `--font-family-heading` and `--font-family-mono`
are what a page tells apart; `--font-family-prose` — what is read at length,
the `content` shape's — and `--font-family-hand` — what reads as written by
hand, an author's aside — are the text's unless a set parts them;
`--font-weight-normal`, `-medium`, `-strong` and
`-bold` are named by how much they insist, so a set whose face has no 500 maps
it onto what it does have.

Three roles and a pill, on purpose. A role exists where two things are drawn
differently by some skin, and nowhere else: `control` parted from `box` the day
`soft` made a capsule of everything and turned a textarea into a lozenge — a
capsule is right for something one line high and absurd for a box that grows.
`field` and `surface` were two roles for a while and never once diverged, which
is why they are now one. A circle is a form, not a role: a shape that wants one
writes `50%` itself.

Corollary: a shape never writes `border-radius: 0` to undo a radius it would
otherwise inherit. Nothing inherits a radius; if a shape has none it has none.

## Where a rule goes

- **Tokens first.** A skin sets the same names as `basic` does
  (`css/mixins/skin`, `skin-basic`): every skin starts from it, sets what it
  sets, and the rest reads through.
- **Every skin is extensible.** A skin is a module of `css/skins/` giving two
  mixins: `tokens`, what it sets, its parent's included; and `skin($name)`,
  the skin whole — its tokens, then the rules no token carries — drawn under
  `usage-skin-<name>`. Its layout file is that mixin called on its own name
  and nothing else. A skin built on another — an application's own — calls
  its parent's mixin on its own name, and adds what it adds: tokens in the
  mixin's block, rules after it.

  ```scss
  // front/layouts/public/layout.skin.media.scss
  @use '@wexample/symfony-design-system/css/skins/soft';

  @include soft.skin('media') {
      --radius-box: var(--radius-2);
  }
  ```

  Its name is quoted: `aqua` unquoted is a colour to Sass. A skin never
  writes `.usage-skin-<name>` itself in a rule another skin may want: it
  writes `.usage-skin-#{$name}`, inside its mixin.
- **A file per component only when structure changes.** The loader resolves
  `<component>.skin.<value>.scss` for any render node and loads it only when
  that component is on the page. Reach for it when a skin needs rules no token
  can carry — bevelled borders, a different layout of the same parts — never
  to restate a token.
- **Colour stays out.** A skin that needs a component to take another colour
  says which *place on a scale* it takes (`--tabs-surface: var(--info-8)`), and
  the palette decides what that place is on each face.

## Where the files live

The design system ships every value of every axis beside its layouts, as
entries: `layouts/default/layout.density.slim.scss`,
`layouts/dashboard/layout.skin.default.scss`, and so on. Both layouts put
themselves on the render node's inheritance stack, so an app layout built on
them gets all of it without a file of its own: the loader walks the stack and
takes the first layout that carries the axis.

An app writes its own file only to customise — the palette with its accent,
typically — and then it **must ship every value of that axis**: the
lookup stops at the first layout that has any file for an axis, so an app
shipping `layout.density.default.scss` alone would silently lose `slim` and
`fat`. Its file `@use`s the design system's, then adds what it adds.

Adding a value is therefore one file in the design system, and nothing
anywhere else — until an app that customises that axis wants it too.
