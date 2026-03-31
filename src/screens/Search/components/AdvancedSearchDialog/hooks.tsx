import {useState} from 'react'
import {useLingui} from '@lingui/react/macro'

import {type FilterField} from './utils'

export function useFilterFieldLabels(): Record<
  FilterField,
  {
    title: string
    label: string
  }
> {
  const {t: l} = useLingui()

  const hashtags = [
    l({
      message: 'e.g., bluesky atproto',
      comment: 'Advanced search: Examples of hashtags',
    }),
    l({
      message: 'e.g., bloomscrolling booksky',
      comment: 'Advanced search: Examples of hashtags',
    }),
  ]

  // eslint-disable-next-line react/hook-use-state
  const [hashtagIndex] = useState(() =>
    Math.floor(Math.random() * hashtags.length),
  )

  return {
    authors: {
      title: l`From these people`,
      label: l({
        message: 'e.g., bsky.app atproto.com',
        comment: 'Advanced search: Examples of account names',
      }),
    },
    mentions: {
      title: l`Mentions of these people`,
      label: l({
        message: 'e.g., bsky.app atproto.com',
        comment: 'Advanced search: Examples of account names',
      }),
    },
    domains: {
      title: l`These domains`,
      label: l({
        message: 'e.g., bsky.app atproto.com',
        comment: 'Advanced search: Examples of domain names',
      }),
    },
    urls: {
      title: l`These URLs`,
      label: l({
        message: 'e.g., bsky.app/search atproto.com/docs',
        comment: 'Advanced search: Examples of URLs',
      }),
    },
    tags: {
      title: l`These hashtags`,
      label: hashtags[hashtagIndex],
    },
  }
}
