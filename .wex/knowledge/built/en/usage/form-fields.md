The inputs under `components/form/` exist twice, like every element of the design system: a
twig component the Symfony form theme of `wexample/symfony-forms` draws, and a vue one
extending the `form-field` base. This page is about what a field says of its state; how a
form is built and submitted is the forms package's.

## A unit beside the value

`prefix` and `suffix` put a fixed word — a unit, a currency — in the field's frame, before or
after the value: `kg`, `€`, `min`. It is not part of the value: a `<span>` outside the input,
never submitted, never focused, and named to assistive technologies through the input's
`aria-describedby` (`<id>-prefix`, `<id>-suffix`), so "Weight, 72.5, kg" is read as one.

- **Twig** — `text-input` and `number-input` take `prefix` / `suffix`.
- **Vue** — `prefix` / `suffix` on `text-input` and every input extending it: number,
  e-mail, url, password, date, time, datetime.

The frame is `.form--input-group`: it draws the border, the ground and the focus ring, the
input inside dropping its own; a frozen input in it turns the frame dashed. Without a word,
there is no frame, and the field is drawn as before.

## One choice among a few, a value along a scale

`segmented` (twig) / `segmented` (vue) on `radio-input` draws the group as a strip of
segments — a window of 3, 6 or 12 months —, the one taken raised on the sunken strip. They
stay radios: the arrows move along them, the form sends the one taken, and the group is a
`role="radiogroup"` named by its label. For a few short options; a long list stays a list.

`range-input` takes a value along a scale: `min`, `max`, `step` (twig and vue). Its value
stands at the end of the label's line, in the page's locale and with the decimals the step
asks for — `0.05` shows two —, and `suffix` writes a word after it, never submitted. The
same text is the input's `aria-valuetext`. The browser draws the scale, in the accent:
arrows, Home and End move it. The vue one emits a number on every step, so a page can
recompute as the thumb goes; frozen, it shows its value in a readonly field.

Neither is wired to a Symfony form type yet: that is the forms package's to do.

## A frozen field

A frozen field holds a value someone may read and not change: settled, where `disabled` says
unavailable. It is never greyed: the value keeps the very contrast of an editable field, in
either scheme, and the field stays focusable and selectable — the forms package's reason is
IEC 62366, and it holds for any application. What changes is what invites writing: the frame
turns dashed, the pointer is no longer a text cursor, and the picker of a date and the
steppers of a number go. The focus ring stays.

The look hangs on `[readonly]` (`css/shapes/form/_state.scss`), so any `.form--input` or
`.form--textarea` carrying it gets it:

- **Twig** — `input_attr: 'readonly aria-readonly="true"'`, which is what the forms theme
  passes for a field Symfony's `disabled` option freezes.
- **Vue** — `readonly` on any input. A text, textarea, e-mail, url, password, number, date,
  time or datetime input takes it itself, and drops its `required`, which nobody could
  satisfy. A select, a radio group, a switch, a file, a code or an emoji, which HTML cannot
  make readonly, shows its value instead in a readonly text field holding **no name**, so
  nothing of it is submitted: the label of what is chosen, the files' names or the stored
  one (`modelValue` on a file input), the code, the emoji. A switch says
  `checkedLabel` / `uncheckedLabel`, "On" / "Off" when left empty — a switch is seldom "on"
  and "off", so name the two.

`readonly` guards nothing: a forged post carries what it likes, and a readonly text input is
submitted like any other. The server refuses the value — with Symfony's `disabled`, in the
forms package.

## A display value

Not a field: a label and what the record says, in the order of the fields so a record reads
as one block. The forms package's `DisplayValueType` draws it; written by hand it is

```html
<div class="form--group form--group--display">
    <span class="form--label">Created on</span>
    <span class="form--display-value">12 April 2026</span>
</div>
```

and `form--display-value--empty` with a dash when there is nothing — a blank reads as
something missing from the page. The line is the height of an input, its text starting where
the labels do; no frame, no ground, nothing to focus.

## A form's actions

A form's template never writes its row of buttons by hand: it calls `{{ form_actions(form) }}`, which draws the form's submit buttons — in the order they were built, the primary one last — in a `form--actions` row, inside the form, as before.

Whoever places the form may want them elsewhere — in a card's foot, a modal's (`page_actions`), a tunnel's —: it loads the form with `actions: false` and draws them there.

```twig
<section class="block block--card">
    <div class="block--body">
        {{ form_load(render_pass, form, '@front/forms/login_form.html.twig', { actions: false }) }}
    </div>
    <div class="block--footer">
        {{ form_actions(form, {
            outside: true,
            secondary: [{ icon: 'ph:bold/key', label: 'Forgot password?', href: path('password_forgot') }],
        }) }}
    </div>
</section>
```

- The buttons drawn outside send the form from there (`form="…"`, the form tag carrying an id): the browser sends the button that was pressed, a processor testing `isClicked()` reads it, and a form sent by script from a modal goes the same way.
- `secondary` are links — a way out: forgotten password, cancel, back —, at the start of the row; `target` opens one in a modal or a panel.
- The form's template is the same either way: what moves is decided by whoever places it, form by form, never for all of them at once.


### Sent only once it can be

A form built with `submit_when_valid: true` (symfony-forms, off by default) holds its submit buttons until every field holds a valid value, as the browser checks it: `required`, `pattern`, the type of the field. Each control's `validity` is read on every keystroke, which raises no `invalid` event: no error shows before the form is sent.

```php
$formProcessor->createForm(null, ['submit_when_valid' => true]);
```

- For a short form whose fields say all they need — a name, a code, an address —; a longer one is better sent and told what is missing.
- A field whose value is checked by the server alone (an email already taken) keeps the button free: only what the browser can check holds it.

## Fields on one line, one leading the other

An emoji before a title, a country code before a number: `form--line` around their rows, in the form's template, lays them on one line — the leading ones as wide as what they hold, the last taking the rest, their controls on one line whatever their labels say. Among columns it spans the line. The emoji picker stands there as a control: a square of a control's height, framed as a field.

```twig
<div class="form--line">
    {{ form_row(form.emoji) }}
    {{ form_row(form.title) }}
</div>
```

## A field set large

The one thing asked on a step — a name, an address — is set large with `row_attr: { class: 'form--group--hero' }`: the label a step up, the value written big. A code (`OtpInputType`) is drawn that way already, its cells across the field's width.

## Pairs of words

`form/key-value-input` edits pairs, a key and its value, as a sheet: one frame, a line a pair, the keys — monospace, muted — and their values in two columns, the last line the next pair written in place. Typed in, key or value, that line becomes a pair and a new one opens below; Enter goes to the next line, Backspace on an emptied line takes it off, a line's × too. A key written twice is said on the key as it is typed. The vue holds `[{ key, value }]` (a record `{ lang: 'fr' }` is read as its pairs); the twig field posts each line under its index, the last one blank, so without a script the next pair is still written and an emptied one dropped. `dynamic-form` draws the `key_value` kind with it.

## Words kept as tags

`form/tags-input` holds words as tags, each a `marker` of the field's `tone` and `glyph` — a state's or a category's, `cat-straw` —, its × at its end. Enter or the separator adds what is typed; Backspace on an empty entry takes the last tag back. The words offered narrow as the typing goes, in a list under the field — the field's own (`suggestions`, words or `{ value, label }`) and those a source answers (`suggestionsUrl`, asked with `?q=` once the typing pauses, answering words or `{ value, label }`, wrapped in `data` or `items` or not) —, the ones taken left out; arrows walk the list, Enter takes the word pointed at. Twig and vue draw the same markup and read what is typed the same way: the logic is written once, `TagsHelper`. The twig field posts one text, the words joined; the vue holds a list, posted joined too where a native form or `dynamic-form` sends it.

## One choice, searched

`form/search-select-input` chooses one option among too many to send with the form — a registry, a list of countries —: the select's trigger, a list under it headed by a search field, the field's own options (`options`, words or `{ value, label }`) and those a source answers as the words are typed (`optionsUrl`, asked with `?q=`, answering as the tags field's source does: `OptionsHelper`, written once for both). The value is a text, posted by a hidden input; the trigger shows its label — `valueLabel`, else the option holding it, else asked of the source. Not required, the list opens on « — », taking the choice back. Arrows walk the list, Enter takes, Escape goes back to the trigger. It takes over the former `select-search` component. symfony-forms' `SearchSelectInputType` draws it; it does not hold every option, so the value is the application's to check, by a constraint of its own.

## A colour

`form/color-input` holds a colour as `#rrggbb`: a swatch at the start of the field — the colour itself, the browser's picker under it —, its hex in monospace beside it, the field the form posts. What is typed is read as a colour once the field is left (`#abc`, `ABC` → `#aabbcc`, `ColorHelper`); what is not one is kept as typed for the form to refuse, the swatch crossed meanwhile. `swatches` offers colours under the field, a press each, the one held ringed. symfony-forms' `ColorInputType` draws it; `form_definition()` hands it as kind `color`.

## Yes or no, a number, from the server

`form_definition()` hands a switch (`SwitchInputType`) as kind `switch`, a checkbox (`CheckboxType`, `CheckboxInputType`) as `checkbox`, each with `checked` — on or off — and the `value` it posts while on; a number (`NumberType`, `NumberInputType`, `IntegerType`) as `number`, with `min`, `max` and `step` read from the field's `attr` — a whole number stepping by one unless it says —, and `stepper` where the field asks for its buttons. `dynamic-form` draws them with `form/switch-input`, `form/checkbox-input` and `form/number-input`; a toggle is held as a boolean — `values` may give it as `true`, `1`, `on`… — and posted as a drawn checkbox is: its value while on, nothing while off.

## What is attached to a field, whatever its kind: the extensions

A field has two natures. Its **kind** — what it holds and how it is written: a text, a number, a choice, a colour — is the closed list of the norm. What is **attached** to it — its earlier versions, an expression in place of its value, tomorrow a comment, a translation — is orthogonal to the kind, cumulable, and never the field's business: it is declared once, as a kind is, and the field's base draws it for every field.

One key carries it, on every kind (`field_base.schema.json`, `extensions`), one schema per extension in the norm (`extension_<name>.schema.json`), one option on every Symfony type (`extensions`, FieldExtensionsTypeExtension), one component per extension in the design system (`form/extension/<name>`), listed by the inventory under `form/extension`:

```php
->add('content', CodeInputType::class, [
    'extensions' => [
        'versions'   => ['url' => '/_api/template/versions/__id__'],
        'expression' => ['language' => 'jinja', 'pattern' => '\\{[{%]'],
    ],
])
```

Each extension is a tagged service (`FieldExtensionInterface`: its name, what it takes, what it does to the form's building and view) and an entry of the browser's registry (`FieldExtensionsHelper`, `FIELD_EXTENSIONS`: its component, where it stands — a header, a footer, the end of the control's frame —, its order). An application declares its own the same way, with the same four faces, and it is drawn like the design system's. The twig theme draws them in `form_row`, under the control it reaches by its id; the vue base (`_abstract/form-field`) draws them around `field_control`, given the field's value and giving it back; `dynamic-form` hands each field its `extensions` and provides what they may ask of the form (`dynamicFormContext`: the record sent, the saves, the components handed over). Extensions never touch the control's DOM, only the field's value: that is what lets them stack. One exception, on the twig side alone: an extension standing at the end of the frame (`end`) is drawn after the field and moves itself there, the control's frame and itself wrapped in one row (`form--control--ended`), which the vue base draws from the start.

**Versions** (`form/extension/versions`): the earlier versions of what the field holds, read at `url` — the record's id where the form's action has it (`__id__`) —, answering `[{ label, content, date, author }]`, the latest first, without the current one. The field's footer: the version read, the draft first and « current version » until it differs; a version chosen is shown in the field and compared with the draft (`diff-text`); « take this version back » makes it the draft without saving. The draft is never lost; the versions are read again once the form is saved, the page staying.

**Open** (`form/extension/open`): what the value designates — a pipeline, a scenario, a content type — opened from the field, at `url`, the value where it says `__value__` (encoded), the record's id where it says `__id__`, in a new tab, a modal or a panel (`in`: `tab`, the default, `modal`, `panel` — not `target`, which every extension of a page's field is given). A button at the end of the field's frame, glued to it, its tooltip `label` (« Open » by default); pressed only while the field holds a value. On any kind.

```php
'extensions' => ['open' => ['url' => '/projects/'.$projectId.'/pipelines/__value__/editor', 'in' => 'tab']]
```

**Expression** (`form/extension/expression`): an expression in place of the value — a template computing it on each run. A strip under the field switches it to an editor of `language` (the one the form hands over for code when it has one, a text area else) and back; the field starts as an expression when its value matches `pattern`, and gives the value kept before back on the way back. The value is sent under the field's name, as text, whichever it is: a number's or a switch's transformers never see it — an expression held is shown as it is, an expression sent is read by a text field put in the field's place. On a text, a number, a choice, a switch; not on pairs, tags or a colour.

**A value of its own.** An extension may hold a value beside the field's, never touching it — whether the field enters a test matrix. It says so by its `value` option (`ValuedFieldExtensionInterface`, `AbstractValuedFieldExtension`; in the norm, `value` in its schema): the definition hands it over with the rest, and it comes back under `<field>__<extension>` — `slot_configs_form[model__toggle]`. The form reads it there before the fields are given what was sent, out of the field's transformers and without an extra field, as the extension holds it (`readValue()`: « 1 » a yes), refuses on the field what the extension says is wrong (`validateValue()`), and keeps it for whoever processes the form: `FieldExtensions::submitted($form, 'model', 'toggle')` — what was not sent being the value the field gave it. In the browser, `dynamic-form` holds those values in its context (`dynamicFormContext.extensionValues`) and posts them with the fields (`formDefinitionData`, a yes or no as « 1 » or « 0 »); on a page's field (the twig theme), the extension writes it in a hidden input of that name.

**Toggle** (`form/extension/toggle`): a yes or no of the field's own — entered in a test matrix, pinned —, its glyph alone (`icon`) in the field's first strip — beside an expression's switch, a version's choice —, its own strip when there is none: lit while on, `label` under the pointer, pressed to switch.

```php
'extensions' => ['toggle' => ['value' => true, 'icon' => 'ph:bold/flask', 'label' => 'In the test matrix']]
```

## Fields that follow another

Two options, on any field of a Symfony form (symfony-forms), carried by the definition (`field_base.schema.json`) and honoured by both faces — `dynamic-form` in the browser, the twig theme with the loader's form:

- **Shown for some values of another** — `visible_when: ['field' => 'scope', 'in' => ['named']]` (`visibleWhen`): the field is shown while the other one, named as the definition names fields, holds one of those values, and hidden as soon as it does not, without saving. **Hidden, it is sent empty**: what it held is not posted, and comes back if it is shown again before sending. The server reads what it is sent as it always does — it is never told a field was hidden.
- **Options following another** — `options_url` with `__field:<name>__` where that field's value goes (`optionsUrl`), on a select (`SelectInputType`) or a searched select (`SearchSelectInputType`): the options are read again at that address — answering words or `{ value, label }` — as soon as the field it names changes. A select whose value is no longer among them takes the first; a searched select's value is dropped. While a field named is empty, there is no address: a select shows nothing, a searched select asks no source.

```php
$builder->add('scope', SelectInputType::class, ['choices' => $scopes]);
$builder->add('scope_name', TextInputType::class, ['visible_when' => ['field' => 'scope', 'in' => ['named']]]);
$builder->add('pipeline', SearchSelectInputType::class, ['options_url' => '/_api/pipeline/options']);
$builder->add('version', SelectInputType::class, [
    'choices' => $versionsOfTheSavedPipeline,
    'options_url' => '/_api/pipeline/versions?pipeline=__field:pipeline__',
]);
```

The choices a select is **built** with are still what Symfony accepts when it is sent: a value read from the address and not among them is refused. A form whose choices follow another field builds them from what is sent (`PRE_SUBMIT`), not only from what was saved.

## A number on a knob

`form/knob-input` turns a number on a knob, as a studio's console holds its settings — for a rich screen whose readers know what each setting does: small where a slider is long, several side by side in a `cluster`. Its label is a word under it, the value said in its place while it is turned, pointed at or focused; what it is for (`help`) is its tooltip's (`data-tooltip`, its label the tooltip's title). Dragged up and down — finer with Shift —, turned by the arrows, the page keys, Home and End, and by the wheel once it has the focus only: a page scrolled over a row of knobs changes none of them. Its arc is lit from its `origin` — its least, or the middle of its scale for a balance —, drawn from three angles (`--knob-angle`, `--knob-arc-start`, `--knob-arc-sweep`), straight proportions of the scale that the twig template, the vue twin and the script compute alike (`KnobHelper`). The value is held by a hidden control, told each step (`input`) and once let go (`change`): its form hears it as any field (`form-field:change`). Double-clicked — its caption or itself —, or Enter pressed on it, its caption becomes an entry its value is typed into: a point or a comma, its word let be (`knobParsed`); Enter or leaving it sets it on the scale, Escape lets it be; the entry tells nothing of its own, the control tells the value set. `mini`: half its size, its ring alone — no knob inside it, no word under it —, for a dense row of settings; its label and what it is for its tooltip's, its label still its name for whoever reads the page aloud, its value said under it, over what follows, while it is turned, pointed at or typed in. From symfony-forms, `KnobInputType`, kind `knob` in a definition.

## Fields that hear one another

A field tells its form each time it changes: `form-field:change` (the loader's `FORM_FIELD_CHANGE`, `FormFieldChangeHelper`), bubbling from the field's own element with `{ name, value, previous, settled, reaction }` — its posted name, what it holds, what it held, whether the gesture is over (a slider dragged tells each step, then the last again, settled), whether it changed itself in answer to another. The same event from both faces: a field drawn by the server (`Field`) and a vue's (`form-field`) both watch their own controls and tell it; a collection tells it when its list changes — an item added, taken off, moved.

Another field of the form listens on the form (`formFieldChangeListen`) and answers by changing **itself alone** — its own value, as if written in it —, then says so as a reaction (`tellFieldReaction`): what answers changes leaves reactions alone, so no change is answered twice. Nothing writes into the form from outside, and nothing is declared on the server: this is comfort in the browser, and a rule that must hold whatever the browser did is the form processor's to apply again on saving.

Such a field is one its application standardised and named (`variant`, symfony-forms): `dynamic-form` draws it with the component handed under that name (`fieldComponents`), which extends the generic one and adds what it hears. Several fields answering in one tick each keep their change: a collection and a group hold what they last emitted until it is handed back.

## A label not shown

`label_hidden` on a field (`'label_hidden' => true` on the Symfony form) draws its label and hides it from sight — what stands over the field already names it: the one field under a heading, the first of an item under its list's label. Never `label: false` for that: the label stays the field's name for whoever reads the page aloud, and for an agent. One class on the field's group, the same for both faces (`form--group--label-hidden`: the group itself in `dynamic-field`, its row in the form theme). A switch or a checkbox, worded by its own label, keeps it shown.

## A form in parts, an item of several fields

Two shapes a form takes beyond a list of fields, each said once on the Symfony form (symfony-forms), carried by the definition and drawn the same by both faces — the twig theme with the loader's form, `dynamic-form` in the browser:

- **In parts** — `'section' => 'left'` on a field (`section`, the form's `sections`): the fields of a part that follow one another stand together under its heading (`form--section`), parts that follow one another side by side as the room allows (`form--zones`), a field of no part where it stands. A part whose fields are all hidden (`visible_when`) is hidden with them. One rule, written twice and tested on both sides: symfony-forms' `FormSectionHelper` and `formDefinitionLayout()`.
- **An item of several fields** — a collection whose `entry_type` is a `GroupInputType` (kind `group`, its `fields`): each item a record, its fields drawn in a frame of their own (`form--fields`, `data-form-group`), as many items as wanted, added, taken off and moved as any collection's. Each item is then a block of its own (`blocks` on `collection-input`, both twins): its fields the block's body, what is done to it the block's aside — a column at its side behind the block's separator, off at its top, up and down under it. A collection whose items a vue draws itself takes the same look by the same `blocks`. A field of a group following another (`visible_when`) follows a field of the same item. Posted `form[factors][0][kind]`; an error comes back under the field of the item it is about.

```php
$builder->add('factors', CollectionInputType::class, [
    'entry_type' => FactorType::class,   // its parent: GroupInputType
    'prototype_data' => ['kind' => 'schedule', 'weight' => 50],
]);
```

A group holds single fields — no group, no collection in one —, and stands in a collection only: the norm knows no group as a form's own field.

## A field standardised

A field of an application is a field of the design system with its defaults preset. Its vue face extends the generic component and sets the defaults of its props, its own template id over the generic markup — nothing drawn, nothing behaved of its own:

```js
export default {
  extends: TagsInput,
  template: '#vue-template-…-stamps-input-stamps-input',
  props: {
    tone: { type: String, default: 'cat-straw' },
    glyph: { type: String, default: 'ph:bold/tag' }
  },
  methods: {
    // A default no prop can hold — a route of the application.
    getSuggestionsUrl() {
      return this.suggestionsUrl ?? this.app.getServiceOrFail(RoutingService).generate('api_stamp_list');
    }
  }
};
```

and its `.vue.twig` only extends the generic one's. Its server face is a `FormType` whose parent is the generic type (symfony-forms, « A field standardised »). The demo's `demo-stamps-input` and `DemoStampsInputType` are one.

## Words offered while one types

`text-input`, `textarea-input` and the composer take `completions`: words offered once the sign calling them is typed at the start of a word — `@` someone, `#` a channel, `/` a command —, in a list against the field. The arrows choose, Enter or Tab puts the word in, Escape leaves the list; Enter on a word typed whole does what it does in the field, so a command is sent as it is finished.

```twig
{{ vue(render_pass, '@WexampleSymfonyDesignSystemBundle/components/form/textarea-input', {
    name: 'note',
    completions: [
        { trigger: '#', label: 'Channels', items: [{ value: 'design', description: 'What the pages look like' }] },
    ],
}) }}
```

An item is a `value` — what is put in, after the sign —, and how it is shown: `label`, `description`, `hint` at the end of the line, `avatar`. A source may cap how many it offers (`max`). Another field takes it with `WithCompletionVueMixin`: it says how the text completed is taken (`applyCompletion`), draws `completion-list` and hands over the caret's events.

## A field edited in place

`form/inline-edit` edits one field of a form of the application where its value is shown — a title in a bar, a name in a row —: the frame of a field holding what the page gives it (its default slot: a select, a value; the value alone else), a pencil after it and the page's own actions last (`actions` slot). Pressed, the frame holds the field instead, its ✓ and ✕ in it; Enter saves, Escape lets go. The form is a Symfony form handed over by symfony-forms' `form_definition()` rather than drawn: the vue sends its fields as the drawn form would be, to its processor, which validates, saves and notifies; what it refuses is said under the frame, the field kept open, and `saved` gives the new value once it is in.

```twig
{{ vue(render_pass, '@WexampleSymfonyDesignSystemBundle/components/form/inline-edit', {
    form: form_definition(step_title_form, { id_placeholder: '__id__' }),
    field: 'title',
    id: step.id,
}) }}
```

`id` goes where the form's address holds the placeholder: one form serves every entity a page shows. Without `form` nor `saver`, the frame and what it shows, no pencil — a reader who may not change the value.

`saver` stands for the form where no form of the application saves the value — a record another server keeps —: a function given what was typed, settled once it is saved, thrown with the reason to say when it is refused. `required` and `max-length` then say what a form says of its own field.

`bare` reads the value as the text it is — a title in a header —: no frame, the pencil after it under the pointer, the frame of a field only while it is edited. A layout making the form for every page it draws hands it with symfony-forms' `form_definition_for(form_class, data)`.
