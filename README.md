# Flat Radar

[Open Flat Radar](https://catcherz.github.io/flat-radar/) on a phone or desktop. The public site contains a sample collected on 12 December 2026. Check availability and terms with the original portal.

## Search and review

Use Add link to save a direct Idealista or Fotocasa rental. Unknown fields can be completed later in Details → Edit listing. Import accepts formatted city search results copied with links, prices and bedrooms. The search covers Oviedo and Gijón, two or more bedrooms and rent up to €1,000 per month.

MIR, student and temporary rentals are flagged as Not suitable. Open To validate, check the listing, then confirm or reverse the result. Manual decisions and parking and furnishing selections persist on reimport. Screening is heuristic. Unknown details need verification.

Messaged and Called are independent tracking buttons. Details stores dated comments, phone numbers and photos. Copy portal photos tries to save images to the local database. Access depends on the portal. Paste an image or upload JPEG, PNG or WebP if direct access fails. Remote previews contact the original image host.

## Personal data and sync

Sign in with your existing Job Radar email and password on each device. Use the same account everywhere. Each provisioned account has a separate private collection. The session is scoped to the current tab. Sign out on shared devices.

Before signing in, use Export backup if you want to keep a private JSON copy. After signing in on the device with your changes, choose Import local data once. Review the confirmation before replacing matching cloud records. A backup can also be imported directly into the current workspace. Files contain personal information.

Changes save to Supabase while signed in. Sync now refreshes from the server. Automatic checks run every 30 seconds with the page visible and dialogs closed. When two devices save concurrently, a stale write is refused. Reapply the last edit after reviewing the updated collection. A failed save does not queue changes offline. The local browser database stays separate. Extension search results are stored locally and can be imported from the extension dashboard.

The site uses a publishable key. Database access is restricted by authenticated owner policies on flat_radar and flat_photos. Keep privileged keys out of this project. A private photo is stored separately from rental metadata. Removing its last reference deletes the saved copy. Portal previews still link to their original source.

## Optional Chrome extension

Download and extract the repository. Open chrome://extensions in developer mode and load the unpacked folder containing manifest.json. The extension observes supported city searches and allows direct requests to the portals and image hosts for link and photo imports. Click its icon to open the extension dashboard. Reload after updates.

## Tests

Run `node test.cjs` and `node sync.test.cjs` to test filtering, validation, link handling, comments, backups, manual overrides and synchronisation with simulated clients.
