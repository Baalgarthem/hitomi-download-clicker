import { HitomiStrategy } from './hitomi.js';
import { NHentaiStrategy } from './nhentai.js';

const sites = [new HitomiStrategy(), new NHentaiStrategy()];

export function resolveSite(url, strategies = sites) {
  return strategies.find(site => site.matches(url)) ?? null;
}

// Each tab has one origin. Unsupported pages must not create storage or UI.
export const activeSite = resolveSite(window.location);
