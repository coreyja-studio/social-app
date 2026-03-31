// Structured advanced-search filters that live as sibling URL query params
// alongside `q` (e.g. /search?q=test&domain=bsky.app). `q` itself holds only
// free text; these params hold everything configured in the advanced search
// dialog. All values are strings so they map cleanly to route params; `tag` is
// space-joined here and split into the lexicon's string[] at the API boundary.

export type SearchFilters = {
  author?: string
  mentions?: string
  domain?: string
  url?: string
  tag?: string
  lang?: string
  since?: string
  until?: string
  replies?: string // 'none' | 'only'
  media?: string // 'true'
  video?: string // 'true'
  following?: string // 'true'
}

export const FILTER_PARAM_KEYS = [
  'author',
  'mentions',
  'domain',
  'url',
  'tag',
  'lang',
  'since',
  'until',
  'replies',
  'media',
  'video',
  'following',
] as const

// Reads filter params out of a route's params object, keeping only non-empty
// string values.
export function readSearchFilters(
  routeParams: Record<string, unknown> | undefined,
): SearchFilters {
  const filters: SearchFilters = {}
  if (!routeParams) return filters
  for (const key of FILTER_PARAM_KEYS) {
    const value = routeParams[key]
    // Guard against the literal string "undefined", which can leak into the
    // URL if an undefined param value gets serialized.
    if (typeof value === 'string' && value && value !== 'undefined') {
      filters[key] = value
    }
  }
  return filters
}

export function hasActiveFilters(filters: SearchFilters): boolean {
  return FILTER_PARAM_KEYS.some(key => filters[key])
}

// Expands filters to a route-params object covering every filter key, with
// absent keys set to undefined. Used with navigation.setParams (which merges)
// so filters the user removed are cleared. NOTE: only safe on native - on web,
// undefined values serialize into the URL as the literal string "undefined".
// Use definedFilterParams + a fresh navigation (push/replace) on web instead.
export function filtersToRouteParams(
  filters: SearchFilters,
): Record<string, string | undefined> {
  const params: Record<string, string | undefined> = {}
  for (const key of FILTER_PARAM_KEYS) {
    params[key] = filters[key] || undefined
  }
  return params
}

// Returns only the filter keys that have a value, omitting the rest entirely.
// Safe for building a fresh URL on web - absent filters never appear.
export function definedFilterParams(
  filters: SearchFilters,
): Record<string, string> {
  const params: Record<string, string> = {}
  for (const key of FILTER_PARAM_KEYS) {
    const value = filters[key]
    if (value) params[key] = value
  }
  return params
}

// Strips all filter keys from a route-params object, leaving non-filter params
// (q, tab, name) intact. Use as the base when rebuilding a fresh param set so
// removed filters - and any stale "undefined" strings - drop out.
export function withoutFilterParams(
  routeParams: Record<string, unknown> | undefined,
): Record<string, unknown> {
  const base: Record<string, unknown> = {...routeParams}
  for (const key of FILTER_PARAM_KEYS) {
    delete base[key]
  }
  return base
}

// Converts structured filters back into the legacy free-text operators used by
// search v1. UI-only filters are intentionally dropped because the old path
// could not apply them.
export function filtersToLegacyParams(
  filters: SearchFilters,
): Record<string, string> {
  const params: Record<string, string> = {}
  if (filters.author) params.from = filters.author
  if (filters.mentions) params.mentions = filters.mentions
  if (filters.domain) params.domain = filters.domain
  if (filters.url) params.url = filters.url
  if (filters.tag) params.tag = filters.tag
  if (filters.lang) params.lang = filters.lang
  if (filters.since) params.since = filters.since
  if (filters.until) params.until = filters.until
  return params
}

// Filter params that accept multiple space-delimited values. Search v1 only
// honors the first value for the singular lexicon params (author/mentions/
// domain/url); search v2 will accept all of them. `tag` is already an array in
// the lexicon.
const MULTI_VALUE_KEYS = ['author', 'mentions', 'domain', 'url', 'tag'] as const

// Converts filters into structured params for `app.bsky.feed.searchPosts`. List
// fields are split into arrays of values; scalar fields (lang/since/until) pass
// through. UI-only filters are dropped. Callers decide how to collapse the
// arrays for the API version they target (v1 uses the first value of the
// singular params; v2 will use all).
export function filtersToApiParams(filters: SearchFilters): {
  author?: string[]
  mentions?: string[]
  domain?: string[]
  url?: string[]
  tag?: string[]
  lang?: string
  since?: string
  until?: string
} {
  const params: ReturnType<typeof filtersToApiParams> = {}
  for (const key of MULTI_VALUE_KEYS) {
    const raw = filters[key]
    if (!raw) continue
    const values = raw.split(/\s+/).filter(Boolean)
    if (values.length) params[key] = values
  }
  if (filters.lang) params.lang = filters.lang
  if (filters.since) params.since = filters.since
  if (filters.until) params.until = filters.until
  return params
}
