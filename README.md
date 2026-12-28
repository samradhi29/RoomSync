# RoomSync - Roommate Finding & Household Management Platform

RoomSync is a MERN stack application that helps people find rooms and compatible roommates. Once roommates connect, they can create a shared household, manage shopping lists, track shared expenses, and settle payments transparently.

## Live Demo

- **Live Application:** [RoomSync](https://room-sync-five.vercel.app/)
- **Backend:** [Render](https://roomsync-2-9yot.onrender.com/)
- **Demo Video:** [Watch RoomSync Demo](https://drive.google.com/file/d/1xAZ9JoRJWydxu6KunOyzp2MebszEq2Yu/view?usp=sharing)

## Features and Functionality

1. **Room Listing and Search:** Users can view available rooms and filter them by location and other preferences. People with an available room and people already renting a room but looking for a roommate can both create listings.
2. **Profiles and Roommate Matching:** Users can create profiles with their personal details, habits, and preferences, explore listings, and send roommate requests. When a request is accepted, a household is created automatically.
3. **Household Membership:** A user can belong to only one household at a time. The backend prevents users from creating or joining another household until they leave their current one, and the Household page reflects this restriction.
4. **Household Shopping List:** Members can add items to a shared shopping list. Duplicate items are automatically removed.
5. **Expense Splitting:** After buying an item, the buyer can choose to split the expense immediately or later. Expenses can be divided equally or by custom amounts.
6. **Wallet and Settlements:** Each member can track their share, payments, and pending balances. The settlement page shows who needs to pay or receive money, and members can mark payments as paid.

## Technology Stack

| Technology | Purpose |
| ---------- | ------- |
| MongoDB | Database |
| Mongoose | MongoDB object modeling |
| Express.js | Backend API framework |
| React.js | Frontend UI |
| Node.js | Backend runtime |
| TypeScript | Type-safe development |
| Axios | Frontend API requests |
| JWT | Authentication |
| Zod | Request validation |

## Application Architecture

RoomSync follows a client-server architecture.

- **Frontend:** React and TypeScript provide the user interface and communicate with the backend through Axios.
- **Backend:** Express.js and Node.js handle authentication, room listings, roommate requests, household management, shopping items, expenses, and settlements.
- **Database:** MongoDB stores user profiles, rooms, requests, households, shopping items, expenses, and settlement records.

## Project Structure

```text
RoomSync/
├── backend/
│   └── src/
│       ├── config/
│       ├── controllers/
│       ├── middleware/
│       ├── models/
│       ├── routes/
│       ├── services/
│       └── ...
└── frontend/
    └── src/
        ├── components/
        ├── pages/
        ├── services/
        └── ...
```

## Setup & Installation

### Prerequisites

- Node.js and npm
- MongoDB database (local or MongoDB Atlas)
- Git

### 1. Clone the Repository

```bash
git clone <your-repository-url>
cd RoomSync
```

### 2. Install Backend Dependencies

```bash
cd backend
npm install
```

### 3. Configure Backend Environment

Create a `.env` file inside the `backend` directory and add the environment variables required by your backend configuration.

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
```

Add any other environment variables required by your project. Do not commit secrets or your `.env` file.

### 4. Start the Backend

```bash
npm run dev
```

The backend will start on the configured port, usually `http://localhost:5000`.

### 5. Install Frontend Dependencies

Open a new terminal:

```bash
cd frontend
npm install
```

### 6. Configure Frontend Environment

Create a `.env` file inside the `frontend` directory:

```env
VITE_API_URL=http://localhost:5000/api/v1
```

Use the correct backend API base URL for your local setup.

### 7. Start the Frontend

```bash
npm run dev
```

Open the local URL shown by Vite in your terminal, usually `http://localhost:5173`.

## Deployment

- **Frontend:** Deployed on Vercel.
- **Backend:** Deployed on Render.
- **Database:** MongoDB Atlas or the configured MongoDB deployment.

For production, configure the frontend API URL to point to the deployed Render backend and configure backend CORS settings to allow the deployed Vercel frontend origin.

## AI Development Experience – Code0

Before accepting Code0's changes, I reviewed its complete implementation plan and requested corrections whenever needed. After implementation, I inspected the modified files and checked the affected and existing features to ensure that the changes worked correctly without breaking other functionality.

**Features Implemented:**

1. **Expense Backend:** Used Code0 to implement backend support for adding expenses, custom expense splitting, and split-later functionality. It also handles settlement calculations, tracks the total amount each member owes, and updates payment and purchase statuses.

2. **Shopping and Expense Synchronization:** Connected shopping list purchases with expense records. When a pending split is converted into an immediate split, the shopping item's status is updated accordingly. Rollback handling prevents inconsistent updates, and purchased items linked to expenses cannot be undone.

3. **Room Booking Validation:** Updated the room booking service to prevent bookings for occupied rooms. Already approved or rejected bookings cannot be modified. When a booking is approved, the room is atomically marked as occupied to prevent conflicting bookings.

**Outcomes:**

- Expense creation, splitting, and settlement calculations are handled by the backend.
- Shopping items and their corresponding expenses remain synchronized.
- Invalid changes to purchased items are prevented.
- Room booking conflicts and modifications to already-decided requests are prevented.

## Future Improvements / Limitations

- Add more advanced roommate filters based on habits, preferences, and lifestyle compatibility.
- Integrate an online payment gateway to allow users to pay and settle shared household expenses directly through RoomSync.
