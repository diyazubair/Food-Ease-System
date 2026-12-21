# Food-Ease

A food donation directory for connecting donors with people looking for food nearby. Diya Zubair and Nissa Haider are developing the donor workflow for SE282 Assignment 3.

[Donor guide](docs/guide.md) · [Tests](docs/testing.md) · [Figma](https://www.figma.com/design/eYCvJwxAJwWH7NYWuYXXHX) · [Shared Jira board](https://nissabhaider.atlassian.net/jira/software/projects/KAN/list)

## Current implementation

| Screen | What the donor can do | Database operation |
| --- | --- | --- |
| My listings | View personal listings, counts and pickup windows, toggle availability, confirm deletion | SELECT, UPDATE, DELETE |
| Create a food listing | Enter quantity, unit, dietary information, pickup, dates and storage instructions | INSERT |
| Edit food listing | Retrieve the selected record and save validated changes | SELECT, UPDATE |

The Vite app uses HTML, CSS and browser JavaScript. Supabase Auth signs in existing donors. PostgreSQL assigns the signed-in user as the donor. Row-level security checks ownership for all four operations. The dashboard counts the saved availability flags. Expired windows do not automatically change that flag.

All signed-in accounts currently have the same donor capabilities for their own data. Account registration, editable profiles, beneficiary search, maps and administrator review are planned. Before adding discovery, define which fields beneficiaries may see and exclude unavailable, expired and restricted donations. Keep moderator permissions separate from donor edits.

## Run in PowerShell

For a new contributor with Git and Node.js 24 installed, start with these commands. Existing contributors can update a clean main branch with git pull --ff-only origin main.

```powershell
git clone https://github.com/diyazubair/Food-Ease-System.git
Set-Location Food-Ease-System
npm.cmd ci
```

1. The shared project already has the [schema](supabase/schema.sql). Only run that SQL once in the SQL Editor of a **new, empty** Supabase project.
2. Use an existing confirmed test donor or create one in Supabase under Authentication → Users. Use separate accounts for ownership tests.
3. Copy .env.example to .env.local if missing. Fill in the project URL and publishable key from Supabase. Vite includes VITE_ variables in browser assets. Keep privileged keys and passwords out of this file and Git.
4. Run the development server and open the Local URL it prints.

```powershell
npm.cmd run dev
```

Restart after environment changes. For a production check, run npm.cmd run build and then npm.cmd run preview. The dist folder contains the built app. A Git push alone does not deploy it.

## Viva walkthrough

Create a test donation, refresh, edit its quantity, change its status and compare the counters. Cancel deletion once, then confirm it. Explain how the same database row is read and changed by ID, why a second donor cannot access it, and how database constraints complement the form checks.
