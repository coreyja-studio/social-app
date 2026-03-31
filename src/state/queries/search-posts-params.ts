// Pure helpers for lifting structured `app.bsky.feed.searchPosts` params out of
// a free-text query. Kept free of React Native imports so it can be unit
// tested in isolation (the search-posts query hook re-exports these).

const DATE_RE = /^\d{4}-\d{2}-\d{2}/

export type ExtractedSearchParams = {
  q: string
  author?: string
  mentions?: string
  domain?: string
  url?: string
  lang?: string
  since?: string
  until?: string
  tag?: string[]
}

// Splits a query into whitespace-delimited tokens, keeping quoted phrases
// ("a b") and parenthesized OR groups ((a OR b)) intact so they pass through to
// `q` untouched. Kept local rather than reusing the advanced-search dialog's
// tokenizer, which lives in the view layer and produces UI state.
function tokenizeQuery(raw: string): string[] {
  const tokens: string[] = []
  let i = 0
  const n = raw.length
  while (i < n) {
    if (/\s/.test(raw[i])) {
      i++
      continue
    }
    const start = i
    if (raw[i] === '(') {
      let depth = 0
      while (i < n) {
        if (raw[i] === '(') depth++
        else if (raw[i] === ')') {
          depth--
          if (depth === 0) {
            i++
            break
          }
        }
        i++
      }
      tokens.push(raw.slice(start, i))
      continue
    }
    let buf = ''
    while (i < n && !/\s/.test(raw[i]) && raw[i] !== '(') {
      if (raw[i] === '"') {
        buf += raw[i++]
        while (i < n && raw[i] !== '"') buf += raw[i++]
        if (i < n) buf += raw[i++]
      } else {
        buf += raw[i++]
      }
    }
    if (buf) tokens.push(buf)
  }
  return tokens
}

// Lifts the operators that `app.bsky.feed.searchPosts` accepts as structured
// params out of the free-text query, so the backend filters on them directly.
// Recognized operators are stripped from `q`; everything else (free text,
// quoted phrases, OR groups, negations, and unsupported operators like `to:`,
// `replies:`, `media:`) is left in `q` verbatim. Singular params keep the first
// value seen; `tag` accumulates (the lexicon AND-matches multiple tags).
export function extractSearchPostsParams(query: string): ExtractedSearchParams {
  const result: ExtractedSearchParams = {q: ''}
  const remaining: string[] = []
  const tags: string[] = []

  for (const token of tokenizeQuery(query)) {
    if (token.startsWith('#') && token.length > 1 && !token.includes(':')) {
      tags.push(token.slice(1))
      continue
    }

    const colonIdx = token.indexOf(':')
    if (colonIdx === -1) {
      remaining.push(token)
      continue
    }

    const op = token.slice(0, colonIdx)
    const value = token.slice(colonIdx + 1)
    if (!value) {
      remaining.push(token)
      continue
    }

    switch (op) {
      case 'from':
        result.author ??= value
        break
      case 'mentions':
        result.mentions ??= value
        break
      case 'domain':
        result.domain ??= value
        break
      case 'url':
        result.url ??= value
        break
      case 'lang':
        result.lang ??= value
        break
      case 'since':
        if (DATE_RE.test(value)) result.since ??= value
        else remaining.push(token)
        break
      case 'until':
        if (DATE_RE.test(value)) result.until ??= value
        else remaining.push(token)
        break
      default:
        // Unsupported operator (to:, replies:, media:, etc.) - keep in q.
        remaining.push(token)
    }
  }

  if (tags.length) result.tag = tags
  result.q = remaining.join(' ')
  return result
}
