# Manjurul Islam — Portfolio

Personal portfolio of Manjurul Islam, Product Designer for websites, apps & SaaS.

**Live:** https://manjurul-portfolio.vercel.app

## Stack
Plain HTML, CSS and vanilla JavaScript — no build step.

- `index.html` — markup
- `styles.css` — styles (light/dark themes)
- `app.js` — interactions: multilingual "Hello" loader, hero letter scatter, scroll flip portrait, filters, contact form
- `assets/` — images, fonts, CV, favicons

## Run locally
```bash
python3 -m http.server 8866
```
Then open http://127.0.0.1:8866

## Deploy
```bash
python3 scripts/stamp.py && npx vercel deploy --prod
```
