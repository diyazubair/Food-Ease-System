# Verification record

| Environment | Result | Coverage |
| --- | --- | --- |
| Vite production build | Passed | HTML, JS and CSS bundle |
| Chromium with simulated Supabase responses | Passed | Registration submission, rejected and accepted login, empty state, zero quantity and reversed window, create, refresh, edit prefill, save, status, cancel and confirm deletion, logout, search, filter reset, marker popup, details and administrator flagging |
| Chromium width checks | Passed | No horizontal overflow on create and dashboard at 360px and dashboard at 1280px |
| Isolated PostgreSQL via PGlite | Passed | Schema, owner CRUD, anonymous denial, second donor isolation, blocked ownership transfer, blocked self-promotion, approval visibility and re-review after edits, zero quantity and reversed window |
| Shared database | Verified configuration | Row-level security enabled on donations and profiles |

The browser fixture retains data in memory between reloads. This does not verify live Auth or remote persistence.

## Understanding the test environments

Browser tests focus on the application's visible workflows and interactions. They use simulated Supabase responses rather than a live shared database. Database tests run separately against an isolated PostgreSQL-compatible environment to check data constraints and access permissions. Passing these automated checks does not replace live acceptance testing.

## Reproduce isolated checks

In a separate test checkout, install test dependencies without modifying the lockfile. Use only the dummy values below for this build.

```powershell
npm.cmd install --no-save --package-lock=false playwright @electric-sql/pglite
npx.cmd playwright install chromium
node tests/database.cjs
$env:VITE_SUPABASE_URL='https://test.supabase.co'
$env:VITE_SUPABASE_PUBLISHABLE_KEY='sb_publishable_test'
npm.cmd run build
npm.cmd run preview -- --port 4173 --strictPort
```

In a second terminal in that checkout run node tests/browser.cjs. Close the test terminals and rebuild with the real publishable configuration before deployment.

## Additional manual checks

The following checks can also be performed during manual testing:

- Verify that required form fields cannot be submitted empty.
- Check that invalid quantities are rejected.
- Verify that the user receives appropriate feedback after an action.
- Check that navigation works after logging in and logging out.
- Confirm that the layout remains usable on smaller screens.

Record the actual outcome of each check before reporting it as passed.

## Pending live acceptance checks

Use two separate demo accounts and invented pickup details. As A, create two listings, reload and edit one. Verify the saved values after login and compare counts before and after changing status. As B in a private window, confirm A's records are absent and A's edit link shows no details. Return to A, cancel deletion and verify the listing remains. Delete only your test records. Repeat in Chrome, Edge and Firefox, including keyboard navigation, missing required fields and invalid preparation or best-before times. Record actual results before marking Jira tests complete.

Also check confirmation links, profile updates, real map tiles, two independent donor accounts, administrator approval, beneficiary visibility and withdrawal on the shared project. Search latency and monthly uptime remain unmeasured.

## Exclusive pickup checks

- Isolated PostgreSQL 17.12 with simulated Auth identities passed a two-session race. Session A held an uncommitted claim. Session B tried the same version and waited on the row. After A committed, B updated zero rows. Deleting the claimant account released the test reservation.
- PGlite checks in database.cjs cover role restrictions, hidden reservations, cancellation, moderation, protected donor edits and collection.
- Chromium with mocked Supabase passed claim, reload, My claims, pickup code at 360px and release. The map tests select only interactive Leaflet markers.
- Live acceptance still needs two beneficiary accounts. Open the same test donation on both devices before claiming. Confirm only one gets a code, refresh both accounts, verify it disappears from the other account’s list and map, then release, reclaim and compare codes on the donor dashboard. Confirm collection and verify the donation stays closed.
