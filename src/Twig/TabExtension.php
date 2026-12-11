<?php

namespace Wexample\SymfonyDesignSystem\Twig;

use Twig\Environment;
use Twig\TwigFunction;
use Wexample\SymfonyDesignSystem\Service\NavigationService;
use Wexample\SymfonyLoader\Twig\ComponentsExtension;

class TabExtension extends AbstractTemplateExtension
{
    private const string NAVIGATION_LABEL = 'WexampleSymfonyDesignSystemBundle.common.system::frontend.menu.navigation';

    public function __construct(
        ComponentsExtension $componentsExtension,
        private readonly NavigationService $navigation,
    ) {
        parent::__construct($componentsExtension);
    }

    public function getFunctions(): array
    {
        return [
            new TwigFunction(
                'tab_item',
                function (
                    Environment $twig,
                    $context,
                    string $label,
                    string $route,
                    array $routeParams = [],
                    array $options = [],
                    ?string $icon = null
                ) {
                    if (null !== $icon) {
                        $options['icon'] = $icon;
                    }

                    return $this->renderComponent(
                        $twig,
                        $context,
                        '@WexampleSymfonyDesignSystemBundle/components/tab-item',
                        [
                            'label' => $label,
                            'route' => $route,
                            'route_params' => $routeParams,
                            'href' => $twig->getFunction('path')->getCallable()($route, $routeParams),
                            'options' => $options,
                        ]
                    );
                },
                self::TEMPLATE_FUNCTION_OPTIONS
            ),
            new TwigFunction(
                'tab_item_link',
                function (Environment $twig, $context, string $label, string $href, array $options = [], ?string $icon = null) {
                    if (null !== $icon) {
                        $options['icon'] = $icon;
                    }

                    return $this->renderComponent(
                        $twig,
                        $context,
                        '@WexampleSymfonyDesignSystemBundle/components/tab-item',
                        [
                            'label' => $label,
                            'href' => $href,
                            'options' => $options,
                        ]
                    );
                },
                self::TEMPLATE_FUNCTION_OPTIONS
            ),
            // The views of one thing — a record and its measurements — as a
            // bar under the header: the way back to the list it was opened
            // from, its tabs, and what can be done to it at the far end.
            // Given a navigation (NavigationService) or its bare items, of
            // which the tabs show the level the page stands in; the options
            // say better what the navigation says. No way back unless the
            // navigation or the options give one: the pages of a section are
            // reached from the menu, which already tells where one is.
            new TwigFunction(
                'page_tabs',
                function (Environment $twig, $context, array $navigation, array $options = []) {
                    $navigation = NavigationService::currentLevel($this->navigation->normalize($navigation));
                    $trans = $twig->getFilter('trans')->getCallable();
                    // What the bar is called, to whoever cannot see it and to
                    // an agent: the section's name, else « Navigation ».
                    $label = $options['label'] ?? $navigation['label'] ?? $trans(self::NAVIGATION_LABEL);

                    return $this->renderComponent(
                        $twig,
                        $context,
                        '@WexampleSymfonyDesignSystemBundle/components/page-tabs',
                        [
                            'items' => $navigation['items'],
                            'back' => $options['back'] ?? $navigation['back'] ?? false,
                            'actions' => $options['actions'] ?? $navigation['actions'],
                            'label' => $label,
                        ],
                        // Named by its name; its tabs as they read at a glance,
                        // in the page's frame (`overview`): what `open` takes.
                        ['agent_said' => [
                            'label' => (string) $label,
                            'overview' => ['tabs' => self::agentNames(
                                array_map(static fn (array $item): string => (string) $trans((string) $item['label']), $navigation['items'])
                            )],
                        ]]
                    );
                },
                self::TEMPLATE_FUNCTION_OPTIONS
            ),
        ];
    }

    /**
     * What a component holds, as its overview names it to an agent — tabs,
     * columns, panels —: each as the reader reads it, spaces gathered, those
     * with no words left out.
     *
     * @param list<string> $names
     *
     * @return list<string>
     */
    public static function agentNames(array $names): array
    {
        return array_values(array_filter(
            array_map(static fn (string $name): string => trim(preg_replace('/\s+/u', ' ', $name)), $names),
            static fn (string $name): bool => '' !== $name
        ));
    }
}
