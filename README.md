# RoomSync

RoomSync is a full-stack MERN application built with TypeScript. It helps people find rooms, connect with compatible roommates, manage a shared shopping list, and split household expenses in one place.

## Problem

Finding a room and managing shared living usually requires using multiple apps for listings, roommate screening, grocery lists, and expense tracking. RoomSync combines all of these into one simple platform.

## Features

- Users can register and log in securely with JWT authentication.
- Users can search rooms by city, locality, rent, room type, and furnishing.
- Property owners and existing tenants can list rooms with rent, deposit, amenities, photos, and map coordinates.
- On a room page, users can either send a booking request or create a roommate profile linked to that property.
- Roommate profiles include personal details, education, profession, languages, food habits, lifestyle, smoking and drinking habits, sleep schedule, cleanliness, and budget.
- Users must create a roommate profile before sending a request, and both users can view each other's full profile before accepting.
- Accepting a roommate request automatically creates or updates a shared household group.
- Inside a household group, members have a shared shopping list where items can be added and marked as bought to avoid duplicate purchases.
- Purchased items and manual bills can be added as expenses using Split Now (equal or custom split) or saved under Split Later.
- The Settlements page combines unpaid amounts between each pair of roommates into one payment. Only the person receiving money can mark it as paid.

## Technologies Used

- Frontend: React, TypeScript, Vite, Tailwind CSS, React Router, Axios, Framer Motion
- Backend: Node.js, Express, TypeScript, MongoDB, Mongoose, Zod, JWT, bcryptjs, Helmet, CORS

## Architecture

The project is split into two folders:

- backend: Follows a layered structure with config, models, validators, middlewares, services, controllers, routes, and utils. All API routes are mounted under /api/v1 for auth, rooms, bookings, profiles, requests, households, shopping, and expenses.
- frontend: Contains reusable UI components, auth and toast contexts, the main layout, API services, and separate pages for each workflow.

## Setup and Installation

1. Clone the repository and open the project folder.
2. Install backend dependencies by running `cd backend` and `npm install`.
3. Install frontend dependencies by running `cd frontend` and `npm install`.
4. Copy `backend/.env.example` to `backend/.env` and set your `PORT`, `MONGO_URI`, `JWT_SECRET`, and `CLIENT_URL`.
5. Optional: run `npm run seed` inside the `backend` folder to add sample users, rooms, profiles, and household data.

## Running the Application

1. Start the backend server from the `backend` folder with `npm run dev`. It runs on `http://localhost:5000`.
2. Start the frontend app from the `frontend` folder with `npm run dev`. It runs on `http://localhost:5173`.
3. To verify production builds, run `npm run build` inside both `backend` and `frontend`.

## Demo Video

Demo video link: [Add link here]

## AI Development Experience (Code0)

The Code0 VS Code extension was used during development for the following tasks:

1. Building the expense splitting backend: Code0 helped create the Expense model, Zod validators, service functions, controller, and Express routes following the existing project structure. I checked authentication, household membership checks, and payer permissions, then confirmed the backend build succeeded. As a result, all expense, balance, and settlement APIs now persist in MongoDB.

2. Connecting the frontend expense pages to the live API: Code0 replaced the temporary browser storage calls in `frontend/src/services/expenseLocalService.ts` with real Axios requests to the backend. I fixed a TypeScript narrowing error and tested creating, splitting, deleting, and settling expenses. Both the Expenses and Settlements pages now load live data.

3. Fixing shopping list and expense sync bugs: Code0 added duplicate prevention for shopping items linked to expenses using a unique index, synced shopping item status to split-now when a pending expense is split, and prevented undoing a bought item linked to an expense. I also added the same guard when deleting a shopping item and tightened split amount validation to 0.01.

4. Fixing double booking on rooms: Code0 updated the booking service so occupied rooms cannot be booked, already decided bookings cannot be changed, approving a booking atomically marks the room as occupied, and other pending bookings for that room are rejected. I reviewed the rollback logic and verified the backend compiles without errors.

5. Refining settlements authorization and UI: I updated the Household page to show the real count of pending settlements and restricted the Mark Paid button on the Settlements page to the person receiving payment so other members do not trigger 403 errors. I also combined multiple unpaid shares between the same two roommates into one payment.

## Known Limitations

- Property photos are added using image URLs instead of file uploads.
- Automated unit and integration tests are not added yet.
- Unused reminder backend files still remain after removing reminders from the frontend UI to keep the app simple.
