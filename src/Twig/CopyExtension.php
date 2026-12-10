<?php

namespace Wexample\SymfonyDesignSystem\Twig;

use Twig\Environment;
use Twig\TwigFunction;

/**
 * A button putting a text in the clipboard: a value given, or what an element
 * of the page holds. Says it copied, under the pointer and to whoever reads
 * the page aloud, and says so only once the clipboard took it.
 */
class CopyExtension extends AbstractTemplateExtension
{
    private const string LABEL = 'WexampleSymfonyDesignSystemBundle.common.system::frontend.copy.copy';

    public function getFunctions(): array
    {
        return [
            new TwigFunction(
                'copy_button',
                function (
                    Environment $twig,
                    $context,
                    array $options = []
                ): string {
                    return $this->renderComponent(
                        $twig,
                        $context,
                        '@WexampleSymfonyDesignSystemBundle/components/copy-button',
                        [
                            // The text itself — a key, a token, an address.
                            'value' => $options['value'] ?? null,
                            // Or the element whose text is copied, by its id:
                            // a block of code, read as it is when clicked.
                            'target' => $options['target'] ?? null,
                            // What it is called — « Copy » unless the caller
                            // says what it copies —, under the pointer, aloud,
                            // and to an agent.
                            'label' => $options['label'] ?? self::LABEL,
                            // Its label beside the icon; the icon alone, where
                            // the button sits on what it copies.
                            'labelled' => $options['labelled'] ?? false,
                            // Says it copied in a toast too: where the button
                            // is small, beside what it copies, and its check
                            // is easily missed.
                            'toast' => $options['toast'] ?? false,
                            'class' => $options['class'] ?? null,
                        ]
                    );
                },
                self::TEMPLATE_FUNCTION_OPTIONS
            ),
        ];
    }
}
