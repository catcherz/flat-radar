# Flat Radar

[Open Flat Radar](https://catcherz.github.io/flat-radar/) on a phone or desktop. The public site contains a sample collected on 12 December 2026. Check availability and terms with the original portal.

## Search and review

Use Add link to save a direct Idealista or Fotocasa rental. Unknown fields can be completed later in Details → Edit listing. Import accepts formatted city search results copied with links, prices and bedrooms. The search covers Oviedo and Gijón, two or more bedrooms and rent up to €1,000 per month.

MIR, student and temporary rentals are flagged as Not suitable. Open To validate, check the listing, then confirm or reverse the result. Manual decisions and parking and furnishing selections persist on reimport. Screening is heuristic. Unknown details need verification.

Messaged and Called are independent tracking buttons. Details stores dated comments, phone numbers and photos. Copy portal photos tries to save images to the local database. Access depends on the portal. Paste an image or upload JPEG, PNG or WebP if direct access fails. Remote previews contact the original image host.

## Personal data

IndexedDB stores changes locally. Export backup to transfer private JSON to another device, then use Import backup. Matching URLs are replaced after confirmation. Keep backups private. Clearing browser data can remove all local records. The extension, local HTML file and hosted version have separate storage. No automatic synchronisation or background searches.

## Optional Chrome extension

Download and extract the repository. Open chrome://extensions in developer mode and load the unpacked folder containing manifest.json. The extension observes supported city searches and allows direct requests to the portals and image hosts for link and photo imports. Click its icon to open the extension dashboard. Reload after updates.

## Tests

Run `node test.cjs` from the repository directory to test filtering, validation, link handling, photo metadata, comments, backups and manual overrides with a simulated database.
