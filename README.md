# Payment QA demo

Hands-on portfolio project built with AI assistance. It tests a synthetic payment across a browser UI, an HTTP API, and a real local SQLite ledger. It runs on localhost and makes no payment, calls no payment processor, and stores no card or customer data. “Captured” is a fixture status, not an actual settlement. No CV site changes.

## Run locally

Requires Node.js 22.13 or later (Node 22 LTS recommended) and npm. Java 11 or newer is needed only for Allure. The first dependency and browser installs need internet. From this folder:

```sh
npm ci
npx playwright install chromium
npm test
```

On Linux, if system libraries are missing, use `npx playwright install --with-deps chromium`. If the bundled Chromium download is not available, advanced users can set `CHROMIUM_PATH` to an installed Chrome/Chromium executable; the run evidence in the review used installed Google Chrome.

The test runner starts and stops a local server at `127.0.0.1:4178`. To try the UI yourself, run `npm start`, then open <http://127.0.0.1:4178/>. Stop the manual server before running `npm test`. Select a fixture in the navigation, then use “View HTTP API response” to read that same fixture over HTTP.

To inspect the same ledger directly while the server is running:

```sh
node --input-type=module -e "import {DatabaseSync} from 'node:sqlite'; const db=new DatabaseSync('.demo/ledger.sqlite',{readOnly:true}); console.table(db.prepare('SELECT * FROM payments ORDER BY id').all()); db.close();"
```

SQLite stores the money as integer cents. Playwright reads visible UI text through a Page Object, makes a separate HTTP request, and opens SQLite in read-only mode. The assertions check the known fixture ledger values and compare payment ID, amount, currency, and status independently. The intentional faults are isolated to specific fixtures and never touch a real service.

| Case | Browser UI | HTTP API | Direct SQLite | Expected verdict |
| --- | --- | --- | --- | --- |
| DEMO-1001 | EUR 25.99, CAPTURED | 2599 cents, CAPTURED | 2599 cents, CAPTURED | All four fields match |
| DEMO-1002 | EUR 25.99, CAPTURED | **2600** cents, CAPTURED | 2599 cents, CAPTURED | One difference: API amount |
| DEMO-1003 | EUR 25.99, **PENDING** | 2599 cents, CAPTURED | 2599 cents, CAPTURED | One difference: UI status |
| DEMO-9999 | 404 and “Payment not found” | 404 `PAYMENT_NOT_FOUND` | No row | Consistently absent |

The two fault-detection **tests pass when they find exactly the intended difference**. An extra mismatch or an undetected fault fails the suite.

## Reports and CI

`artifacts/results.json` is the Playwright reporter output, and `allure-results/` contains the raw Allure results with per-layer JSON and browser screenshots. Start with those folders absent if you want the report for only one run. With Java installed:

```sh
npm run report
npm run report:open
```

`report:open` serves the local Allure report in a browser. The included GitHub Actions workflow installs dependencies, type-checks, runs Chromium, generates Allure and uploads the evidence as a workflow artifact. It does not deploy anything. No GitHub Actions run or external report publication is required to run this demo.
