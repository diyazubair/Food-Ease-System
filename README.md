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

Food-Ease connects people offering surplus food with people who can collect it nearby. Each donation brings together **what’s available, where to collect it and when the offer ends**. Beneficiaries can compare offers before travelling, while donors keep quantities and availability up to date.

## Three views of the same donation

| Workspace | What it shows | What users can do |
| :--- | :--- | :--- |
| **My listings** | A donor’s offers, availability totals, pickup windows and review decisions | Submit a donation, revise details, pause or resume availability, and confirm deletion |
| **Find food near you** | Approved offers in a searchable directory and on a pickup map | Combine filters for food, area, category and dietary information, then inspect collection details |
| **Food safety and compliance** | Pending, approved and flagged counts alongside individual listings | Review preparation and storage information, approve a listing or record a reason for intervention |

### What a listing tells you

Each quantity includes a unit, such as portions, boxes or kilograms. Donors can describe allergens, dietary information and storage requirements. Preparation and best-before times provide context for the collection window. The interface displays times in the viewer’s local time zone.

Donors can add a map pin when a written address alone would make a meeting point difficult to find. Offers without coordinates remain searchable by area. Food-Ease supports discovery and pickup planning. It does not reserve portions or arrange delivery.

## The donation lifecycle

Food-Ease treats **approval**, **availability** and **time** as separate conditions. A donor can have food ready to share while its listing is still under review. An approved listing can also be temporarily unavailable.

```mermaid
flowchart TD
    A[Donor submits listing] --> B[Pending review]
    B --> C{Administrator decision}
    C -->|Approve| D[Approved]
    C -->|Flag or restrict| E[Hidden from discovery]
    C -->|Remove| F[Removed permanently from discovery]
    E -->|Review again| C
    D -->|Details change| B
    D --> G{Available and before pickup deadline?}
    G -->|Yes| H[Visible in search]
    G -->|No| I[Hidden from search]
```

**Pickup timing.** An approved, available offer appears in search even before collection starts, giving beneficiaries time to plan. It leaves search automatically when the window ends.

**Temporary pauses.** Donors can pause and resume availability without a new review. An expired offer needs a new collection window before it can reappear.

**Concurrent edits.** Each update increments the listing’s version number. An administrator’s decision applies only if the version they reviewed still matches the saved record. This prevents approval of details the administrator never saw.

## System design

The application uses a JavaScript frontend built with Vite. Supabase Auth identifies the signed-in user, and PostgreSQL applies access rules to each database request. Leaflet renders donor-selected pickup points over OpenStreetMap tiles.

| Data | Responsibility | Rules enforced by PostgreSQL |
| :--- | :--- | :--- |
| `profiles` | Account role and contact information | Users can edit their own contact details. Self-registration is limited to donor and beneficiary roles. |
| `donations` | Food details, quantity, pickup window, coordinates, availability and review state | Donors manage their own records. Beneficiaries can read eligible offers. Administrators can change review decisions without rewriting donor-supplied details. |

### Data integrity

- **Valid collection windows.** Quantities must be positive integers. Collection must end after it starts. When supplied, preparation time cannot follow pickup start, and the best-before time must cover the entire window.
- **Account isolation.** Row-level security checks ownership in the database. Opening another donor’s edit URL does not grant access to their record.
- **Removal and deletion.** An administrator can permanently exclude an offer from discovery while preserving the record for review. A donor’s confirmed deletion removes the record itself.

---

<p align="center">
  <a href="https://www.figma.com/design/eYCvJwxAJwWH7NYWuYXXHX">Figma prototype</a> &nbsp;·&nbsp;
  <a href="docs/guide.md">User guide</a> &nbsp;·&nbsp;
  <a href="docs/development.md">Developer guide</a> &nbsp;·&nbsp;
  <a href="docs/testing.md">Test record</a>
</p>
