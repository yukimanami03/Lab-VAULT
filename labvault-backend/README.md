# LabVault Backend

REST API for the LabVault Computer Lab Equipment Borrowing System.
Node.js + Express + MySQL (plain JavaScript, no build step).

## Setup (Windows + XAMPP)

1. Start **MySQL** in the XAMPP control panel, then import `labvault_schema.sql` in phpMyAdmin (Import tab).
2. In this folder, copy the settings file and edit it:
   ```
   copy .env.example .env
   ```
   Set `JWT_SECRET` to a long random string. XAMPP's default database login is user `root` with an empty password.
3. Install and run:
   ```
   npm install
   npm run create-admin     # asks for the admin username / name / password
   npm run seed-demo        # optional: demo students and requests (password: student123)
   npm run dev              # restarts automatically when you save a file
   ```
4. Open http://localhost:3000/api/health. You should see `{"status":"ok", ...}`.

Requires Node.js 18 or newer.

## Folder map (where to look when something breaks)

```
server.js                      starts the server, checks the database connection
src/app.js                     middleware + mounts every module under /api
src/config/                    env.js (settings), db.js (MySQL pool, query, withTransaction)
src/middleware/                auth.js (JWT + roles), errorHandler.js, upload.js, rateLimit.js, notFound.js
src/utils/                     validators, SQL fragments, mappers, audit log helper, stock helper
src/modules/<feature>/
   <feature>.routes.js         URL + which middleware  -> start here
   <feature>.controller.js     reads req, calls the service, sends res
   <feature>.service.js        the SQL and business rules -> most bugs live here
src/modules/auth, lookups, catalog, requests, waitlist, history       student side
src/modules/admin/dashboard, requests, overdue, equipment,
                   students, reports, settings, audit                 admin side
scripts/create-admin.js, seed-demo.js
```

Request flow: `routes -> controller -> service -> database`. Errors are thrown as `AppError` and turned into
`{ "message": "...", "errors": { "field": "..." } }` by `middleware/errorHandler.js`.

## Debugging

- **Breakpoints:** open the folder in VS Code, press F5 (config in `.vscode/launch.json`), click next to a line number in a `*.service.js`.
- **Logs:** unexpected errors are printed in the terminal with the method and URL. In development the 500 response also has a `debug` field.
- **Console only:** `node --inspect server.js` and open `chrome://inspect`.
- Test endpoints with Postman, Thunder Client (VS Code) or curl. Protected routes need `Authorization: Bearer <token>` from a login response.

## Rules built into the API

- Passwords are hashed with bcrypt. Minimum length is `PASSWORD_MIN_LENGTH` (default 8). Update the "Min. 4 chars" hint in the UI to match.
- One request = one equipment type + a quantity. Borrow period is at most `MAX_BORROW_DAYS` (default 14).
- Stock is never stored: available = total units minus units in **Approved** or **Borrowed** requests. Pending requests do not hold stock; stock is checked again (with row locks) when the admin approves.
- Equipment that is **Damaged** or **Under Repair** cannot be requested or approved.
- **Overdue** is derived: a Borrowed request whose due date has passed. Student tabs: *Borrowed* = not yet due, *Overdue* = past due.
- Blocked students can log in and browse but cannot create requests or join waitlists.
- Deleting a student is a soft delete (history stays). Deleting equipment removes it only if it was never borrowed; otherwise it is hidden.
- When equipment is returned in **Good** condition, the first waiting students get `notifiedAt` set on their waitlist entry.
- Every admin action is written to `audit_log`.
- Logout = the front-end deletes the token (tokens are stateless and expire after `JWT_EXPIRES_IN`).

## Endpoints

All responses are JSON. Lists return `{ items, pagination }`. `[S]` = student token, `[A]` = admin token.

### Auth and lookups
| Method | URL | Notes |
|---|---|---|
| GET | `/api/auth/student/check-id?studentId=2023-0001` | `{ valid, available }` for the "Available" label |
| POST | `/api/auth/student/register` | `studentId, programId, yearLevel, section, fullName, password, confirmPassword, agreedTerms` returns `{ token, user }` |
| POST | `/api/auth/student/login` | `studentId, password` |
| POST | `/api/auth/admin/login` | `username, password` |
| GET | `/api/auth/me` | current user (student or admin) |
| GET | `/api/lookups/programs` | public, for the register dropdown |
| GET | `/api/lookups/categories` `/conditions` `/locations` `/statuses` | any logged-in user |

### Student portal [S]
| Method | URL | Notes |
|---|---|---|
| GET | `/api/catalog?search=&categoryId=&page=&limit=` | equipment with `availableUnits`, `canBorrow`, `canJoinWaitlist`, `specs` |
| GET | `/api/catalog/:id` | one item |
| POST | `/api/requests` | `equipmentId, quantity, borrowDate, dueDate, purpose` |
| GET | `/api/requests?status=All\|Pending\|Approved\|Borrowed\|Overdue\|Returned\|Rejected\|Cancelled` | My Requests |
| GET | `/api/requests/summary` | `{ pending, active, overdue }` |
| GET | `/api/requests/:id` | one request |
| PATCH | `/api/requests/:id/cancel` | pending only |
| GET | `/api/waitlist` | my queue with position |
| POST | `/api/waitlist` | `equipmentId` (only when stock is zero or locked) |
| DELETE | `/api/waitlist/:equipmentId` | leave the queue |
| GET | `/api/history` | stats + full request list |

### Admin console [A]
| Method | URL | Notes |
|---|---|---|
| GET | `/api/admin/dashboard` | all dashboard numbers, lists and charts |
| GET | `/api/admin/requests?status=&search=` | pending first |
| PATCH | `/api/admin/requests/:id/approve` | |
| PATCH | `/api/admin/requests/:id/reject` | optional `reason` (kept in the audit log) |
| PATCH | `/api/admin/requests/:id/borrowed` | Approved to Borrowed |
| PATCH | `/api/admin/requests/:id/returned` | `conditionId` (1 Good, 2 Fair, 3 Damaged, 4 Under Repair) |
| GET | `/api/admin/overdue` | overdue list |
| POST | `/api/admin/overdue/scan` | `{ "autoBlock": true }` also blocks those students |
| GET | `/api/admin/equipment?search=&categoryId=` | inventory table |
| POST | `/api/admin/equipment` | multipart/form-data: `assetCode, name, categoryId, specifications, totalUnits, conditionId, storageLocation`, file field `photo` (or `imageUrl`) |
| PUT | `/api/admin/equipment/:id` | same fields, all optional; `removePhoto=true` clears the photo |
| DELETE | `/api/admin/equipment/:id` | |
| GET | `/api/admin/students?search=` | Student List |
| POST | `/api/admin/students/:studentId/block` | optional `reason` |
| POST | `/api/admin/students/:studentId/unblock` | |
| DELETE | `/api/admin/students/:studentId` | soft delete |
| GET | `/api/admin/reports/summary` | the four boxes |
| GET | `/api/admin/reports/transactions?status=&search=` | report table |
| GET | `/api/admin/reports/export.csv?status=&search=` | CSV download |
| GET | `/api/admin/settings/profile` | |
| PUT | `/api/admin/settings/profile` | `fullName, positionTitle, username` |
| PUT | `/api/admin/settings/password` | `currentPassword, newPassword, confirmPassword` |
| GET | `/api/admin/audit?action=&entityType=&adminId=` | audit log |

Uploaded photos are served from `/uploads/equipment/<file>`.

## Not included

- "Reset Demo Data" button: it would wipe the database. Re-import `labvault_schema.sql` instead.
- Password-reset by email, and logging out all devices after a password change (tokens are stateless).
- Adding / renaming categories from the UI (add rows to the `category` table for now).
