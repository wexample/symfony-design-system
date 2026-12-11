import { FORM_FIELD_HOST, FORM_FIELD_READY } from '@wexample/symfony-loader/js/Constants/FormEvents';

// The field of the page an extension stands in (js/Class/Field), as the
// extension uses it: its value read, followed and written, its name, its
// form's, its control set aside for what stands in for it.
export type FieldExtensionHost = {
  el: HTMLElement;
  fieldName: string;
  fieldValue: unknown;
  formName: string | null;
  onFieldChange(listener: (value: unknown) => void): () => void;
  writeFieldValue(value: unknown): void;
  setControlAside(aside: boolean): void;
};

// The field an extension drawn by the server stands in, handed to `found`
// once: asked of the page from the extension's own element — the field
// holding it answers (FORM_FIELD_HOST) —, or heard as it gets ready
// (FORM_FIELD_READY) when the extension is there first. Never looked up by
// an id. Returns the way to stop waiting.
export function fieldExtensionHost(el: HTMLElement, found: (field: FieldExtensionHost) => void): () => void {
  const asked = new CustomEvent(FORM_FIELD_HOST, { bubbles: true, detail: { field: null as FieldExtensionHost | null } });

  el.dispatchEvent(asked);

  if (asked.detail.field) {
    found(asked.detail.field);

    return () => {};
  }

  const onReady = (event: Event): void => {
    const field = (event as CustomEvent).detail?.field as FieldExtensionHost | undefined;

    if (field?.el?.contains(el)) {
      document.removeEventListener(FORM_FIELD_READY, onReady);
      found(field);
    }
  };

  document.addEventListener(FORM_FIELD_READY, onReady);

  return () => document.removeEventListener(FORM_FIELD_READY, onReady);
}
