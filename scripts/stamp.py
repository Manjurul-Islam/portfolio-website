#!/usr/bin/env python3
"""Stamp CSS/JS references with content hashes so browsers always load the latest
version after a deploy. Run before `npx vercel deploy --prod`."""
import hashlib, re, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
h = lambda p: hashlib.md5((root / p).read_bytes()).hexdigest()[:8]
assets = {"styles.css": "styles.css", "app.js": "app.js", "work/case.css": "case.css", "work/case.js": "case.js"}
pages = [root / "index.html", *sorted((root / "work").glob("*.html"))]
for page in pages:
    html = page.read_text()
    for path, name in assets.items():
        html = re.sub(rf'(/?{re.escape(path) if "/" in path else re.escape(name)})(\?v=[0-9A-Za-z]+)?"', lambda m: f'{m.group(1)}?v={h(path)}"', html)
    page.write_text(html)
    print("stamped", page.name, sorted(set(re.findall(r'[\w.]+\.(?:css|js)\?v=\w+', html))))
