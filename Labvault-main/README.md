# LabVault

The React frontend uses the API in `../labvault-backend` and your XAMPP MySQL
database. The backend's `.env.example` defaults to the database name `labvault`.

## Run locally

1. Start MySQL in XAMPP. In `../labvault-backend`, copy `.env.example` to `.env`
   and set `DB_NAME=labvault` plus your XAMPP credentials and a `JWT_SECRET`.
   Do not import a schema script into a database with existing data; the backend
   schema script drops and recreates its tables.
2. In `../labvault-backend`, install dependencies and start the API:
   ```sh
   npm install
   npm run dev
   ```
3. In this folder, copy `.env.example` to `.env` if the backend is not at
   `http://localhost:3000`, then set `API_PROXY_TARGET` to its URL.
4. Install dependencies and start the frontend:
   ```sh
   npm install
   npm run dev
   ```
5. Open the Vite URL shown in the frontend terminal (normally
   `http://localhost:5173`).

The frontend proxies `/api` and `/uploads` to the backend, so browser requests
use the backend's API and uploaded equipment images without exposing database
credentials to the client.
