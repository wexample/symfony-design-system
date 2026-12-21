<?php

namespace Wexample\SymfonyDesignSystem\Helper;

/**
 * The token every action of the interface posts with when it brings none of
 * its own — a row's, a menu's, a tab's, a bar's —, whatever it does. A
 * stateless id (declared by this bundle): Symfony checks the request comes
 * from the application's own origin rather than a value kept in the session,
 * so its value is the same for every action and every visitor. The page holds
 * it once (`action_token()`, the layout's `actionToken`): a list read from
 * the api carries no token per row, and its actions post all the same.
 *
 * A route an action posts to checks it:
 * `#[IsCsrfTokenValid(ActionTokenHelper::ID)]`.
 */
class ActionTokenHelper
{
    public const string ID = 'action';
}
