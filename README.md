# Scholarship list

Scholarships and contests open to high school juniors, read by the Dibs iPhone app from `listings.json`.

Each entry links to the sponsor page it came from. Check dates and rules there before applying. `narrow`, `small` and `effort` are estimates of how few people apply, not facts from the sponsor.

`states` lists the only states whose students can enter. Leave it out when every state can.

Run `python3 check.py` before publishing a change.

## Web app

The other files are the web version of Dibs, which reads the same `listings.json`. On an iPhone, open it in Safari and add it to the Home Screen. What people type stays in their own browser.

`logic.js` holds the scores and filters. Add any new file to the list in `sw.js` so it works offline.
