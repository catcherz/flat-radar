# Flat Radar

[Open Flat Radar](https://catcherz.github.io/flat-radar/) on a phone or desktop. The public site contains a sample collected on 12 December 2026. Check availability and terms with the original portal.

## Search and review

Use Add link to save a direct Idealista or Fotocasa rental. Unknown fields can be completed later in Details → Edit listing. Import accepts formatted city search results copied with links, prices and bedrooms. Active includes Oviedo and Gijón rentals with two or more bedrooms up to €1,000 per month, plus manually approved exceptions. Budget review holds rentals with two or more bedrooms above €1,000 through €1,100 pending a decision. New one-bedroom listings are excluded. Existing one-bedroom records are retained in Previous 1-bed. Use Oviedo map or Gijón map to draw your own search area. Restricted rentals still go to Not suitable and To validate. Matched URLs keep their decisions and previous rent on reimport.

Sign in to open Search Idealista with the saved map area. Copy the formatted English or Spanish results into Import. The updated Chrome extension also recognises Idealista area searches. Use Import local data in the extension dashboard to share newly collected listings. Fotocasa · Most recent opens the English Asturias search sorted by publication date. Only Oviedo and Gijón are retained. The same Fotocasa property ID in English and Spanish maps to one rental.

In the signed-in extension dashboard, enable Share new listings from open searches automatically to share newly detected listings as you browse. Keep the extension dashboard open. This does not refresh portal pages or monitor closed searches.

MIR, student and temporary rentals are flagged as Not suitable. Open To validate, check the listing, then confirm or reverse the result. Manual decisions and parking and furnishing selections persist on reimport. Screening is heuristic. Unknown details need verification.

## Calls and viewings

Need to call puts a rental in the shared call list. Messaged is independent. Use Log call for each attempt. No answer and Call back keep the rental in the call list, with an optional callback date. Spoke clears the task. They declined is separate from rejecting a rental yourself. Use Reopen to reconsider.

Viewing booked records a call and a viewing. The calendar button can schedule a viewing without a call, reschedule it, mark it complete or cancel it. Times use mainland Spain local time. No reminders are sent. Details shows the contact history and the suitability control. Previously marked calls count as one earlier call with no invented timestamp.
 Details stores dated comments, phone numbers and photos. Copy portal photos tries to save images to the local database. Access depends on the portal. Paste an image or upload JPEG, PNG or WebP if direct access fails. Remote previews contact the original image host.

## Personal data and sync

Sign in with your existing Job Radar email and password on each device. The two authorised accounts share one collection. Both can read and edit comments, contact details, photos and statuses. The session is scoped to the current tab. Sign out on shared devices.

Before signing in, use Export backup if you want to keep a private JSON copy. After signing in on the device with your changes, choose Import local data once. Local and backup imports merge comments, photos and numbers. Existing shared decisions take priority. A backup can also be imported directly into the current workspace. Files contain personal information.

Changes save to Supabase while signed in. Sync now refreshes from the server. Automatic checks run every 15 seconds while visible, including the rental details screen. When two devices save concurrently, a stale write is refused. Reapply the last edit after reviewing the updated collection. A failed save does not queue changes offline. The local browser database stays separate. Extension search results are stored locally and can be imported from the extension dashboard.

The site uses a publishable key. Database access is restricted by membership policies on flat_radar and flat_photos through flat_members. Keep privileged keys out of this project. A shared photo is stored separately from rental metadata. Removing its last reference deletes the saved copy. Portal previews still link to their original source.

## Optional Chrome extension

Download and extract the repository. Open chrome://extensions in developer mode and load the unpacked folder containing manifest.json. The extension observes supported city searches and allows direct requests to the portals and image hosts for link and photo imports. Click its icon to open the extension dashboard. Reload after updates.

## Tests

Run `node test.cjs` and `node sync.test.cjs` to test filtering, validation, link handling, comments, backups, manual overrides and synchronisation with simulated clients.
