# AI Notes

## Assistants used

- Claude Opus 5.5 on High Effort (planning stage)
- Google Antigravity CLI with Gemini Helium model on High Effort (implementation)
**note:** (initially Kimi Code was planned, the switch is due to Google's free plan availability).

## Key prompts

1. For planning with Claude:

```	
Based on this task <attached test assignment PDF>:

1. write a product-brief.md describing the project and it's functional and non-functional requirements so I can plan and implement 
   it with Kimi Code (model is Kimi K2.8 Preview on High effort, free plan).
2. write AGENTS.md for Kimi Code describing:
    a. rules for working with git according to Simplified Git Flow: scopes are docs, feat, chore, fix; branches names are scope/task-name
    b. code style rules (don't shorten variable/method/parameter names, self documenting easy to understand code supplied with comments that 
       explain what the class or method does and why, not just duplicate what's already written)
    c. constraints for agent itself aiming to minimize token consumption during implementation (e.g. don't provide intermediary 
       updates/explanations, only code, if there are any questions or corrections needed the user will ask)
3. write ux-spec.md containing color palette: the project should have a theme like JetBrains Darcula, using Inter font for UI text.

```

Output: `docs/product-brief.md`, `docs/ux-spec.md`, `AGENTS.md`.

2. Then in Antigravity simply `read @AGENTS.md and implement @docs/product-brief.md`.  

## Where AI was wrong and how it was fixed

While planning, Claude recommended loading the data with a single request: 
`Products?$expand=Category($select=CategoryName),Supplier($select=CompanyName,Country)`. It designed this from its general 
knowledge of OData and did not check how this particular service behaves, so the design rested on three assumptions about the service. 
It listed those assumptions as things to check later.
 
I verified them myself in the browser (the `$metadata` and `Products/$count` URLs, the expanded query, and a `fetch` test in the console). 
Two assumptions turned out wrong:
 
1. The service ignores the nested `$select` inside `$expand`. Every product came back with the full Category row, including a large base64 
   `Picture`, plus all Supplier columns.
2. The service pages its results (20 per page). The `@odata.nextLink` is a relative URL and does not repeat `$format=json`, so a 
   loader that doesn't handle this silently loses products.

## What was done and verified without AI

During planning stage I fixed the design: three parallel requests (Products, Categories, Suppliers) through one generic loader. The loader follows 
the relative `nextLink` by resolving it against the service base URL and sends `Accept: application/json` on every request. The three
results are joined by ID in the browser. I then checked it in the console: it returned 77 products, 8 categories and 29 suppliers, 
and it worked from a different origin.





