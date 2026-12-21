# Verification record

| Environment | Result | Coverage |
| --- | --- | --- |
| Vite production build | Passed | HTML, JS and CSS bundle |
| Chromium with simulated Supabase responses | Passed | Registration submission, rejected and accepted login, empty state, zero quantity and reversed window, create, refresh, edit prefill, save, status, cancel and confirm deletion, logout, search, filter reset, marker popup, details and administrator flagging |
| Chromium width checks | Passed | No horizontal overflow on create and dashboard at 360px and dashboard at 1280px |
| Isolated PostgreSQL via PGlite | Passed | Schema, owner CRUD, anonymous denial, second donor isolation, blocked ownership transfer, blocked self-promotion, approval visibility and re-review after edits, zero quantity and reversed window |
| Shared database | Verified configuration | Row-level security enabled on donations and profiles |

The browser fixture retains data in memory between reloads. This does not verify live Auth or remote persistence.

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

## Pending live acceptance checks

Use two separate demo accounts and invented pickup details. As A, create two listings, reload and edit one. Verify the saved values after login and compare counts before and after changing status. As B in a private window, confirm A's records are absent and A's edit link shows no details. Return to A, cancel deletion and verify the listing remains. Delete only your test records. Repeat in Chrome, Edge and Firefox, including keyboard navigation, missing required fields and invalid preparation or best-before times. Record actual results before marking Jira tests complete.

Also check confirmation links, profile updates, real map tiles, two independent donor accounts, administrator approval, beneficiary visibility and withdrawal on the shared project. Search latency and monthly uptime remain unmeasured.
