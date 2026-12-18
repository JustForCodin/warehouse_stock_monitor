# Product Brief — Warehouse Stock Monitor

> Implementation agent: Kimi Code (Kimi K2.8 Preview). Read this file once per task and only the sections you need.

**Deadline:** December 20, 2026.
**Time budget:** 4–6 hours total.

---

## 1. Goal

A small web page, **Warehouse Stock Monitor**, that loads Northwind products from a public OData service, shows them in a table, and highlights the products that need reordering. The author must be able to explain every line and change the code live in an interview, so the code must be simple and readable.

Evaluation criteria: the app opens at its link and meets the requirements, the summary numbers are correct, the code is clean (names, error handling, `Product` class used as intended), the layout is neat on mobile, the repository is organised, the SQL returns the correct rows, and the AI notes are honest.

## 2. Scope

**In scope:** web app, three SQL queries, `README.md`, `AI_NOTES.md`, publication on GitHub Pages.
**Out of scope:** backend, authentication, editing data, tests framework, build tools, pagination UI, charts, i18n switcher, caching, any library or framework.

## 3. Technology constraints

- Plain HTML, CSS and JavaScript. No frameworks, libraries, bundlers or transpilers.
- Classic `<script defer src="...">` tags in dependency order. **No ES modules**, so `index.html` also works when opened directly from disk (`file://`) as well as on GitHub Pages.
- Styles and scripts live in separate files next to `index.html`.
- UI language: **English** (allowed by the assignment).
- Only external resource allowed: the Inter font stylesheet (see `docs/ux-spec.md`).

## 4. Data source

Base URL: `https://services.odata.org/V4/Northwind/Northwind.svc/` (open, read-only, no keys).

Needed data:

| Entity | Fields |
|---|---|
| Products | ProductID, ProductName, SupplierID, CategoryID, UnitPrice, UnitsInStock, UnitsOnOrder, ReorderLevel, Discontinued |
| Categories | CategoryID, CategoryName |
| Suppliers | SupplierID, CompanyName, Country |

**Loading strategy: three parallel requests, joined in the browser by ID.** Run the three requests at once with `Promise.all`, each through one generic paging function. Build a `Map` from `CategoryID` to category name and a `Map` from `SupplierID` to supplier record, then create each `Product` from its product record plus the two lookups:

```
Products
Categories?$select=CategoryID,CategoryName
Suppliers?$select=SupplierID,CompanyName,Country
```

**Why not `$expand`:** checked against the live service, it ignores the nested `$select` inside `$expand`. Each product would carry its complete Category row, including a long base64 `Picture` string, plus all Supplier columns. `$expand` is therefore not used.

Facts to respect (checked by the author against the live service on 2026-12-18 unless marked unverified):

- The collection is in `value`. Server-driven paging is on with a page size of 20, and `@odata.nextLink` is a **relative** URL, for example `Products?$skiptoken=20`. Products need 4 pages (77 = 20 + 20 + 20 + 17); Suppliers (29) need 2; Categories (8) fit in 1. The generic loader **must follow `@odata.nextLink` until it is absent**, resolving each link with `new URL(nextLink, SERVICE_BASE_URL)`, where the base URL ends with `/`.
- The next link does **not** repeat query options such as `$format=json`. Therefore every request, including the follow-up pages, sends the header `Accept: application/json` (a CORS-safelisted header, so no preflight request; confirmed that all follow-up pages return JSON with this header alone). Do not rely on `$format` or on a repeated `$select`; read only the fields you need from each record.
- A top-level `$select` is honoured on the first page of Categories and Suppliers (only the requested fields come back). Still read only the fields you need, because later pages may not repeat it.
- `Products/$count` is 77. `UnitPrice` is a JSON number (`9.2000` parses to `9.2`) and `Discontinued` is a JSON boolean. Still coerce with `Number(...)` and treat `null` as `0`.
- The service must be called over `https` (GitHub Pages is https, and mixed content is blocked).
- Cross-origin access works: all three loads succeeded from a page on a different origin (browser console test). Final confirmation is the published GitHub Pages site. If the browser ever blocks it, do not add a proxy; stop and report it in one line.

## 5. Domain rules

- **Needs reorder** ⇔ `Discontinued === false` **and** `UnitsInStock <= ReorderLevel` (non-strict `<=`).
- **Stock value** of a product = `UnitPrice × UnitsInStock`.
- Discontinued products are never flagged, even when stock is low.
- A product with stock `0` that is not discontinued is flagged, because `0 <= ReorderLevel`.

## 6. Functional requirements

**FR-1 Load.** On page load, fetch Products, Categories and Suppliers in parallel with `async/await` and `Promise.all` (`try/catch` around the whole load), join them by ID, and convert each product into a `Product` instance. If any of the three loads fails, the whole load fails with the error state; no half-filled table.

**FR-2 Table.** Columns: Name, Category, Supplier, Price, In stock, Status. Default row order: as returned by the service (by ProductID). Price shown with 2 decimals. Missing category or supplier shows `—`.

**FR-3 Status and highlight.** Status text has three values: `Needs reorder` (flagged), `Discontinued`, `OK`. Flagged rows are visually highlighted (row tint and left border from `docs/ux-spec.md`, plus the text badge, so colour is never the only signal).

**FR-4 Summary above the table**, calculated **only over the rows currently visible** (after filter and search), recalculated on every change:

1. Number of products shown.
2. How many of them need reorder.
3. Stock value: sum of `stockValue`, formatted with exactly 2 decimals (`toFixed(2)`, or `Intl.NumberFormat` with `minimumFractionDigits: 2, maximumFractionDigits: 2`), labelled USD.

With zero visible rows: `0`, `0`, `0.00`.

**FR-5 Controls.**

- Category filter: a `<select>` with `All categories` plus the distinct category names found in the loaded data, sorted alphabetically.
- Name search: a text input, case-insensitive substring match on the product name, trimmed, updates on every `input` event.
- Sorting: one `<select>` with `Default order`, `Price: low to high`, `Price: high to low`, `Stock: low to high`, `Stock: high to low`. A select is used instead of clickable headers so that sorting also works on the mobile card layout.
- Processing order is always: category filter → name search → sort. All three combine.
- Controls are disabled while loading or after an error.

**FR-6 States.**

- Loading: visible loading indicator with text, table and summary hidden or placeholder.
- Error: a clear message that distinguishes network failure, timeout (15 s via `AbortController`) and HTTP error status (`response.ok` is checked), plus a `Retry` button that runs the load again.
- Empty result: message `No products match the current filters.` instead of an empty table.

**FR-7 `Product` class.** Fields (camelCase): `productId`, `productName`, `supplierId`, `categoryId`, `categoryName`, `supplierName`, `supplierCountry`, `unitPrice`, `unitsInStock`, `unitsOnOrder`, `reorderLevel`, `discontinued`.

- Method `needsReorder()` returns a boolean using the rule in section 5.
- Getter `get stockValue()` returns `unitPrice * unitsInStock`.
- Static factory `Product.fromODataRecord(productRecord, categoryName, supplierRecord)` maps the service JSON plus the two lookups to an instance (the one place that knows OData field names and does the coercion; a missing supplier gives `null` supplier fields).
- The table rows, the highlight, the status label and all summary numbers **must call `needsReorder()` and `stockValue`**. No duplicated copies of the rule anywhere else.
- Rounding happens only at display time.

**FR-8 Mobile.** Comfortable reading at 375 px width with no horizontal page scroll (layout in `docs/ux-spec.md`).

## 7. Non-functional requirements

| Area | Requirement |
|---|---|
| Readability | Code follows `AGENTS.md`. Small functions, no clever tricks, files under about 200 lines. The author can explain and modify any line live. |
| Correctness | Summary numbers always match the visible rows. Boundary `UnitsInStock === ReorderLevel` is flagged. |
| Error handling | Every failure path ends in a visible, understandable message. No unhandled promise rejections, no silent `catch`. |
| Performance | Three parallel loads (7 HTTP requests including paging), no per-product requests. Full table re-render on each control change is acceptable for about 77 rows. |
| Security | Never insert service data with `innerHTML`; use `textContent` and `createElement`. |
| Accessibility | Labels for all controls, `aria-live="polite"` for summary and status messages, `aria-busy` while loading, visible focus ring, text contrast at least 4.5:1, touch targets at least 44 px high on mobile. |
| Compatibility | Current evergreen Chrome, Firefox, Safari, Edge. Relative paths only. Works from `file://` and from GitHub Pages. |
| Privacy | The repository is public. No personal data (phone, email, résumé) and no API keys anywhere in files **or in commit metadata** (see section 12). |
| Deployability | `main` is always deployable; GitHub Pages serves `main` from the repository root. |

## 8. Architecture

```
index.html
css/styles.css
js/product.js                 class Product
js/northwind-api-client.js    class NorthwindApiClient: fetchCatalog() (3 parallel paged loads, join by ID, timeout, error types)
js/inventory-query.js         pure functions: filterByCategory, filterByName, sortProducts, summarizeProducts
js/app.js                     DOM wiring, state, rendering of table, summary, loading/error/empty states
sql/queries.sql
AI_NOTES.md
README.md
AGENTS.md
docs/product-brief.md
docs/ux-spec.md
.gitignore
```

Script order in `index.html`: `product.js` → `northwind-api-client.js` → `inventory-query.js` → `app.js`.

Pure functions in `inventory-query.js` take arrays of `Product` and return new arrays or plain objects, with no DOM access, so they can be checked quickly in the browser console.

## 9. SQL deliverable (`sql/queries.sql`)

Assume tables `Products`, `Categories`, `Suppliers` with the fields from section 4. `Discontinued` is `0` (on sale) or `1` (withdrawn). Standard SQL, explicit `INNER JOIN ... ON`, readable full-word aliases (for example `products`, `categories`), one comment above each query saying what it returns.

1. Names and prices of products that are on sale and cost **more than** 20, most expensive first.
2. Product name and category name for all products in the category `Seafood`.
3. Product name, category name, supplier company name and supplier country for products that need reorder (same rule as section 5).

Pitfalls: `>` for query 1, `<=` for query 3, `ORDER BY ... DESC`, filter on `CategoryName` and not on `CategoryID`.

## 10. Repository deliverables

| File | Content |
|---|---|
| `index.html` | App page; styles and scripts in separate files |
| `sql/queries.sql` | Three queries |
| `AI_NOTES.md` | Written **by the author**: assistants used; 2–3 key prompts verbatim; one case where AI was wrong and how it was noticed and fixed; what was done and verified without AI. The agent creates only the empty headings and never invents prompts or incidents. This planning brief and the specs were drafted with Claude, which the notes should state. |
| `README.md` | How to run (open `index.html`, or `python3 -m http.server` and open the printed address), live URL, what was not finished, honest time spent, assumptions (English UI, third status `Discontinued`, sort select) |

## 11. Implementation plan (one branch per task, branch names `scope/task-name`)

Merge each branch into `main` before starting the next one.

| # | Branch | Result |
|---|---|---|
| 1 | `docs/project-docs` | `AGENTS.md`, `docs/product-brief.md`, `docs/ux-spec.md` committed |
| 2 | `chore/project-skeleton` | Folders and empty stubs per section 8, `index.html` with script and font tags, `.gitignore` (`.prompts-log.md`, OS and editor files), `AI_NOTES.md` and `README.md` headings only |
| 3 | `feat/product-class` | `Product` with `fromODataRecord`, `needsReorder()`, `stockValue` |
| 4 | `feat/northwind-api-client` | `fetchCatalog()`: generic `fetchAllPages(path)` that follows the relative `@odata.nextLink`, three loads in parallel, `Accept: application/json` header, 15 s timeout, distinct error types. The API facts in section 4 are already verified, so no `curl` is needed. The loader must return 77 products, and every joined product must have a category name and a supplier name. |
| 5 | `feat/inventory-table` | Table rendering, status badge, row highlight, loading, error with retry and empty states |
| 6 | `feat/inventory-summary` | `summarizeProducts` and the three summary cards over visible rows |
| 7 | `feat/filter-search-sort` | Category select, name search, sort select, combined processing |
| 8 | `feat/darcula-theme-responsive` | Final CSS from `docs/ux-spec.md`, 375 px card layout |
| 9 | `feat/sql-queries` | `sql/queries.sql` |
| 10 | `docs/readme` | Final `README.md` (the author fills `AI_NOTES.md` by hand) |
| 11 | `fix/...` | Only for defects found in the final check |

Steps the author does by hand: configure the commit email (section 12), create the public GitHub repository and push, enable GitHub Pages (Settings → Pages → Deploy from branch → `main` / root), open the published link and check it, send both links to the recruiter by replying to the assignment email, keep the repository public until the recruiter answers.

## 12. Acceptance checklist

Run these in the published app, not only locally.

- [ ] 77 products load, matching `Products/$count`; no paging gap.
- [ ] A flagged row exists; a product with `UnitsInStock === ReorderLevel` is flagged; a discontinued product with low stock is not.
- [ ] Summary changes with the category filter and with the search text, and never reflects hidden rows.
- [ ] With the category `All categories` and no search, the flagged count in the summary equals the number of rows highlighted in the table.
- [ ] Search is case-insensitive (`chai`, `CHAI`, `Chai`).
- [ ] Each sort option works and combines with filter and search.
- [ ] Loading state is visible. With the network disabled or the URL temporarily broken, the error message and `Retry` appear.
- [ ] Empty-result message appears for a search with no match, and the summary shows `0`, `0`, `0.00`.
- [ ] Browser devtools device mode at 375 px: no horizontal scroll, controls usable, inputs do not trigger zoom.
- [ ] Opens from `file://` and from the GitHub Pages link.
- [ ] No personal data or keys in files or in `git log --format='%an %ae'`.
- [ ] Repository file layout matches section 10.

## 13. Common mistakes to avoid

- Using `<` instead of `<=`, or forgetting `Discontinued` in the rule.
- Computing summaries over all products instead of the visible ones.
- Loading only the first page of any collection (page size is 20; Products need 4 pages, Suppliers 2).
- Passing a relative `@odata.nextLink` straight to `fetch` (it must be resolved against the service base URL).
- Forgetting `Accept: application/json` on follow-up pages, which do not repeat `$format=json`.
- Duplicating the reorder rule or the stock-value formula outside `Product`.
- Using `innerHTML` with service data.
- Using ES modules, which breaks `file://`.
- Using `$expand` (it drags in the Category `Picture` blob for every product) or making one request per product for its category and supplier.
- Committing with a personal email address (it becomes public in the history).
