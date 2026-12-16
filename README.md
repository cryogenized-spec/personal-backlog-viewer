# ORDOS · Personal Kanban

A lightweight, read-only Obsidian Canvas viewer. Static HTML, CSS and JavaScript only; no dependencies, analytics, external assets, or backend. It never bundles task data or credentials.

## Usage

- Open the hosted viewer, select **Connect to GitHub**, then paste a fine-grained GitHub token. The Personal repository and Canvas file are prefilled; the **Repository and file** section permits changing the source. Read-only Contents access is sufficient for this viewer. You can also import a downloaded .canvas file from **Source**.
- The token is kept only in the open page's memory; the browser sends it directly to api.github.com. No token is stored in local storage or the service-worker cache.
- The imported or retrieved Canvas is cached in browser localStorage for offline viewing. Clear the cached board via Source if using a shared device.
- Install via the browser's Install/Add to Home screen menu after loading the app online. Offline mode displays the last loaded board, not live repository updates.
- This viewer does not alter the Canvas. Edit the original board through your authorized agent or through Obsidian/GitHub, then refresh.
- Native Canvas groups are used as Kanban lanes. Text nodes inside groups are cards; hint-prefixed nodes are displayed as lane hints.

For local testing, serve the directory using an HTTP server on localhost.


## Typography

ORDOS Display is a renamed uppercase ASCII (A–Z) WOFF subset of Uncial Antiqua by Astigmatic, licensed under the SIL Open Font License 1.1; see fonts/OFL-UncialAntiqua.txt. The full font is not bundled.
