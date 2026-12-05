#!/usr/bin/env python3
"""Stamp styles.css / app.js references in index.html with a content hash so browsers
always load the latest version after a deploy. Run before `npx vercel deploy --prod`."""
import hashlib, re, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
html = (root / "index.html").read_text()
for f in ("styles.css", "app.js"):
    h = hashlib.md5((root / f).read_bytes()).hexdigest()[:8]
    html = re.sub(rf'{re.escape(f)}(\?v=[0-9a-f]+)?"', f'{f}?v={h}"', html)
(root / "index.html").write_text(html)
print("stamped", re.findall(r'(?:styles\.css|app\.js)\?v=[0-9a-f]+', html))
