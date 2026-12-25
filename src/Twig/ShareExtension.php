<?php

namespace Wexample\SymfonyDesignSystem\Twig;

use Twig\Environment;
use Twig\TwigFunction;

/**
 * A button sharing a page: the system's own sheet where the browser has one,
 * else its address copied — said, under the pointer and aloud, only once the
 * clipboard took it.
 */
class ShareExtension extends AbstractTemplateExtension
{
    private const string LABEL = 'WexampleSymfonyDesignSystemBundle.common.system::frontend.share.share';

    public function getFunctions(): array
    {
        return [
            new TwigFunction(
                'share_button',
                function (
                    Environment $twig,
                    $context,
                    array $options = []
                ): string {
                    return $this->renderComponent(
                        $twig,
                        $context,
                        '@WexampleSymfonyDesignSystemBundle/components/share-button',
                        [
                            // What is shared: the page itself unsaid.
                            'url' => $options['url'] ?? null,
                            // What it is called, said with it to the sheet.
                            'title' => $options['title'] ?? null,
                            // « Share » unless the caller says what it shares.
                            'label' => $options['label'] ?? self::LABEL,
                            // Its label beside the icon; the icon alone in a
                            // bar of icons.
                            'labelled' => $options['labelled'] ?? false,
                            'class' => $options['class'] ?? null,
                        ]
                    );
                },
                self::TEMPLATE_FUNCTION_OPTIONS
            ),
        ];
    }
}
