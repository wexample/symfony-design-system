What a tool of the dock opens (`tool_dock()`, *Tools beside the page* in `usage/layout`) is a panel of the same shape for every tool: a head, then what the tool holds, scrolling under it.

## The head

A compact bar (`toolbar toolbar--compact zone--head tool-dock--head`) keeping still at the panel's top: the tool's `label` at its start, the actions of what it holds at its end — an icon each, its words in its tooltip. A tool declares nothing for it: the head is drawn with every panel — `content`, a `content_block`, or a page it loads (`url`).

A page it loads (`url`) is inset as a panel's content is, and edge to edge when it fills the room (`page--fill`) or opens zones of its own — its tabs, its search keeping still while the rest scrolls (the knowledge base of Syrtis). A page heading its own regions says so on its tool (`head: false`): the conversations, a column of faces beside a chat headed by who one talks with and the chat's sound.

What a panel holds never draws a bar of its own for its actions — adding one to a list, switching a chat's sound —: it hands them to the head.

## Sending actions to it: zone-head-actions

`components/zone-head-actions` takes what its slot holds to the head of the nearest zone that has one — the first ancestor holding, among its own children, a `zone--head` with a `data-zone-head-actions` element — through a teleport, and draws it nowhere else:

```twig
<zone-head-actions v-if="canCreate">
    <button type="button" class="toolbar--action" :aria-label="label" :data-tooltip="label" @click="create">
        {{ icon('ph:bold/plus') }}
    </button>
</zone-head-actions>
```

The buttons are the bar's own (`toolbar--action`, `aria-pressed` for a toggle). The component is written where the actions belong — at the top of the list's template — and keeps working anywhere. With no zone head around it, it takes them to the page's own bar when the page made room for them there:

```twig
{%- block page_toolbar_right -%}
    <div class="toolbar--group" data-zone-head-actions></div>
{%- endblock -%}
```

— the same list, on a page of its own, has its actions where every page has them. With neither, it draws them where it is written, in a compact bar (`fallback-class`, `toolbar toolbar--compact` unless said). A region of a page gives itself a head the same way the dock does:

```twig
<div class="toolbar toolbar--compact zone--head">
    <span class="toolbar--title">{{ title }}</span>
    <div class="toolbar--group" data-zone-head-actions></div>
</div>
```

## What belongs in the dock

The dock holds what the page is worked with — what is picked, named or dropped in it while the page is open. What is only read, or opened elsewhere, is a page of its own in the menu: a list of sessions, of versions, of tests leads away from the page and has no reason to stand beside it.

Its lists are one block holding them (`block block--rows`), a row each — a `bar`: a name, what qualifies it, what is done to it at its end, under the pointer (`bar--actions`) —, parted by the block's separator, inset closer than a body. The same shape serves any short list of named things, on a page as in a panel; a list of entities read from the api asks it with `variant: 'rows'` (`abstract-entity-bar-list`).

## A list of named things: bar-list

That shape is a component, `components/bar-list`: it draws the rows and runs the gestures every such list has, for the reader and for an agent alike (`bar-list.ai.yml`) — a row selected, an item opened beside the page, an item taken off, asked first. The caller hands the items and what each gesture does, and nothing else:

```twig
<bar-list
        :items="rows"
        icon="ph:bold/file-code"
        :href-of="(item) => editUrlOf(item)"
        :remove="(item) => remove(item)"
        :remove-confirm="(item) => trans('@vue::delete_confirm', { '%name%': item.title })"
>
    <template #actions="{ item }">…</template>
</bar-list>
```

- `items`: `{ id, title, subtitle, icon }` each, with whatever the slots read.
- `selectable`, `selected`, `@select`: a row clicked is the one the rest of the page follows, marked along its start edge (`aria-current`).
- `href-of`, `target`: where an item opens — its name and the icon at its end lead there.
- `remove`, `removable`, `remove-confirm`: the caller's api, awaited; which items; the question asked first.
- slots `title` (a name edited in place) and `actions` (what else is done to a row).

A list with gestures of its own — a step made the entry, a message moved — is a vue holding a `bar-list` drawn with `:agent="false"`: its `.ai.yml` extends the list's (`extends`) and declares only what it adds, its `getAgentActions()` spreading the list's. A gesture a list was not given is not offered to the agent (`null`). Written by hand, such a list is the same code a third time: use the component.
