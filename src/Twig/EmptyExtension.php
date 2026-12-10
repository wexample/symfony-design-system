<?php

namespace Wexample\SymfonyDesignSystem\Twig;

use Twig\Environment;
use Twig\TwigFunction;

/**
 * What stands where a list, a table or a part of the page has nothing to
 * show: one message, said quietly — nothing having happened is not an error.
 */
class EmptyExtension extends AbstractTemplateExtension
{
    public function getFunctions(): array
    {
        return [
            new TwigFunction(
                'empty',
                function (Environment $twig, $context, string $message, array $options = []): string {
                    return $this->renderComponent(
                        $twig,
                        $context,
                        '@WexampleSymfonyDesignSystemBundle/components/empty',
                        [
                            'message' => $message,
                            'class' => $options['class'] ?? null,
                        ],
                        // Named by its message, to an agent reading the page.
                        ['agent_said' => ['label' => $message]]
                    );
                },
                self::TEMPLATE_FUNCTION_OPTIONS
            ),
        ];
    }
}
