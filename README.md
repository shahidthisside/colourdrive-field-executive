# ColourDrive Field Executive

Android app + REST API for a ColourDrive field executive. The executive signs in, sees the site visits booked for the day, works through the customer list, and logs what happened on each visit.

Built for the ColourDrive Android + REST API take-home task.

- **App**: Kotlin, XML layouts, Material 3, Retrofit, coroutines
- **API**: Node.js + Express, JWT auth, seeded demo data
- **Tests**: 15 API tests with `node:test`

---

## Run it in two minutes

You need **Node 18 or newer**. Nothing else is required for the API.

```bash
git clone https://github.com/shahidthisside/colourdrive-field-executive.git
cd colourdrive-field-executive
npm start
```

`npm start` installs the API dependencies, seeds the demo data and starts the server on **http://localhost:4000**.

Sign in with:

```
demo@colourdrive.in
demo1234
```

Check it is alive:

```bash
curl http://localhost:4000/api/health
```

The data lives in memory and is rebuilt from the seed file on every start, so a demo always begins from the same clean state. Restart the server, or `POST /api/demo/reset` against the hosted instance, and you are back to a fresh demo without touching the code.

## Run the Android app

**Option A, Android Studio (recommended)**

1. Open the `android` folder in Android Studio (Giraffe or newer).
2. Let Gradle sync.
3. Pick an emulator and press **Run**.

**Option B, command line**

```bash
cd android
./gradlew installDebug
```

The app defaults to the hosted demo API at **https://colourdrive-api.onrender.com**, so it works on a phone anywhere with no laptop involved. That instance runs on Render's free tier: it sleeps after 15 minutes idle, so the first request after a pause can take about 50 seconds. Open the app, wait for that first call, and everything after it is instant.

To point the app at your own copy of the API instead, change the **Server URL** field on the login screen: `10.0.2.2:4000` from the emulator, or your machine's LAN IP (for example `192.168.1.8:4000`) from a phone.

Sign in with the same demo account. The credentials are prefilled.

---

## Screens

| Screen | What it does |
| --- | --- |
| **Login** | Email + password against the API, editable server URL, error states, token kept in a private preferences file |
| **Dashboard** | Greeting, employee code and region, four counters (scheduled, done, pending, converted), today's route with time slots and status, recent visits |
| **Customers** | Search across name, area, requirement and phone, status filters, live counts |
| **Customer detail** | Contact, site details, quote, notes, visit history, call and navigate actions |
| **Log a visit** | Outcome (quote shared / follow up / not interested / converted), notes, time spent. Saving updates the customer's status and both the dashboard and the list refresh on return |

Pull to refresh on the dashboard, the list and the detail screen. Sign out from the dashboard header; the token is revoked on the server, not just dropped on the phone.

## API

Base URL `http://localhost:4000`. Every route except `/api/health` and `/api/auth/login` needs `Authorization: Bearer <token>`.

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Liveness check |
| `POST` | `/api/auth/login` | `{ email, password }` returns `{ token, user }` |
| `GET` | `/api/auth/me` | Current executive |
| `POST` | `/api/auth/logout` | Revokes the token |
| `GET` | `/api/dashboard` | Counters, today's visits, recent visits |
| `GET` | `/api/customers?q=&status=&limit=&offset=` | Search and filter the assigned customers |
| `GET` | `/api/customers/:id` | One customer with visit history |
| `POST` | `/api/customers/:id/visits` | `{ outcome, notes, durationMinutes }` logs a visit |
| `GET` | `/api/visits?date=YYYY-MM-DD` | Visits logged on a date |
| `POST` | `/api/demo/reset` | Puts the demo data back to seed state |

Errors come back in one shape:

```json
{ "error": { "code": "validation_error", "message": "Some required fields are missing.", "details": { "missing": ["password"] } } }
```

Request and response examples for every route are in [docs/API.md](docs/API.md).

## Database (optional)

The API runs on the in-memory seed store by default. To run it on MySQL instead, set `DATABASE_URL` and apply the schema:

```bash
cd server
export DATABASE_URL="mysql://user:password@host:3306/colourdrive"
npm run db:migrate
npm run db:seed
npm start
```

The Prisma schema is in `server/prisma/schema.prisma` and uses `provider = "mysql"`, which also covers MySQL-compatible servers such as TiDB Cloud. Every route reads through `server/src/repository/`, which picks the Prisma store when `DATABASE_URL` exists and the in-memory store when it does not. `POST /api/demo/reset` works on both: it re-seeds the in-memory store, or wipes and re-seeds the MySQL tables.

## Tests

```bash
npm test
```

15 tests over the API: auth success and failure, validation, token revocation, the customer filters, visit logging and the status transitions it causes.

## Project layout

```
.
├── package.json                 # one-command start for the API
├── server/
│   ├── src/
│   │   ├── index.js             # boots the server
│   │   ├── app.js               # express app, routes, error handling
│   │   ├── config.js
│   │   ├── db.js                # in-memory store, seeded at boot
│   │   ├── data/seed-data.js    # 2 executives, 12 customers, 3 visits
│   │   ├── middleware/          # auth (JWT + revocation), errors
│   │   ├── routes/              # auth, dashboard, customers, visits
│   │   └── utils/validate.js
│   └── test/api.test.js
├── android/
│   └── app/src/main/
│       ├── java/com/colourdrive/fieldexec/
│       │   ├── data/            # Retrofit service, models, session
│       │   └── ui/              # login, dashboard, customers, shared helpers
│       └── res/                 # layouts, theme, drawables
└── docs/API.md
```

## How AI was used

The brief allows AI-assisted development and asks what it helped with and how the result was checked, so here it is plainly.

**What AI helped with**
- First drafts of the Express routes, the Retrofit service, the layouts and the demo seed data.
- The shape of the API error handling and the test file.

**What was checked by running it, not by trusting it**
- `npm test` runs 16 API tests. Every route was also called with curl against a running server: login, wrong password, revoked token, search, filters, logging a visit, and the reset endpoint.
- The APK in the release was built from this repo, installed on a phone, and every screen opened: login, dashboard, customer list, search, filters, customer detail, logging a visit, logout.
- The hosted instance was tested from outside: a cold start after the free tier slept, login, dashboard counters and the reset endpoint.
- The network timeouts were raised from 20 seconds to 75 after a real cold start took longer than the original value. That bug was found by using the app, not by reading it.

**What to ask me about**
Every file is small on purpose. `server/src/db.js` is the whole data layer, `app.js` is the whole route table, and the Android side is four activities and one adapter. If something in here cannot be explained, it does not belong in the submission.

## Decisions worth knowing

- **Node/Express over Laravel** for the API. Smaller surface, starts in one command with no PHP toolchain, and the whole API is readable in one sitting.
- **Two data stores, one interface.** With `DATABASE_URL` set the API runs on MySQL through Prisma. Without it, it falls back to the in-memory seed store, so a clone still runs in one command with no database to install. Both live behind `server/src/repository/`, and the routes do not know which one is active.
- **minSdk 26.** Gives the app `java.time` directly for the date formatting instead of pulling in desugaring.
- **Passwords are bcrypt hashed, tokens are JWT, and logout actually revokes** the token server-side rather than only forgetting it on the phone.
- **A field executive only ever sees their own customers.** Ownership is checked on the server in every customer route, not only in the app.
- **The token sits in a private `SharedPreferences` file.** For a production build it belongs in `EncryptedSharedPreferences` or the Keystore.
- **The server URL is editable on the login screen** so the app can be pointed at a laptop, an emulator or a deployed API without a rebuild.

## What I would add next

- Pagination and infinite scroll on the customer list (the API already takes `limit` and `offset`).
- An offline queue so a visit logged without signal is sent when the network returns. Field work is exactly where this matters.
- Photo capture of the site against each visit.
- A refresh token so a 12-hour access token is not the only thing between a lost phone and the account.
- A `docker-compose.yml` and a real database once the demo data stops being enough.
