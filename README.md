# Dealio App

Dealio is a Next.js admin UI backed by Google Apps Script, with Google Sheets as the database.

## Architecture
- `Next.js` = frontend/admin UI
- `Google Apps Script` = backend API + automation
- `Google Sheets` = database
- `Google Drive` = advisor CSV intake

This repo is no longer Supabase-first. The active app flow expects Apps Script and Google Sheets.

## Stack
- Next.js (App Router)
- React (JS/JSX)
- NextAuth (credentials auth)
- Google Apps Script web app backend
- Google Sheets database
- Google Drive folder automation
- AI parsing providers: ChatGPT, Gemini, OpenRouter, OpenClaw-compatible

## Core Features
- Admin login and protected dashboard/pages/APIs
- Buyers and Listings table managers:
  - inline edit + delete
  - bulk activate/deactivate/delete
  - search + pagination
- Listings AI parser:
  - parses raw text via selected provider
  - saves one or many parsed listings in batch
- Match engine:
  - weighted scoring + thresholds
  - `match_results` + `top_50_by_listing`
  - run metadata in `match_runs`
  - editable match weights in Settings
- Buyers raw ingestion pipeline:
  - `buyers_raw_imports` intake
  - processing into `buyers_master`
  - status tracking with `pending/processed/failed/skipped`
- Listings raw ingestion pipeline:
  - `listings_raw` intake
  - processing into `listings_master`
  - dedupe via listing key or title/company fallback
- Dedupe review pipeline:
  - generate duplicate cases in `buyers_dedupe_review`
  - approve/reject/merged statuses
  - merge action rewires related match rows
- Data IO:
  - CSV/XLSX import
  - CSV/XLSX export
- Apps Script automation:
  - sync weekly advisor CSVs from Drive folders
  - normalize and dedupe buyers/listings
  - maintain master tabs
  - calculate weighted match scores
  - write `match_results`, `top_50_by_listing`, `sync_logs`, and `match_runs`

## Spreadsheet Layout

### Buyers spreadsheet
- `buyers_raw_imports`
- `buyers_master`
- `buyers_dedupe_review`

### Listings spreadsheet
- `listings_raw`
- `listings_master`

### Matching spreadsheet
- `match_settings`
- `match_results`
- `top_50_by_listing`
- `sync_logs`
- `match_runs`
- `advisor_file_imports`

## Required Headers

### `buyers_raw_imports`
```text
raw_import_id	import_batch_id	source_file_name	source_advisor_id	source_advisor_name	imported_at	raw_first_name	raw_last_name	raw_full_name	raw_email	raw_phone	raw_company	raw_city	raw_state	raw_country	raw_tags	raw_notes	raw_acquisition_criteria	raw_industry_interest	raw_geographic_focus	raw_deal_size	raw_capital_available	raw_last_contact_date	raw_custom_fields_json	processing_status	processing_notes
```

### `buyers_master`
```text
buyer_id	created_at	updated_at	is_active	source_advisor_ids	source_advisor_names	source_file_names	first_name	last_name	full_name	email	normalized_email	phone	normalized_phone	company	city	state_province	country	geo_normalized	buyer_type	strategic_or_financial	industry_interest_raw	normalized_industries	acquisition_criteria_raw	normalized_keywords	geographic_focus_raw	normalized_geographies	deal_size_min	deal_size_max	revenue_min	revenue_max	ebitda_min	ebitda_max	capital_available	source_of_funds	last_contact_date	freshness_score	tags	notes	email_dedupe_key	phone_dedupe_key	name_company_dedupe_key	manual_review_flag
```

### `buyers_dedupe_review`
```text
dedupe_case_id	candidate_buyer_id_1	candidate_buyer_id_2	similarity_reason	similarity_score	suggested_action	reviewer_status	reviewer_notes	reviewed_at
```

### `listings_raw`
```text
raw_listing_id	import_batch_id	source_name	imported_at	raw_listing_title	raw_company_name	raw_industry	raw_location	raw_asking_price	raw_revenue	raw_ebitda	raw_summary	raw_keywords	processing_status	processing_notes
```

### `listings_master`
```text
listing_id	created_at	updated_at	is_active	source_site	source_url	source_listing_key	listing_title	company_name	industry	sub_industry	industry_normalized	keywords_normalized	city	state_province	country	geo_normalized	asking_price	revenue	ebitda	sde_cash_flow	employees	established_year	inventory_included	real_estate_included	reason_for_sale	summary	listing_status	listing_dedupe_key	manual_review_flag
```

### `match_settings`
```text
setting_name	setting_value
```

### `match_results`
```text
match_id	match_run_id	match_date	listing_id	listing_title	buyer_id	buyer_name	buyer_company	buyer_email	buyer_phone	overall_score	industry_score	geo_score	size_score	revenue_score	ebitda_score	keyword_score	freshness_score	rank_for_listing	rank_for_buyer	match_bucket	explanation
```

### `top_50_by_listing`
```text
listing_id	listing_title	buyer_rank	buyer_id	buyer_name	buyer_company	buyer_email	buyer_phone	overall_score	industry_score	geo_score	size_score	keyword_score	explanation	generated_at
```

### `sync_logs`
```text
log_id	created_at	source	status	message
```

### `match_runs`
```text
match_run_id	match_date	listing_count	buyer_count	result_count	threshold_used	max_matches_per_listing_used
```

### `advisor_file_imports`
```text
file_id	file_name	folder_id	advisor_id	advisor_name	import_batch_id	status	source_rows	raw_inserted	processed_rows	created_count	updated_count	failed_count	imported_at	message
```

## Environment Setup
1. Copy `.env.example` to `.env`.
2. Set the required values:
   - `NEXTAUTH_SECRET`
   - `APP_ADMIN_EMAIL`
   - `APP_ADMIN_PASSWORD`
   - `APPS_SCRIPT_WEB_APP_URL`
   - `NEXT_PUBLIC_APPS_SCRIPT_WEB_APP_URL`
   - `APPS_SCRIPT_SHARED_SECRET`
3. Set optional AI provider env vars only if you use them:
   - OpenAI: `OPENAI_API_KEY`, `OPENAI_MODEL`
   - Gemini: `GEMINI_API_KEY`, `GEMINI_MODEL`
   - OpenRouter: `OPENROUTER_API_KEY`, `OPENROUTER_MODEL`, `OPENROUTER_MODEL_FALLBACKS`, `OPENROUTER_API_URL`, `OPENROUTER_APP_NAME`, `OPENROUTER_MAX_RETRIES`
   - OpenClaw-compatible: `OPENCLAW_API_URL`, `OPENCLAW_API_KEY`

## Apps Script Setup
1. Create one standalone Apps Script project.
2. Copy the files from [apps-script/README.md](/d:/Development/dealio-app%20Spreadsheet/apps-script/README.md) and the `apps-script` folder into that project.
3. In Apps Script Project Settings:
   - enable `Show "appsscript.json" manifest file in editor`
   - paste the manifest from `apps-script/appsscript.json`
4. In Script Properties add:
   - `gsheets_buyers_spreadsheet_id`
   - `gsheets_listings_spreadsheet_id`
   - `gsheets_matching_spreadsheet_id`
   - `DEALIO_SHARED_SECRET`
5. Optionally add:
   - `gsheets_advisor_folders_json`

### Example Script Properties
```text
gsheets_buyers_spreadsheet_id=YOUR_BUYERS_SPREADSHEET_ID
gsheets_listings_spreadsheet_id=YOUR_LISTINGS_SPREADSHEET_ID
gsheets_matching_spreadsheet_id=YOUR_MATCHING_SPREADSHEET_ID
DEALIO_SHARED_SECRET=replace-with-shared-secret
```

### Advisor Folder Mapping Format
```json
[
  { "folder_id": "DRIVE_FOLDER_ID", "advisor_id": "ADV-001", "advisor_name": "Alex Morgan" }
]
```

## Apps Script Web App Deployment
1. Open your Apps Script project.
2. Click `Deploy`.
3. Click `New deployment`.
4. Select `Web app`.
5. Set `Execute as` to `Me`.
6. Set `Who has access` to `Anyone with the link` if your Workspace policy allows it.
7. Deploy and copy the Web App URL.
8. Put that URL into:
   - `APPS_SCRIPT_WEB_APP_URL`
   - `NEXT_PUBLIC_APPS_SCRIPT_WEB_APP_URL`
9. Use the same shared secret in:
   - Apps Script Script Properties as `DEALIO_SHARED_SECRET`
   - Next.js `.env` as `APPS_SCRIPT_SHARED_SECRET`

Important:
- After changing Apps Script code, create a new deployment version for the Web App.
- Saving `.gs` files in the editor is not enough if your frontend is calling the deployed Web App.

## Local Development
1. Install dependencies:
   - `npm install`
2. Start the app:
   - `npm run dev`
3. Sign in with:
   - `APP_ADMIN_EMAIL`
   - `APP_ADMIN_PASSWORD`

## First-Run Checklist
1. Create all required spreadsheet tabs with the exact headers above.
2. Deploy the Apps Script Web App.
3. Fill `.env` with the Apps Script URL and shared secret.
4. Start Next.js.
5. Open `/settings`.
6. Save settings once from the Settings page.
7. Test `/buyers`, `/listings`, `/matches`, and `/dashboard`.

## Recommended Test Flow
1. Paste buyer test rows into `buyers_raw_imports`.
2. Use the Buyers import flow or advisor sync flow to process them.
3. Run buyer dedupe from the Buyers page.
4. Paste listing test rows into `listings_raw`.
5. Run `Process raw listings into master`.
6. Run `Run Match Engine`.
7. Verify:
   - `buyers_master` has buyer rows
   - `listings_master` has listing rows
   - `match_results` has generated rows
   - `top_50_by_listing` has ranked output
   - `sync_logs` has log entries
   - `match_runs` has a match run record

## Vercel Deployment
1. Push this repo to GitHub/GitLab/Bitbucket.
2. Import the project into Vercel.
3. Add these environment variables:
   - `NEXTAUTH_SECRET`
   - `NEXTAUTH_URL`
   - `APP_ADMIN_EMAIL`
   - `APP_ADMIN_PASSWORD`
   - `APPS_SCRIPT_WEB_APP_URL`
   - `NEXT_PUBLIC_APPS_SCRIPT_WEB_APP_URL`
   - `APPS_SCRIPT_SHARED_SECRET`
4. Add optional AI env vars only if needed.
5. Redeploy after env var changes.

## Important Routes
- `POST /api/providers`
- `POST /api/match/run`
- `GET/PUT /api/match/settings`
- `POST /api/google-drive/sync/advisors`
- `POST /api/listings/process-raw`
- `POST /api/dedupe/buyers/run`
- `POST /api/dedupe/buyers/apply-merge`

## Notes
- Apps Script is the backend and automation layer for this repo.
- Google Sheets is the system of record.
- Google OAuth and Drive/Sheets automation should be managed inside Apps Script rather than inside Next.js.
- Some legacy Supabase-related files may still exist in the repo, but the active app flow is Apps Script + Google Sheets.
