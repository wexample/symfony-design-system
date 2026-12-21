<?php

namespace Wexample\SymfonyDesignSystem\Twig;

use Symfony\Component\Security\Csrf\CsrfTokenManagerInterface;
use Twig\Extension\AbstractExtension;
use Twig\TwigFunction;
use Wexample\SymfonyDesignSystem\Helper\ActionTokenHelper;

/**
 * The token an action posts with when it brings none of its own
 * (ActionTokenHelper): what a row's, a menu's or a tab's form sends.
 */
class ActionTokenExtension extends AbstractExtension
{
    public function __construct(
        private readonly CsrfTokenManagerInterface $csrfTokenManager,
    ) {
    }

    public function getFunctions(): array
    {
        return [
            new TwigFunction('action_token', $this->actionToken(...)),
        ];
    }

    public function actionToken(): string
    {
        return $this->csrfTokenManager->getToken(ActionTokenHelper::ID)->getValue();
    }
}
