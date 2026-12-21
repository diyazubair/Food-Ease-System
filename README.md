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

## Project overview

Food-Ease is a web application that connects households, restaurants, caterers and event organizers with people and organizations looking for surplus food in their area.

A donation announcement can go out of date quickly. The quantity may change, the pickup point may move, or the food may already have been collected. When updates are scattered across messages, someone can travel to a collection point with information that was accurate hours earlier.

Food-Ease gives each offer a single listing. The donor maintains its details, an administrator reviews it, and beneficiaries see the offers that are still eligible for collection. The directory answers three practical questions.

| Question | Information available before travelling |
| :--- | :--- |
| **Is the food suitable?** | Food category, quantity and unit, dietary notes, allergens and storage instructions supplied by the donor |
| **Can I collect it in time?** | Collection start and end, with optional preparation and best-before times |
| **Where do I go?** | Written pickup location, an optional map pin and a link to open the location in Google Maps |

Food-Ease covers discovery and pickup planning. It does not reserve portions, assign drivers or manage physical distribution. Administrators review the information provided by donors. They cannot independently verify the condition of the food.

## Functional modules

The Software Requirements Specification (SRS) groups the application into four areas. The identifiers below correspond to the original user stories.

### Account management · AM-01 to AM-05

Donors and beneficiaries register with their name, phone number, email address and location. After sign-in, the application loads the account profile and opens the workspace associated with its role. An account without a complete profile must supply the missing details before continuing.

**My account** displays the signed-in email and allows changes to the name, phone number and location. Individuals, volunteers and NGOs use the beneficiary workspace to search for donations. Administrator access requires a separate assignment by the project operator.

### Donation management · FL-01 to FL-05

The donor workspace connects three screens to the same set of records. A donor can manage an offer throughout its lifetime without publishing a second copy whenever something changes.

| Screen | Donor interaction | Database operation |
| :--- | :--- | :--- |
| **Create a food listing** | Enter food and collection details, choose availability and submit the offer for review. | **Create** · Insert a listing tied to the signed-in donor. |
| **My listings** | Compare total, available and unavailable offers. Inspect the quantity, pickup window and review decision for each one. | **Read** · Retrieve the donor’s records and calculate dashboard totals. |
| **Edit food listing** | Open a prefilled form, correct a detail and save the change. | **Update** · Modify the selected record while preserving its identity and ownership. |
| **My listings → Status** | Pause or resume an offer without reopening the full form. | **Update** · Change availability independently of the review decision. |
| **My listings → Delete** | Check the selected food, quantity and location before confirming. Cancelling keeps the listing intact. | **Delete** · Permanently remove the confirmed record. |

**Why the dashboard count can differ from search results.** The donor’s available count includes offers marked available whose collection deadline is still ahead and which have not been removed. An offer awaiting review can therefore count as available to the donor while remaining hidden from beneficiaries.

### Search and discovery · SB-01 to SB-05

The beneficiary workspace supports two ways to compare eligible donations.

- **List view** shows food names, categories, quantities, dietary information, pickup locations and collection windows. Opening a result reveals storage and preparation details.
- **Map view** places a marker at each supplied coordinate pair. Selecting a marker opens a summary with a link to the corresponding donation. An offer without coordinates stays in the results list.

Food name, location, category and dietary filters work together. A result must match every active filter. Matching ignores letter case and accepts partial text. Location search uses the written pickup area, so results are not ranked by distance.

The search interface reports how many offers match and shows an explicit empty state when none do. Clearing the filters restores the eligible offers in the current view.

### Administration and moderation · FS-01 to FS-05

The moderation dashboard shows counts for pending, flagged and approved listings. They can filter the queue by review status and inspect food details, pickup times, preparation information, dietary notes and storage instructions before deciding whether an offer belongs in the directory.

| Review state | Meaning | Visible to beneficiaries |
| :--- | :--- | :--- |
| Pending | A new offer or a revision awaits review. | No |
| Approved | An administrator has accepted the current details. | Only while available and before the deadline |
| Flagged | A concern needs attention. The donor can see the reason. | No |
| Restricted | An administrator has withheld the offer until a later decision. | No |
| Removed | The record remains available for review but cannot be republished. | No |

Flagging, restriction and removal require a reason. Administrative removal preserves the record until the donor deletes it. The application retains the latest decision and reason. It does not keep a separate review history.

## How the directory decides what to show

Three independent conditions determine whether a beneficiary can retrieve a listing. The review decision belongs to the administrator, the availability switch belongs to the donor, and the collection deadline comes from the saved pickup window.

```mermaid
flowchart TD
    A[Beneficiary requests donations] --> B{Approved?}
    B -->|Yes| C{Marked available?}
    C -->|Yes| D{Pickup deadline still ahead?}
    D -->|Yes| E[Include in search results]
    B -->|No| F[Exclude from results]
    C -->|No| F
    D -->|No| F
    E --> G{Pickup coordinates supplied?}
    G -->|Yes| H[List and map]
    G -->|No| I[List only]
```

An approved offer can appear **before pickup begins** so people have time to plan. When the collection window ends, the offer drops out of discovery without requiring the donor to delete it. It remains on the donor’s dashboard.

### What happens when details change?

**Pausing an offer** preserves its approval. A donor can temporarily hide a listing and resume within the existing collection window.

**Revising an approved offer** returns it to pending review. This matters when an edit changes information a beneficiary may rely on, such as the pickup address, available quantity or allergen notes.

**Editing during a review** requires an additional safeguard. Each saved update increments the listing’s version number. An administrator submits a decision against the version they opened. If the donor has since changed the offer, the versions no longer match. The application asks the administrator to refresh and review the latest details.

## Technical architecture

Food-Ease runs as a browser application built with HTML, CSS, JavaScript and Vite. Supabase provides authentication and PostgreSQL storage. Leaflet displays pickup markers over OpenStreetMap tiles.

| Component | Responsibility |
| :--- | :--- |
| `index.html` and `src/style.css` | Shared navigation, forms, confirmation dialog and responsive layouts |
| `src/main.js` | Session handling, role-based navigation, donor dashboard, form validation and database operations |
| `src/community.js` | Registration, profiles, beneficiary search, map interactions and moderation |
| `supabase/schema.sql` | Donation records, ownership policies and core validation constraints |
| `supabase/community.sql` | Account roles, map coordinates, discovery permissions, moderation rules and version checks |

### Data model and permissions

Supabase Auth maintains sign-in identities. The application uses two public tables.

- **Profiles** associate an authentication ID with a role, name, phone number and location. Users can read their own profile and update contact details. They cannot promote themselves to administrator.
- **Donations** associate each offer with its donor. A single donor can own many listings. Each listing contains its food details, collection window, location, availability, review decision and version.

PostgreSQL enforces row-level security on both tables. A donor who knows another listing’s ID still cannot use it to change that record. A beneficiary can retrieve only eligible offers. Administrators can change moderation decisions without rewriting donor-supplied information.

The application retrieves permitted listings in batches of up to 200 and applies search filters in the browser. Typing a new filter does not require a fresh database request for every keystroke. The initial load still depends on how many records the account can access.

### Validation and recovery

The form provides feedback before submission. Database constraints enforce the core rules again when saving.

| Input | Rule |
| :--- | :--- |
| Food name, category, unit and pickup location | Required text cannot consist only of whitespace. |
| Quantity | Must be a positive whole number. |
| Collection window | The end must be later than the start. |
| Preparation time | If provided, it must be at or before the start of collection. |
| Best-before time | If provided, it must cover the entire pickup window. |
| Map coordinates | Latitude and longitude must be supplied together and fall within valid geographic ranges. |

If a request fails while saving, the application distinguishes an unconfirmed change from a successful save. It prompts the donor to refresh **My listings** before retrying, reducing the chance of submitting a duplicate. Retrieval failures provide a retry option.

On smaller screens, listing rows stack vertically and forms collapse to a single column. The interface displays collection times in the viewer’s local time zone.

## Implementation evidence

The production build passed. Automated Chromium tests used simulated API responses to exercise registration, login, listing management, search, map markers and moderation. Separate PostgreSQL tests exercised donor isolation, blocked role changes, approval visibility and invalid records. The shared database has row-level security enabled on both application tables.

These checks cover specific parts of the system. Live cross-account behavior and compatibility across Chrome, Edge and Firefox require separate checks. The SRS sets targets of three seconds or less for 95% of searches and 99% monthly availability excluding scheduled maintenance. Neither target has been measured. The test record documents the conditions and coverage of each check.

## Project documentation

| Resource | Purpose |
| :--- | :--- |
| [Interactive prototype](https://www.figma.com/design/eYCvJwxAJwWH7NYWuYXXHX) | Compare the original desktop and mobile designs with the implemented workflows. |
| [User guide](docs/guide.md) | Find instructions for donors, beneficiaries and administrators. |
| [Developer guide](docs/development.md) | Review the architecture diagram, local setup, database configuration and project history. |
| [Test record](docs/testing.md) | Inspect the verification results, reproduce the isolated checks and review remaining live tests. |
