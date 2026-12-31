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

Food-Ease helps households, restaurants, caterers and event organizers share surplus food with people who can collect it locally. Donors keep a single offer up to date. Individuals, volunteers and organizations can compare **quantity, dietary information, pickup location and collection time** before travelling.

The directory addresses a problem with time-sensitive donations. An offer can still be circulating after the food has been collected, the quantity has changed or the pickup window has closed. Food-Ease checks the donor’s availability setting, the administrator’s decision and the collection deadline whenever a beneficiary requests listings.

**Scope** · A beneficiary can reserve one whole listing for pickup. Partial claims, volunteer assignment and transport are outside the current scope. A listing review covers the information the donor provides. It cannot independently verify the condition of the food.

## Features

The four functional areas in the Software Requirements Specification are account management (AM), donation listings (FL), search and browsing (SB), and food safety and moderation (FS). The screens below connect those requirements to the working application.

| Screen | Who uses it | What it supports |
| :--- | :--- | :--- |
| **Join Food-Ease** | Donors and beneficiaries | Register with a name, email address, phone number and location. Choose a donor or beneficiary account. |
| **Log in** | All roles | Sign in with email and password and open the workspace associated with the account. |
| **My account** | All roles | View the registered email and role. Update the name, phone number and location. |
| **My listings** | Donors | Compare total, available and unavailable offers. Check review decisions, pause an offer or confirm deletion. |
| **Create a food listing** | Donors | Specify food, quantity, unit, dietary notes, pickup location, collection window and storage instructions. Add an optional map pin. |
| **Edit food listing** | Donors | Open the saved details, correct individual fields and save the same listing without creating a duplicate. |
| **Find food near you** | Beneficiaries | Combine food name, area, category and dietary filters. Clear filters to restore eligible results. |
| **Donation details** | Beneficiaries | Compare quantities, review preparation and best-before information, and check collection instructions. |
| **My claims** | Beneficiaries | Retrieve a pickup code or release the whole donation for someone else. |
| **Map view** | Beneficiaries | Select a pickup marker, inspect the offer and open the location in Google Maps. |
| **Food safety and compliance** | Administrators | Compare pending, flagged and approved counts. Inspect a listing and record a decision. |
| **Flagged listings** | Administrators | Review concerns, restrict visibility or remove a listing from discovery. |

On smaller screens, the donor table becomes a stack of individual records and the listing form switches to one column. Collection times appear in the viewer’s local time zone.

## Donation lifecycle

Each listing carries two independent settings. The donor controls **availability**. The administrator controls **approval**. The collection deadline determines when an otherwise eligible offer expires.

| Event | Effect on the listing | What beneficiaries see |
| :--- | :--- | :--- |
| First submission | The database assigns the donor and sets the review state to pending. | Hidden until approved |
| Approval | The administrator accepts the current details. | Visible if available and before the deadline |
| Claim | The first successful claim reserves the full quantity. | Only the claimant sees the reserved offer and pickup code. |
| Release | The claimant cancels before the deadline. | Eligible listings return to search. |
| Collection | The donor checks the code and marks the handover complete. | The offer leaves active claims and search. |
| Temporary pause | The donor switches availability off. Approval stays intact. | Hidden until resumed |
| Change to approved details | A change to quantity, location or other listing details returns the offer to review. | Hidden until approved again |
| End of collection window | The record remains on the donor dashboard. | Excluded automatically |
| Flag or restriction | The administrator records a reason visible to the donor. | Hidden until a new decision permits discovery |
| Administrative removal | The record remains available for review but cannot be republished. | Permanently excluded |
| Donor deletion | After confirmation, the database deletes the record. | No listing remains |

### Dashboard counts and search results

The dashboard and the directory answer different questions. A donor needs to know which offers are visible to new claimants. A beneficiary needs to know which offers they can act on.

| Measure | Rule |
| :--- | :--- |
| Total listings | All saved listings belonging to the current donor |
| Visible | Approved, available for pickup, unclaimed and before the deadline |
| Hidden | Total listings minus visible listings |
| Discoverable | Approved, available, unclaimed and before the collection deadline |
| Mapped | Discoverable, matching the active filters and containing both latitude and longitude |

Offers awaiting approval and reserved pickups count as **Hidden** on the donor dashboard. An approved offer can appear before pickup begins, giving beneficiaries time to plan.

### Search and location

Text filters match partial words without regard to capitalization. Every active filter must match the same listing. Entering a location searches the written pickup area. The application does not estimate distance from the beneficiary.

The donor can supply a pickup pin for a particular entrance or meeting point. Offers without coordinates remain searchable in list view. Selecting a marker opens the corresponding offer, so the map and the details screen refer to the same record.

## Architecture

```mermaid
flowchart TD
    A[Donor workspace] --> D[Food-Ease web application]
    B[Beneficiary directory] --> D
    C[Moderation dashboard] --> D
    D -->|Sign-in and sessions| E[Supabase Auth]
    D -->|Read and write listings| F[Supabase Data API]
    F --> G[(PostgreSQL)]
    D -->|Pickup markers| H[Leaflet]
    H --> I[OpenStreetMap tiles]
```

Vite builds the HTML, CSS and JavaScript application. Supabase Auth identifies the signed-in account. PostgreSQL applies row-level security to determine what that account can read or change.

The application retrieves permitted listings in batches of up to 200. It then filters the loaded records in the browser, so typing a search term does not require a database request for every keystroke. The initial load still depends on the number of eligible records.

### Source map

| Location | Responsibility |
| :--- | :--- |
| `index.html` | Navigation, sign-in form, donor screens and confirmation dialog |
| `src/style.css` | Layout, typography, form controls and responsive behavior |
| `src/main.js` | Session handling, workspace selection, donor CRUD, dashboard totals and expiry refresh |
| `src/community.js` | Registration, profile editing, search, maps and moderation |
| `supabase/schema.sql` | Donation fields, ownership rules and collection constraints |
| `supabase/claims.sql` | Exclusive pickups, claim release and collection confirmation |
| `supabase/community.sql` | Profiles, role permissions, map coordinates, review states and version checks |
| `tests/browser.cjs` | Browser workflows with simulated API responses |
| `tests/database.cjs` | Isolated PostgreSQL tests for permissions and data integrity |

## Database and access control

Supabase Auth maintains account identities. Two application tables hold the data associated with those identities.

| Table | Key fields | Purpose |
| :--- | :--- | :--- |
| `profiles` | `id`, `role`, `full_name`, `phone`, `location` | Associates an account with its workspace and editable contact details. |
| `donations` | `id`, `donor_id`, `available`, `collection_end`, `review`, `version`, `claimed_by`, `pickup_code`, `collected_at` | Stores each offer’s food, pickup and review details. One donor can own multiple offers. |

### Role permissions

| Action | Donor | Beneficiary | Administrator |
| :--- | :---: | :---: | :---: |
| View and edit personal contact details | Own profile | Own profile | Own profile |
| Read donation records | Own listings | Eligible offers | All listings |
| Submit donations | Yes | No | No |
| Edit details or change availability | Unreserved, uncollected listings unless removed | No | No |
| Approve, flag, restrict or remove | No | No | Yes |
| Reserve or release a pickup | No | Own claim | No |
| Permanently delete a donation record | Own listings without active claims | No | No |
| Assign administrator access through the app | No | No | No |

The project operator assigns administrator access separately. The database checks ownership even when someone opens a listing directly by ID. The moderation interface displays the donor identifier without exposing the donor’s private profile.

### Protecting a review from concurrent edits

Each update increments the donation’s `version`. When an administrator saves a decision, the application matches both the listing ID and the version originally displayed. If the donor edited the record in the meantime, the update no longer matches. The administrator must reload the revised listing before deciding.

The database also limits which fields each role can change. A donor cannot approve their own submission. An administrator cannot rewrite the food description or quantity while recording a decision. The record stores the latest decision and reason. It does not contain a full audit history.

## Validation and reliability

| Input | Enforced rule |
| :--- | :--- |
| Food name, category, unit and pickup location | Required values cannot consist only of whitespace. |
| Quantity | A positive whole number with a separate unit, such as portions, boxes or loaves. |
| Collection window | The end must be later than the start. |
| Preparation time | When supplied, preparation must occur at or before pickup begins. |
| Best-before time | When supplied, it must cover the entire collection window. |
| Pickup coordinates | Latitude and longitude must be supplied together and remain within geographic bounds. |
| Moderation reason | Flagging, restricting or removing an offer requires an explanation. |

The form identifies invalid entries before submission. PostgreSQL enforces the core constraints again when saving. If a network interruption leaves a change unconfirmed, the interface asks the donor to refresh their listings before retrying. This helps avoid duplicate submissions.

## Verification

Browser tests check what users see. Database tests exercise the same access rules directly, including actions the interface does not offer.

| Area | Evidence |
| :--- | :--- |
| Production build | Vite generated the application bundle successfully. |
| Browser workflows | Chromium tests passed with simulated API responses for registration, login, donation CRUD, search, filter reset, marker selection and flagging. |
| Responsive layout | Width checks found no horizontal overflow on the dashboard at 360 and 1280 pixels or the creation form at 360 pixels. |
| Database isolation | Tests in isolated PostgreSQL rejected anonymous access, cross-donor edits, ownership transfer and self-promotion. |
| Review visibility | Database tests confirmed that pending offers stay hidden, approval makes an eligible offer visible, and an edit sends it back to review. |

The browser tests use sample records. Live email confirmation, cross-account persistence and compatibility across Chrome, Edge and Firefox still require separate verification. Search latency and monthly availability have not been measured.

## Current limitations

- **No distance sorting:** Search matches the area name you type, not how close the food is to you.
- **No edit history for reviews:** The app only saves the admin's latest decision and reason, not past changes.
- **Not included yet:** Partial claims (claiming only part of a donation), assigning volunteers, delivery/transport, and checking the actual condition of the food are outside this version.


## Project history

| Commit | Milestone |
| --- | --- |
| `62bcee5` |  Initialized the Vite development environment. |
| `abb16e8` |  Added the donation schema, ownership policies and environment template. |
| `ef496b4` |  Implemented the donor dashboard, forms and confirmed deletion. |
| `d9b1e2c` |  Added user documentation and repeatable browser and database checks. |
| `755c16d` |  Introduced role-based access and moderation rules. |
| `244c9af` |  Added registration, account management, search, maps and administrator review. |

## Documentation   

| Resource | Coverage |
| :--- | :--- |
| [Live website](https://diyazubair.github.io/Food-Ease-System/) | Open the deployed Food-Ease application |
| [Figma prototype](https://www.figma.com/design/eYCvJwxAJwWH7NYWuYXXHX) | Original screen designs and interactions |
| [Jira project](https://nissabhaider.atlassian.net/jira/software/projects/KAN/list) | Epics, user stories, subtasks and progress on the shared Kanban project |
| [Slack workspace](https://foodeasesystem.slack.com) | Team discussions, task coordination and project updates |
| [Supabase dashboard](https://supabase.com/dashboard/project/yrsifezuwrsymjtaqwqz) | Database tables, authentication and access policies (project access required) |
| [User guide](docs/guide.md) | Donor, beneficiary and administrator workflows |
| [Developer guide](docs/development.md) | Environment configuration, database setup and local development |
| [Test record](docs/testing.md) | Reproducible checks, test conditions and live acceptance criteria |

### Project links for copying

| Platform | URL |
| :--- | :--- |
| Live website | `https://diyazubair.github.io/Food-Ease-System/` |
| Figma | `https://www.figma.com/design/eYCvJwxAJwWH7NYWuYXXHX` |
| Jira | `https://nissabhaider.atlassian.net/jira/software/projects/KAN/list` |
| Slack | `https://foodeasesystem.slack.com` |
| Supabase | `https://supabase.com/dashboard/project/yrsifezuwrsymjtaqwqz` |
