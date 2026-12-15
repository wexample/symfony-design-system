<script>
import TextInput from '../text-input/text-input.vue';
import TextareaInput from '../textarea-input/textarea-input.vue';
import SelectInput from '../select-input/select-input.vue';
import KeyValueInput from '../key-value-input/key-value-input.vue';
import TagsInput from '../tags-input/tags-input.vue';
import SearchSelectInput from '../search-select-input/search-select-input.vue';
import ColorInput from '../color-input/color-input.vue';
import SwitchInput from '../switch-input/switch-input.vue';
import CheckboxInput from '../checkbox-input/checkbox-input.vue';
import NumberInput from '../number-input/number-input.vue';
import RangeInput from '../range-input/range-input.vue';
import KnobInput from '../knob-input/knob-input.vue';
import RadioInput from '../radio-input/radio-input.vue';
import CollectionInput from '../collection-input/collection-input.vue';
import { formDefinitionCollectionTemplate, formDefinitionResolveUrl, formDefinitionVisible } from '../../../js/Helper/FormDefinitionHelper';

// One field of a form's definition (`field.schema.json`), drawn by the field
// of its kind: a text and what the browser checks the shape of, several
// lines, a choice — in a list or shown at once —, words, pairs, a yes or no,
// a number — or one along a scale, on a slider or a knob —, a collection — whose
// items are each this same field again, for its entry: one field, or
// several held together — a group, each of its fields this same field, one
// shown for some values of another following a field of the same group, of
// the same item. A kind the norm adds
// and no field here draws is drawn as a text; a kind the form was handed
// (`dynamicFormContext.components`, code from symfony-coding) by its own, and
// a field its application named (`variant`) by the component handed under
// that name.
export default {
  // Named, for a collection's items to draw themselves with it.
  name: 'DynamicField',

  template: '#vue-template-wexample-symfony-design-system-bundle-components-form-dynamic-field-dynamic-field',

  components: {
    TextInput,
    TextareaInput,
    SelectInput,
    KeyValueInput,
    TagsInput,
    SearchSelectInput,
    ColorInput,
    SwitchInput,
    CheckboxInput,
    NumberInput,
    RangeInput,
    KnobInput,
    RadioInput,
    CollectionInput
  },

  inject: {
    dynamicFormContext: {
      default: null
    }
  },

  emits: ['update:modelValue'],

  props: {
    field: {
      type: Object,
      required: true
    },
    modelValue: {
      type: null,
      default: null
    },
    // The name it is sent under, which its errors come back by.
    name: {
      type: String,
      default: null
    },
    // The errors said of a name, the form's.
    errorsOf: {
      type: Function,
      default: () => []
    },
    readonly: {
      type: Boolean,
      default: false
    },
    // The form's whole draft, for a handed kind reading another field.
    draft: {
      type: Object,
      default: () => ({})
    },
    // An item of a collection: no label, no help — the collection says them.
    bare: {
      type: Boolean,
      default: false
    }
  },

  data() {
    return {
      // A group's record as last emitted, until the one holding it hands it
      // back (`setGroupValue`).
      pendingRecord: null
    };
  },

  watch: {
    modelValue() {
      this.pendingRecord = null;
    }
  },

  computed: {
    value: {
      get() {
        return this.modelValue;
      },
      set(value) {
        this.$emit('update:modelValue', value);
      }
    },

    // A slider's value: a number to the slider, the text a form holds
    // otherwise — nothing held, nothing given.
    rangeValue: {
      get() {
        return this.modelValue === null || this.modelValue === undefined || this.modelValue === '' ? null : Number(this.modelValue);
      },
      set(value) {
        this.$emit('update:modelValue', value === null || value === undefined ? '' : String(value));
      }
    },

    // What the field's own group says of it: its label drawn and not shown
    // (`label_hidden`) — still its name for whoever reads the page aloud.
    groupClass() {
      return { 'form--group--label-hidden': Boolean(this.field.label_hidden) };
    },

    // A group's value: a record, each of its fields by its name.
    groupRecord() {
      return this.modelValue && typeof this.modelValue === 'object' && !Array.isArray(this.modelValue) ? this.modelValue : {};
    },

    // What a group draws: a hidden field is sent and never shown; one
    // following another of the group (`visible_when`), while that one holds
    // what it says — as the form's own fields are.
    groupFields() {
      return (this.field.fields ?? []).filter((inner) => inner.type !== 'hidden' && formDefinitionVisible(inner, this.groupRecord));
    },

    // Where its options are read, the fields it follows put in (`__field:<name>__`).
    resolvedOptionsUrl() {
      return formDefinitionResolveUrl(this.field.options_url, this.draft);
    },

    collectionTemplate() {
      return formDefinitionCollectionTemplate(this.field);
    }
  },

  methods: {
    // A field of a group changed: the record with it, the others as they
    // were — as last emitted, while it is on its way back: two fields
    // changed in one tick each keep theirs.
    setGroupValue(inner, value) {
      this.pendingRecord = { ...(this.pendingRecord ?? this.groupRecord), [inner.name]: value };
      this.$emit('update:modelValue', this.pendingRecord);
    },

    // A group's field as it is sent, under the group's name: the name its
    // errors come back by.
    groupName(inner) {
      return this.name ? `${this.name}[${inner.name}]` : null;
    },

    // A field the caller hands a component for, when it is one: by the name
    // its application gives it (`variant`, a field standardised drawn its
    // own way), else by its kind — one of a package of its own, code.
    customField(field) {
      const components = this.dynamicFormContext?.components ?? {};
      const entry = (field.variant ? components[field.variant] : null) ?? components[field.type];

      return entry?.component ? entry : null;
    },

    customProps(field) {
      return this.customField(field)?.props?.(field, this.draft) ?? {};
    },

    // The browser's own kind for a text: what it checks the shape of.
    inputType(field) {
      return ['email', 'tel', 'url', 'password'].includes(field.type) ? field.type : 'text';
    },

    // A choice's options as the select takes them, a group's laid flat.
    optionsOf(field) {
      const flatten = (choices = []) => choices.flatMap((choice) => (choice.options ? flatten(choice.options) : [{ value: choice.value ?? '', label: choice.label }]));

      return flatten(field.choices);
    }
  }
};
</script>
