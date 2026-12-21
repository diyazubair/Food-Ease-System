# Food-Ease

Food-Ease helps people share surplus food locally. Donors describe what they have and when it can be collected. Beneficiaries can check dietary details, compare pickup windows and find collection points on a map.

[Explore the Figma prototype](https://www.figma.com/design/eYCvJwxAJwWH7NYWuYXXHX) · [User guide](docs/guide.md) · [Test results](docs/testing.md) · [Jira board](https://nissabhaider.atlassian.net/jira/software/projects/KAN/list)

## How a donation reaches the directory

| Role | What you can do |
| --- | --- |
| Donor | Create a listing with a quantity, pickup window and optional map pin. Edit your listing, change availability or delete it. |
| Administrator | Check listing details, approve a donation or record a reason for flagging, restricting or removing it. |
| Beneficiary | Search by food name, area, category or dietary information. Open a listing to see storage instructions and pickup details. |

**Availability and approval are separate.** A bakery can mark six loaves available for pickup from 4 to 6 pm. The listing appears in search once an administrator approves it. If the bakery marks the loaves unavailable at 5 pm, the listing drops out of search. Otherwise, it disappears at 6 pm.

Changing the quantity, location or other approved details sends the listing back for review. Toggling availability alone preserves approval.

Food-Ease is a directory. It does not reserve food, arrange delivery or independently verify food safety. Only donations with coordinates appear as map pins.

## Run locally

Use Git, Node.js 24 and a Supabase project. The commands below use Windows PowerShell.

### 1. Get the code

For a new checkout, run the following commands. If you already have the project, open its folder and run just `npm.cmd ci`.

```powershell
git clone https://github.com/diyazubair/Food-Ease-System.git
Set-Location Food-Ease-System
npm.cmd ci
```

### 2. Connect Supabase

The shared Food-Ease database is already configured. For a **new, empty project**, run [schema.sql](supabase/schema.sql) followed by [community.sql](supabase/community.sql) once in the Supabase SQL Editor.

Create the local settings file if it is missing.

```powershell
if (!(Test-Path .env.local)) { Copy-Item .env.example .env.local }
```

In `.env.local`, set `VITE_SUPABASE_URL` to the project URL and `VITE_SUPABASE_PUBLISHABLE_KEY` to the `sb_publishable_` key shown in Supabase. See [the template](.env.example) for the format. Vite exposes these values in the browser. Keep database passwords and privileged keys out of the frontend and Git.

### 3. Start the app

```powershell
npm.cmd run dev
```

Open the **Local** URL printed by Vite. Choose **Join Food-Ease**, register as a donor or beneficiary and confirm your email if prompted. Restart Vite after changing the environment file.

<details>
<summary>Set up an administrator for a new project</summary>

Use a dedicated account. Register and sign in once to create its profile. The project owner can then match the user ID under **Authentication → Users** to the exact `id` in **Table Editor → profiles**. Set only that row’s `role` to `admin`, then sign out and back in. Administrator access is unavailable through self-registration.

</details>

## How it works

- **HTML, CSS and JavaScript** provide the interface. Vite serves the app locally and builds it for production.
- **Supabase Auth** handles sign-in. PostgreSQL stores profiles and donations. Row-level security checks ownership, account role and listing visibility.
- **Leaflet** displays donor-selected pickup pins on OpenStreetMap tiles. Location searches match the typed pickup area.

## Testing

The production build, Chromium workflow tests with simulated API responses and isolated PostgreSQL policy tests passed. Live sign-in, persistence across accounts and cross-browser checks remain open. See the [test record](docs/testing.md) for coverage and reproduction steps.

To preview a production build locally, run `npm.cmd run build` followed by `npm.cmd run preview`.

## Team

**Diya Zubair** and **Nissa Haider**

University of Management and Technology · SE282 Software Requirement Engineering
