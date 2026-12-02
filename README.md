# RYDEX — Drive Smarter. Detect Faster.

RYDEX is a road-intelligence application that turns uploaded road footage into geolocated damage detections, a road-health score, a map, and exportable reports.

## Run locally

### Frontend

```powershell
npm install
npm run dev
```

Vite runs at `http://localhost:5173`. Set `VITE_API_URL` if the Flask API is not at `http://127.0.0.1:5000/api`.

### Backend

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r backend\requirements.txt
python -m backend.app
```

The API creates `backend/database/rydex.db` automatically. For local development, uploads and detection snapshots are stored in `backend/uploads` and `backend/detections`.

## Free-tier deployment

The deployment uses Vercel for the React site, Render for the Flask API, and Supabase for PostgreSQL and persistent video/snapshot storage. Provider free tiers have limits and may change; a free Render API can sleep when idle. RYDEX limits hosted video uploads to 50,000,000 bytes to fit the Supabase free Storage upload limit.

### 1. Push the project to GitHub

Create a GitHub repository and publish this workspace from VS Code Source Control. The included `.gitignore` excludes `node_modules`, build output, databases, uploads, and `.env` files. Do not commit provider keys or passwords.

### 2. Create the Supabase project and storage buckets

1. Create a Supabase project on its free plan and choose a database password; save it securely.
2. In **Project Settings → API**, copy the project URL and the server-side `service_role` secret. Never put the service-role secret in Vercel or frontend code.
3. In **Storage**, create a private bucket named `rydex-uploads` and a public bucket named `rydex-detections`. Set the maximum upload size to 50 MB or less. The API uses the service-role key to upload; public read access is only needed for detection snapshots shown in the app.
4. In **Connect**, copy the **Session pooler** PostgreSQL connection URI. Use the session-pooler address for a hosted API, replace its password placeholder, and add `?sslmode=require` if the URI has no query string. Keep this URI private.

The Flask API creates its tables in this Supabase database on first startup.

### 3. Deploy the API on Render

1. In Render, choose **New → Blueprint**, connect the GitHub repository, and deploy the included `render.yaml`.
2. When asked for environment values, enter:
   - `RYDEX_DATABASE_URL`: the Supabase session-pooler URI.
   - `SUPABASE_URL`: the Supabase project URL.
   - `SUPABASE_SERVICE_ROLE_KEY`: the Supabase service-role secret.
   - `RYDEX_CORS_ORIGINS`: `http://localhost:5173` temporarily; update it after deploying the frontend.
3. Wait for the service health check to pass. Copy the Render service URL, for example `https://rydex-api.onrender.com`. Verify `https://YOUR-RENDER-URL/api/health` returns JSON with `"status":"ok"`.

The service is configured to require remote Supabase storage, use PostgreSQL, and cap uploads for the free storage tier. Keep all Supabase credentials in Render's environment settings.

### 4. Deploy the frontend on Vercel

1. In Vercel, choose **Add New → Project** and import the same GitHub repository.
2. Use the Vite defaults (`npm run build`, output directory `dist`).
3. Add the environment variable `VITE_API_URL` with the full API base URL, including `/api`, e.g. `https://rydex-api.onrender.com/api`.
4. Deploy and copy the Vercel production URL, e.g. `https://rydex-road.vercel.app`.

### 5. Allow the deployed frontend to call the API

In the Render service's **Environment** settings, set `RYDEX_CORS_ORIGINS` to the exact Vercel origin, with no trailing slash, e.g. `https://rydex-road.vercel.app`. To keep local development working too, use a comma-separated value:

```text
https://rydex-road.vercel.app,http://localhost:5173,http://127.0.0.1:5173
```

Save the setting and redeploy/restart the Render service. Open the Vercel URL on your phone; HTTPS is enabled, so browser geolocation can be granted.

### Notes about the free deployment

- The Supabase database and Storage keep data outside the Render service, whose local filesystem is temporary.
- The detection snapshots bucket is public so the gallery and map can display its images. The original video bucket is private.
- A YOLO model is not included. Without configuring `RYDEX_YOLO_MODEL` and installing `backend/requirements-yolo.txt`, videos are sampled but the app does not invent detections.
- A free Render service may take a little while to wake after inactivity. Check the API health URL above if the first page load reports that the API is unavailable.

## YOLO model

Install `backend/requirements-yolo.txt` and set `RYDEX_YOLO_MODEL` to an Ultralytics-compatible model file before starting Flask. Configure model labels to include `pothole`, `crack`, or `damage`. If no model is configured, uploads are sampled and their status clearly indicates that inference is not enabled; detections are never fabricated. OpenCV, model inference, SQLite, and PDF generation are performed on the API server.

## API

- `POST /api/upload-video` — multipart field `video`; optional paired `latitude` and `longitude` form fields.
- `GET /api/detections` — detections; optional severity, damage_type, and limit filters.
- `GET /api/map-data` — detections with coordinates; optional severity filter.
- `GET /api/dashboard?period=7d|30d|all` — summary, distributions, and trends.
- `GET /api/health-score` — road-health score and label.
- `GET /api/reports` — report summary and recommendations.
- `GET /api/reports/csv` and `GET /api/reports/pdf` — downloadable exports.
- `GET /api/health` — API health check.

## Notes

The Road Health Score is calculated as `max(0, 100 - potholes × 5 - cracks × 3 - high-severity detections × 10)`. Geolocation is attached to each detection from the browser-provided upload coordinates; video GPS-track extraction is not implemented. Protect the API with authentication, configure HTTPS and storage retention, and validate model quality before deploying with real operational data.
