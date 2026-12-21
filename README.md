# Food-Ease

A food donation directory for connecting donors with people looking for food nearby. Diya Zubair and Nissa Haider are developing the food donation directory for SE282 Assignment 3.

[Donor guide](docs/guide.md) · [Tests](docs/testing.md) · [Figma](https://www.figma.com/design/eYCvJwxAJwWH7NYWuYXXHX) · [Shared Jira board](https://nissabhaider.atlassian.net/jira/software/projects/KAN/list)

## Current implementation

| Screen | What the donor can do | Database operation |
| --- | --- | --- |
| My listings | View personal listings, counts and pickup windows, toggle availability, confirm deletion | SELECT, UPDATE, DELETE |
| Create a food listing | Enter quantity, unit, dietary information, pickup, dates and storage instructions | INSERT |
| Edit food listing | Retrieve the selected record and save validated changes | SELECT, UPDATE |

| Account | Register as donor or beneficiary, log in, edit contact details and log out | Supabase Auth and profiles |
| Discovery | Search approved donations, filter by category, area and diet, open details and interactive map markers | SELECT under beneficiary policy |
| Moderation | Review, approve, flag, restrict and remove listings, monitor decisions | UPDATE with a version check |

The Vite app uses HTML, CSS, JavaScript and Leaflet with OpenStreetMap tiles. Supabase Auth handles sign-in. PostgreSQL controls access through row-level security. Profile information is private to the account. The first successful sign-in stores registration details in the profile. Existing accounts without details complete a profile before continuing.

New listings start pending. Only approved, available donations with a future collection end appear in discovery. Editing approved details returns a listing to review. Switching availability alone preserves approval. A removed record stays in the donor and moderator views until the donor deletes it. Review decisions store the latest state, not a separate history.

The homepage and dashboard use real database records when signed in. The app does not arrange transport, reserve meals, automatically geocode text addresses or verify food safety. Map pins are optional. Diet and location filters match text. Administrators see donor IDs instead of private contact information.

## Run in PowerShell

For a new contributor with Git and Node.js 24 installed, start with these commands. Existing contributors can update a clean main branch with git pull --ff-only origin main.

```powershell
git clone https://github.com/diyazubair/Food-Ease-System.git
Set-Location Food-Ease-System
npm.cmd ci
```

1. The shared project already has the [schema](supabase/schema.sql). Run [schema.sql](supabase/schema.sql) then [community.sql](supabase/community.sql) once in the SQL Editor of a **new, empty** Supabase project.
2. Register via Join Food-Ease. Follow email confirmation if enabled. Use separate accounts for each role. The project operator should configure the Supabase Auth site URL for the intended host.
3. Copy .env.example to .env.local if missing. Fill in the project URL and publishable key from Supabase. Vite includes VITE_ variables in browser assets. Keep privileged keys and passwords out of this file and Git.
4. Run the development server and open the Local URL it prints.

```powershell
npm.cmd run dev
```

Restart after environment changes. For a production check, run npm.cmd run build and then npm.cmd run preview. The dist folder contains the built app. A Git push alone does not deploy it.

## Shared project shortcut

On Windows, after updating main, run .\start.ps1 from PowerShell. It prompts for the shared project publishable key only if .env.local is missing, installs locked dependencies and starts Vite. The manual steps above also work.

## Administrator setup

Use a dedicated email account and finish registration and sign-in. The project owner must match its exact Authentication user UUID with the id in public.profiles and change only that row's role to admin using the Supabase Table Editor. Sign out and sign back in. Never give a browser a privileged key. Use test data and public meeting points only.

## Viva walkthrough

Create a test donation, refresh, edit its quantity, change its status and compare the counters. Cancel deletion once, then confirm it. Explain how the same database row is read and changed by ID, why a second donor cannot access it, and how database constraints complement the form checks.

Then approve a test listing as moderator. Find the approved listing as a beneficiary, check its map pin and verify that restriction hides it on refresh.
