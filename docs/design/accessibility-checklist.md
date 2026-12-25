# Accessibility review

Jira: [IP-35](https://brunosapedro123.atlassian.net/browse/IP-35) · Rules: [ui-ux.md, section 6](./ui-ux.md)

Review of 2026-12-25 on the production build (`next build` and `next start`), with the mock product data.

## How it was checked

- **axe-core** (WCAG 2.1 A and AA plus best practices): 10 screens or states, light and dark, at 360, 768 and 1440 px. 60 checks.
- **Lighthouse 13.9.1**, accessibility category, on 3 pages.
- **Keyboard**: a Playwright script that only sends key presses.

## Lighthouse

| Page | Accessibility | Contrast audit |
| --- | --- | --- |
| `/dashboard` | 100 | Pass |
| `/products` | 100 | Pass |
| `/products/new` | 100 | Pass |

![Lighthouse result of /products](./evidence/IP-35-lighthouse-products.png)

Lighthouse only finds part of the problems, so the results below matter too.

## Problems found and fixed

| Problem | Before | After |
| --- | --- | --- |
| Contrast of the Delete button in dark mode | 3.82:1 | Passes 4.5:1 (solid red) |
| 404 page without a `main` region | Default Next.js page | `not-found.tsx` |
| Buttons, inputs and selects on phones | 28 to 32 px high | 44 px |
| Network and 5xx errors showed the original text | "Failed to fetch" | Fixed text plus the request id |
| Animations ignored the system setting | Always on | Off with `prefers-reduced-motion` |

## Checklist

| Rule | Result |
| --- | --- |
| Text contrast of 4.5:1 or more, both themes | Pass |
| Every field has a label, and its error is linked with `aria-describedby` | Pass |
| Submit with errors moves the focus to the first invalid field | Pass |
| A product can be created and deleted using only the keyboard | Pass |
| Dialogs take the focus, close with Esc and return the focus | Pass |
| Delete asks for confirmation, and the focus starts on Cancel | Pass |
| Toasts are inside an `aria-live` region | Pass |
| Lists show a skeleton while they load | Pass |
| Error pages show a code, never a message or a stack trace | Pass |
| No horizontal scroll at 360, 768 and 1440 px | Pass |

## Pending

- The "Low stock only" checkbox is still smaller than 44 px on phones. IP-33 moves it to another file, so it is fixed after that merge.
- Not checked: a real screen reader and zoom at 200%.
- Categories, suppliers and movements (IP-54): only the horizontal scroll was checked, at 360, 768 and 1280 px. Repeat the rest of this review for them and for the login.
