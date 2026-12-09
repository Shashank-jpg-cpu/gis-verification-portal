# GIS Verification Portal

Standalone desktop-first web application for RF / RL field verification and area mismatch tracking.

## Features
- **Line-by-Line Verification Register** as the main top-level view, with search, Circle filter, and CSV export.
- **Modal Verification Form** opened via the **Add Verification Issue** button.
- **Cascading Circle & Division Dropdowns** (13 Circles with their mapped Divisions).
- **Live Google Sheet Area Mismatch Calculation** (`RF` and `RL` tabs): compares **Column F** (*Area under control of Division (Ha)*) and **Column K** (*Polygon Area (Ha)*) and displays the exact percentage difference, highlighting values beyond `±5%`.
- **Cloud Persistence**: Supports Vercel Postgres / Neon (`DATABASE_URL` or `POSTGRES_URL`) and Upstash Redis / Vercel KV (`UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN`), with local `.data/issues.json` fallback during local development.

## Local Development
```bash
npm install
npm run dev
```

## Vercel Cloud Storage Setup
In your Vercel project dashboard, connect **Neon (Postgres)** or **Upstash Redis** from the **Storage** tab. Vercel automatically injects `DATABASE_URL` / `POSTGRES_URL` or `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN`, and the app will automatically store and sync all submitted issues in the cloud.
