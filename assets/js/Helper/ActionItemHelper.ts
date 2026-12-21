import type App from '@wexample/symfony-loader/js/Class/App';
import { loadIntoTarget } from './TargetHelper';

// What a menu's item, a table row's action and a bar's button carry alike to
// do something: where it leads (`href`), how — a page, the same in a panel or
// a modal (`target`), a new window (`newWindow`), an action posted with its
// token (`method: 'post'`, `token`), asked first (`confirm`), the page held
// under the overlay while the next one comes (`busy`).
export type ActionItem = {
  href?: string;
  target?: string;
  newWindow?: boolean;
  method?: string;
  token?: string;
  confirm?: { title?: string; message: string; accept?: string } | null;
  busy?: boolean;
};

// The token an action posts with when it brings none of its own — the one
// of the page (ActionTokenHelper, the layout's `actionToken`), checked
// against the request's origin: a list read from the api carries none per
// row.
export function actionToken(app: App, own?: string | null): string | undefined {
  return own || (app as any)?.layout?.vars?.actionToken || undefined;
}

// Posted as the twig twin's form would be, through the same submit: the
// confirm service asks first when it says so.
export function actionItemPost(app: App, item: ActionItem): void {
  const form = document.createElement('form');
  form.method = 'post';
  form.action = item.href ?? '#';
  form.hidden = true;

  const value = actionToken(app, item.token);
  if (value) {
    const token = document.createElement('input');
    token.type = 'hidden';
    token.name = '_token';
    token.value = value;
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
        (app.services as any).overlay?.waitWhileLoading();
      }
    });
  }

  document.body.append(form);
  form.requestSubmit();
}

// Done as it says: posted, opened in its target, or followed. Whether it led
// anywhere — an item with no `href` is the caller's to handle.
export function actionItemRun(app: App, item: ActionItem): boolean {
  if (!item.href) {
    return false;
  }

  if (String(item.method ?? 'get').toLowerCase() === 'post') {
    actionItemPost(app, item);
  } else if (item.target) {
    loadIntoTarget(app, item.target, item.href, {});
  } else if (item.newWindow) {
    window.open(item.href, '_blank', 'noopener,noreferrer');
  } else {
    window.location.assign(item.href);
  }

  return true;
}
