# KakobuySheetGo

Cloudflare Worker for kakobuysheetgo.com. The site serves a storefront, /yc.php management interface, uploaded product photos and a dynamic /sitemap.xml.

## Build

Use Node 24 and Python 3. Run `npm test` to build and test the Worker with a disposable SQLite database. Run `python3 build.py` to generate dist/server/index.js from src, assets and migrations. No production data or administrator credentials are included.

## Deployment

Deploy with Wrangler 4 using wrangler.jsonc and the dedicated Cloudflare D1 binding DB. The first request creates tables and categories with no product imports. For a new installation set ACTIVATION_SHA256 to the SHA-256 hexadecimal digest of a private random setup code of at least 192 bits. Only the digest is used for validation. Never commit the setup code. The administrator sets their own password once at /yc.php. Setup is disabled once the owner password exists.

The canonical host uses HTTPS without www. Both hosts must be attached to the same Worker. This repository does not automatically publish pushes.
