<?php

namespace Wexample\SymfonyDesignSystem\Twig;

use Twig\Environment;
use Twig\TwigFunction;

/**
 * A key figure, in a card of its own: its label, its value as large as the
 * card holds, and under it the way it went or what it is measured against.
 * A row of them reads down the labels, then across the values.
 */
class KeyFigureExtension extends AbstractTemplateExtension
{
    public function getFunctions(): array
    {
        return [
            new TwigFunction(
                'key_figure',
                function (
                    Environment $twig,
                    $context,
                    string $label,
                    string|int|float $value,
                    array $options = []
                ): string {
                    $value = (string) $value;
                    $unit = $options['unit'] ?? null;
                    $trend = isset($options['trend']) ? (float) $options['trend'] : null;
                    $trendDigits = $options['trend_digits'] ?? 2;
                    $trendText = $options['trend_text'] ?? null;
                    $sub = $options['sub'] ?? null;
                    // What the card says, to an agent reading the page
                    // (key-figure.ts): its value with its unit, how it moved
                    // as the card writes it, else what it is measured against.
                    $said = null !== $trendText
                        ? (trim($trendText) ?: null)
                        : (null !== $trend ? ($trend > 0 ? '+' : '').number_format($trend, $trendDigits, '.', ',').' %' : null);

                    return $this->renderComponent(
                        $twig,
                        $context,
                        '@WexampleSymfonyDesignSystemBundle/components/key-figure',
                        [
                            'label' => $label,
                            'value' => $value,
                            // Set back after the value: the eye reads the figure, the unit once.
                            'unit' => $unit,
                            // How many characters the value and its unit take: the value is
                            // drawn as large as the card holds that many, never on two lines.
                            'chars' => max(1, mb_strlen($value) + (null === $unit ? 0 : mb_strlen($unit) + 1)),
                            // How it moved, a percent: signed, in the colour of where it went.
                            'trend' => $trend,
                            'trend_digits' => $trendDigits,
                            // How it moved, said by the page — « +12 % vs the period before » —,
                            // in the colour of `trend_way` (`up`, `down`; none, muted): which way
                            // is good is the page's to say. An empty one keeps its line, so a row
                            // of cards stays aligned when one has nothing to compare with.
                            'trend_text' => $trendText,
                            'trend_way' => $options['trend_way'] ?? null,
                            // What it is measured against, when it has no trend.
                            'sub' => $sub,
                            // Where the value leads.
                            'href' => $options['href'] ?? null,
                            // A small chart at its foot, drawn by the page (chart_sparkline()).
                            'chart' => $options['chart'] ?? null,
                            'class' => $options['class'] ?? null,
                        ],
                        ['agent_said' => array_filter([
                            'label' => $label,
                            'value' => null === $unit ? $value : $value.' '.$unit,
                            'trend' => $said,
                            'sub' => null === $said && null === $trendText ? $sub : null,
                        ], fn ($part) => null !== $part && '' !== $part)]
                    );
                },
                self::TEMPLATE_FUNCTION_OPTIONS
            ),
        ];
    }
}
