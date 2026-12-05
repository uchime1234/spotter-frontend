# Spotter frontend

This standalone Vite project connects the React route planner to the Spotter Django API. It includes the map boundary asset needed for the offline basemap fallback.

## Vercel deployment

Import this repository into Vercel, select **Vite**, and leave **Root Directory** at the repository root. Use `npm run build` and output directory `dist`. The committed `vercel.json` forwards the relative `/api/v1/fuel-routes/` POST to the Render backend. The React app uses the frontend's origin for API requests. No frontend secrets or CORS settings are needed for this forwarding setup.

## Local development

Use Node 20.19+ or 22.12+. With Django running locally on port 8000, run:

```sh
npm ci
npm run dev
```

To develop against Render, copy `.env.example` to `.env` and set:

```dotenv
SPOTTER_API_TARGET=https://spotter-assessment-wfb6.onrender.com
```

Restart Vite after changing the target. For a synthetic backend, click **Use demo coordinates**, then **Calculate route**. The test plan should show 620 modeled miles, 12 gallons, and $36.00.

The fallback US state boundaries are from the US Census cartographic boundary data converted to GeoJSON. [Boundary source](https://eric.clst.org/tech/usgeojson/) · [OpenStreetMap attribution](https://www.openstreetmap.org/copyright)
