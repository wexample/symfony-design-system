<?php

namespace Wexample\SymfonyDesignSystem\Twig;

use Symfony\Bridge\Twig\Extension\TranslationExtension;
use Symfony\Component\HttpFoundation\RequestStack;
use Twig\Environment;
use Twig\Markup;
use Twig\TwigFilter;
use Twig\TwigFunction;
use Wexample\SymfonyDesignSystem\Helper\QueryHelper;
use Wexample\SymfonyDesignSystem\Helper\SortHelper;
use Wexample\SymfonyDesignSystem\Helper\TableRowActionHelper;
use Wexample\SymfonyLoader\Service\ComponentSchemaService;
use Wexample\SymfonyLoader\Service\VueService;
use Wexample\SymfonyLoader\Twig\ComponentsExtension;

class TableExtension extends AbstractTemplateExtension
{
    private const string VIEW = '@WexampleSymfonyDesignSystemBundle/components/data-table';

    public function __construct(
        ComponentsExtension $componentsExtension,
        private readonly RequestStack $requestStack,
        private readonly VueService $vueService,
        private readonly ComponentSchemaService $componentSchemaService,
    ) {
        parent::__construct($componentsExtension);
    }

    public function getFilters(): array
    {
        return [
            // A quantity's figure, in the page's locale: what a column naming
            // a `unit` shows before it.
            new TwigFilter('table_number', $this->formatNumber(...)),
        ];
    }

    public function formatNumber(mixed $value, ?int $digits = null): string
    {
        if (! is_numeric($value)) {
            return (string) $value;
        }

        $formatter = new \NumberFormatter(
            $this->requestStack->getCurrentRequest()?->getLocale() ?? \Locale::getDefault(),
            \NumberFormatter::DECIMAL
        );
        $formatter->setAttribute(\NumberFormatter::MAX_FRACTION_DIGITS, $digits ?? 2);

        return (string) $formatter->format((float) $value);
    }

    public function getFunctions(): array
    {
        return [
            // The eye of a twig table's row, where the row is read
            // (TableRowActionHelper::open): the same icon, place and `rel` as
            // the vue tables', so a column given `link: 'open'` leads there.
            new TwigFunction(
                'table_row_open',
                static fn (Environment $twig, string $href, ?string $label = null, ?string $target = null): array => TableRowActionHelper::open(
                    $href,
                    $target,
                    $label ?? $twig->getExtension(TranslationExtension::class)->trans('WexampleSymfonyDesignSystemBundle.common.system::frontend.table.open'),
                ),
                ['needs_environment' => true],
            ),
            new TwigFunction(
                'data_table',
                function (
                    Environment $twig,
                    $context,
                    array $columns,
                    array $rows,
                    array $options = [],
                ) {
                    $context = is_array($context) ? $context : [];
                    // Its rows a list, whatever kept their keys on the way —
                    // a twig `filter` leaves them as they were: Alpha, Gamma.
                    $rows = array_values($rows);

                    if ($options['vue'] ?? false) {
                        return $this->renderVue($twig, $context, $columns, $rows, $options);
                    }

                    $columns = $this->normalizeColumns($columns);
                    $sort = $this->getSort($columns, $options);

                    // The whole list given, the table orders it itself; one
                    // page of it, the controller has ordered it already, from
                    // the same query.
                    if ($options['sort_rows'] ?? false) {
                        $rows = SortHelper::apply($rows, $sort, $this->requestStack->getCurrentRequest()?->getLocale());
                    }

                    return $this->renderComponent(
                        $twig,
                        $context,
                        self::VIEW,
                        [
                            // An actions cell may render a target button, and a
                            // component cannot be registered without the pass.
                            'render_pass' => $context['render_pass'] ?? null,
                            'columns' => $this->describeSort($columns, $sort, $options),
                            'filters_clear_url' => $this->getFiltersClearUrl($options),
                            'rows' => $rows,
                            'options' => $options,
                        ],
                        // Its columns at a glance, in the page's frame
                        // (`overview`): what `sort` and `rows` take. And the
                        // links its cells hold, by column, each by what
                        // following it does (`link_label`): a row's actions
                        // beside its buttons — one unnamed is not one.
                        ['agent_said' => [
                            'overview' => ['columns' => $this->agentColumns($columns)],
                            'links' => array_filter(array_column($columns, 'link_label', 'key')),
                        ]]
                    );
                },
                self::TEMPLATE_FUNCTION_OPTIONS + [self::FUNCTION_OPTION_NEEDS_CONTEXT => true]
            ),
        ];
    }

    /**
     * The same table drawn by its vue twin, the whole list handed over: it
     * sorts, searches and pages in the browser, without a round trip. For a
     * list the page holds whole — a short one, or one no api serves.
     */
    private function renderVue(Environment $twig, array $context, array $columns, array $rows, array $options): string
    {
        // Checked as the server table is, the same definitions handed the
        // same way: drawn by `vueRender()` and not `vue()`, its props are not
        // checked on their way, and they speak the twin's words besides
        // (`dateFormat`, `sortKey` inside the columns).
        $this->componentSchemaService->check($twig, self::VIEW, [
            'columns' => $this->normalizeColumns($columns),
            'rows' => $rows,
            'options' => $options,
        ]);

        $props = [
            'columns' => array_map(fn ($column) => is_string($column) ? ['key' => $column] : array_filter([
                'key' => $column['key'] ?? null,
                'label' => $column['label'] ?? null,
                'cell' => $column['cell'] ?? null,
                'lines' => $column['lines'] ?? null,
                'dateFormat' => $column['date_format'] ?? null,
                'secondary' => $column['secondary'] ?? null,
                'sortable' => $column['sortable'] ?? null,
                'sortKey' => $column['sort_key'] ?? null,
                'searchable' => $column['searchable'] ?? null,
                'tooltip' => $column['tooltip'] ?? null,
                'unit' => $column['unit'] ?? null,
                'digits' => $column['digits'] ?? null,
                'negative' => $column['negative'] ?? null,
                'align' => $column['align'] ?? null,
                'width' => $column['width'] ?? null,
                'className' => $column['class'] ?? null,
                'link' => $column['link'] ?? null,
                'linkLabel' => $column['link_label'] ?? null,
            ], fn ($value) => $value !== null), $columns),
            'rows' => $rows,
            'sortRows' => true,
            'filterRows' => true,
            // A table drawn from twig names its columns, as the server one does.
            'showHeader' => $options['show_header'] ?? true,
        ];

        foreach ([
            'default_sort' => 'defaultSort',
            'show_count' => 'showCount',
            'empty_label' => 'emptyLabel',
            'searchable' => 'searchable',
            'search_placeholder' => 'searchPlaceholder',
            'page_size' => 'pageSize',
            'pagination_position' => 'paginationPosition',
            'filters' => 'filters',
            'hover' => 'hover',
            'striped' => 'striped',
            'sticky' => 'sticky',
            'scroll' => 'scroll',
            'fill' => 'fill',
            'natural' => 'natural',
            'show_header' => 'showHeader',
            'row_link' => 'rowLink',
            'totals' => 'totals',
        ] as $option => $prop) {
            if (array_key_exists($option, $options)) {
                $props[$prop] = $options[$option];
            }
        }

        // Its keys spoken as the twin speaks them.
        if (isset($props['rowLink']['target_options'])) {
            $props['rowLink']['targetOptions'] = $props['rowLink']['target_options'];
            unset($props['rowLink']['target_options']);
        }

        return $this->vueService->vueRender(
            twig: $twig,
            renderPass: $context['render_pass'],
            view: self::VIEW,
            props: $props,
        );
    }

    /**
     * The table's columns to an agent, by the words their headers read —
     * markup, a markdown table's, by its text —, those without any (the
     * actions) left out.
     *
     * @return list<string>
     */
    private function agentColumns(array $columns): array
    {
        return TabExtension::agentNames(array_map(
            static fn (array $column): string => $column['label'] instanceof Markup
                ? html_entity_decode(strip_tags((string) $column['label']), ENT_QUOTES | ENT_HTML5, 'UTF-8')
                : (string) $column['label'],
            $columns
        ));
    }

    private function normalizeColumns(array $columns): array
    {
        $normalized = [];

        foreach ($columns as $column) {
            if (is_string($column)) {
                $column = ['key' => $column];
            }

            $normalized[] = [
                'key' => $column['key'] ?? null,
                'label' => $column['label'] ?? null,
                // The column's name whole, behind a short label.
                'tooltip' => $column['tooltip'] ?? null,
                'cell' => $column['cell'] ?? 'text',
                // Read by a clamp cell: how many lines it shows of its text.
                'lines' => $column['lines'] ?? 2,
                // Read by a date cell, and by nothing else: one of the format
                // names both sides of the stack answer to.
                'date_format' => $column['date_format'] ?? 'auto',
                'secondary' => $column['secondary'] ?? false,
                // A quantity: the cell holds the figure, the column its unit,
                // written after it and set back.
                'unit' => $column['unit'] ?? null,
                'digits' => $column['digits'] ?? null,
                // A figure below zero drawn in the error tone: asked by the
                // column, for a quantity whose sign is news — a shortfall.
                'negative' => $column['negative'] ?? false,
                // A change: its sign said and toned either way, + for a rise.
                'signed' => $column['signed'] ?? false,
                // Sortable only when the column says so, on a key that may not be
                // the one it shows: a date sorts on its value, a name on the last.
                'sortable' => $column['sortable'] ?? false,
                'sort_key' => $column['sort_key'] ?? $column['key'] ?? null,
                // The rel, or the rels in order, of the row action the cell
                // leads to (TableRowActionHelper): the title opening what the
                // eye opens.
                'link' => $column['link'] ?? null,
                // A link cell: what following its link does, the name an
                // agent presses it by (`agent_said.links`).
                'link_label' => $column['link_label'] ?? null,
                // The row's key saying which way the cell went (`up`,
                // `down`): its whole ground tinted.
                'tint' => $column['tint'] ?? null,
                'class' => implode(' ', array_filter([
                    $column['class'] ?? null,
                    // A marker sits in the middle of its column unless told otherwise.
                    isset($column['align']) ? 'table--cell--'.$column['align'] : (($column['cell'] ?? null) === 'status' ? 'table--cell--center' : null),
                    // A date, a figure, a code — a column set to the right holds
                    // figures —, or what the page says reads whole (`nowrap`): never
                    // broken over two lines, the row as tall as one line.
                    in_array($column['cell'] ?? null, ['date', 'number', 'code'], true) || isset($column['unit'])
                        || 'right' === ($column['align'] ?? null) || ($column['nowrap'] ?? false) ? 'table--cell--nowrap' : null,
                    // One of xs, s, m, l, xl: the column keeps it whatever its cells say.
                    isset($column['width']) ? 'table--cell--width-'.$column['width'] : null,
                    // What is done to the row: as wide as its icons, never more.
                    ($column['cell'] ?? null) === 'actions' ? 'table--cell--actions' : null,
                ])),
            ];
        }

        return $normalized;
    }

    // The order the page's query asks for, among the keys the table allows, or
    // the default one — the same reading a controller makes with
    // SortHelper::fromQuery() before it lists the rows.
    private function getSort(array $columns, array $options): ?array
    {
        $default = $options['default_sort'] ?? null;

        return SortHelper::fromQuery(
            QueryHelper::scoped($this->requestStack->getCurrentRequest()?->query->all() ?? [], $options['query_key'] ?? null),
            SortHelper::allowedKeys($columns, $default),
            $default
        );
    }

    // Where "clear the filters" leads, while one of the table's filters holds
    // something; null otherwise — the list is then empty for real.
    private function getFiltersClearUrl(array $options): ?string
    {
        $request = $this->requestStack->getCurrentRequest();

        return $request
            ? QueryHelper::clearUrl(
                $request->getBaseUrl().$request->getPathInfo(),
                $request->query->all(),
                array_column($options['filters'] ?? [], 'key'),
                $options['query_key'] ?? null
            )
            : null;
    }

    // What each sortable header says of the order, and the address of the next
    // one: a link, so the order works with no script at all.
    private function describeSort(array $columns, ?array $sort, array $options): array
    {
        $request = $this->requestStack->getCurrentRequest();
        $default = $options['default_sort'] ?? null;

        foreach ($columns as &$column) {
            if (! $column['sortable']) {
                continue;
            }

            $next = SortHelper::next($sort, $column['sort_key'], $default);
            $column['sort_aria'] = SortHelper::aria($sort, $column['sort_key']);
            $column['sort_href'] = $request
                ? SortHelper::url($request->getBaseUrl().$request->getPathInfo(), $request->query->all(), $next, $default, $options['query_key'] ?? null)
                : '#';
        }

        return $columns;
    }
}
