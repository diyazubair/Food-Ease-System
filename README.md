# Food-Ease

**A community food donation directory for sharing surplus food and finding local pickup points.**

Donors publish quantities and pickup details, administrators review each listing, and beneficiaries search for suitable food by name, area, category or dietary information.

[Interactive prototype](https://www.figma.com/design/eYCvJwxAJwWH7NYWuYXXHX) · [User guide](docs/guide.md) · [Run locally](#run-locally) · [Architecture](docs/development.md#architecture) · [Test results](docs/testing.md)

## From donation to pickup

A bakery offers **six loaves for collection between 4 pm and 6 pm**. Here’s how the same listing appears to each role.

| Step | Action | Result |
| --- | --- | --- |
| 1 · Offer | The donor enters the quantity, allergens, pickup window and meeting point. | The donor sees a pending listing in **My listings**. |
| 2 · Review | An administrator checks the details and approves the listing. | Beneficiaries can find the offer, even before 4 pm. |
| 3 · Discover | A beneficiary searches for bread in the area. | They can check the collection time and open the pickup pin if the donor added one. |
| 4 · Close | The donor marks the bread unavailable at 5 pm. | The offer disappears from search. If the donor takes no action, it disappears at 6 pm. |

### Why availability and approval are separate

A donor knows whether food is still available. An administrator decides whether the listing meets the directory’s rules. **Both conditions must hold, and the collection deadline must still be in the future.** PostgreSQL applies all three checks when a beneficiary requests listings.

If the bakery edits the quantity from six loaves to four, the revised details return to review. Switching availability off and back on preserves approval. This lets donors pause an offer without asking an administrator to review unchanged details.

Food-Ease provides collection information. It does not reserve portions, arrange delivery or independently verify food safety.

## Features and implementation

| Capability | How it works | Implementation |
| --- | --- | --- |
| Account access | Donors and beneficiaries register, sign in and update their contact details. Only a project operator can assign the administrator role. | [Accounts](src/community.js) |
| Create and read | The listing form saves a donation. The dashboard retrieves the donor’s own records and calculates availability totals. | [Forms](index.html) · [Dashboard](src/main.js) |
| Update and delete | Editing loads the saved values. Donors can change availability or confirm permanent deletion. Cancelling leaves the record intact. | [Listing actions](src/main.js) |
| Search and maps | Beneficiaries combine text filters, inspect pickup details and open map markers. Listings without coordinates remain searchable. | [Discovery and maps](src/community.js) |
| Moderation | Administrators can approve, flag, restrict or remove listings. A version check prevents a review from overwriting a newer edit. | [Review interface](src/community.js) · [Database rules](supabase/community.sql) |

## Architecture and data integrity

The browser runs **HTML, CSS and JavaScript** built with **Vite**. **Supabase Auth** manages sessions. **PostgreSQL** stores profiles and donations, and its row-level security policies control which records each account can read or change. **Leaflet** displays pickup pins over OpenStreetMap tiles.

- **Ownership** — [The donation schema](supabase/schema.sql) assigns each listing to the signed-in user. A second donor cannot edit it by opening the same URL.
- **Validation** — The form gives immediate feedback. Database constraints also reject zero or negative quantities, reversed pickup windows and best-before times earlier than the collection deadline.

[Explore the architecture, permissions and source files →](docs/development.md#architecture)

## Run locally

With Node.js 24 and npm installed, open PowerShell in the repository folder.

```powershell
npm.cmd ci
if (!(Test-Path .env.local)) { Copy-Item .env.example .env.local }
```

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in `.env.local`. Use the project’s publishable key only. For a new Supabase project, [initialize the database](docs/development.md#local-setup) before starting the app.

```powershell
npm.cmd run dev
```

Open the **Local** URL printed by Vite. Choose **Join Food-Ease** to register or **Log in** to use an existing account.

## Verification

| Check | Result | What it establishes |
| --- | --- | --- |
| Production build | Passed | Vite generated the application bundle. |
| [Chromium workflows](tests/browser.cjs) | Passed with simulated API responses | Registration, login, donation CRUD, validation, search, map interaction and flagging work against the test fixtures. |
| [Database policies](tests/database.cjs) | Passed in isolated PostgreSQL | The database enforces ownership, role restrictions, approval visibility and input constraints. |
| Shared Supabase database | Configuration verified | Row-level security is enabled on both tables. |

Live email confirmation, persistence across accounts and cross-browser compatibility still need verification. The [test record](docs/testing.md) includes reproduction commands and remaining checks.

[Walk through the complete scenario with three roles →](docs/development.md#walkthrough)
