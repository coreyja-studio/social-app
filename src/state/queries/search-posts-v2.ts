import {useCallback, useMemo, useRef} from 'react'
import {type AppBskyFeedSearchPosts, moderatePost} from '@atproto/api'
import {
  type InfiniteData,
  type QueryKey,
  useInfiniteQuery,
} from '@tanstack/react-query'

import {useModerationOpts} from '#/state/preferences/moderation-opts'
import {useAgent} from '#/state/session'
import {
  filtersToApiParams,
  type SearchFilters,
} from '#/screens/Search/searchParams'
import {extractSearchPostsParams} from './search-posts-params'

// V2 search shares the `'search-posts'` query-key root with the original hook
// (src/state/queries/search-posts.ts) so the shadow-cache generators there -
// findAllPostsInQueryData / findAllProfilesInQueryData - discover V2 results
// too. This module is only used behind the AdvancedSearchV2Enable gate; the
// original hook is unchanged.
const searchPostsQueryKeyRoot = 'search-posts'
const searchPostsV2QueryKey = ({
  query,
  sort,
  filters,
}: {
  query: string
  sort?: string
  filters?: SearchFilters
}) => [searchPostsQueryKeyRoot, query, sort, filters]

export function useSearchPostsV2Query({
  query,
  sort,
  enabled,
  filters,
}: {
  query: string
  sort?: 'top' | 'latest'
  enabled?: boolean
  filters?: SearchFilters
}) {
  const agent = useAgent()
  const moderationOpts = useModerationOpts()
  const selectArgs = useMemo(
    () => ({
      isSearchingSpecificUser: /from:(\w+)/.test(query) || !!filters?.author,
      moderationOpts,
    }),
    [query, filters?.author, moderationOpts],
  )
  const lastRun = useRef<{
    data: InfiniteData<AppBskyFeedSearchPosts.OutputSchema>
    args: typeof selectArgs
    result: InfiniteData<AppBskyFeedSearchPosts.OutputSchema>
  } | null>(null)

  return useInfiniteQuery<
    AppBskyFeedSearchPosts.OutputSchema,
    Error,
    InfiniteData<AppBskyFeedSearchPosts.OutputSchema>,
    QueryKey,
    string | undefined
  >({
    queryKey: searchPostsV2QueryKey({query, sort, filters}),
    queryFn: async ({pageParam}) => {
      // Operators embedded in the query string (e.g. for back-compat links) are
      // lifted out first; explicit structured filters from the advanced search
      // dialog take precedence over them.
      const {q, ...embedded} = extractSearchPostsParams(query)
      const apiFilters = filters ? filtersToApiParams(filters) : {}
      // Search v1 accepts a single value for author/mentions/domain/url, so use
      // the first of each; v2 will accept the full arrays. `tag` is already an
      // array in the lexicon.
      // TODO Update this to searchPostsV2 once it's available, passing the full
      // arrays instead of [0]. -dsb
      const res = await agent.app.bsky.feed.searchPosts({
        q,
        ...embedded,
        ...(apiFilters.author ? {author: apiFilters.author[0]} : {}),
        ...(apiFilters.mentions ? {mentions: apiFilters.mentions[0]} : {}),
        ...(apiFilters.domain ? {domain: apiFilters.domain[0]} : {}),
        ...(apiFilters.url ? {url: apiFilters.url[0]} : {}),
        ...(apiFilters.tag ? {tag: apiFilters.tag} : {}),
        ...(apiFilters.lang ? {lang: apiFilters.lang} : {}),
        ...(apiFilters.since ? {since: apiFilters.since} : {}),
        ...(apiFilters.until ? {until: apiFilters.until} : {}),
        limit: 25,
        cursor: pageParam,
        sort,
      })
      return res.data
    },
    initialPageParam: undefined,
    getNextPageParam: lastPage => lastPage.cursor,
    enabled: enabled ?? !!moderationOpts,
    select: useCallback(
      (data: InfiniteData<AppBskyFeedSearchPosts.OutputSchema>) => {
        const {moderationOpts, isSearchingSpecificUser} = selectArgs

        /*
         * If a user applies the `from:<user>` filter, don't apply any
         * moderation. Note that if we add any more filtering logic below, we
         * may need to adjust this.
         */
        if (isSearchingSpecificUser) {
          return data
        }

        // Keep track of the last run and whether we can reuse
        // some already selected pages from there.
        let reusedPages = []
        if (lastRun.current) {
          const {
            data: lastData,
            args: lastArgs,
            result: lastResult,
          } = lastRun.current
          let canReuse = true
          for (let key in selectArgs) {
            if (selectArgs.hasOwnProperty(key)) {
              if (
                (selectArgs as Record<string, unknown>)[key] !==
                (lastArgs as Record<string, unknown>)[key]
              ) {
                // Can't do reuse anything if any input has changed.
                canReuse = false
                break
              }
            }
          }
          if (canReuse) {
            for (let i = 0; i < data.pages.length; i++) {
              if (data.pages[i] && lastData.pages[i] === data.pages[i]) {
                reusedPages.push(lastResult.pages[i])
                continue
              }
              // Stop as soon as pages stop matching up.
              break
            }
          }
        }

        const result = {
          ...data,
          pages: [
            ...reusedPages,
            ...data.pages.slice(reusedPages.length).map(page => {
              return {
                ...page,
                posts: page.posts.filter(post => {
                  const mod = moderatePost(post, moderationOpts!)
                  return !mod.ui('contentList').filter
                }),
              }
            }),
          ],
        }

        lastRun.current = {data, result, args: selectArgs}

        return result
      },
      [selectArgs],
    ),
  })
}
