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

Food-Ease helps people find surplus food while there is still time to collect it. A donation can be suitable in quantity and location but impossible to pick up before it expires. The directory puts **food details, pickup location and collection time** together so people can make that decision before travelling.

Donors manage offers, administrators review listings, and beneficiaries search for food. Individuals, volunteers and organizations use the same beneficiary workspace. The platform covers discovery and pickup planning. Physical collection, transport and distribution remain outside its scope.

## From requirements to working features

The four groups below follow the Software Requirements Specification (SRS). The reference codes connect each group to its original user stories.

| Requirement group | Application workspace | Implemented behavior |
| :--- | :--- | :--- |
| **Account management**<br>AM-01–AM-05 | Join Food-Ease · Log in · My account | Donors and beneficiaries register, sign in, update contact details and sign out. The account role determines which workspace opens. |
| **Donation management**<br>FL-01–FL-05 | My listings · Create · Edit | Donors manage their own offers, track quantities and availability, edit saved details, and confirm or cancel deletion. |
| **Search and browsing**<br>SB-01–SB-05 | Find food near you · List · Map | Beneficiaries filter approved offers, compare pickup windows and open individual listings from results or map markers. |
| **Administration and moderation**<br>FS-01–FS-05 | Food safety and compliance · Flagged listings | Administrators review details, approve offers, record reasons for intervention and monitor the current status of flagged listings. |

## What makes a donation discoverable?

A listing appears in search only when **an administrator has approved it**, **the donor has marked it available** and **the collection deadline has not passed**. Each condition answers a different question about the offer.

```mermaid
flowchart TD
    A[Donor submits an offer] --> B[Pending review]
    B --> C{Administrator decision}
    C -->|Approve| D[Approved]
    C -->|Flag or restrict| E[Hidden until reviewed again]
    C -->|Remove| F[Excluded permanently]
    E -->|Reconsider| C
    D -->|Donor revises details| B
    D --> G{Available and before deadline?}
    G -->|Yes| H[Visible to beneficiaries]
    G -->|No| I[Hidden from search]
```

**Availability and approval.** A donor can pause an offer without losing approval. Changing the quantity, pickup location or other listing details returns an approved offer to review. This prevents an earlier decision from carrying over to information the administrator never saw.

**Collection timing.** An eligible offer appears before pickup starts so beneficiaries can plan ahead. Once the collection window ends, the offer leaves search automatically. Donors can still see it in their own dashboard.

**Moderation and deletion.** A flagged or restricted listing can be reconsidered. Administrative removal permanently excludes it from discovery while preserving the record for review. A donor’s confirmed deletion removes the record itself.

## Finding a suitable pickup

Search combines food name, location, category and dietary information. All active filters must match. A beneficiary looking for vegetarian meals in a particular area can narrow the list first, then compare quantities and collection windows.

| Information | How it helps |
| :--- | :--- |
| **Quantity and unit** | Distinguishes individual portions from boxes, loaves or weight-based offers. |
| **Dietary and storage details** | Shows the donor’s notes about ingredients, allergens and handling. Administrative review cannot independently verify food safety. |
| **Collection window** | Displays pickup times in the viewer’s local time zone, alongside preparation and best-before details when supplied. |
| **Pickup location** | A written address supports area searches. An optional donor-selected pin identifies the meeting point on the map. Offers without pins remain in list results. |

## How the system protects listing data

The interface uses HTML, CSS and JavaScript built with Vite. Supabase Auth identifies the signed-in account, PostgreSQL enforces data access, and Leaflet displays pickup locations on OpenStreetMap tiles.

### Ownership and permissions

The `profiles` table stores account roles and contact details. Users can update their own contact information. Only a project operator can assign administrator access.

The `donations` table stores each offer, its owner, collection details and latest review decision. Row-level security checks which records an account may read or change. A donor cannot edit another donor’s listing by opening its URL. An administrator can change the review decision without changing the donor’s description or quantity.

### Validation and concurrent edits

The form gives immediate feedback, and database constraints enforce the same core rules when a record is saved. Quantities must be positive integers. Collection must end after it starts. When supplied, preparation time must be at or before pickup starts, and the best-before time must cover the entire collection window.

Each update increments the listing’s version number. If a donor changes a listing while an administrator is reviewing it, the saved version no longer matches the one on screen. The administrator must reload the updated details before a decision can take effect.

## Project documentation

| Resource | What it covers |
| :--- | :--- |
| [Interactive prototype](https://www.figma.com/design/eYCvJwxAJwWH7NYWuYXXHX) | Original desktop and mobile designs, screen transitions and interaction states. |
| [User guide](docs/guide.md) | Everyday tasks for donors, beneficiaries and administrators. |
| [Developer guide](docs/development.md) | Architecture diagram, source files, database setup and local development. |
| [Test record](docs/testing.md) | Browser and database checks, test conditions and remaining live verification. |
