# UI/UX: mobile-first wireframes and Design System tokens

Jira: [IP-12](https://brunosapedro123.atlassian.net/browse/IP-12) · Confluence: *2. UX/UI > 2.1 Wireframes and design tokens*
Based on: IP-8 requirements (RF-01 to RF-10 and the permission matrix), ADR-0009 (Tailwind v4 + shadcn/ui),
ADR-0005 (theme in `ui-store`), ADR-0006 (forms), ADR-0007 and `docs/architecture/rendering-map.md` (routes).
Next step: IP-29 builds the layout, tokens and base components from this document.

The wireframes are low fidelity on purpose: they fix the layout, the content and the states of
each screen, not the final look. They can be moved to Figma later if needed.

## 1. Screens and routes

The screens cover exactly the routes in the plan (IP-8, IP-10). Nothing else is designed.

| # | Screen | Route | Rendering | Who sees it | Requirements |
| --- | --- | --- | --- | --- | --- |
| S1 | Login | `/login` | Server form | Everyone (signed out) | RF-01, RF-04, RF-10 |
| S2 | Dashboard | `/dashboard` | SSR | ADMIN, OPERATOR | RF-06, RF-07 |
| S3 | Products (list) | `/products` | CSR | ADMIN, OPERATOR | RF-03, RF-05, RF-07 |
| S4 | Product form (dialog) | inside `/products` | CSR | ADMIN | RF-03, RF-04 |
| S5 | Movements (history + form) | `/movements` | CSR | ADMIN, OPERATOR | RF-04, RF-07 |
| S6 | Categories | `/categories` | CSR | ADMIN (OPERATOR read only) | RF-03 |
| S7 | Suppliers | `/suppliers` | CSR | ADMIN (OPERATOR read only) | RF-03, RF-04 (Formik) |
| S8 | Users | `/users` | CSR | ADMIN only | RF-02 |
| S12 | Assistant ([ai-interface.md](ai-interface.md)) | Floating panel on every private screen | CSR | ADMIN, OPERATOR | Unit 5 |
| S9 | Public catalog | `/catalog` | ISR | Public | ADR-0007 |
| S10 | Static catalog | `/catalog-static` | Jamstack | Public | ADR-0007 |
| S11 | About | `/about` | SSG | Public | ADR-0007 |

Not part of these wireframes: `/lab/chakra` and `/lab/mui` (comparison demos, IP-34).

Breakpoints (Tailwind): **mobile** first (360 px), `md` 768 px (tablet), `lg` 1024 px and up
(desktop). RF-08 checks 360, 768 and 1280 px.

## 2. Layout (app shell)

Private screens (S2 to S8, with the S12 panel) share one layout (`apps/web/src/app/(dashboard)/layout.tsx`, IP-29).

Mobile (360 px): top bar with a menu button; the menu opens as a full-height drawer.

```text
+--------------------------------+
| [=]  InventoryWeb        [o/*] |   [=] menu button   [o/*] theme toggle
+--------------------------------+
|                                |
|  Page title                    |
|  ----------------------------  |
|  page content (one column)     |
|                                |
+--------------------------------+

Drawer (opened with [=], closed with Esc or [x]):
+----------------------+
| InventoryWeb     [x] |
| Dashboard            |
| Products             |
| Movements            |
| Categories           |
| Suppliers            |
| Users      (ADMIN)   |
| -------------------- |
| Ana Perez - OPERATOR |
| [ Sign out ]         |
+----------------------+
```

Desktop (1024 px and up): fixed sidebar on the left, content on the right.

```text
+---------------+------------------------------------------------+
| InventoryWeb  |  Page title                    [o/*] Ana P. v  |
|               +------------------------------------------------+
| > Dashboard   |                                                |
|   Products    |   page content (grid / table)                  |
|   Movements   |                                                |
|   Categories  |                                                |
|   Suppliers   |                                                |
|   Users       |                                                |
|               |                                                |
| [ Sign out ]  |                                                |
+---------------+------------------------------------------------+
```

Rules:
- "Users" is hidden for OPERATOR (IP-37). Hiding is only for usability; the server still answers 403 (RF-02).
- The current page is marked with `aria-current="page"` and a left bar, not only with color.
- A toast area sits at the bottom (mobile) or bottom right (desktop) for success, error and `stock.low` alerts.

## 3. Wireframes per screen

Each screen shows its states: **loading** (skeleton), **empty**, **error** (message + Retry) and
**success** (RF-10).

### S1. Login `/login`

```text
Mobile                               Desktop (centered card, max 400 px)
+--------------------------------+   +--------------------------------------+
|          InventoryWeb          |   |                                      |
|                                |   |        +----------------------+      |
|  Email                         |   |        |    InventoryWeb      |      |
|  [____________________________]|   |        |  Email               |      |
|  Password                      |   |        |  [________________]  |      |
|  [____________________________]|   |        |  Password            |      |
|                                |   |        |  [________________]  |      |
|  ! Email or password is wrong  |   |        |  [    Sign in     ]  |      |
|                                |   |        +----------------------+      |
|  [         Sign in          ]  |   |                                      |
+--------------------------------+   +--------------------------------------+
```

- Generic error for wrong credentials (RF-01); it does not say which field is wrong.
- Button shows "Signing in..." and is disabled while sending.

### S2. Dashboard `/dashboard` (SSR)

```text
Mobile                               Desktop
+--------------------------------+   +------------------------------------------------+
| Dashboard        SSR 10:42:15  |   | Dashboard                        SSR 10:42:15  |
| +----------------------------+ |   | +----------+ +----------+ +---------+ +-------+ |
| | Active products        124 | |   | | Active   | | Value    | | Low     | | Moves | |
| +----------------------------+ |   | | products | | $ 18,240 | | stock   | | today | |
| | Inventory value   $ 18,240 | |   | |   124    | |          | |   7     | |  15   | |
| +----------------------------+ |   | +----------+ +----------+ +---------+ +-------+ |
| | Low stock                7 | |   | Movements, last 7 days (IN / OUT bars)        |
| +----------------------------+ |   | |  ||  ||  ||  |   ||  ||  ||                  |
| | Movements today         15 | |   | +---------------------------------------------+ |
| +----------------------------+ |   | Low stock products                [See all >] |
| Movements, last 7 days         |   | SKU      Name          Stock   Min            |
| [ bar chart, full width ]      |   | A-001    Cable HDMI        2     5            |
| Low stock products   [See all] |   | ...                                            |
| A-001 Cable HDMI      2 / 5    |   +------------------------------------------------+
+--------------------------------+
```

- The four indicators come from IP-16 (RF-06). On mobile the cards stack; on desktop they are a 4-column grid.
- "SSR 10:42:15" is the `RenderBadge` (ADR-0007).
- On `stock.low` a toast appears and the cards refresh (RF-07).

### S3. Products `/products` (CSR)

```text
Mobile (list of cards)               Desktop (table)
+--------------------------------+   +-------------------------------------------------+
| Products               CSR     |   | Products                     CSR  [+ New product]|
| [Search name or SKU_________]  |   | [Search________] [Category v] [ ] Low stock only |
| [Category v] [ ] Low stock     |   | SKU    Name         Category  Price  Stock Min   |
| [+ New product]   (ADMIN)      |   | A-001  Cable HDMI   Cables    4.50    2*    5 [..]|
| +----------------------------+ |   | A-002  Mouse USB    Periph.   8.00   40     10 [..]|
| | Cable HDMI       LOW STOCK | |   | ...                                             |
| | A-001 - Cables             | |   | Showing 1-20 of 124        [< Prev] [Next >]    |
| | $4.50   Stock 2 / Min 5    | |   +-------------------------------------------------+
| | [Movement] [Edit] [Delete] | |   [..] row menu: Add movement, Edit, Delete (ADMIN)
| +----------------------------+ |   * low stock: "LOW" text badge + warning color
| [< Prev]   1 / 7   [Next >]    |
+--------------------------------+
```

- Filters live in the `inventory-filters-store` (ADR-0005) and are sent to `GET /api/products` (RF-05).
- Above the filters, a smart search field turns a phrase into filters ([ai-interface.md](ai-interface.md), IP-49).
- Low stock is shown with the text "LOW STOCK", not only with color.
- Edit and Delete are visible only for ADMIN. Delete asks for confirmation; a 409 shows
  "This product has movements and cannot be deleted. Deactivate it instead."
- Empty state: "No products match your filters" + "Clear filters".

### S4. Product form (dialog, React Hook Form + Zod)

```text
Mobile (full-screen sheet)           Desktop (dialog, 2 columns)
+--------------------------------+   +----------------------------------------------+
| New product               [x]  |   | New product                              [x] |
| SKU *                          |   | SKU *               Name *                   |
| [A-003_______________________] |   | [__________]        [______________________] |
| Name *                         |   | Category *          Supplier *               |
| [____________________________] |   | [Select v]          [Select v]               |
| ! Name is required             |   | Price (USD) *       Minimum stock            |
| Category *       [Select     v]|   | [_______]           [_______]                |
| Supplier *       [Select     v]|   |                                              |
| Price (USD) *    [__________]  |   |              [Cancel]  [Save product]        |
| Minimum stock    [__________]  |   +----------------------------------------------+
| [Cancel]        [Save product] |
+--------------------------------+
```

- Stock is not edited here; it changes only through movements (IP-9).
- Error text under each field, linked with `aria-describedby`. Server errors (400 / 409) are shown on the field (ADR-0006).

### S5. Movements `/movements`

```text
Mobile                               Desktop
+--------------------------------+   +------------------------------------------------+
| Movements                      |   | Movements                    [+ New movement]  |
| [+ New movement]               |   | Date        Product      Type  Qty  User       |
| +----------------------------+ |   | 03/12 10:40 Cable HDMI   OUT    3   Ana P.     |
| | 03/12 10:40   OUT  -3      | |   | 03/12 09:15 Mouse USB    IN    20   Luis T.    |
| | Cable HDMI - Ana P.        | |   | ...                                            |
| +----------------------------+ |   | [< Prev]                            [Next >]   |
| [< Prev]  1 / 4   [Next >]     |   +------------------------------------------------+
+--------------------------------+

New movement (sheet on mobile, dialog on desktop):
+--------------------------------+
| New movement              [x]  |
| Product *      [Search...   v] |
| Type *         (o) IN  ( ) OUT |
| Quantity *     [_____]         |
|   Current stock: 5             |
| Reason         [_____________] |
| ! Not enough stock (5 left)    |
| [Cancel]    [Register movement]|
+--------------------------------+
```

- Both roles can register movements; nobody can edit or delete history (IP-8).
- IN / OUT are shown with the words "IN" and "OUT" and a +/- sign, not only with color.
- A 409 for insufficient stock is shown under Quantity.
- "Add movement" from a product row opens this form with the product already selected (`movement-draft-store`).

### S6. Categories `/categories`

```text
Mobile                               Desktop
+--------------------------------+   +------------------------------------------+
| Categories       [+ New]       |   | Categories                       [+ New] |
| Cables              [Edit][Del]|   | Name             Products   Actions      |
| Peripherals         [Edit][Del]|   | Cables               12     [Edit][Del]  |
| ...                            |   | Peripherals          30     [Edit][Del]  |
+--------------------------------+   +------------------------------------------+
New / Edit: small dialog with one field "Name *" and [Cancel] [Save].
```

- OPERATOR sees the list without buttons. Delete of a category with products shows the 409 message inside the dialog. Suppliers work the same way.

### S7. Suppliers `/suppliers` (form with Formik)

```text
Mobile                               Desktop
+--------------------------------+   +-----------------------------------------------+
| Suppliers        [+ New]       |   | Suppliers                             [+ New] |
| +----------------------------+ |   | Name           Email              Phone       |
| | TecnoAndes                 | |   | TecnoAndes     ventas@ta.ec       0991234567  |
| | ventas@ta.ec  0991234567   | |   | ...                         [Edit][Delete]    |
| | [Edit] [Delete]            | |   +-----------------------------------------------+
| +----------------------------+ |
+--------------------------------+
Form: Name *, RUC, Email, Phone, [Cancel] [Save supplier]
```

### S8. Users `/users` (ADMIN only)

```text
Mobile                               Desktop
+--------------------------------+   +-----------------------------------------------+
| Users            [+ New user]  |   | Users                            [+ New user] |
| Ana Perez         OPERATOR     |   | Name        Email          Role      Active   |
| ana@inv.ec        Active       |   | Ana Perez   ana@inv.ec     OPERATOR  Yes      |
| [Edit] [Deactivate]            |   | ...                        [Edit][Deactivate] |
+--------------------------------+   +-----------------------------------------------+
Form: Name *, Email *, Role * (ADMIN / OPERATOR), Password * (min 12).
```

- An OPERATOR who opens `/users` by URL sees "You do not have permission to see this page", and `/api/users` answers 403.
- When editing, an empty password keeps the current one. Deactivate asks for confirmation; nobody can deactivate their own user.

### S9 and S10. Public catalog `/catalog` (ISR) and `/catalog-static` (Jamstack)

Same visual design; only the rendering badge and the data source change (ADR-0007).

```text
Mobile                               Desktop (3-4 column grid)
+--------------------------------+   +-----------------------------------------------+
| InventoryWeb catalog  ISR 10:30|   | InventoryWeb catalog              ISR 10:30   |
| +----------------------------+ |   | +---------+ +---------+ +---------+ +--------+ |
| | Cable HDMI                 | |   | | Cable   | | Mouse   | | Teclado | | ...    | |
| | A-001                      | |   | | HDMI    | | USB     | |         | |        | |
| | $4.50    In stock: 2       | |   | | $4.50   | | $8.00   | | $15.00  | |        | |
| +----------------------------+ |   | +---------+ +---------+ +---------+ +--------+ |
| [< Prev]  1 / 7   [Next >]     |   | [< Prev]                          [Next >]    |
+--------------------------------+   +-----------------------------------------------+
```

- Only public fields: name, SKU, price, stock (API contract 6.1). No sign-in.
- `/catalog-static` shows "Jamstack" in the badge and a skeleton while the browser loads the data.
- As built (IP-44): one page with the first 100 active products, without Prev / Next, because `?page=` would make `/catalog` dynamic. S9, S10 and S11 share a top bar with links to the three pages, "Open the app" and the theme toggle.

### S11. About `/about` (SSG)

```text
+--------------------------------+
| About InventoryWeb  SSG 08:00  |
| Short text: what the app does, |
| team, course, technologies.    |
| Link: Public catalog           |
+--------------------------------+
```

- As built (IP-44): it also has a table with links to the five rendering routes.

## 4. Design tokens

Defined as CSS variables in `apps/web/src/app/globals.css` and exposed to Tailwind v4 with `@theme`
(ADR-0009). Dark mode uses the `.dark` class on `<html>`; the choice is saved in `ui-store` (ADR-0005).

### 4.1 Colors

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--color-background` | `#E9EDF2` | `#151B24` | Page background |
| `--color-foreground` | `#1E293B` | `#C9D3DF` | Main text |
| `--color-card` | `#F5F7FA` | `#1B2330` | Cards, dialogs, top bar |
| `--color-muted` | `#DDE3EA` | `#232C3A` | Table header, secondary surfaces |
| `--color-muted-foreground` | `#4A5568` | `#8F9BAB` | Secondary text, help text |
| `--color-border` | `#C9D2DD` | `#2C3646` | Borders, dividers, inputs |
| `--color-primary` | `#34537A` | `#7D9CC4` | Main buttons, links |
| `--color-primary-foreground` | `#FFFFFF` | `#10151C` | Text on primary |
| `--color-destructive` | `#A33A3A` | `#D27A7A` | Delete, errors |
| `--color-success` | `#2F6B47` | `#6FAE88` | IN movements, success toasts |
| `--color-warning` | `#8A5A1C` | `#C9A25E` | Low stock |
| `--color-ring` | `#3D6496` | `#7D9CC4` | Focus ring |
| `--color-sidebar` | `#243447` | `#111620` | Sidebar and mobile drawer (muted dark navy in both themes) |
| `--color-sidebar-foreground` | `#C3CEDB` | `#B8C3D1` | Menu text |
| `--color-sidebar-accent` | `#30445B` | `#1F2835` | Active / hover menu item |
| `--color-sidebar-primary` | `#8FB0D6` | `#7D9CC4` | Left bar of the active item |

The palette is muted on purpose (IP-29 review): no pure white or very bright colors in either theme.

Measured contrast (WCAG 2.1, minimum 4.5:1 for normal text):

| Pair | Light | Dark |
| --- | --- | --- |
| foreground on background | 12.44 | 11.42 |
| muted-foreground on background | 6.40 | 6.13 |
| muted-foreground on muted | 5.82 | 4.99 |
| primary-foreground on primary | 7.88 | 6.48 |
| destructive text on card | 6.07 | 5.12 |
| success text on card | 5.90 | 6.08 |
| warning text on card | 5.50 | 6.63 |
| sidebar-foreground on sidebar | 7.95 | 10.15 |
| sidebar-accent-foreground on sidebar-accent | 9.11 | 11.49 |

### 4.2 Typography

| Token | Value | Use |
| --- | --- | --- |
| `--font-sans` | `"Inter", system-ui, sans-serif` | All text |
| `--font-mono` | `ui-monospace, "Cascadia Code", monospace` | SKU, codes |
| `text-xs` | 12 px / 16 px | Badges, table meta |
| `text-sm` | 14 px / 20 px | Tables, help text, labels |
| `text-base` | 16 px / 24 px | Body text, inputs (16 px avoids zoom on mobile) |
| `text-lg` | 18 px / 28 px | Card titles |
| `text-xl` | 20 px / 28 px | Page titles on mobile |
| `text-2xl` | 24 px / 32 px | Page titles on desktop, dashboard numbers |
| Weights | 400 regular, 500 medium, 600 semibold | Body, labels, titles |

### 4.3 Spacing

Tailwind 4 px scale. Used values:

| Token | Value | Use |
| --- | --- | --- |
| `1` | 4 px | Icon to text gap |
| `2` | 8 px | Between label and input |
| `3` | 12 px | Inside small cards |
| `4` | 16 px | Page padding on mobile, between form fields |
| `6` | 24 px | Page padding on desktop, between sections |
| `8` | 32 px | Between page blocks |

Minimum touch target: 44 x 44 px for buttons and menu items on mobile.

### 4.4 Border radius

| Token | Value | Use |
| --- | --- | --- |
| `--radius-sm` | 4 px | Badges, checkboxes |
| `--radius-md` | 8 px | Buttons, inputs |
| `--radius-lg` | 12 px | Cards, dialogs |

### 4.5 Example (for IP-29)

```css
@import "tailwindcss";

:root {
  --background: #ffffff;
  --foreground: #0f172a;
  --primary: #1d4ed8;
  --primary-foreground: #ffffff;
  /* ...rest of section 4.1 */
}

.dark {
  --background: #0b1120;
  --foreground: #e2e8f0;
  --primary: #60a5fa;
  --primary-foreground: #0b1120;
}

@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --radius-md: 8px;
}
```

## 5. Reusable components

From shadcn/ui (ADR-0009), copied into `packages/ui`, plus a few app components.

| Component | Source | Used in |
| --- | --- | --- |
| `Button` (primary, secondary, destructive, ghost) | shadcn/ui | All screens |
| `Input`, `Label`, `Select`, `Checkbox`, `RadioGroup` | shadcn/ui | Forms S1, S4, S5, S7, S8, filters |
| `Dialog` / `Sheet` | shadcn/ui | Forms (dialog on desktop, sheet on mobile), delete confirmation |
| `Table` | shadcn/ui | S3, S5, S6, S7, S8 on desktop |
| `Card` | shadcn/ui | Dashboard indicators, mobile lists, catalog |
| `Badge` | shadcn/ui | LOW STOCK, IN / OUT, role, active |
| `Toast` (Sonner) | shadcn/ui | Success, error, `stock.low` alerts |
| `Skeleton` | shadcn/ui | Loading states |
| `AppShell` (sidebar + top bar + drawer) | app | S2 to S8 |
| `ThemeToggle` | app | Top bar |
| `FilterBar` | app | S3 |
| `Pagination` | app | S3, S5 |
| `EmptyState` | app | All lists |
| `ErrorState` (message + Retry) | app | All lists (RF-10) |
| `ConfirmDialog` | app | Delete and deactivate |
| `RenderBadge` | app | S2, S3, S9, S10, S11 (ADR-0007) |
| `StatCard` | app | S2 |

## 6. Accessibility checklist

Checked in each PR of IP-29, IP-30, IP-31, IP-32 and IP-54.

**Contrast**
- [ ] Text 4.5:1 or more, large text and UI borders 3:1 or more (table in 4.1).
- [ ] Both themes checked.
- [ ] State is never shown by color only: LOW STOCK, IN / OUT and errors also use text.

**Labels and forms**
- [ ] Every input has a visible `<Label>`; required fields marked with `*` and "required" in the text.
- [ ] Error text under the field, linked with `aria-describedby`; the field gets `aria-invalid="true"`.
- [ ] On submit with errors, focus moves to the first invalid field.
- [ ] Buttons with only an icon have `aria-label` (menu, close, theme, row actions).

**Keyboard**
- [ ] Everything works with Tab, Shift+Tab, Enter, Space and Esc.
- [ ] Visible focus ring (`--color-ring`, 2 px) on every interactive element.
- [ ] Dialogs and the mobile drawer trap focus and return it on close (Radix does this).
- [ ] A "Skip to content" link is the first focusable element.

**Messages**
- [ ] Toasts use `role="status"`; errors use `role="alert"`.
- [ ] Error messages say what happened and what to do; they never show stack traces or internal details (RF-10).
- [ ] Loading states announce "Loading..." to screen readers.
- [ ] Confirmation before any delete.

**Responsive (RF-08)**
- [ ] No horizontal page scroll at 360, 768 and 1280 px (wide tables scroll inside their own container).
- [ ] Touch targets 44 x 44 px on mobile.
- [ ] Text can zoom to 200% without losing content.

## 7. Open points

- Final product name and logo (text "InventoryWeb" for now).
- Whether the wireframes are moved to Figma (optional, Daniel).
- Dashboard chart library (IP-16 / IP-29).
