# Functional requirements

[Jira IP-8](https://brunosapedro123.atlassian.net/browse/IP-8) · [Confluence](https://brunosapedro123.atlassian.net/wiki/spaces/inventoryp/pages/13697025)

## Scope

InventoryWeb manages products, categories, suppliers, users and stock movements in a relational database. ADMIN maintains master data and users; OPERATOR reads inventory and registers stock movements. The following ten requirements mirror the course assignment.

| ID | User story | Acceptance criteria (Given / When / Then) |
| --- | --- | --- |
| RF-01 | As a registered user, I want to sign in and out securely. | Given valid credentials, when I sign in, then a session is created and the dashboard opens. Given invalid credentials, when I try to sign in, then I see a generic error. Given an active session, when I sign out and then call a protected endpoint in the same browser, then the endpoint returns 401. |
| RF-02 | As an administrator, I want permissions by role. | Given OPERATOR, when requesting an ADMIN-only mutation, then server returns 403 without changing data; ADMIN can perform it. |
| RF-03 | As ADMIN, I want to manage products, categories and suppliers. | Given valid records, when creating, reading, editing and deleting each of the three entities, then changes persist; referenced records cannot be deleted (409). |
| RF-04 | As a user, I want validated forms with feedback. | Given an invalid price, missing name or nonpositive movement quantity, when submitting, then field errors appear and server rejects invalid payloads (400); valid submissions show confirmation. |
| RF-05 | As a user, I want to search and filter inventory. | Given more than one page of products, when searching by name/SKU and filtering by category or low stock, then only matching results and correct pagination metadata appear. |
| RF-06 | As a user, I want a dashboard summarizing stock. | Given known product and movement records, when opening dashboard, then the four indicators match IP-16 calculations. |
| RF-07 | As a user, I want to see updated stock and alerts. | Given a running API and an authorized session, when I open the products screen, then it loads inventory from the REST API. Given two authorized sessions, when one registers a movement, then the other receives movement.created and refreshes from the API. When stock drops from above the minimum to the minimum or below, then the other session receives stock.low. |
| RF-08 | As a user, I want to use inventory on any screen. | Given viewport widths 360, 768 and 1280 px, when opening core pages, then controls are usable, forms readable and no unintended page overflow occurs. |
| RF-09 | As a user, I want records to survive application restarts. | Given a saved product and movement, when restarting the app without clearing PostgreSQL, then both records and the updated stock remain. |
| RF-10 | As a user, I want understandable error messages. | Given a network failure or rejected request, when a list or mutation fails, then loading ends, a useful retry/error message appears, and no stack or secret is exposed. |

## Permission matrix

| Action | ADMIN | OPERATOR |
| --- | --- | --- |
| Login/logout; dashboard | Yes | Yes |
| Read/search products, categories, suppliers, movements | Yes | Yes |
| Create/edit/delete products, categories, suppliers | Yes | No |
| Register IN/OUT movements | Yes | Yes |
| Edit or delete movement history | No (immutable ledger) | No |
| Manage users and roles | Yes | No |
| GraphQL inventorySummary | Yes | Yes |
| GraphQL updateMinStock | Yes | No |
| Public catalog | Public | Public |

Server-side authorization is mandatory; hidden UI controls are only a usability measure. Movement stock updates are transactional; negative stock is forbidden.

## Out of scope

The course assignment explicitly excludes Progressive Web Apps (PWA) in Section 6, Unit 5. InventoryWeb excludes multi-warehouse management, purchasing and sales workflows, billing, delivery logistics, advanced analytics, and additional roles as project scope decisions. The required communication and UI demonstrations remain in scope. Comparison with the separate implementation plan is pending.

## Verification

All ten requirements were checked against Section 5 of the UCE group implementation assignment. The inventory domain follows the suggested project in Section 4.

RF-01..10 have individually demonstrable acceptance criteria. Links: IP-9 data model, IP-11 contracts, IP-16 dashboard, IP-14 compliance matrix. Peer validation and repository integration pending.
