import {describe, expect, it} from '@jest/globals'

import {extractSearchPostsParams} from '#/state/queries/search-posts-params'

describe(`extractSearchPostsParams`, () => {
  const tests: {
    name: string
    input: string
    output: ReturnType<typeof extractSearchPostsParams>
  }[] = [
    {
      name: `passes bare text through untouched`,
      input: `hello world`,
      output: {q: `hello world`},
    },
    {
      name: `lifts from: into author and strips it from q`,
      input: `cats from:alice`,
      output: {q: `cats`, author: `alice`},
    },
    {
      name: `accumulates multiple hashtags into tag[]`,
      input: `#cats #dogs`,
      output: {q: ``, tag: [`cats`, `dogs`]},
    },
    {
      name: `keeps quoted phrases in q`,
      input: `"no clues" from:alice`,
      output: {q: `"no clues"`, author: `alice`},
    },
    {
      name: `keeps OR groups in q`,
      input: `(cats OR dogs) lang:en`,
      output: {q: `(cats OR dogs)`, lang: `en`},
    },
    {
      name: `extracts a valid since date`,
      input: `cats since:2024-01-01`,
      output: {q: `cats`, since: `2024-01-01`},
    },
    {
      name: `leaves an invalid since date in q`,
      input: `cats since:garbage`,
      output: {q: `cats since:garbage`},
    },
    {
      name: `leaves unsupported operators in q`,
      input: `cats to:bob media:true`,
      output: {q: `cats to:bob media:true`},
    },
    {
      name: `lifts all supported operators at once`,
      input: `term from:alice mentions:bob domain:bsky.app url:bsky.app/x lang:en since:2024-01-01 until:2024-02-01 #tag`,
      output: {
        q: `term`,
        author: `alice`,
        mentions: `bob`,
        domain: `bsky.app`,
        url: `bsky.app/x`,
        lang: `en`,
        since: `2024-01-01`,
        until: `2024-02-01`,
        tag: [`tag`],
      },
    },
    {
      name: `keeps the first value for a repeated singular operator`,
      input: `from:alice from:bob`,
      output: {q: ``, author: `alice`},
    },
  ]

  it.each(tests)(`$name`, ({input, output}) => {
    expect(extractSearchPostsParams(input)).toEqual(output)
  })
})
