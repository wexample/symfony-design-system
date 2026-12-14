<?php

namespace Wexample\SymfonyDesignSystem\Twig;

use Twig\Environment;
use Twig\TwigFunction;

class PropertiesExtension extends AbstractTemplateExtension
{
    private const MODIFIERS = [
        'bordered',
        'split',
        'compact',
        'stacked',
        'columns',
        'tiles',
    ];

    public function getFunctions(): array
    {
        return [
            new TwigFunction(
                'properties',
                function (
                    Environment $twig,
                    $context,
                    array $items,
                    array $options = [],
                ) {
                    $normalized = $this->normalizeItems($items);
                    $rows = array_map($this->buildRow(...), $normalized);

                    return $this->renderComponent(
                        $twig,
                        $context,
                        '@WexampleSymfonyDesignSystemBundle/components/properties',
                        [
                            'items' => $normalized,
                            'class' => $this->buildClass($options, $normalized),
                        ],
                        // Its keys at a glance, in the page's frame (`overview`),
                        // and its rows, to an agent reading the page
                        // (properties.ts).
                        ['agent_said' => [
                            'overview' => ['keys' => array_column($rows, 'key')],
                            'rows' => $rows,
                        ]]
                    );
                },
                self::TEMPLATE_FUNCTION_OPTIONS
            ),
        ];
    }

    private function normalizeItems(array $items): array
    {
        $normalized = [];

        foreach ($items as $item) {
            $normalized[] = [
                'key' => $item['key'] ?? null,
                'value' => $item['value'] ?? null,
                'html' => $item['html'] ?? false,
                // In columns, what no column can hold without stretching the
                // others takes the whole width instead.
                'full' => $item['full'] ?? false,
                // A value with no word to break between — a path, an address —
                // broken anywhere, filling its lines.
                'break' => $item['break'] ?? false,
                // An identifier — an id, a hash —, read as code; kept to its
                // end (`short`), copied whole (`copy`).
                'code' => $item['code'] ?? false,
                'short' => $item['short'] ?? false,
                'copy' => $item['copy'] ?? false,
                // A value leading somewhere: a link.
                'href' => $item['href'] ?? null,
                // A value that went one way — a result, a change —: `up`, `down`.
                'tone' => $item['tone'] ?? null,
            ];
        }

        return $normalized;
    }

    /**
     * A row as the reader reads it: an identifier whole rather than the end
     * it shows, markup by its words, an empty value null.
     */
    private function buildRow(array $item): array
    {
        $value = $item['value'] instanceof \Stringable ? (string) $item['value'] : $item['value'];

        if (null === $value || '' === $value) {
            $value = null;
        } elseif ($item['html'] && is_string($value)) {
            $value = trim(preg_replace(
                ['/\s+/u', '/ ([.,;:!?)\]])/u'],
                [' ', '$1'],
                html_entity_decode(preg_replace('/<[^>]*>/', ' ', $value), ENT_QUOTES | ENT_HTML5, 'UTF-8')
            ));
        }

        $key = $item['key'] instanceof \Stringable ? (string) $item['key'] : $item['key'];

        return ['key' => $key, 'value' => $value];
    }

    private function buildClass(array $options, array $items): string
    {
        $classes = ['properties'];

        foreach (self::MODIFIERS as $modifier) {
            if ($options[$modifier] ?? false) {
                $classes[] = 'properties--'.$modifier;
            }
        }

        // How many tiles, so the rows stay even: what takes a row of its own
        // is not counted.
        if ($options['tiles'] ?? false) {
            $classes[] = 'properties--tiles-'.count(array_filter($items, fn (array $item) => ! $item['full']));

            // Each asking room for a name before they lie side by side.
            if ($options['tiles_wide'] ?? false) {
                $classes[] = 'properties--tiles-wide';
            }
        }

        if (! empty($options['class'])) {
            $classes[] = $options['class'];
        }

        return implode(' ', $classes);
    }
}
