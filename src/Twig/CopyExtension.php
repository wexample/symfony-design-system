<?php

namespace Wexample\SymfonyDesignSystem\Twig;

use Twig\Environment;
use Twig\TwigFunction;

/**
 * A button putting a text in the clipboard — the design system's button with
 * its `copy` action —: a value given, or what an element of the page holds.
 * Says it copied, under the pointer and to whoever reads the page aloud, and
 * says so only once the clipboard took it.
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
                    $labelled = $options['labelled'] ?? false;
                    $class = trim(($labelled ? 'button--flat ' : '').($options['class'] ?? ''));

                    return $this->renderComponent(
                        $twig,
                        $context,
                        '@WexampleSymfonyDesignSystemBundle/components/button',
                        [
                            'icon' => 'ph:bold/copy',
                            // What it is called — « Copy » unless the caller
                            // says what it copies —, under the pointer, aloud,
                            // and to an agent.
                            'label' => $options['label'] ?? self::LABEL,
                            'options' => array_filter([
                                'action' => 'copy',
                                // The text itself — a key, a token, an address.
                                'action_value' => $options['value'] ?? null,
                                // Or the element whose text is copied, by its
                                // id: a block of code, read as it is when
                                // clicked.
                                'action_target' => $options['target'] ?? null,
                                // Says it copied in a toast too: where the
                                // button is small, beside what it copies.
                                'action_toast' => $options['toast'] ?? false,
                                // Its label beside the icon, a quiet button;
                                // the icon alone where it sits on what it
                                // copies, an action of a line or a corner.
                                'icon_only' => ! $labelled,
                                'shape' => $labelled ? null : 'action',
                                'class' => '' === $class ? null : $class,
                            ], static fn (mixed $value): bool => null !== $value),
                        ]
                    );
                },
                self::TEMPLATE_FUNCTION_OPTIONS
            ),
        ];
    }
}
