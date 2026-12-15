import { tagsJoin, tagsSplit, tagsUnique } from './TagsHelper';
import { fieldExpressionMatches } from './FieldExpressionHelper';
import AdaptiveService from '@wexample/symfony-loader/js/Services/AdaptiveService';
import LocaleService from '@wexample/symfony-loader/js/Services/LocaleService';

// A form of the application handed to a vue (`form_definition()`, symfony-forms'
// FormDefinitionBuilder) as the json-schema norm describes one (`web/form.schema.json`,
// copied in `schemas/web/`): its fields in order, each of a kind, where it is
// sent. Sent as the drawn form would be — to the form's processor, which
// validates, saves and answers (`form_submit_response.schema.json`). What
// `inline-edit` and `dynamic-form` share.

// What `form_definition(form, { id_placeholder })` puts where the entity's id
// stands in the address.
export const FORM_DEFINITION_ID_PLACEHOLDER = '__id__';

// Where an address takes another field's value: `__field:<name>__`.
const FORM_DEFINITION_FIELD_PLACEHOLDER = /__field:([A-Za-z0-9_.-]+)__/g;

// Whether a field is shown, the form's values as they stand: always, unless
// it follows another (`visible_when`), then while that one holds one of the
// values given.
export function formDefinitionVisible(field: { visible_when?: { field: string; in: string[] } }, values: Record<string, unknown>): boolean {
  const when = field.visible_when;

  if (!when) {
    return true;
  }

  const value = values[when.field];

  return when.in.includes(value === null || value === undefined ? '' : String(value));
}

// The fields an address follows (`__field:<name>__`).
export function formDefinitionUrlFields(url: string | null | undefined): string[] {
  return [...(url ?? '').matchAll(FORM_DEFINITION_FIELD_PLACEHOLDER)].map((match) => match[1]);
}

// What a drawn form holds for one of its fields, by the name the definition
// gives it — the last part of the name it is sent under (`slot[scope]`).
export function formElementFieldValue(form: Element | null, name: string): string {
  const controls = [...(form?.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>('[name]') ?? [])]
    .filter((control) => control.name === name || control.name.endsWith(`[${name}]`));
  const chosen = controls.find((control) => !(control instanceof HTMLInputElement) || !['radio', 'checkbox'].includes(control.type) || control.checked);

  return chosen?.value ?? '';
}

// The same, the drawn form's values read for the fields the address names.
export function formElementResolveUrl(url: string | null | undefined, form: Element | null): string | null {
  return formDefinitionResolveUrl(url, Object.fromEntries(formDefinitionUrlFields(url).map((name) => [name, formElementFieldValue(form, name)])));
}

// An address the form's values put in where it says `__field:<name>__`;
// null while one of them is empty — nothing to follow yet.
export function formDefinitionResolveUrl(url: string | null | undefined, values: Record<string, unknown>): string | null {
  if (!url) {
    return null;
  }

  let empty = false;
  const resolved = url.replace(FORM_DEFINITION_FIELD_PLACEHOLDER, (match, name) => {
    const value = values[name];

    if (value === null || value === undefined || value === '') {
      empty = true;

      return '';
    }

    return encodeURIComponent(String(value));
  });

  return empty ? null : resolved;
}

export type FormDefinitionChoice = { label: string; value: string | null; options?: FormDefinitionChoice[] };

export type FormDefinitionField = {
  type: string;
  name: string;
  label?: string;
  // The name its application gives it, a field standardised (`field_base.schema.json`).
  variant?: string;
  // Its label not shown, still its name (`field_base.schema.json`).
  label_hidden?: boolean;
  placeholder?: string | null;
  required?: boolean | null;
  min_length?: number;
  max_length?: number;
  pattern?: string;
  value?: string | null;
  rows?: number;
  // What is attached to the field whatever its kind, by name (`field_base.schema.json`).
  extensions?: Record<string, Record<string, unknown>>;
  // Shown only while another field holds one of these values (`field_base.schema.json`).
  visible_when?: { field: string; in: string[] };
  // The part of the form it stands in, by its name (`field_base.schema.json`).
  section?: string;
  choices?: FormDefinitionChoice[];
  multiple?: boolean;
  // A key-value field's value: its pairs, in order (`key_value_input.schema.json`).
  pairs?: FormDefinitionPair[];
  // A tags field's value, its words, and how it offers and draws them
  // (`tags_input.schema.json`).
  tags?: string[];
  separator?: string;
  suggestions?: { value: string; label: string }[];
  suggestions_url?: string;
  tone?: string;
  glyph?: string;
  // A searched select's own options, its source and the label of its value
  // (`search_select_input.schema.json`); a select's, the source its choices
  // are read again at (`select_input.schema.json`) — another field's value
  // where it says `__field:<name>__`.
  options?: { value: string; label: string }[];
  options_url?: string;
  value_label?: string;
  // Yes or no: whether it is on (`switch_input.schema.json`, `checkbox_input.schema.json`).
  checked?: boolean;
  // What a frozen switch says of its two states (`switch_input.schema.json`).
  checked_label?: string | null;
  unchecked_label?: string | null;
  // Where a knob's arc starts; a knob half its size, its ring alone
  // (`knob_input.schema.json`).
  origin?: number | null;
  mini?: boolean;
  // A number's bounds and step (`number_input.schema.json`).
  min?: number;
  max?: number;
  step?: number | 'any';
  stepper?: boolean;
  // A colour's offered colours (`color_input.schema.json`).
  swatches?: { value: string; label: string }[];
  // A collection: the field each item is, each item's value, what one added
  // starts from (`collection_input.schema.json`).
  entry?: FormDefinitionField;
  items?: unknown[];
  // A group: its fields, each a single one (`group_input.schema.json`).
  fields?: FormDefinitionField[];
  template?: unknown;
  allow_add?: boolean;
  allow_delete?: boolean;
  // Each item a block of its own; unsaid, so for a group entry (`collection_input.schema.json`).
  blocks?: boolean;
};

export type FormDefinitionPair = { key: string; value: string };

export const FORM_DEFINITION_KIND_KEY_VALUE = 'key_value';

export const FORM_DEFINITION_KIND_TAGS = 'tags';

export const FORM_DEFINITION_KIND_COLLECTION = 'collection';

// Several fields held together as one value, an item of a collection
// (`group_input.schema.json`): a record, each of its fields by its name.
export const FORM_DEFINITION_KIND_GROUP = 'group';

// The kinds saying yes or no: held as a boolean, posted as a drawn checkbox is.
export const FORM_DEFINITION_KINDS_TOGGLE = ['switch', 'checkbox'];

// The kinds whose value is not a text: held as the form holds them
// (`formDefinitionStartValue`), not as the definition's `value`.
export const FORM_DEFINITION_KINDS_HELD = [FORM_DEFINITION_KIND_KEY_VALUE, FORM_DEFINITION_KIND_TAGS, FORM_DEFINITION_KIND_COLLECTION, ...FORM_DEFINITION_KINDS_TOGGLE];

// What a yes or no given in `values` says: a boolean, or the words a record
// or a query holds it as.
export function formDefinitionChecked(raw: unknown): boolean {
  if (typeof raw === 'string') {
    return !['', '0', 'false', 'off', 'no'].includes(raw.trim().toLowerCase());
  }

  return Boolean(raw);
}

export type FormDefinition = {
  name: string;
  action: string;
  method?: string;
  token: { name: string; value: string } | null;
  fields: FormDefinitionField[];
  // Its parts, each its name and heading (`form.schema.json`).
  sections?: { name: string; label: string }[];
};

// How a form's fields are laid: one of no part where it stands, the fields
// of a part that follow one another together under its heading, parts that
// follow one another side by side (`zones`) — symfony-forms'
// FormSectionHelper, which lays the form theme's rows the same. Laid on
// every field, then the ones not shown taken out: a part left with none, and
// parts side by side left with none, hidden with them — as the loader's form
// hides them in a drawn form.
export type FormDefinitionLayoutItem =
  | { key: string; field: FormDefinitionField }
  | { key: string; zones: { name: string; label: string; fields: FormDefinitionField[] }[] };

export function formDefinitionLayout(form: FormDefinition, shown: (field: FormDefinitionField) => boolean): FormDefinitionLayoutItem[] {
  const labels = Object.fromEntries((form.sections ?? []).map((section) => [section.name, section.label]));
  const layout: FormDefinitionLayoutItem[] = [];

  (form.fields ?? []).forEach((field) => {
    const last = layout[layout.length - 1];

    if (!field.section) {
      layout.push({ key: `field:${field.name}`, field });

      return;
    }

    const zones = last && 'zones' in last ? last : { key: `zones:${field.name}`, zones: [] };

    if (zones !== last) {
      layout.push(zones);
    }

    const zone = zones.zones[zones.zones.length - 1];

    if (zone && zone.name === field.section) {
      zone.fields.push(field);
    } else {
      zones.zones.push({ name: field.section, label: labels[field.section] ?? field.section, fields: [field] });
    }
  });

  return layout
    .map((item) => ('zones' in item
      ? { ...item, zones: item.zones.map((zone) => ({ ...zone, fields: zone.fields.filter(shown) })).filter((zone) => zone.fields.length) }
      : item))
    .filter((item) => ('zones' in item ? item.zones.length > 0 : shown(item.field)));
}

// What the processor refused: each field's errors by the field's own name,
// the form's own beside them.
export type FormDefinitionErrors = {
  fields: Record<string, string[]>;
  form: string[];
};

export type FormDefinitionAnswer = {
  ok: boolean;
  payload: any;
  errors: FormDefinitionErrors;
};

export function formDefinitionField(form: FormDefinition, name: string): FormDefinitionField | null {
  return form.fields?.find((field) => field.name === name) ?? null;
}

// A field's name as it is sent, under the form's: `form[field]`.
export function formDefinitionFullName(form: FormDefinition, name: string): string {
  return form.name ? `${form.name}[${name}]` : name;
}

// A key-value field's pairs, given as its pairs or as a record
// `{ lang: 'fr' }`: the pairs, each a key and its text.
export function formDefinitionPairs(value: unknown): FormDefinitionPair[] {
  if (Array.isArray(value)) {
    return value.map((pair) => ({ key: String(pair?.key ?? ''), value: String(pair?.value ?? '') }));
  }

  if (value && typeof value === 'object') {
    return Object.entries(value as Record<string, unknown>).map(([key, text]) => ({ key, value: String(text ?? '') }));
  }

  return [];
}

// A field's value as the form holds it: the one given, or the field's own —
// pairs, words, a yes or no, a collection's items each as its entry holds
// one, a group's record, a text.
export function formDefinitionStartValue(field: FormDefinitionField, given: unknown = undefined): unknown {
  if (field.type === FORM_DEFINITION_KIND_KEY_VALUE) {
    return formDefinitionPairs(given !== undefined ? given : field.pairs);
  }

  if (field.type === FORM_DEFINITION_KIND_TAGS) {
    const tags = given !== undefined ? given : field.tags;

    return Array.isArray(tags) ? [...tags] : tagsSplit(String(tags ?? ''), field.separator ?? ',');
  }

  if (FORM_DEFINITION_KINDS_TOGGLE.includes(field.type)) {
    return formDefinitionChecked(given !== undefined ? given : field.checked);
  }

  if (field.type === FORM_DEFINITION_KIND_COLLECTION) {
    const items = given !== undefined ? given : field.items;

    return (Array.isArray(items) ? items : []).map((item) => (field.entry ? formDefinitionStartValue(field.entry, item) : String(item ?? '')));
  }

  // A record, each field of the group as it holds its own: from the record
  // given, by the field's name, else the field's own value.
  if (field.type === FORM_DEFINITION_KIND_GROUP) {
    const record = given && typeof given === 'object' && !Array.isArray(given) ? given as Record<string, unknown> : {};

    return Object.fromEntries((field.fields ?? []).map((inner) => [
      inner.name,
      formDefinitionStartValue(inner, inner.name in record ? record[inner.name] : undefined)
    ]));
  }

  return String((given !== undefined ? given : field.value) ?? '');
}

// What an item added to a collection starts from: its example, or its
// entry's empty value.
export function formDefinitionCollectionTemplate(field: FormDefinitionField): unknown {
  if (field.template !== undefined && field.template !== null) {
    return field.entry ? formDefinitionStartValue(field.entry, field.template) : field.template;
  }

  return field.entry ? formDefinitionStartValue({ ...field.entry, value: null, checked: false, pairs: [], tags: [], items: [] }) : '';
}

// A field's value put in the data under its full name, as the drawn field
// posts it: pairs and items each under its index, a group's fields each
// under its name, words joined, a yes only while it is on, an expression as
// the text it is.
export function formDefinitionAppend(data: FormData, name: string, field: FormDefinitionField, value: unknown): void {
  if (field.type === FORM_DEFINITION_KIND_KEY_VALUE) {
    const pairs = formDefinitionPairs(value);

    pairs.forEach((pair, index) => {
      data.append(`${name}[${index}][key]`, pair.key);
      data.append(`${name}[${index}][value]`, pair.value);
    });

    // None: sent empty, so the pairs it held are taken off.
    if (!pairs.length) {
      data.append(name, '');
    }

    return;
  }

  if (field.type === FORM_DEFINITION_KIND_COLLECTION) {
    const items = Array.isArray(value) ? value : [];

    // None: nothing sent, which the form reads as a list emptied — a text
    // under the name would be refused, the collection taking a list.
    items.forEach((item, index) => formDefinitionAppend(data, `${name}[${index}]`, field.entry ?? { type: 'text', name: field.name }, item));

    return;
  }

  // Each field of the group under the group's name, as it would be posted
  // alone under the form's; one hidden by the field of the group it follows
  // (`visible_when`) posted empty, what it held dropped.
  if (field.type === FORM_DEFINITION_KIND_GROUP) {
    const record = value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};

    (field.fields ?? []).forEach((inner) => {
      formDefinitionAppend(data, `${name}[${inner.name}]`, inner, formDefinitionVisible(inner, record) ? record[inner.name] : '');
    });

    return;
  }

  if (field.type === FORM_DEFINITION_KIND_TAGS) {
    const list = Array.isArray(value) ? value : String(value ?? '').split(field.separator ?? ',');

    data.append(name, tagsJoin(tagsUnique(list), field.separator ?? ','));

    return;
  }

  // An expression in the value's place (`extensions.expression`): sent as
  // the text it is, whatever the kind would have posted.
  if (fieldExpressionMatches(field.extensions?.expression?.pattern as string, value)) {
    data.append(name, String(value));

    return;
  }

  // Its value while it is on, nothing while it is off: what a drawn
  // checkbox posts, which the form reads back as off.
  if (FORM_DEFINITION_KINDS_TOGGLE.includes(field.type)) {
    if (formDefinitionChecked(value)) {
      data.append(name, String(field.value ?? '1'));
    }

    return;
  }

  if (value !== null && value !== undefined && typeof value !== 'object') {
    data.append(name, String(value));
  }
}

// The values a field's extensions hold of their own — an extension whose
// definition carries `value` (`field_base.schema.json`): whether the field
// enters a test matrix —, each under `<field>__<extension>`, beside the
// field; a yes or no as « 1 » or « 0 ».
export function formDefinitionExtensionKey(field: string, extension: string): string {
  return `${field}__${extension}`;
}

// The one given in `values`, by that key, wins over the definition's — as a
// field's own value does: one definition drawn for many records, each its own.
export function formDefinitionExtensionValues(field: FormDefinitionField, values: Record<string, unknown> = {}): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(field.extensions ?? {})
      .filter(([, options]) => options && typeof options === 'object' && Object.prototype.hasOwnProperty.call(options, 'value'))
      .map(([extension, options]) => {
        const key = formDefinitionExtensionKey(field.name, extension);

        return [key, key in values ? values[key] : options.value ?? null];
      })
  );
}

export function formDefinitionAction(form: FormDefinition, id: string | null = null): string {
  return id ? form.action.replace(FORM_DEFINITION_ID_PLACEHOLDER, id) : form.action;
}

// Every field with its value — the one given in `values`, by the field's
// name, or the form's own —, and the token.
export function formDefinitionData(form: FormDefinition, values: Record<string, unknown> = {}): FormData {
  const data = new FormData();

  // Each field with the value given, or its own: a text as it stands —
  // none, nothing sent —, any other as the form holds it.
  (form.fields ?? []).forEach((field) => {
    const own = FORM_DEFINITION_KINDS_HELD.includes(field.type) ? formDefinitionStartValue(field) : field.value;

    formDefinitionAppend(data, formDefinitionFullName(form, field.name), field, field.name in values ? values[field.name] : own);

    // What its extensions hold, as given — none, sent empty.
    Object.entries(formDefinitionExtensionValues(field, values)).forEach(([key, value]) => {
      const sent = typeof value === 'boolean' ? (value ? '1' : '0') : (value === null || value === undefined ? '' : String(value));
      data.append(formDefinitionFullName(form, key), sent);
    });
  });

  if (form.token) {
    data.append(formDefinitionFullName(form, form.token.name), form.token.value);
  }

  return data;
}

// Sent, the answer read: what the processor refused translated as a drawn
// form's errors are, or that it could not be sent; what it said, told.
export async function submitFormDefinition(
  app: any,
  form: FormDefinition,
  { id = null, values = {}, failedMessage }: { id?: string | null; values?: Record<string, unknown>; failedMessage: string }
): Promise<FormDefinitionAnswer> {
  const payload = await app.getServiceOrFail(AdaptiveService).requestData(formDefinitionAction(form, id), {
    method: form.method ?? 'POST',
    body: formDefinitionData(form, values)
  });

  if (!payload || payload.ok === false) {
    return { ok: false, payload, errors: readFormDefinitionErrors(app, form, payload, failedMessage) };
  }

  notifyFormDefinition(app, payload);

  return { ok: true, payload, errors: { fields: {}, form: [] } };
}

// The answer's errors (`form.errors`, the fields under their full names)
// read back by the fields' own names, in the page's words.
export function readFormDefinitionErrors(app: any, form: FormDefinition, payload: any, failedMessage: string): FormDefinitionErrors {
  const locale = app.getServiceOrFail(LocaleService);
  const translate = (messages: string[] = []) => messages.map((message) => locale.trans(message, {}, payload?.translations ?? {}));
  const errors = payload?.form?.errors;
  const fields: Record<string, string[]> = {};

  (form.fields ?? []).forEach((field) => {
    const messages = errors?.fields?.[formDefinitionFullName(form, field.name)];

    if (messages?.length) {
      fields[field.name] = translate(messages);
    }
  });

  const formErrors = translate(errors?.form ?? []);

  // Refused with nothing said, or never answered: that it was not saved.
  if (!formErrors.length && !Object.keys(fields).length) {
    formErrors.push(failedMessage);
  }

  return { fields, form: formErrors };
}

export function notifyFormDefinition(app: any, payload: any): void {
  const notification = payload?.notification;

  if (notification) {
    app.services.toast?.show({
      type: notification.type,
      message: app.getServiceOrFail(LocaleService).trans(notification.message, {}, payload.translations ?? {})
    });
  }
}
