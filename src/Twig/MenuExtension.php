<?php

namespace Wexample\SymfonyDesignSystem\Twig;

use Symfony\Component\DependencyInjection\Attribute\AutowireIterator;
use Symfony\Component\HttpFoundation\RequestStack;
use Symfony\Component\Routing\Route;
use Symfony\Component\Routing\RouterInterface;
use Twig\Environment;
use Twig\TwigFunction;
use Wexample\Helpers\Helper\ClassHelper;
use Wexample\SymfonyDesignSystem\Attribute\MenuItem;
use Wexample\SymfonyDesignSystem\Interface\SectionNavigationProviderInterface;
use Wexample\SymfonyDesignSystem\Service\NavigationService;
use Wexample\SymfonyDesignSystem\Service\RouteAccessService;
use Wexample\SymfonyDesignSystem\Service\RouteGroupRegistry;
use Wexample\SymfonyHelpers\Controller\AbstractController;
use Wexample\SymfonyLoader\Twig\ComponentsExtension;

class MenuExtension extends AbstractTemplateExtension
{
    public function __construct(
        ComponentsExtension $componentsExtension,
        private readonly RouterInterface $router,
        private readonly RequestStack $requestStack,
        private readonly RouteGroupRegistry $routeGroupRegistry,
        private readonly RouteAccessService $routeAccess,
        private readonly NavigationService $navigation,
        /** @var iterable<SectionNavigationProviderInterface> */
        #[AutowireIterator(SectionNavigationProviderInterface::TAG)]
        private readonly iterable $sectionNavigationProviders = [],
    ) {
        parent::__construct($componentsExtension);
    }

    public function getFunctions(): array
    {
        return [
            new TwigFunction(
                'menu_item',
                function (
                    Environment $twig,
                    $context,
                    string $route,
                    array $routeParams = [],
                    array $options = [],
                ) {
                    return $this->renderMenuItem($twig, $context, $route, $routeParams, $options);
                },
                self::TEMPLATE_FUNCTION_OPTIONS
            ),
            new TwigFunction(
                'menu_items',
                function (
                    Environment $twig,
                    $context,
                    string $group,
                    array $routeParams = [],
                    array $options = [],
                ) {
                    $rendered = '';

                    foreach ($this->routeGroupRegistry->getGroup(MenuItem::class, $group) as $route) {
                        $rendered .= $this->renderMenuItem($twig, $context, $route, $routeParams, $options);
                    }

                    // The empty string of a group nobody joined is what lets a
                    // template put a heading above the run only when there is a
                    // run: `{% set items = menu_items(...) %}` then reads false.
                    return $rendered;
                },
                self::TEMPLATE_FUNCTION_OPTIONS
            ),
            new TwigFunction(
                'menu_separator',
                function (Environment $twig, $context, string $label, array $options = []) {
                    return $this->renderComponent(
                        $twig,
                        $context,
                        '@WexampleSymfonyDesignSystemBundle/components/menu-separator',
                        [
                            'label' => $label,
                            'options' => $options,
                        ]
                    );
                },
                self::TEMPLATE_FUNCTION_OPTIONS
            ),
            new TwigFunction(
                'menu_item_link',
                function (Environment $twig, $context, string $icon, string $label, string $href, array $options = []) {
                    return $this->renderComponent(
                        $twig,
                        $context,
                        '@WexampleSymfonyDesignSystemBundle/components/menu-item-link',
                        [
                            'icon' => $icon,
                            'label' => $label,
                            'href' => $href,
                            'options' => $options,
                        ]
                    );
                },
                self::TEMPLATE_FUNCTION_OPTIONS
            ),
            new TwigFunction(
                'menu_item_collapsible_from_controller',
                function (
                    Environment $twig,
                    $context,
                    mixed $renderPass,
                    string $controllerNamespace,
                ) {
                    $routes = $this->menuGetRoutesFromControllerNamespace($controllerNamespace);
                    $indexRoute = AbstractController::findIndexRoute($this->router, $controllerNamespace);

                    // No index page under the namespace, e.g. its bundle is not enabled,
                    // or one the reader may not open: the entry has nowhere to lead, and
                    // must not break the layout.
                    if (null === $indexRoute || ! $this->routeAccess->canOpen($indexRoute)) {
                        return '';
                    }

                    $currentRoute = $this->requestStack->getCurrentRequest()?->attributes->get('_route', '');
                    $prefix = ClassHelper::normalizeNamespacePrefix($controllerNamespace);
                    $isOpen = false;

                    // The current route is looked up by its name, not found by
                    // walking every route of the app.
                    $current = is_string($currentRoute) && $currentRoute !== '' ? $this->router->getRouteCollection()->get($currentRoute) : null;

                    if ($current) {
                        $controller = ClassHelper::getClassPath($current->getDefaults()['_controller'] ?? '');
                        if ($controller && ClassHelper::classPathMatchesPrefix($controller, $prefix)) {
                            $isOpen = true;
                        }
                    }

                    $pathFn = $twig->getFunction('path')->getCallable();
                    $href = $pathFn($indexRoute);

                    $items = '';
                    foreach ($routes as $routeName => $route) {
                        $routeHref = $pathFn($routeName);
                        if ($routeHref === $href) {
                            continue;
                        }
                        $items .= $this->renderMenuItem($twig, $context, $routeName, [], []);
                    }

                    $content = $items ? '<ul class="menu--sub-items">'.$items.'</ul>' : '';

                    if ($content === '') {
                        return $this->renderMenuItem($twig, $context, $indexRoute, [], []);
                    }

                    $domain = $this->routeDomain($twig, $indexRoute);

                    return $this->renderComponent(
                        $twig,
                        $context,
                        '@WexampleSymfonyDesignSystemBundle/components/menu-item-collapsible',
                        [
                            'render_pass' => $renderPass,
                            // Read from the index page's catalogue, as an item
                            // pointing at a route reads them.
                            'icon' => $twig->getFilter('trans')->getCallable()($domain.'::page_icon'),
                            'label' => $domain.'::page_title',
                            'href' => $href,
                            'content' => $content,
                            'is_open' => $isOpen,
                            'active' => $twig->getFunction('route_is_current')->getCallable()($indexRoute, [], true, false),
                        ]
                    );
                },
                self::TEMPLATE_FUNCTION_OPTIONS
            ),
            new TwigFunction(
                'menu_item_collapsible',
                function (
                    Environment $twig,
                    $context,
                    mixed $renderPass,
                    string $iconName,
                    string $label,
                    string $href,
                    string $content,
                    bool $isOpen = false,
                ) {
                    if (trim($content) === '') {
                        return $this->renderComponent(
                            $twig,
                            $context,
                            '@WexampleSymfonyDesignSystemBundle/components/menu-item-link',
                            [
                                'icon' => $iconName,
                                'label' => $label,
                                'href' => $href,
                                'options' => [],
                            ]
                        );
                    }

                    return $this->renderComponent(
                        $twig,
                        $context,
                        '@WexampleSymfonyDesignSystemBundle/components/menu-item-collapsible',
                        [
                            'render_pass' => $renderPass,
                            'icon' => $iconName,
                            'label' => $label,
                            'href' => $href,
                            'content' => $content,
                            'is_open' => $isOpen,
                        ]
                    );
                },
                self::TEMPLATE_FUNCTION_OPTIONS
            ),
            // A section's navigation (NavigationService) as the side menu: the
            // way back out of it first, then what the section is, then its
            // views — the menu standing for the section while one is in it.
            new TwigFunction(
                'menu_navigation',
                function (Environment $twig, $context, array $navigation) {
                    return $this->renderComponent(
                        $twig,
                        $context,
                        '@WexampleSymfonyDesignSystemBundle/components/menu-navigation',
                        [
                            'navigation' => $this->navigation->normalize($navigation),
                        ]
                    );
                },
                self::TEMPLATE_FUNCTION_OPTIONS
            ),
            // The navigation of the section the page stands in, when something
            // knows of one the page does not say itself
            // (SectionNavigationProviderInterface); null elsewhere.
            new TwigFunction(
                'section_navigation',
                function (Environment $twig): ?array {
                    foreach ($this->sectionNavigationProviders as $provider) {
                        if ($navigation = $provider->getSectionNavigation()) {
                            $navigation['items'] = $this->describeItems($twig, $navigation['items'] ?? []);

                            return $navigation;
                        }
                    }

                    return null;
                },
                ['needs_environment' => true]
            ),
            // The pages of a group the reader may open, each with its icon and
            // its title, for whoever lists them otherwise than as a menu.
            new TwigFunction(
                'menu_group_pages',
                fn (Environment $twig, string $group): array => $this->describeItems($twig, array_map(
                    static fn (string $route): array => ['route' => $route],
                    array_values(array_filter(
                        $this->routeGroupRegistry->getGroup(MenuItem::class, $group),
                        fn (string $route): bool => $this->routeAccess->canOpen($route)
                    ))
                )),
                ['needs_environment' => true]
            ),
            new TwigFunction(
                'menu_get_routes_from_controller_namespace',
                [$this, 'menuGetRoutesFromControllerNamespace']
            ),
        ];
    }

    /**
     * One item pointing at one route — what both the named item and a whole
     * group are made of, so that a change to either is a change to both.
     *
     * It draws the same row as `menu_item_link`, and it draws it with the same
     * component: the only thing a route adds is where the icon and the label
     * are read from, which is resolved here, beside the address. Written in a
     * template of its own it made a second `<li>` that had to be kept in step
     * with the first by hand.
     */
    private function renderMenuItem(
        Environment $twig,
        mixed $context,
        string $route,
        array $routeParams,
        array $options,
    ): string {
        // A page the reader may not open has no entry: the menu shows where
        // they can go, never a door onto a 403.
        if (! $this->routeAccess->canOpen($route, $routeParams)) {
            return '';
        }

        $call = static fn (
            string $name,
            ...$arguments
        ): mixed => $twig->getFunction($name)->getCallable()(...$arguments);

        $domain = $this->routeDomain($twig, $route);

        return $this->renderComponent(
            $twig,
            $context,
            '@WexampleSymfonyDesignSystemBundle/components/menu-item-link',
            [
                // The icon name is itself an entry of the page's catalogue, and
                // the component takes a name; the label it translates itself,
                // as it does for every caller, so it is handed the key.
                'icon' => $twig->getFilter('trans')->getCallable()($domain.'::page_icon'),
                'label' => $domain.'::page_title',
                'href' => $call('path', $route, $routeParams),
                // A section spanning several addresses is still the page being
                // read. The caller keeps the last word, since only it knows
                // which pages are the same place -- `exact` for an item that is
                // nobody's section head, `active` outright for the rest.
                'options' => array_diff_key($options, ['exact' => true]) + [
                    'active' => $call(
                        ($options['exact'] ?? false) ? 'route_is_current' : 'route_is_current_or_related',
                        $route,
                        $routeParams,
                        true,
                        false
                    ),
                ],
            ]
        );
    }

    /**
     * Items naming a route and nothing else, told as the page they lead to
     * tells itself. What an item already says is kept.
     *
     * @param list<array<string, mixed>> $items
     *
     * @return list<array<string, mixed>>
     */
    private function describeItems(Environment $twig, array $items): array
    {
        return array_map(function (array $item) use ($twig): array {
            $domain = $this->routeDomain($twig, $item['route']);

            return $item + [
                'icon' => $twig->getFilter('trans')->getCallable()($domain.'::page_icon'),
                'label' => $domain.'::page_title',
            ];
        }, $items);
    }

    /**
     * The catalogue of the page a route leads to, where its icon and its
     * title are read.
     */
    private function routeDomain(Environment $twig, string $route): string
    {
        $call = static fn (
            string $name,
            ...$arguments
        ): mixed => $twig->getFunction($name)->getCallable()(...$arguments);

        return $call(
            'translation_build_domain_from_template_path',
            $call('page_translation_path_from_route', $route)
        );
    }

    public function menuGetRoutesFromControllerNamespace(string $namespace): array
    {
        // Build a top-level menu from a controller namespace by keeping only root routes
        // and the "index" entrypoint of nested controllers.
        $routes = [];
        $prefix = ClassHelper::normalizeNamespacePrefix($namespace);

        foreach ($this->router->getRouteCollection() as $name => $route) {
            $defaults = $route->getDefaults();
            if (! isset($defaults['_controller'])) {
                continue;
            }

            $controller = ClassHelper::getClassPath($defaults['_controller']);
            if (! $controller || ! ClassHelper::classPathMatchesPrefix($controller, $prefix)) {
                continue;
            }

            // A menu item is a link, followed with GET: an action route
            // restricted to POST would answer it with a 405.
            $methods = $route->getMethods();
            if ($methods && ! in_array('GET', $methods, true)) {
                continue;
            }

            // Nor can a link fill a mandatory path parameter (/items/{id}):
            // such a route is reached from a page, not from the menu.
            if ([] !== array_diff($route->compile()->getPathVariables(), array_keys($defaults))) {
                continue;
            }

            if ($this->isEntryPointRoute($controller, $defaults, $prefix, $name, $route)) {
                $routes[$name] = $route;
            }
        }

        return $routes;
    }

    private function isEntryPointRoute(
        string $controller,
        array $defaults,
        string $prefix,
        string $routeName,
        Route $route,
    ): bool {
        $depth = ClassHelper::getNamespaceDepth($controller, $prefix);

        if ($depth === 0) {
            return true;
        }

        return ($defaults['routeName'] ?? null) === AbstractController::DEFAULT_ROUTE_NAME_INDEX;
    }
}
