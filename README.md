# HH Sales Pipeline

Sales board for Harvest Homes (Brenden and Deb). The board is one HTML file, the same mock-up as the desktop screenshot: seven columns, example jobs J4950 through J4965, drag and Move, the Brenden and Deb filter, totals, stalled flags, the nudge strip, the detail panel, localStorage, and Reset example data.

The yellow banner still says Mock-up with example data. The footer still says © Live.2.100, Inc. The page keeps its noindex tag. Names and dollar amounts are example data.

Columns, in order: Strong Lead, Deposit Expected, Plans, Deposit Received, Building Permit Number, Foundation Status, Delivery Status.

The HH Production Hub link goes to https://lifetimeemployees.com/app/hh-hub-mockup/.

## Run locally

```
npm install
npm test
npm run dev
```

Open http://127.0.0.1:4321

`npm run dev` sets `HH_PIPELINE_DEV_OPEN=1`, which serves the board with no password so you can work on it. Do not set that variable on the published app.

## Password on the published preview

People outside the Grok Bot team open the published app with a password. The server reads `HH_PIPELINE_PASSWORD` and sends the board only after the password matches. The value is generated for this app and is not stored in the repository. Until that variable is set, the published app stays locked and does not send the board.

The static files for our own server do not ask for a password.

## Static files for nginx

From this folder, with Node.js 20 or newer:

```
npm run build:static
```

No `npm install` is required for that command. It writes:

- `dist/index.html` (the board, same bytes as `board/index.html`)
- `dist/robots.txt`

Copy both files into the nginx directory that should serve the page. The current mock-up on the LTE host is at `/app/hh-sales-pipeline-mockup/`, so the destination is the folder mapped to that path. nginx only needs the files. It does not need Node.

`board/index.html` in this repository is the same page. Downloading that file and saving it as `index.html` is the same result as copying `dist/index.html`.

## Tests

```
npm test
```

`package.json` pins PostCSS to 8.5.35 so the Next.js build does not pull an older PostCSS with known issues.
