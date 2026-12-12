<?php

namespace Wexample\SymfonyDesignSystem\Twig;

use Twig\Environment;
use Twig\TwigFunction;

/**
 * A record of words read turn by turn (`web/transcript.schema.json`): each
 * turn its speaker's face beside their words, the reactions between them.
 * `lang` names the language they were said in, when the page speaks another.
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
                    array $options = [],
                ) {
                    return $this->renderComponent(
                        $twig,
                        $context,
                        '@WexampleSymfonyDesignSystemBundle/components/transcript',
                        [
                            'turns' => array_values($turns),
                            // The language the words were said in, when it is
                            // not the page's: a record read as it was spoken,
                            // on a page in another language.
                            'lang' => $options['lang'] ?? null,
                        ]
                    );
                },
                self::TEMPLATE_FUNCTION_OPTIONS
            ),
        ];
    }
}
