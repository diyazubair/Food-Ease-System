# Food-Ease

Food-Ease is a local directory for surplus food. People can check what’s available, where to collect it and how long they have before pickup closes.

The directory shows reviewed offers and pickup instructions. Donors and beneficiaries handle collection themselves.

## Who uses Food-Ease?

| Role | Main tasks |
| --- | --- |
| Donor | Create and edit offers, track availability, add a pickup pin and remove listings. |
| Beneficiary | Search by food name, area, category or dietary information. Check quantities, allergens, storage instructions and pickup times. |
| Administrator | Review submissions, approve suitable offers and record reasons for flagging, restricting or removing a listing. |

## How a listing becomes visible

A bakery offers six loaves for collection between **4 pm and 6 pm**. The donor marks the bread available, but the listing stays out of search until an administrator approves it.

Once approved, the offer can appear before 4 pm so people can plan ahead. If all six loaves are collected by 5 pm, the donor can switch off availability immediately. Otherwise, the listing drops out of search at 6 pm.

Three rules govern every search result.

- **Approval** confirms that an administrator reviewed the current listing details.
- **Availability** lets the donor pause or resume an offer without repeating the review.
- **Expiry** hides an offer once its collection window ends, even if the donor forgets to update it.

Changing the food details, quantity or pickup location sends an approved listing back for review. This prevents a previous approval from carrying over to information the administrator has never seen.

## How the application works

The interface uses HTML, CSS and JavaScript with Vite. Supabase Auth manages sign-in, and PostgreSQL stores account profiles and donations. Leaflet displays pickup pins on OpenStreetMap. Offers without coordinates remain searchable by their written address.

### Donation management

| Operation | What happens |
| --- | --- |
| Create | The donor submits a validated form. PostgreSQL assigns the new listing to the signed-in donor and sets its review status to pending. |
| Read | The dashboard loads the donor’s listings and calculates totals. The edit form retrieves the selected record and fills in its current values. |
| Update | The donor saves revised details or changes availability. A version check stops an administrator from approving an older copy of the listing. |
| Delete | The donor reviews the selected listing and confirms permanent deletion. Cancelling leaves the record unchanged. |

### Access and validation

PostgreSQL enforces ownership through row-level security. Knowing another donor’s listing ID does not grant permission to edit it. Users can register as donors or beneficiaries, while an administrator role requires a separate assignment by the project operator.

The form gives immediate feedback on invalid entries. The database also rejects quantities below one, collection windows that end before or at their start, and best-before times earlier than the pickup deadline.

## Testing

The production build passed. Automated Chromium tests covered registration, login, listing management, search, map markers and moderation using simulated API responses. Separate tests in isolated PostgreSQL verified ownership, role restrictions and listing visibility.

**Pending live checks** include email confirmation, saved changes across accounts, the full approval workflow and compatibility across Chrome, Edge and Firefox.

## Run locally

Use Node.js 24 and a configured Supabase project. From the repository folder, run these commands in PowerShell.

```powershell
npm.cmd ci
if (!(Test-Path .env.local)) { Copy-Item .env.example .env.local }
```

Fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in `.env.local`. Use only the project’s publishable key in the frontend. For a new database, run `supabase/schema.sql` followed by `supabase/community.sql` once in the Supabase SQL Editor.

```powershell
npm.cmd run dev
```

Open the local address printed by Vite.

## Project resources

[Figma prototype](https://www.figma.com/design/eYCvJwxAJwWH7NYWuYXXHX) · [User guide](docs/guide.md) · [Developer guide](docs/development.md) · [Test record](docs/testing.md)
