## A menu in a line of text

`size: 'compact'` makes a `button-menu` a word of the line it stands in — a status line, the foot of a panel —: the line's own letters and ink, a ground under the pointer alone, a panel packed as tight. The same option in twig (`button_menu(icon, label, items, { size: 'compact' })`) and in vue (`size="compact"`). At the foot of a page it opens upwards with `menu_vertical: 'top'`.

## A menu on a right click

`context-menu` opens a menu where the pointer is, on a right click on what it wraps — or the keyboard's menu key, or Shift+F10, under what has the focus. It is a `button-menu` opened otherwise: the same items (`[{ label, icon, href, method, token, confirm, target, checked, items, separator, disabled }]`), the same panel, the same events (`select`, `toggle`), the same agent actions. What it wraps is drawn as it is (default slot); the menu takes no room.

Its items may depend on what was clicked — a row, a node of a stage —: `target`, `{ target, event }`, is said before it opens, and the items the page gives in answer, in the same tick, are the ones shown; none, and nothing opens. A right click with Shift held keeps the browser's own menu.

```twig
<context-menu :items="items" label="Actions on the file" @target="onTarget" @select="onSelect">
    <ul class="files">
        <li v-for="file in files" :data-file="file.id" tabindex="0">[[ file.name ]]</li>
    </ul>
</context-menu>
```

```js
onTarget({ target }) {
  this.current = target?.closest('[data-file]')?.dataset.file ?? null;
}
```

Opened with the pointer, the menu leaves the focus where it was; from the keyboard, its first item takes it, and Escape gives it back. Scrolling the page under it, resizing or leaving the window closes it.

## The pages an application is run from

A page that runs the application — its accounts, its mails, its remotes — says so on its action, and depends on nothing that gathers them:

```php
#[Route(path: '', name: 'index')]
#[MenuItem(MenuItem::GROUP_ADMIN, 20)]
```

A page may join several groups. It shows only to who may open it: `access_control`, and the `#[IsGranted]` of its controller naming no subject. Where the right is decided otherwise — a role a configuration may leave unset —, a `RouteGroupVoterInterface` leaves it out.

With symfony-platform-ds these pages make the administration. Without it they stay pages of their own, and `menu_items('admin')` lists them.

## The section a page does not know it stands in

What gathers pages of several packages in one section gives them its navigation through `SectionNavigationProviderInterface`: the dashboard layout draws it as it draws `page_section_navigation`, which wins when the page says it. An item naming only its `route` takes the title and the icon of the page it leads to.
