<h1 align="center">Food-Ease</h1>

<p align="center"><strong>A local directory for surplus food donations</strong></p>

<p align="center">
  <img src="docs/badges/js.svg" alt="JavaScript">
  <img src="docs/badges/vite.svg" alt="Vite">
  <img src="docs/badges/supabase.svg" alt="Supabase">
  <img src="docs/badges/postgres.svg" alt="PostgreSQL">
  <img src="docs/badges/leaflet.svg" alt="Leaflet">
</p>

---

Food-Ease connects people offering surplus food with people who can collect it nearby. Each listing brings together the quantity, dietary information, pickup location and collection window so beneficiaries can decide whether an offer suits them before travelling.

## Product overview

| Workspace | Core capabilities |
| :--- | :--- |
| **Donor** | Create and edit donations, track listing totals, set pickup windows, add map pins, pause availability and delete listings. |
| **Beneficiary** | Search by food name, location, category or dietary information. Compare offers in a list or explore pickup points on a map. |
| **Administrator** | Review submissions, approve listings, flag concerns and record reasons for restrictions or removal. |

### Listing visibility

A donation appears in search only when **an administrator has approved it**, **the donor has marked it available** and **the collection deadline has not passed**.

| Event | Effect on discovery |
| :--- | :--- |
| Donor submits a new listing | Hidden until approved. |
| Donor edits approved details | Returns to review so the administrator can check the changes. |
| Donor pauses availability | Hidden from subsequent searches. Resuming preserves the existing approval. |
| Administrator flags or restricts an offer | Hidden while the decision remains in effect. |
| Pickup window ends | Excluded from search automatically. |

## System architecture

```mermaid
flowchart TD
    Web["Food-Ease web application<br/>HTML · CSS · JavaScript"] -->|Sign-in and sessions| Auth["Supabase Auth"]
    Web -->|Listing and profile requests| API["Supabase Data API"]
    Web -->|Pickup locations| Map["Leaflet"]
    API --> DB[("PostgreSQL<br/>Row-level security")]
    Map --> Tiles["OpenStreetMap tiles"]
```

Vite builds the browser application. Supabase manages identity and data access. Leaflet displays donor-selected coordinates on the map. Listings without coordinates remain searchable by their written pickup address.

### Data model and access control

- **Profiles** store each account’s role and contact details. Users can edit their own contact information. Administrator access requires a separate assignment by the project operator.
- **Donations** belong to the donor who created them. PostgreSQL enforces ownership and visibility through row-level security. A version check prevents an administrator from approving a listing that changed during review.
- **Validation** runs in the form and the database. The quantity must be a positive integer, collection must end after it starts, and any best-before time must cover the full pickup window.

## Getting started

**Requirements** · Node.js 24, npm and a Supabase project

### 1. Prepare the application

Open PowerShell in the repository root. These commands install the locked dependencies and preserve any existing local configuration.

```powershell
npm.cmd ci
if (!(Test-Path .env.local)) { Copy-Item .env.example .env.local }
```

### 2. Configure Supabase

For a **new database**, run `supabase/schema.sql` followed by `supabase/community.sql` once in the Supabase SQL Editor. Skip this step when using the configured shared database.

Set both values in `.env.local`.

```dotenv
VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_REPLACE_ME
```

> **Configuration**  
> Vite includes these values in the browser bundle. Use a publishable key only. Keep database passwords and privileged keys out of the frontend and version control.

### 3. Run locally

```powershell
npm.cmd run dev
```

Open the local URL printed by Vite. Select **Join Food-Ease** to register as a donor or beneficiary. Confirm your email if prompted.

## Quality assurance

| Check | Result | Coverage |
| :--- | :--- | :--- |
| Production build | Passed | Vite generated the application bundle. |
| Browser workflows | Passed with simulated responses | Registration, login, donation CRUD, search, map interaction and moderation in Chromium. |
| Database rules | Passed in isolated PostgreSQL | Ownership, role restrictions, listing visibility and validation constraints. |
| Shared database | Configuration verified | Row-level security enabled on both application tables. |

**Pending verification** · Live email confirmation, cross-account persistence, the full approval workflow and compatibility across Chrome, Edge and Firefox.

## Potential enhancements

- Preserve review history so administrators can trace changes to moderation decisions.
- Add distance-based sorting for donations with map coordinates.
- Notify donors when a listing needs revision or its pickup window is about to close.

---

<p align="center">
  <a href="https://www.figma.com/design/eYCvJwxAJwWH7NYWuYXXHX">Figma prototype</a> &nbsp;·&nbsp;
  <a href="docs/guide.md">User guide</a> &nbsp;·&nbsp;
  <a href="docs/development.md">Developer guide</a> &nbsp;·&nbsp;
  <a href="docs/testing.md">Test record</a>
</p>
