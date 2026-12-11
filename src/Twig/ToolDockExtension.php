<?php

namespace Wexample\SymfonyDesignSystem\Twig;

use InvalidArgumentException;
use Twig\Environment;
use Twig\TwigFunction;
use Wexample\SymfonyLoader\Twig\ComponentsExtension;
use Wexample\SymfonyPreference\Service\PreferenceService;

/**
 * Tools as an IDE has them: a bar of icons, each opening a zone, the zones
 * split between the bar's two groups — one open at a time in each. Standing
 * on its end (`vertical`), the bar is at the end of the page's row and opens a
 * column beside it, what its top opens over what its foot opens. Lying along
 * the top (`horizontal`), it is the whole body of the page: what its start
 * opens stands beside what its end opens, under it.
 *
 * A page describes its tools and nothing else: the column, its zones, their
 * handles and the bar are drawn from that description, so where a tool stands
 * is a value — the one a visitor will move — and not markup a page wrote.
 * What each tool was left at comes back with the page.
 */
class ToolDockExtension extends AbstractTemplateExtension
{
    public const GROUP_START = 'start';
    public const GROUP_END = 'end';

    private const GROUPS = [self::GROUP_START, self::GROUP_END];

    private const ORIENTATIONS = ['vertical', 'horizontal'];

    // What an item of the bar is: a tool — an icon opening a zone, or a link —,
    // a line between items, or a control drawn by the page (a picker, a select).
    public const string TYPE_TOOL = 'tool';
    public const string TYPE_SEPARATOR = 'separator';
    public const string TYPE_CONTROL = 'control';

    private const array TYPES = [self::TYPE_TOOL, self::TYPE_SEPARATOR, self::TYPE_CONTROL];

    private const STATE_PREFIX = 'ui.layout.dock.';

    public function __construct(
        ComponentsExtension $componentsExtension,
        private readonly PreferenceService $preferences,
    ) {
        parent::__construct($componentsExtension);
    }

    public function getFunctions(): array
    {
        return [
            new TwigFunction(
                'tool_dock',
                function (
                    Environment $twig,
                    $context,
                    string $id,
                    array $tools,
                    array $options = [],
                ) {
                    $orientation = $options['orientation'] ?? 'vertical';

                    if (! in_array($orientation, self::ORIENTATIONS, true)) {
                        throw new InvalidArgumentException('The dock "'.$id.'" has an unknown orientation "'.$orientation.'".');
                    }

                    $states = [];

                    foreach ($tools as $tool) {
                        $name = $tool['name'] ?? null;

                        if (is_string($name)) {
                            $states[$name] = $this->preferences->get(self::stateKey($id, $name));
                        }
                    }

                    $arranged = self::arrangeTools($id, $tools, $states);

                    return $this->renderComponent(
                        $twig,
                        $context,
                        '@WexampleSymfonyDesignSystemBundle/components/tool-dock',
                        [
                            'id' => $id,
                            'tools' => $arranged,
                            'orientation' => $orientation,
                            // A bar a notch smaller, part of a panel rather
                            // than of the page (zone--toolbar--compact).
                            'compact' => (bool) ($options['compact'] ?? false),
                            'class' => $options['class'] ?? null,
                            // The region of the screen it is to an agent
                            // reading the page (`data-agent-zone`): the
                            // layout's dock, `dock`.
                            'zone' => $options['zone'] ?? null,
                        ],
                        // Named by its panels, as tabs are by their tabs: a
                        // panel not opened yet, drawn nowhere in the page's
                        // frame, still named there — never guessed.
                        ['agent_said' => ['label' => TabExtension::agentTabsLabel('Panels', array_map(
                            static fn (array $tool): string => (string) ($tool['label'] ?? ''),
                            array_filter($arranged, static fn (array $tool): bool => self::TYPE_TOOL === ($tool['type'] ?? self::TYPE_TOOL))
                        ))]]
                    );
                },
                self::TEMPLATE_FUNCTION_OPTIONS
            ),
        ];
    }

    public static function stateKey(string $id, string $name): string
    {
        return self::STATE_PREFIX.$id.'.'.$name;
    }

    /**
     * The tools as the dock draws them: those of the top of the bar first, each
     * open as the visitor left it (`$states`, null when never touched) or as the
     * page wants it the first time (`open`), and one only open in a group: one
     * the visitor opened before one the page opens by default, the first of
     * them should the states say otherwise.
     *
     * A tool shows a page loaded the first time it opens (`url`), or what the
     * page drew for it (`content`) — edge to edge and taking the zone's height
     * when it is sized by the room rather than by what it holds (`fill`): an
     * editor.
     *
     * Every zone has a head — the tool's label, the actions of what it holds
     * (components/zone-head-actions) —, a page it loads as well, unless the
     * page heads its own regions (`head: false`): the conversations, a column
     * of faces beside a chat headed by who one talks with.
     *
     * An icon given an `href` opens no zone: it is a link of the bar, opening
     * its page where its `target` says — `panel`, `modal`, `dock` (as
     * button_target does), `_blank` for another window, or in place when
     * nothing is said. The settings, a page read and closed.
     *
     * A tool may hang a count on its icon (`count`, a figure — zero shows
     * nothing): what waits behind it, unread. Followed on the page by
     * `toolDockCountApply` (ToolDockHelper), by the tool's name.
     *
     * Between the tools, other items of the bar (`type`): a line setting groups
     * of them apart (`separator`), or a control the page draws (`control`,
     * its `content`) — a picker, a select —, which a tool's zone may own
     * (`for`: the tool's name): shown while that zone is open, hidden closed.
     *
     * @param array<int, array<string, mixed>> $tools
     * @param array<string, bool|null>        $states
     *
     * @return array<int, array<string, mixed>>
     */
    public static function arrangeTools(string $id, array $tools, array $states = []): array
    {
        $arranged = array_fill_keys(self::GROUPS, []);
        // The tool a group opens: the first the visitor opened, or failing
        // that the first the page opens and the visitor did not close.
        $chosen = array_fill_keys(self::GROUPS, null);
        $byDefault = array_fill_keys(self::GROUPS, null);

        foreach ($tools as $tool) {
            $name = $tool['name'] ?? null;
            $group = $tool['group'] ?? self::GROUP_START;
            $type = $tool['type'] ?? self::TYPE_TOOL;

            if (! in_array($type, self::TYPES, true)) {
                throw new InvalidArgumentException('An item of the dock "'.$id.'" is of an unknown type "'.$type.'".');
            }

            if (! in_array($group, self::GROUPS, true)) {
                throw new InvalidArgumentException('An item of the dock "'.$id.'" is in an unknown group "'.$group.'".');
            }

            // What stands in the bar beside the tools: a line between them, or a
            // control — shown only while the zone of the tool it is `for` is open.
            if (self::TYPE_TOOL !== $type) {
                $for = $tool['for'] ?? null;
                $arranged[$group][] = [
                    'type' => $type,
                    'group' => $group,
                    'content' => $tool['content'] ?? null,
                    'for' => $for,
                    'for_zone' => is_string($for) ? 'tool-dock-'.self::slug($id).'-'.self::slug($for) : null,
                ];

                continue;
            }

            if (! is_string($name) || '' === $name) {
                throw new InvalidArgumentException('A tool of the dock "'.$id.'" has no name.');
            }


            $href = $tool['href'] ?? null;
            $state = null === $href ? ($states[$name] ?? null) : null;

            if (true === $state) {
                $chosen[$group] ??= $name;
            } elseif (null === $state && null === $href && ($tool['open'] ?? false)) {
                $byDefault[$group] ??= $name;
            }

            $arranged[$group][] = [
                'type' => self::TYPE_TOOL,
                'name' => $name,
                'label' => $tool['label'] ?? $name,
                'icon' => $tool['icon'] ?? null,
                'group' => $group,
                'zone' => 'tool-dock-'.self::slug($id).'-'.self::slug($name),
                'state' => self::stateKey($id, $name),
                'open' => false,
                'url' => $tool['url'] ?? null,
                'content' => $tool['content'] ?? null,
                'fill' => (bool) ($tool['fill'] ?? false),
                'head' => (bool) ($tool['head'] ?? true),
                'href' => $href,
                'target' => $tool['target'] ?? null,
                'count' => isset($tool['count']) ? (int) $tool['count'] : null,
            ];
        }

        foreach ($arranged as $group => &$groupTools) {
            $open = $chosen[$group] ?? $byDefault[$group];

            foreach ($groupTools as &$tool) {
                if (self::TYPE_TOOL === $tool['type']) {
                    $tool['open'] = $tool['name'] === $open;
                }
            }
        }
        unset($groupTools, $tool);

        $items = array_merge(...array_values($arranged));
        $openZones = [];
        foreach ($items as $item) {
            if (self::TYPE_TOOL === $item['type'] && $item['open']) {
                $openZones[$item['zone']] = true;
            }
        }

        // A control for a tool is drawn as its zone is: shown open, hidden closed.
        foreach ($items as &$item) {
            if (self::TYPE_CONTROL === $item['type']) {
                $item['shown'] = null === $item['for_zone'] || isset($openZones[$item['for_zone']]);
            }
        }
        unset($item);

        return $items;

    }

    private static function slug(string $value): string
    {
        return trim(preg_replace('/[^a-z0-9]+/', '-', strtolower($value)), '-');
    }
}
