<?php

namespace Wexample\SymfonyDesignSystem\Interface;

/**
 * Gives the page being read the navigation of the section it stands in, when
 * the page cannot say it itself.
 *
 * A section written by its own package says its navigation in its template
 * (`page_section_navigation`). One gathering pages of several packages has no
 * template of theirs to write in, and none of them knows it was gathered: what
 * gathers them says it here, and the dashboard layout draws it as any other.
 */
interface SectionNavigationProviderInterface
{
    public const string TAG = 'wexample.symfony_design_system.section_navigation_provider';

    /**
     * As NavigationService reads it, or null for a page standing in no section
     * of this provider's. An item naming a `route` and no `label` is called as
     * the page calls itself.
     *
     * @return array<string, mixed>|null
     */
    public function getSectionNavigation(): ?array;
}
