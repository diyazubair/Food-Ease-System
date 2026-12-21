# Food-Ease

![HTML5](docs/badges/html.svg) ![CSS3](docs/badges/css.svg) ![JavaScript](docs/badges/js.svg) ![Vite](docs/badges/vite.svg) ![Supabase](docs/badges/supabase.svg) ![PostgreSQL](docs/badges/postgres.svg) ![Leaflet](docs/badges/leaflet.svg)

**Share surplus food. Find a pickup nearby.**

Food-Ease is a local food donation directory. Donors post what they can share, administrators review the details, and beneficiaries can see where and when to collect an approved donation.

[Explore the Figma prototype](https://www.figma.com/design/eYCvJwxAJwWH7NYWuYXXHX) · [User guide](docs/guide.md) · [Test results](docs/testing.md) · [Project history](#project-history)

[![Food-Ease home page with Donate food and Find food options](docs/screenshots/home.png)](docs/screenshots/home.png)

## Screenshots

These screenshots show the application running in Chromium with fictional donations. Select any image to open it at full size.

| My listings | Create a food listing |
|:---:|:---:|
| [![Donor dashboard with four listings, quantities, pickup windows and availability](docs/screenshots/listings.png)](docs/screenshots/listings.png) | [![Donation form for six boxes of fruit with pickup details and a checklist](docs/screenshots/create.png)](docs/screenshots/create.png) |
| **Find food near you** | **Review donations** |
| [![Beneficiary search filters and three available donations](docs/screenshots/discover.png)](docs/screenshots/discover.png) | [![Administrator view with pending, flagged and approved listings](docs/screenshots/moderation.png)](docs/screenshots/moderation.png) |

## Features

| Screen | What you can do |
| --- | --- |
| Account | Register as a donor or beneficiary, sign in, edit your name, phone and area, and sign out. |
| My listings | Track availability, edit a donation, mark it unavailable or confirm deletion. |
| Create and edit | Enter quantity and unit, dietary information, pickup location, collection times, preparation details and storage instructions. Add an optional map pin. |
| Browse donations | Combine food name, pickup area, category and dietary filters. Clear filters to see all eligible offers. |
| Pickup details | Check the collection window in your device’s time zone. Select a map marker to open its listing, or open the address in Google Maps. |
| Moderation | Approve a listing, keep it pending, or record a reason for flagging, restricting or removing it. Review flagged listings separately. |

### When does a listing appear in search?

**Availability** is the donor’s decision. **Approval** is the administrator’s decision. A beneficiary sees a donation only when it is approved, marked available and the pickup window has not ended.

For example, a bakery offers six loaves for pickup from 4 to 6 pm. People can find the listing before 4 pm once it is approved. If the donor marks it unavailable at 5 pm, it leaves search early. Otherwise, it leaves at 6 pm.

| Change | What happens |
| --- | --- |
| Publish a donation | It starts as pending and stays out of search. |
| Edit approved details | The listing returns to pending for another review. |
| Toggle availability only | The review decision stays the same. |
| Flag or restrict | The listing stays out of search. The donor can see the reason. |
| Remove as administrator | The listing cannot be republished. The record remains visible to the donor and administrator. |
| Delete as donor | Confirmation permanently deletes the record. Cancelling keeps it. |

Food-Ease helps people find collection information. It does not reserve portions, arrange transport or independently verify food safety. Address searches match text. Only listings with coordinates have map markers.

## Architecture

```mermaid
flowchart TD
    A[Donor] --> UI[Food-Ease web app]
    B[Beneficiary] --> UI
    C[Administrator] --> UI
    UI --> Auth[Supabase Auth]
    UI --> API[Supabase Data API]
    API --> DB[(PostgreSQL with row-level security)]
    UI --> Map[Leaflet map]
    Map --> Tiles[OpenStreetMap tiles]
```

Vite builds the HTML, CSS and JavaScript frontend. Supabase Auth manages sessions. PostgreSQL checks the signed-in account’s permissions whenever the app requests data.

### Data and permissions

| Data | Access rules |
| --- | --- |
| `profiles` | Users can read their own profile and edit contact details. Registration allows donor and beneficiary roles. Users cannot promote themselves to administrator. |
| `donations` | Donors manage their own listings. Beneficiaries can read eligible offers. Administrators can review all listings and change moderation decisions. |

The database rejects nonpositive quantities, reversed collection windows and a best-before time earlier than the pickup deadline. A review includes the version the administrator opened. If the donor edits the listing during review, the administrator must reload before saving a decision.

<details>
<summary><strong>Source map</strong></summary>

| File | Responsibility |
| --- | --- |
| [index.html](index.html) | Navigation, login, listing forms and confirmation dialog |
| [src/main.js](src/main.js) | Sessions, routing, dashboard, validation and donation CRUD |
| [src/community.js](src/community.js) | Registration, profiles, discovery, maps and moderation |
| [src/style.css](src/style.css) | Responsive layouts, typography and controls |
| [supabase/schema.sql](supabase/schema.sql) | Donation table, validation constraints and ownership policies |
| [supabase/community.sql](supabase/community.sql) | Profiles, roles, coordinates, review states and access rules |
| [tests/browser.cjs](tests/browser.cjs) | Chromium workflow checks with simulated API responses |
| [tests/database.cjs](tests/database.cjs) | Isolated PostgreSQL constraint and permission checks |

</details>

## Local setup

Use Git, Node.js 24, npm and a Supabase project. The commands below use Windows PowerShell.

### 1. Install dependencies

Open the repository folder in your terminal. For a fresh copy, use **Code → HTTPS** on GitHub and clone the repository first.

```powershell
npm.cmd ci
if (!(Test-Path .env.local)) { Copy-Item .env.example .env.local }
```

### 2. Configure Supabase

The shared database is already configured. For a **new, empty database**, run [schema.sql](supabase/schema.sql) first and [community.sql](supabase/community.sql) second in the Supabase SQL Editor. Run each file once.

Replace the placeholders in `.env.local` with the project URL and publishable key.

```dotenv
VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_REPLACE_ME
```

Vite includes these values in the browser build. Use only the publishable key here. Keep database passwords and privileged keys out of the frontend and Git.

### 3. Launch the application

```powershell
npm.cmd run dev
```

Open the **Local** URL printed by Vite. Select **Join Food-Ease**, choose a role, and confirm your email if prompted. Restart Vite after editing the environment file.

<details>
<summary><strong>Configure a dedicated administrator account</strong></summary>

1. Register a separate account and sign in once to create its profile.
2. In Supabase, the project owner finds the account under **Authentication → Users** and copies its user ID.
3. In **Table Editor → profiles**, match that exact ID and change only its `role` to `admin`.
4. Sign out and back in. The moderation dashboard should open.

</details>

<details>
<summary><strong>Build and preview locally</strong></summary>

```powershell
npm.cmd run build
npm.cmd run preview
```

Vite writes the production files to `dist/`. Preview serves that build locally. For a hosted installation, configure the Supabase Auth site URL for the deployed address.

</details>

## Testing

| Check | Result | Evidence |
| --- | --- | --- |
| Production build | Passed | Vite generated the browser assets. |
| Browser workflows | Passed with simulated responses | Registration submission, login, donor CRUD, validation, search, filter reset, map popup and flagging in Chromium. |
| Responsive layout | Passed at tested widths | No horizontal overflow on the dashboard at 360 and 1280 px or the creation form at 360 px. |
| Database rules | Passed in isolated PostgreSQL | Ownership, anonymous access denial, role protection, review visibility, quantity and date checks. |
| Shared Supabase configuration | Verified | Row-level security enabled on both tables, with seven donation policies and three profile policies. |

**Still to verify** — Live email confirmation, cross-account persistence, the complete approval workflow, real map tiles and browser compatibility. See [testing instructions and results](docs/testing.md) for the commands and test conditions.

<details>
<summary><strong>Try a complete donation workflow</strong></summary>

Use a separate test project, fictional pickup details and separate accounts for each role. Refresh after changing accounts or moderation decisions.

| Step | Action | Expected result |
| --- | --- | --- |
| 1 | As a donor, offer six loaves with a future pickup window and a pin. | The dashboard shows a pending listing. |
| 2 | Search for the loaves as a beneficiary. | The pending listing is hidden. |
| 3 | Approve it as an administrator. | Search and the map show the offer. |
| 4 | Edit the quantity to four as the donor. | The change persists and the offer returns to pending. |
| 5 | Approve it again, then switch availability off and on. | Visibility follows the switch while approval remains intact. |
| 6 | As a second donor, open the original edit link. | The other donor’s details remain inaccessible. |
| 7 | Flag the donation with a reason, then restrict it. | The listing stays hidden and the donor sees the reason. |
| 8 | As the original donor, cancel deletion, then confirm it. | Cancellation keeps the row. Confirmation removes it. |

</details>

## Project history

| Commit | Milestone |
| --- | --- |
| `62bcee5` | Initialized the Vite development environment. |
| `abb16e8` | Added the donation schema, ownership policies and environment template. |
| `ef496b4` | Implemented the donor dashboard, forms and confirmed deletion. |
| `d9b1e2c` | Added user documentation and repeatable browser and database checks. |
| `755c16d` | Introduced role-based access and moderation rules. |
| `244c9af` | Added registration, account management, search, maps and administrator review. |
