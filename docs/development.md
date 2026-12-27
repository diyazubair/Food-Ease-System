# Food-Ease developer guide

[Project overview](../README.md) · [Local setup](#local-setup) · [Walkthrough](#walkthrough) · [Test record](testing.md)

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
| `donations` | Donors manage their own listings. Beneficiaries can read eligible offers and their own active reservations. A conditional update checks the listing version and claimant. The guard_review trigger limits beneficiary changes to claiming or releasing, assigns the pickup code and increments the version. Administrators can review all listings and change moderation decisions. |

The database rejects nonpositive quantities, reversed collection windows and a best-before time earlier than the pickup deadline. A review includes the version the administrator opened. If the donor edits the listing during review, the administrator must reload before saving a decision.

### Source map

| File | Responsibility |
| --- | --- |
| [index.html](../index.html) | Navigation, login, listing forms and confirmation dialog |
| [src/main.js](../src/main.js) | Sessions, routing, dashboard, validation and donation CRUD |
| [src/community.js](../src/community.js) | Registration, profiles, discovery, maps and moderation |
| [src/style.css](../src/style.css) | Responsive layouts, typography and controls |
| [supabase/schema.sql](../supabase/schema.sql) | Donation table, validation constraints and ownership policies |
| [supabase/community.sql](../supabase/community.sql) | Profiles, roles, coordinates, review states and access rules |
| [supabase/claims.sql](../supabase/claims.sql) | Pickup reservations, claim release, pickup codes and collection confirmation |
| [tests/browser.cjs](../tests/browser.cjs) | Chromium workflow checks with simulated API responses |
| [tests/database.cjs](../tests/database.cjs) | Isolated PostgreSQL constraint and permission checks |



## Local setup

Use Git, Node.js 24, npm and a Supabase project. Run commands from the repository root. The commands below use Windows PowerShell.

### 1. Install dependencies

Open the repository folder in your terminal. For a fresh copy, use **Code → HTTPS** on GitHub and clone the repository first.

```powershell
npm.cmd ci
if (!(Test-Path .env.local)) { Copy-Item .env.example .env.local }
```

### 2. Configure Supabase

The shared database is already configured. For a **new, empty database**, run [schema.sql](../supabase/schema.sql) first and [community.sql](../supabase/community.sql) second, then [claims.sql](../supabase/claims.sql) in the Supabase SQL Editor. Run each file once.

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

### Development prerequisites

Before starting the project, make sure that:

- Node.js and npm are installed.
- Git is available in the terminal.
- The project dependencies have been installed.
- The Supabase environment variables are configured.
- The terminal is opened in the project root directory.

## Walkthrough
The walkthrough uses separate accounts to demonstrate the different
permissions available to donors, beneficiaries and administrators.
Use fictional listing information when carrying out these checks.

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

## Project history

| Commit | Milestone |
| --- | --- |
| `62bcee5` | Initialized the Vite development environment. |
| `abb16e8` | Added the donation schema, ownership policies and environment template. |
| `ef496b4` | Implemented the donor dashboard, forms and confirmed deletion. |
| `d9b1e2c` | Added user documentation and repeatable browser and database checks. |
| `755c16d` | Introduced role-based access and moderation rules. |
| `244c9af` | Added registration, account management, search, maps and administrator review to website. |
