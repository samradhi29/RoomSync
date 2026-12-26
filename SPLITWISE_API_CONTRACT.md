# Splitwise / Expense-Splitting Backend API Contract (For Code0)

The **frontend UI** for Splitwise (expenses, equal/custom splits, Split Later queue, member balances, and Mark as Received settlements) is **completely built** and currently wired to [`frontend/src/services/expenseLocalService.ts`](frontend/src/services/expenseLocalService.ts) using `localStorage`.

No backend code exists yet for expenses or settlements so you can build it using **Code0** and document that activity in your Frigga Cloud assessment submission.

## Recommended Mongoose Models

### 1. `Expense` (`backend/src/models/expense.ts`)
```ts
{
  household: ObjectId (ref: "Household", required, indexed),
  title: String (required),
  category: "groceries" | "utilities" | "rent" | "essentials" | "food" | "other",
  totalAmount: Number (required, min: 0.01),
  paidBy: ObjectId (ref: "User", required),
  splitMode: "equal" | "custom",
  status: "split" | "pending-split",
  shares: [
    {
      user: ObjectId (ref: "User", required),
      amount: Number (required, min: 0),
      settled: Boolean (default: false),
      settledAt: Date (default: null)
    }
  ],
  dueDate: Date,
  notes: String,
  sourceShoppingItem: ObjectId (ref: "ShoppingItem", default: null)
}
```

## Endpoints to Implement & Mount in `backend/src/app.ts`

1. `GET /api/v1/households/:householdId/expenses` — List all expenses for a household (verify membership with `assertMember`).
2. `POST /api/v1/households/:householdId/expenses` — Create an expense (`split` or `pending-split`). Validate with Zod that if `status === "split"`, `sum(shares.amount) === totalAmount` (within ₹0.50 rounding tolerance).
3. `PATCH /api/v1/expenses/:expenseId/split` — Convert a `pending-split` ("Split Later") expense into a `split` expense with equal or custom `shares`.
4. `DELETE /api/v1/expenses/:expenseId` — Delete an expense (only creator or household member).
5. `GET /api/v1/households/:householdId/balances` — Aggregate `totalPaid`, `totalOwed`, `toReceive`, `toPay`, and `netBalance` per member.
6. `GET /api/v1/households/:householdId/settlements` — Return flattened unpaid & received share obligations (`fromUser -> toUser`, `amount`, `status`).
7. `PATCH /api/v1/expenses/:expenseId/shares/:userId/receive` — Mark a share as settled (`settled: true, settledAt: new Date()`). Restrict to the creditor (`paidBy`).

## Wiring to the Frontend
Once your Code0 routes are live, swap the `localStorage` functions inside `frontend/src/services/expenseLocalService.ts` to call `api.get` / `api.post` / `api.patch` / `api.delete` from `frontend/src/services/api.ts`. None of the React page components need to change!
