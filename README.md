# LabVault

LabVault is a computer lab equipment borrowing system with a React/Vite frontend
and a Node.js/Express API backed by MySQL.

## Project layout

- `Labvault-main/` — React frontend
- `labvault-backend/` — Express API, database schema, and setup scripts

## Run locally

1. Install Node.js 18 or newer and start MySQL (for example, through XAMPP).
2. In `labvault-backend/`, copy `.env.example` to `.env`, configure the database
   and set a strong `JWT_SECRET`. Import `labvault_schema.sql` into a new or
   empty database; the schema script recreates its tables.
3. Start the API:
   ```sh
   cd labvault-backend
   npm install
   npm run dev
   ```
4. In another terminal, start the frontend:
   ```sh
   cd Labvault-main
   npm install
   npm run dev
   ```
5. Open the Vite URL shown in the terminal (normally
   `http://localhost:5173`).

The frontend proxies API and uploaded-image requests to the backend. See
`Labvault-main/README.md` and `labvault-backend/README.md` for more details.
