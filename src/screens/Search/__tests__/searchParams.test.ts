import {describe, expect, it} from '@jest/globals'

import {
  definedFilterParams,
  filtersToApiParams,
  filtersToLegacyParams,
  readSearchFilters,
  withoutFilterParams,
} from '#/screens/Search/searchParams'

describe(`searchParams`, () => {
  describe(`readSearchFilters`, () => {
    it(`reads present string filters`, () => {
      expect(
        readSearchFilters({q: 'cats', author: 'alice', domain: 'bsky.app'}),
      ).toEqual({author: 'alice', domain: 'bsky.app'})
    })

    it(`ignores the literal string "undefined"`, () => {
      expect(
        readSearchFilters({
          q: 'cats',
          author: 'alice',
          mentions: 'undefined',
          domain: 'undefined',
        }),
      ).toEqual({author: 'alice'})
    })

    it(`ignores empty and non-string values`, () => {
      expect(readSearchFilters({author: '', tag: undefined})).toEqual({})
    })
  })

  describe(`definedFilterParams`, () => {
    it(`omits absent keys entirely`, () => {
      expect(definedFilterParams({author: 'alice'})).toEqual({author: 'alice'})
    })
  })

  describe(`withoutFilterParams`, () => {
    it(`strips filter keys but keeps q/tab/name`, () => {
      expect(
        withoutFilterParams({
          q: 'cats',
          tab: 'latest',
          name: 'alice',
          author: 'alice',
          domain: 'undefined',
        }),
      ).toEqual({q: 'cats', tab: 'latest', name: 'alice'})
    })
  })

  describe(`filtersToLegacyParams`, () => {
    it(`maps structured filters back to legacy query operators`, () => {
      expect(
        filtersToLegacyParams({
          author: 'alice',
          mentions: 'bob',
          domain: 'bsky.app',
          url: 'bsky.app/x',
          tag: 'atproto',
          lang: 'en',
          since: '2024-01-01',
          until: '2024-02-01',
          media: 'true',
          replies: 'none',
        }),
      ).toEqual({
        from: 'alice',
        mentions: 'bob',
        domain: 'bsky.app',
        url: 'bsky.app/x',
        tag: 'atproto',
        lang: 'en',
        since: '2024-01-01',
        until: '2024-02-01',
      })
    })
  })

  describe(`filtersToApiParams`, () => {
    it(`drops UI-only filters and splits list fields into arrays`, () => {
      expect(
        filtersToApiParams({
          author: 'alice bob',
          domain: 'bsky.app',
          tag: 'atproto bluesky',
          lang: 'en',
          media: 'true',
          replies: 'none',
        }),
      ).toEqual({
        author: ['alice', 'bob'],
        domain: ['bsky.app'],
        tag: ['atproto', 'bluesky'],
        lang: 'en',
      })
    })
  })
})
