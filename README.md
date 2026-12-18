# Warehouse Stock Monitor

A plain HTML, CSS, and JavaScript web page that loads Northwind products, categories, and suppliers from the public OData service, highlights active items that need reordering, and summarizes only the currently visible rows.

## How to run

- Open `index.html` directly in a browser (classic scripts are used so `file://` works).
- Or serve the repository root locally and open the printed address:

```sh
python3 -m http.server
```

## Live URL

To be added after enabling GitHub Pages (`Settings -> Pages -> Deploy from branch -> main / root`).

## What was not finished

- GitHub Pages publication and final live checks against the published URL.
- `AI_NOTES.md` contains headings only and is meant to be filled in by the author.

## Time spent

To be filled in by the author.

## Assumptions

- The UI is written in English.
- A third status value, `Discontinued`, is shown separately from `OK` and `Needs reorder` so withdrawn products are never flagged for reorder.
- Sorting uses a `<select>` control rather than clickable table headers so it remains usable on the mobile card layout below 720 px.
- Only the dark Darcula theme is implemented.
- Stock values are displayed in USD with exactly two decimal places; rounding happens only at display time.
