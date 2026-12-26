# Smart search in `/products`

[Jira IP-49](https://brunosapedro123.atlassian.net/browse/IP-49) · Unit 5, interface with AI

The user writes a phrase and the app fills the filters of the product list. The user sees the filters and can change them.

## How it works

1. The browser sends the phrase to `POST /api/ai/search`. It needs a session.
2. With `ANTHROPIC_API_KEY`, the server sends the phrase and the names of the categories to Claude (`claude-opus-5-6`) and asks for JSON with a fixed format.
3. Without the key, or if Claude fails or takes more than 10 seconds, the server uses keyword rules.
4. The server checks the result with Zod (`aiSearchFiltersSchema`) and answers `{ q, categoryId, lowStock }`.
5. The browser puts the result in the Zustand store of the filters, and the list loads as usual.

The model only proposes filters. It does not read products, does not write in the database and does not choose ids: the server changes the category name to its id, and ignores a name that does not exist.

| File | What it does |
| --- | --- |
| `apps/web/src/modules/ai/server/model.ts` | Asks Claude |
| `apps/web/src/modules/ai/server/rules.ts` | Keyword rules |
| `apps/web/src/modules/ai/ui/ai-search.tsx` | Field and button |

## Examples

| Phrase | `q` | Category | Low stock |
| --- | --- | --- | --- |
| low stock electronics | | Electronics | Yes |
| show me the wireless mouse | wireless mouse | | No |
| notebooks in office supplies | notebook | Office supplies | No |

The tests check these phrases with the rules. The calls to Claude are tested with simulated answers, so **the three phrases still need a manual check with a real key**.

## Limitations

- The rules only understand English, the exact name of a category and a few ways to say "low stock". Claude can also understand other languages.
- There are no filters for price or supplier, so a phrase like "cheap products" cannot be applied.
- Only the first 100 categories are used.
- With a key, the phrase and the category names leave our server and each search has a cost. Do not write personal data in the search.
