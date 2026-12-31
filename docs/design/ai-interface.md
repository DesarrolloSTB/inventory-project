# Smart search in `/products`

[Jira IP-49](https://brunosapedro123.atlassian.net/browse/IP-49) · Unit 5, interface with AI

The user writes a phrase and the app fills the filters of the product list. The user sees the filters and can change them.

## How it works

1. The browser sends the phrase to `POST /api/ai/search`. It needs a session.
2. With `GROQ_API_KEY`, the server sends the phrase and the names of the categories to Qwen (`qwen/qwen3.8-27b`, hosted by Groq) and asks for JSON with a fixed format.
3. Without the key, or if Qwen fails or takes more than 10 seconds, the server uses keyword rules.
4. The server checks the result with Zod (`aiSearchFiltersSchema`) and answers `{ q, categoryId, lowStock }`.
5. The browser puts the result in the Zustand store of the filters, and the list loads as usual.

The model only proposes filters. It does not read products, does not write in the database and does not choose ids: the server changes the category name to its id, and ignores a name that does not exist.

| File | What it does |
| --- | --- |
| `apps/web/src/modules/ai/server/model.ts` | Asks Qwen |
| `apps/web/src/modules/ai/server/rules.ts` | Keyword rules |
| `apps/web/src/modules/ai/ui/ai-search.tsx` | Field and button |

## Examples

| Phrase | `q` | Category | Low stock |
| --- | --- | --- | --- |
| low stock electronics | | Electronics | Yes |
| show me the wireless mouse | wireless mouse | | No |
| notebooks in office supplies | notebook | Office supplies | No |

The tests check these phrases with the rules. The calls to Qwen are tested with simulated answers, and the three phrases were also checked by hand with a real key on 2026-12-29.

## Limitations

- The rules only understand English, the exact name of a category and a few ways to say "low stock". Qwen can also understand other languages.
- There are no filters for price or supplier, so a phrase like "cheap products" cannot be applied.
- The free plan of Groq has a limit of output tokens per minute. Over the limit, the search uses the rules.
- Qwen can still guess a category that the user did not write ("teclados" gives Electronics). The user sees the filter and can remove it.
- Only the first 100 categories are used.
- With a key, the phrase and the category names leave our server and go to Groq. Do not write personal data in the search.

# Assistant available on every signed-in screen

The floating assistant opens from the avatar button labeled "Need help?" in the lower-right corner of every
authenticated screen. The panel remains open while navigating between modules. There is no separate assistant
page. Esc closes the panel. It can only read inventory data.

1. The panel stays mounted in the authenticated app shell while the user moves between screens.
2. The browser sends the question and a validated screen identifier to `POST /api/ai/chat`. It needs a session
   (ADMIN or OPERATOR).
3. Qwen receives the screen description and a closed list of queries, and chooses which ones to use.
4. The server checks the arguments with Zod, runs the query and sends the result to Qwen, which writes the answer.
   There are at most 3 requests to Qwen per question.

The screen context identifies the current module, such as Dashboard or Movements. It does not include unsaved form
values, selected rows, or client-side filters; the assistant must not claim to see that state. Inventory facts still
come from the server-side read-only tools.

| Rule | Where |
| --- | --- |
| What it can do (permissions) | `TOOLS` in `apps/web/src/modules/ai/server/tools.ts` |
| How it behaves (language, tone) | `RULES` in `apps/web/src/modules/ai/server/chat.ts` |

The permissions do not depend on the prompt: there is no tool that writes, reads users or runs SQL, so the model cannot do it even if someone convinces it.

- These fields go to Groq: SKU, name, price, stock, minimum stock and state of products; names of categories and suppliers; product, type, quantity and date of movements; totals of the dashboard. Contact data of suppliers, users and the reasons of movements never go.
- On the public catalog (`/catalog` and `/catalog-static`), the widget calls `POST /api/public/ai/chat` without requiring a session, uses only `listPublicProducts` (`sku`, `name`, `price`, `stock` of active products — never suppliers, categories, movements, `minStock` or totals), and is rate-limited to 10 requests per minute per IP and 20 requests per minute total per server instance.
- Each question is independent, and nothing is saved.
- The model can make mistakes. The lists of the app are the reference.
- The free plan of Groq has limits per minute and in the number of requests. Over them, the assistant answers 429. The search and the assistant share the limits.
