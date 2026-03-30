# Apps Script Backend

This folder contains the Google Apps Script backend for the Dealio system.

Architecture:
- `Next.js` = frontend/admin UI
- `Apps Script` = backend + automation
- `Google Sheets` = database

## Deploy

1. Create a new standalone Apps Script project.
2. Copy the `.gs` files from this folder into the project.
3. Copy `appsscript.json` into the manifest.
4. In Script Properties, set `DEALIO_SHARED_SECRET`.
5. Deploy as a Web App and use its URL in Next.js as `APPS_SCRIPT_WEB_APP_URL`.
6. Use the same secret in Next.js as `APPS_SCRIPT_SHARED_SECRET`.

## Responsibilities

- System settings are stored in Apps Script Script Properties.
- Match weights are stored in the `match_settings` sheet tab.
- Buyer/listing masters, raw imports, dedupe queues, logs, and match results all live in Google Sheets.
- Advisor CSV folder sync runs inside Apps Script using Drive access.
