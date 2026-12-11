<?php

namespace Wexample\SymfonyDesignSystem\Twig;

use Twig\Environment;
use Twig\TwigFunction;

/**
 * A record of words read turn by turn (`web/transcript.schema.json`): each
 * turn its speaker's face beside their words, the reactions between them.
 */
class TranscriptExtension extends AbstractTemplateExtension
{
    public function getFunctions(): array
    {
        return [
            new TwigFunction(
                'transcript',
                function (
                    Environment $twig,
                    $context,
                    array $turns,
                ) {
                    return $this->renderComponent(
                        $twig,
                        $context,
                        '@WexampleSymfonyDesignSystemBundle/components/transcript',
                        ['turns' => array_values($turns)]
                    );
                },
                self::TEMPLATE_FUNCTION_OPTIONS
            ),
        ];
    }
}
