# shadcn/ui, Chakra UI and Material UI in this project

Jira: [IP-34](https://brunosapedro123.atlassian.net/browse/IP-34) · Decision: [ADR-0009](../adr/ADR-0009-design-system.md)

We compare the three libraries with our own screens and our own colors:

- **shadcn/ui:** the core app (`packages/ui`, IP-29).
- **Chakra UI 3:** `/lab/chakra`, product cards and a low-stock alert.
- **Material UI 9:** `/lab/mui`, the supplier table.

## Results

| Point | shadcn/ui | Chakra UI | Material UI |
| --- | --- | --- | --- |
| How we apply our colors | The components already use the CSS variables of `globals.css` | Semantic tokens that point to those variables (`chakra/theme.ts`) | Theme palette with those variables and `nativeColor` (`mui/theme.ts`) |
| Values for each color | 2 (color and its text) | 7 for a `colorPalette` | 4, plus the tints that MUI calculates |
| Dark mode with our `.dark` class | Works | Works, no extra code | Works after 2 component overrides |
| Change one component | Edit its file, it is in our repo | Style props, or a recipe in the theme | `sx`, or `styleOverrides` in the theme |
| Accessibility included | Base UI handles focus and keyboard; we write the rest | Ark UI does the same. The alert has no `role` by default | The alert has `role="alert"`; the table uses normal HTML tags |
| Size of the components of the demo (minified and gzip, without React) | 15.9 kB | 66.6 kB | 50.6 kB |
| Setup in Next.js | None | Provider and Emotion cache | Provider and Emotion cache |
| Ease of customization | High | High | Medium |

## How easy was it to customize?

- **shadcn/ui: the easiest.** There is no theme to translate. The cost is that we maintain the files.
- **Chakra UI: easy.** One token file changed the colors, and dark mode worked at once. Two things were not obvious: the corner radius must be a *semantic* token (a normal token is ignored), and without an Emotion cache React did not hydrate the page, with no error in the console. The page stayed on the loading state.
- **Material UI: medium.** The palette was fast, but MUI calculates more colors from it. In dark mode the alert background and the table lines were almost white, so we wrote overrides for `MuiAlert` and `MuiTableCell`. We also turned off the uppercase text of the buttons.

## Isolation

- Each provider is only in the `layout.tsx` of its route. We do not use the global reset of Chakra or `CssBaseline` of MUI.
- ESLint rejects `@chakra-ui/*`, `@mui/*` and `@emotion/*` outside `src/app/lab`.
- Check: the styles of `/products` are the same before and after a visit to both demos.

## Conclusion

We keep **shadcn/ui** for the app: it is the smallest and it uses our tokens directly. **Chakra UI** is a good option for a new project without Tailwind. **Material UI** is a good option when the Material look is acceptable, or when the project needs many ready components.

## Data of the demos

- `/lab/chakra` reads `GET /api/public/products`. This endpoint does not send the minimum stock (ADR-0007), so the demo marks products with 5 units or fewer.
- `/lab/mui` reads `GET /api/suppliers`, which is private. Until the login of IP-37 is ready, the API answers 401 and the page says that the list is private. The page needs no change after IP-37.

## How it was measured

- Size: `esbuild --bundle --minify` of the components that each demo imports, then `gzip -9`. For shadcn/ui: button, card, table and skeleton.
- Date: 2026-12-25, React 19.3, Chakra UI 3.38, Material UI 9.6.
