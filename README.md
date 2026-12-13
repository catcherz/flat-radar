# Flat Radar

[Open Flat Radar](https://catcherz.github.io/flat-radar/) on a phone or desktop. The public site contains a sample collected on 12 December 2026. Check availability and terms with the original portal.

## Search and review

Active starts with New and then In progress. Use the New filter to see only untouched rentals. Opening a listing, reading details or importing it again does not count as an interaction. Saving, queuing, commenting and editing do. The first recorded action by either member moves a listing out of New. In touch and Need to call can overlap. Upcoming visits appear in Viewings. Closed separates refusals from your own rejections. Auto-rejected listings also appear in To review until validated.


Use Add link to save a direct Idealista or Fotocasa rental. Unknown fields can be completed later in Details → Edit listing. Import accepts formatted city search results copied with links, prices and bedrooms. Active includes rentals from the search area with two or more bedrooms up to €1,000 per month, plus manually approved exceptions. To review → Budget holds rentals with two or more bedrooms above €1,000 through €1,100 pending a decision. New one-bedroom listings are excluded. Existing one-bedroom records are retained in Previous 1-bed. Use Oviedo map or Gijón map to draw your own search area. Restricted rentals still go to Not suitable and To review → Rental terms. Matched URLs keep their decisions and previous rent on reimport.

Sign in to open Search Idealista with the saved map area. Copy the formatted English or Spanish results into Import. The updated Chrome extension also recognises Idealista area searches. Use Import local data in the extension dashboard to share newly collected listings. Fotocasa · Most recent opens the English Asturias search sorted by publication date. Check city holds unrecognised locations. Review the search area before importing a full province. The same Fotocasa property ID in English and Spanish maps to one rental.

In the signed-in extension dashboard, enable Share listings, photos and advertiser profiles automatically to share newly detected listings as you browse. Keep the extension dashboard open. This does not refresh portal pages or monitor closed searches.

MIR, student-only or academic-year rentals and temporary rentals are flagged as Not suitable. Open To review → Rental terms, check the listing, then confirm or reverse the result. Manual decisions and parking and furnishing selections persist on reimport. Screening is heuristic. Unknown details need verification.

## Calls and viewings

Need to call puts a rental in the shared call list. Log message records messages independently of calls. More lets you book a viewing, remove a call task or archive a rental. Use Log call for each attempt. No answer and Call back keep the rental in the call list, with an optional callback date. Spoke clears the task. They declined is separate from rejecting a rental yourself. Use Reopen to reconsider.

Viewing booked under Log call records both. Log message records a viewing, messages, a promised callback or a refusal without a call. Add to iCloud Calendar downloads a 30-minute .ics event. Choose your iCloud calendar on import. Changes in Flat Radar do not sync back to imported events. More → Book viewing and Manage viewing can schedule a viewing without a call, reschedule it, mark it complete or cancel it. Times use mainland Spain local time. No reminders are sent. Details shows the contact history and the suitability control. Previously marked calls count as one earlier call with no invented timestamp.
 Details stores dated comments, phone numbers and photos. Copy portal photos tries to save images to the local database. Access depends on the portal. Paste an image or upload JPEG, PNG or WebP if direct access fails. Remote previews contact the original image host.

## Personal data and sync

Sign in with your existing Job Radar email and password on each device. The two authorised accounts share one collection. Both can read and edit comments, contact details, photos and statuses. Flat Radar keeps your session on this device until you sign out, browser storage is cleared or the server expires the session. Use Sign out on shared devices. The website and extension use separate storage.

Before signing in, use Export backup if you want to keep a private JSON copy. After signing in on the device with your changes, choose Import local data once. Local and backup imports merge comments, photos and numbers. Existing shared decisions take priority. A backup can also be imported directly into the current workspace. Files contain personal information.

Changes save to Supabase while signed in. Sync now refreshes from the server. Automatic checks run every 15 seconds while visible, including the rental details screen. When two devices save concurrently, a stale write is refused. Reapply the last edit after reviewing the updated collection. A failed save does not queue changes offline. The local browser database stays separate. Extension search results are stored locally and can be imported from the extension dashboard.

The site uses a publishable key. Database access is restricted by membership policies on flat_radar and flat_photos through flat_members. Keep privileged keys out of this project. A shared photo is stored separately from rental metadata. Removing the last reference to a manual upload deletes that upload. The independent flat_portal_files archive keeps portal images for both members. The background import checks up to 50 pending links per 15-minute run, retries failures with backoff and only accepts image files up to 10 MiB. The site reads saved copies on demand and checks their SHA-256 digests. Pending or unavailable photos use the original URL. The archive is private to signed-in members and is separate from local JSON exports. A file must still be available at the time of copying.

## Optional Chrome extension

Download and extract the repository. Open chrome://extensions in developer mode and load the unpacked folder containing manifest.json. The extension observes supported city searches and allows direct requests to the portals and image hosts for link and photo imports. Click its icon to open the extension dashboard. Reload after updates.

## Tests

Run `node test.cjs` and `node sync.test.cjs` to test filtering, validation, link handling, comments, backups, manual overrides and synchronisation with simulated clients.

When a saved rental is open on Idealista or Fotocasa, the extension can send available photo links to the open dashboard. It checks the listing ID and ignores unrelated pages. Existing photos and decisions are preserved. In shared mode this requires the automatic sharing checkbox. Reload the portal tabs after updating Chrome extensions. Remote image links can expire.

## Maybe and advertiser review

Maybe stays available until contact starts or a call or viewing is planned. Editing facts, saving a favourite and adding notes leave uncontacted rentals in New. Active → Maybe holds backup options. On opening a workspace the app moves your rejected listings marked with a separate “so-so” comment or rejection note to Maybe, removing only the marker lines. It preserves other notes, history, appointments and owner refusals. The shared migration checks the revision before saving and retries concurrent changes. Archived one-bedroom listings stay archived.

Closed → Fake records manual flags and existing “fake” markers. On sign-in Flat Radar tries to read the public advertiser profile for these listings. GitHub Pages requests may be blocked by portal access rules. Use the signed-in extension with automatic sharing enabled to collect available profiles from opened listings and search results. The extension also checks email imports for a watched portal. You can paste a profile URL in Details. Unknown names, ambiguous profiles and phone numbers never trigger a match.

To review → Flagged advertisers shows matches by portal and profile. Keep this listing exempts just that rental. Stop watching advertiser clears matching alerts without removing manual flags. The flags stay inside the shared collection.

### Rejection reasons and bidet

Choose Reject and select any number of reasons. The note is optional. Reopen keeps the previous decision in the activity history. Selecting Fake also starts advertiser review. Use They declined for an owner's refusal.

Set Bidet to Yes, No or Unknown on a card. In Filters, Bidet shows all three groups by default. Choose Unknown to find rentals that still need checking. Selecting No bidet as a rejection reason leaves the separate amenity field unchanged.


### Dates

Added is the first recorded day in Flat Radar. Older records fall back to the earliest available import or rent history date. Last imported is the latest recorded import. Editing a card preserves these dates. The date filters count calendar days in Madrid including today. Default order keeps the activity groups and appointment queues. Choose Date added · Newest first or Date added · Oldest first for a single chronological list.

Select Listing unavailable under Reject if the original listing can no longer be opened.

### Find and compare rentals

Search by a complete portal link or a numeric listing ID to look across all lists and filters. Adding an existing link opens the saved details. English and Spanish Fotocasa URLs with the same ID match even when their slugs differ.

To review → Relisted shows possible returns without changing the original decision. A later observation in search results after a Listing unavailable rejection, or a later import day on a mail listing, can trigger Possibly back online. Dismiss or check the portal before reopening. A different ID on the same portal can trigger Possible relisting when a photo, town, bedroom count and floor area match an earlier rental. Confirm to keep a link to the earlier record. Photos with new URLs can be missed. Portal publication dates are not inferred.

A description that merely mentions students alongside other potential tenants does not justify an automatic rejection. On sync the app removes unsupported legacy Student rental flags while preserving explicit decisions and independent rental restrictions.

## Review and dates

Closed separates automatic decisions, manual rejections and landlord responses. Check the original wording where available and select Keep active or Confirm rejection. Older decisions without enough history are labelled separately. The comment preview opens the conversation.

Published uses portal metadata matched by listing ID. Created and Email alert identify alternative dates when publication is unknown. First added and last imported remain independent. A private date import link previews the number of matching changes before saving to the signed-in workspace. Keep personal import files outside the public repository.
