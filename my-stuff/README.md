# My Stuff 我的物品檔案

An installable home inventory app that works offline. Plain HTML, CSS and JavaScript: no build step, no server, no account.

## Run it locally

    cd my-stuff
    python3 -m http.server 8000

Open http://localhost:8000. Opening `index.html` as a file does not work fully; installing and offline use need `localhost` or HTTPS.

## Put it on a phone

1. Host the folder over HTTPS. With GitHub Pages: repository **Settings → Pages → Deploy from a branch**, pick the branch and `/ (root)`. The app is then at `https://<user>.github.io/exercises/my-stuff/`.
2. iPhone: open it in Safari, then **Share → Add to Home Screen**. Android or desktop Chrome: press **安裝 App** at the bottom of the page.

## Your data

Items and photos are stored only in the browser on that device. They do not sync between devices, and clearing the site's data deletes them.

- **備份** saves everything, photos included, to one JSON file.
- **匯入** reads that backup, or a CSV made with **匯出 CSV**. A backup replaces items it already contains and keeps the rest. CSV rows identical to an existing item are skipped.

To move from the original Claude artifact: press 匯出 CSV there and 匯入 here. CSV does not contain photos.

## Files

| File | Purpose |
| --- | --- |
| `index.html`, `app.css`, `app.js` | The interface |
| `store.js` | On-device storage (IndexedDB) |
| `sw.js`, `manifest.webmanifest`, `icons/` | Offline use and installing |
