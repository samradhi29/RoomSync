# RoomSync

RoomSync is a full-stack **MERN + TypeScript** platform that solves the hassle of finding a room, picking compatible roommates, and managing everyday flat expenses in one place.

## Problem & Core Features

Moving to a new city usually means juggling listing sites, unverified roommate groups, duplicate grocery runs, and messy bill tracking. RoomSync brings the full workflow together:

- **Find & List Rooms:** Search by city, locality, rent budget, room type, and furnishing, or list a property / shared space with an OpenStreetMap pin.
- **Book Property or Find Roommate:** On any room page, users can either send a booking request or link their roommate profile to that property.
- **Roommate Profiles & Requests:** Profiles capture habits and background (profession, education, organization, languages, food, lifestyle, smoking/drinking, sleep schedule, cleanliness, and budget). Senders must complete a profile before sending a request, and both users can inspect each other's full profile before accepting.
- **Automatic Household Groups:** Accepting a roommate request creates or updates a shared household group.
- **Shared Shopping List:** Add items one at a time, mark purchased with buyer name to prevent duplicate purchases, and choose **Split Now** or **Split Later**.
- **Expense Splitting & Settlements:** Equal or custom splits (exact to `₹0.01`), a **Split Later** queue, per-member net balances, and a **Settlements** view that groups unpaid balances into **one combined payment per pair** with creditor-only **Mark Paid** confirmation.

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, React Router v7, Framer Motion, Axios, Lucide Icons
- **Backend:** Node.js, Express 5, TypeScript, MongoDB, Mongoose 9, Zod v4, JWT, bcryptjs, Helmet, CORS

## Architecture

```text
RoomSync/
├── backend/src/
│   ├── config/database.ts           # MongoDB connection
│   ├── middlewares/                 # auth (JWT), validate (Zod), errorHandler
│   ├── models/                      # User, Room, Booking, RoommateProfile,
│   │                                # RoommateRequest, Household, ShoppingItem, Expense
│   ├── validators/                  # Zod request validation schemas
│   ├── services/                    # Business logic (auth, rooms, community, expenses)
│   ├── controllers/                 # HTTP request/response layer
│   ├── routes/                      # Express v1 REST routers
│   └── utils/                       # Helpers & demo seed script
└── frontend/src/
    ├── components/ui/               # Reusable modal, map embed, badges, transitions
    ├── context/                     # AuthContext, ToastContext
    ├── layouts/MainLayout.tsx       # Top navigation & responsive layout
    ├── services/                    # Axios client & expense API service
    └── pages/                       # Rooms, Roommates, Requests, Household,
                                     # Shopping, Expenses, Settlements, Auth
```

**Backend API Overview (`/api/v1`):**
- `auth` — `POST /register`, `POST /login`, `GET /me`
- `rooms` — `GET /`, `GET /mine`, `POST /`, `GET|PATCH|DELETE /:id`, bookings (`GET /bookings/my`, `POST /bookings`, `PATCH /bookings/:id/status`)
- `profiles` — `GET /`, `GET /me`, `POST /`, `GET /:id`
- `requests` — `GET /`, `POST /`, `PATCH /:id/respond`
- `households` — `GET /`, `POST /`, `GET /:id`, `GET|POST /:householdId/shopping`
- `shopping` — `PATCH /:id/buy`, `PATCH /:id/unbuy`, `DELETE /:id`
- `expenses` — `GET|POST /households/:householdId/expenses`, `GET /households/:householdId/balances`, `GET /households/:householdId/settlements`, `PATCH /expenses/:expenseId/split`, `DELETE /expenses/:expenseId`, `PATCH /expenses/:expenseId/shares/:userId/receive|unreceive`

## Setup & Installation

### 1. Install dependencies
```bash
cd backend && npm install
cd ../frontend && npm install
```

### 2. Configure environment variables
Copy `backend/.env.example` to `backend/.env` and fill in your values:
```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/roomsync
JWT_SECRET=your-strong-random-secret
CLIENT_URL=http://localhost:5173
```

### 3. (Optional) Seed demo data
```bash
cd backend
npm run seed
```

### 4. Run the application
```bash
# Terminal 1 — Backend (http://localhost:5000)
cd backend
npm run dev

# Terminal 2 — Frontend (http://localhost:5173)
cd frontend
npm run dev
```

### Build check
```bash
cd backend && npm run build
cd ../frontend && npm run build
```

## Demo Video

- **Demo Video Link:** _[Add your demo video URL here]_

## AI Development Experience (Code0)

I used the **Code0 VS Code Extension** to build, integrate, and debug key backend and full-stack modules. Below are the specific tasks completed with Code0:

1. **Built the Expense-Splitting Backend Module**
   - **How Code0 helped:** Generated the `Expense` Mongoose model (`backend/src/models/expense.ts`), Zod schemas (`validators/expenseValidator.ts`), service logic (`services/expenseService.ts`), controller (`controllers/expenseController.ts`), and router (`routes/expenseRouter.ts`), following the existing project architecture and reusing `protect`, `validate`, `AppError`, and `assertMember`.
   - **Independently verified:** Reviewed auth/membership checks on every route, verified payer-only restrictions on splitting/deleting/receiving payments, and confirmed `tsc` compiled cleanly.
   - **Outcome:** Complete REST API mounted at `/api/v1` supporting Split Now, Split Later, balance calculations, and settlements.

2. **Connected the Frontend Expense & Settlement UI to the Live API**
   - **How Code0 helped:** Replaced the temporary `localStorage` logic in `frontend/src/services/expenseLocalService.ts` with real Axios API calls and updated `ExpensesPage.tsx`, `SettlementsPage.tsx`, and `HouseholdPage.tsx` to load live MongoDB data.
   - **Independently verified:** Fixed TypeScript narrowing (`"id" in value`) and checked error handling across async create, split, delete, and settle actions.
   - **Outcome:** Expenses, balances, and settlements now persist in MongoDB across reloads and users.

3. **Fixed Shopping List ↔ Expense Sync & Duplicate Expense Bug**
   - **How Code0 helped:** Added a unique partial index on `sourceShoppingItem`, blocked duplicate expenses (`409`), synced `ShoppingItem.splitStatus` to `"split-now"` with rollback inside `convertPendingSplit`, and blocked undoing bought items linked to an expense in `markItemUnbought`.
   - **Independently verified:** Also added the same linked-expense guard to `deleteShoppingItem` and tightened split rounding tolerance to `₹0.01` across both backend and frontend.
   - **Outcome:** No duplicate expenses, stale `"split-later"` badges, or orphaned ghost debts.

4. **Fixed Double-Booking Race Condition in Room Bookings**
   - **How Code0 helped:** Updated `backend/src/services/roomservice.ts` to block bookings on occupied rooms, reject re-deciding already answered bookings, atomically claim the booking and room on approval (with rollback if occupied), and auto-reject competing pending bookings.
   - **Independently verified:** Walked through the approve/reject branches and rollback path and verified the backend build passed with zero errors.
   - **Outcome:** Only one booking can be approved per room, and room availability stays accurate.

5. **Simplified UX & Authorization Guards**
   - **How Code0 helped / refined:** Fixed the Household **Settlements** card to display actual unpaid settlements instead of Split Later count, and restricted **Mark Paid** on `SettlementsPage.tsx` to the creditor (`toUserId === currentUserId`) while combining unpaid shares between each pair into a single payment.
   - **Independently verified:** Checked both creditor and debtor views and ran `npm run build` for both `backend/` and `frontend/`.
   - **Outcome:** Cleaner UI that avoids confusing `403` errors and cuts redundant payment actions.

## Testing & Verification

- Both `backend` (`tsc`) and `frontend` (`tsc -b && vite build`) compile with **0 errors**.
- Core end-to-end flows covered: auth validation, room creation/filtering, atomic booking approval, roommate profile requirement + mutual profile viewing on requests, automatic household creation on request accept, shopping item → Split Now / Split Later sync, and creditor-only combined settlements.

## Known Limitations

- Property images use external URLs instead of file uploads (e.g., Cloudinary / S3).
- No automated unit/integration test suite (Jest/Vitest/Supertest) is configured yet.
- The backend still contains unused reminder routes/models (`reminder.ts`) from an earlier iteration after simplifying the frontend UI.
