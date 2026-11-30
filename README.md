# Session Booking API

REST API where teachers create sessions, users book them, and completed sessions show up in the user's history.

Stack: Node.js, TypeScript, Express.js, MongoDB, Mongoose.

## Setup

1. Install Node.js 18+ and MongoDB (local or Atlas).
2. Install dependencies:
   ```bash
   npm install
   ```
3. Copy `.env.example` to `.env` and edit the values:
   ```
   PORT=5000
   MONGO_URI=mongodb://127.0.0.1:27017/session-booking
   ```
4. Run in development:
   ```bash
   npm run dev
   ```
   Or build and run:
   ```bash
   npm run build
   npm start
   ```
5. Import `Session-Booking-API.postman_collection.json` into Postman. The collection variables (`baseUrl`, `userId`, `teacherId`, `sessionId`) are filled automatically by the create requests.

## Folder structure

```
src/
  config/        database connection
  controllers/   request handling and business rules
  middlewares/   centralized error handler
  models/        Mongoose schemas
  routes/        route definitions
  utils/         AppError, validators, asyncHandler
```

## APIs

| # | Method | Endpoint | Description |
|---|--------|----------|-------------|
| 1 | POST | `/users` | Create user (unique email) |
| 2 | POST | `/sessions` | Create session (status defaults to AVAILABLE) |
| 3 | GET | `/sessions/available?dateTimestamp=` | Available sessions for a date (aggregation) |
| 4 | POST | `/sessions/:id/book` | Book a session |
| 5 | PATCH | `/sessions/:id/complete` | Mark a booked session complete |
| 6 | GET | `/users/:id/sessions` | Upcoming and completed sessions (aggregation) |
| - | POST | `/teachers` | Helper to create a teacher for testing |

### Request bodies

- `POST /users`: `{ "fullName": "...", "email": "...", "phone": "..." }`
- `POST /teachers`: `{ "fullName": "...", "email": "...", "specialization": "...", "experience": 5 }`
- `POST /sessions`: `{ "teacherId": "...", "startTime": "2026-12-01T10:00:00Z", "endTime": "2026-12-01T11:00:00Z" }`
- `POST /sessions/:id/book`: `{ "userId": "..." }`

### Notes

- `dateTimestamp` is a Unix timestamp in milliseconds. The "date" is the full UTC day containing it.
- "Upcoming" sessions are the user's sessions with status `BOOKED`. "Completed" are `COMPLETED`.
- Status codes: 200/201 success, 400 invalid input, 404 not found, 409 conflict (duplicate email, session not bookable, wrong status), 500 server error.
- Errors always look like `{ "success": false, "message": "..." }`.
- Booking and completing use an update filtered on the current status, so two simultaneous requests cannot both succeed.
