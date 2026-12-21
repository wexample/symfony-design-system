// The densities a region may be read at, whatever the page's
// (`is-density-<name>`, css/utilities/density; their scales, mixins/density).
export const DENSITIES = ['fat', 'default', 'slim'] as const;

export type Density = (typeof DENSITIES)[number];

export const DENSITY_REGION_CLASS_PREFIX = 'is-density-';

// The density of the region an element stands in, or null when it reads at
// the page's.
export function densityOfRegion(el: Element | null): Density | null {
  const region = el?.closest(DENSITIES.map((density) => `.${DENSITY_REGION_CLASS_PREFIX}${density}`).join(','));

  return region
    ? DENSITIES.find((density) => region.classList.contains(`${DENSITY_REGION_CLASS_PREFIX}${density}`)) ?? null
    : null;
}

// What stands for an element away from it — the page's one tooltip, a panel
// drawn at the page's root — given the density of where that element is:
// read as it is, not as the page.
export function densityFollow(el: Element, source: Element | null): void {
  const density = densityOfRegion(source);

  DENSITIES.forEach((name) => el.classList.toggle(`${DENSITY_REGION_CLASS_PREFIX}${name}`, name === density));
}
