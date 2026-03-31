import {describe, expect, it} from '@jest/globals'

import {
  makeFilter,
  parseAdvancedSearch,
  serializeAdvancedSearch,
} from '#/screens/Search/components/AdvancedSearchDialog/utils'
import {type SearchFilters} from '#/screens/Search/searchParams'

const emptySerializeState = {
  query: '',
  exactPhrase: '',
  anyWords: '',
  negatedWords: '',
  language: '',
  replies: 'all' as const,
  hasMedia: false,
  hasVideo: false,
  following: false,
  dateSince: '',
  dateSinceActive: false,
  dateUntil: '',
  dateUntilActive: false,
  filters: [],
}

describe(`AdvancedSearchDialog serialize/parse`, () => {
  it(`splits free text into q and structured fields into filters`, () => {
    const state = parseAdvancedSearch(
      'hello "exact phrase" (cats OR dogs) -spam',
      {
        author: 'alice',
        domain: 'bsky.app',
        tag: 'atproto bluesky',
        lang: 'en',
        since: '2024-01-01',
        media: 'true',
        replies: 'none',
      },
    )

    expect(state.query).toBe('hello')
    expect(state.exactPhrase).toBe('exact phrase')
    expect(state.anyWords).toBe('cats dogs')
    expect(state.negatedWords).toBe('spam')
    expect(state.language).toBe('en')
    expect(state.since).toBe('2024-01-01')
    expect(state.hasMedia).toBe(true)
    expect(state.replies).toBe('none')
    expect(state.filters.find(f => f.field === 'authors')?.value).toBe('alice')
    expect(state.filters.find(f => f.field === 'domains')?.value).toBe(
      'bsky.app',
    )
    expect(state.filters.find(f => f.field === 'tags')?.value).toBe(
      'atproto bluesky',
    )
  })

  it(`round-trips state -> {q, filters} -> state`, () => {
    const q = 'hello "exact phrase" (cats OR dogs) -spam'
    const filters: SearchFilters = {
      author: 'alice',
      domain: 'bsky.app',
      url: 'bsky.app/post',
      tag: 'atproto bluesky',
      lang: 'en',
      since: '2024-01-01',
      until: '2024-02-01',
      media: 'true',
      video: 'true',
      following: 'true',
      replies: 'only',
    }

    const state = parseAdvancedSearch(q, filters)
    const out = serializeAdvancedSearch({
      query: state.query,
      exactPhrase: state.exactPhrase,
      anyWords: state.anyWords,
      negatedWords: state.negatedWords,
      language: state.language,
      replies: state.replies,
      hasMedia: state.hasMedia,
      hasVideo: state.hasVideo,
      following: state.following,
      dateSince: state.since,
      dateSinceActive: !!state.since,
      dateUntil: state.until,
      dateUntilActive: !!state.until,
      filters: state.filters,
    })

    expect(out.q).toBe(q)
    expect(out.filters).toEqual(filters)
  })

  it(`strips redundant markers from filter values on serialize`, () => {
    const state = parseAdvancedSearch('', {author: 'alice', tag: 'atproto'})
    // simulate a user typing the marker explicitly
    state.filters = state.filters.map(f =>
      f.field === 'authors'
        ? {...f, value: '@alice'}
        : f.field === 'tags'
          ? {...f, value: '#atproto'}
          : f,
    )
    const out = serializeAdvancedSearch({
      query: '',
      exactPhrase: '',
      anyWords: '',
      negatedWords: '',
      language: '',
      replies: 'all',
      hasMedia: false,
      hasVideo: false,
      following: false,
      dateSince: '',
      dateSinceActive: false,
      dateUntil: '',
      dateUntilActive: false,
      filters: state.filters,
    })
    expect(out.filters.author).toBe('alice')
    expect(out.filters.tag).toBe('atproto')
  })

  it(`merges multiple filter rows of the same field on serialize`, () => {
    const out = serializeAdvancedSearch({
      ...emptySerializeState,
      filters: [
        makeFilter('authors', 'alice'),
        makeFilter('authors', 'bob carol'),
      ],
    })
    expect(out.filters.author).toBe('alice bob carol')
  })

  it(`collapses a merged param back into a single filter row on parse`, () => {
    const state = parseAdvancedSearch('', {author: 'alice bob carol'})
    const authorRows = state.filters.filter(f => f.field === 'authors')
    expect(authorRows).toHaveLength(1)
    expect(authorRows[0].value).toBe('alice bob carol')
  })
})
