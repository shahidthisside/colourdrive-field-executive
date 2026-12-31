# API reference

Base URL: `http://localhost:4000`

All responses are JSON. Routes marked **auth** need `Authorization: Bearer <token>`.

## Health

`GET /api/health`

```json
{ "status": "ok", "service": "colourdrive-api", "uptimeSeconds": 42 }
```

## Sign in

`POST /api/auth/login`

```json
{ "email": "demo@colourdrive.in", "password": "demo1234" }
```

```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "exec-1",
    "name": "Rohit Verma",
    "email": "demo@colourdrive.in",
    "phone": "+91 90000 11111",
    "employeeCode": "CD-FE-1042",
    "region": "Lucknow East",
    "joinedOn": "2024-08-12"
  }
}
```

Wrong password or unknown email both return `401` with `invalid_credentials`, so the API does not reveal which accounts exist. Eight failed attempts on one email inside ten minutes return `429`.

## Current user (auth)

`GET /api/auth/me` returns `{ "user": { ... } }`.

## Sign out (auth)

`POST /api/auth/logout` returns `{ "ok": true }`. The token is added to a server-side revocation list, so reusing it afterwards returns `401`.

## Dashboard (auth)

`GET /api/dashboard`

```json
{
  "executive": { "id": "exec-1", "name": "Rohit Verma", "...": "..." },
  "date": "2026-12-31",
  "stats": {
    "scheduledToday": 7,
    "completedToday": 3,
    "pendingToday": 4,
    "totalCustomers": 12,
    "converted": 2,
    "quotesSharedToday": 1
  },
  "todaysVisits": [
    {
      "id": "cust-1",
      "name": "Anil Kapoor",
      "area": "Gomti Nagar",
      "requirement": "Full interior repaint",
      "status": "pending",
      "priority": "high",
      "scheduledAt": "2026-12-31T10:30:00",
      "quoteAmount": 78500
    }
  ],
  "recentVisits": [
    {
      "id": "visit-1",
      "customerId": "cust-3",
      "customerName": "Sandeep Yadav",
      "customerArea": "Sushant Golf City",
      "requirement": "Kitchen cabinet repaint",
      "outcome": "quote_shared",
      "notes": "Measured the kitchen.",
      "durationMinutes": 35,
      "checkedInAt": "2026-12-31T09:15:00"
    }
  ]
}
```

## Customers (auth)

`GET /api/customers?q=gomti&status=pending&limit=20&offset=0`

- `q` matches name, area, requirement, phone and address.
- `status` is one of `pending`, `visited`, `follow_up`, `converted`, or `all` (default).
- `limit` defaults to 100, `offset` to 0.

```json
{
  "total": 3,
  "count": 3,
  "customers": [
    {
      "id": "cust-1",
      "name": "Anil Kapoor",
      "phone": "+91 90000 30001",
      "address": "B-42, Vipin Khand, Gomti Nagar",
      "area": "Gomti Nagar",
      "city": "Lucknow",
      "propertyType": "3 BHK apartment",
      "requirement": "Full interior repaint",
      "estimatedSqft": 1450,
      "quoteAmount": 78500,
      "status": "pending",
      "priority": "high",
      "assignedTo": "exec-1",
      "scheduledAt": "2026-12-31T10:30:00",
      "notes": "Wants low-VOC paint. Two children in the house.",
      "lastVisitAt": null,
      "createdAt": "2026-12-31T04:30:00.000Z"
    }
  ]
}
```

`GET /api/customers/:id` returns `{ "customer": { ... }, "visits": [ ... ] }`. A customer assigned to another executive returns `403`; an unknown id returns `404`.

## Log a visit (auth)

`POST /api/customers/:id/visits`

```json
{ "outcome": "quote_shared", "notes": "Measured all rooms.", "durationMinutes": 45 }
```

`outcome` is required and must be one of `quote_shared`, `follow_up`, `not_interested`, `converted`. `durationMinutes` defaults to 30.

```json
{
  "visit": {
    "id": "visit-4-k2m1",
    "customerId": "cust-1",
    "executiveId": "exec-1",
    "outcome": "quote_shared",
    "notes": "Measured all rooms.",
    "durationMinutes": 45,
    "checkedInAt": "2026-12-31T04:43:34.501Z"
  },
  "customer": { "...": "..." }
}
```

The customer's status moves with the outcome: `quote_shared` and `not_interested` set `visited`, `follow_up` sets `follow_up`, `converted` sets `converted`.

## Visits by date (auth)

`GET /api/visits?date=2026-12-31` returns `{ "date": "...", "count": 3, "visits": [ ... ] }`.

## Errors

```json
{ "error": { "code": "validation_error", "message": "Some required fields are missing.", "details": { "missing": ["outcome"] } } }
```

| Code | Status | When |
| --- | --- | --- |
| `validation_error` | 400 | Missing or invalid body fields |
| `invalid_credentials` | 401 | Wrong email or password |
| `unauthorized` | 401 | Missing, expired or revoked token |
| `forbidden` | 403 | Customer assigned to another executive |
| `customer_not_found` | 404 | Unknown customer id |
| `not_found` | 404 | Unknown route |
| `too_many_attempts` | 429 | More than 8 failed logins for one email in 10 minutes |
| `internal_error` | 500 | Unexpected server error |
