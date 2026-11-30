# Voice Price Check

Voice-first price and discount verifier for Indian shoppers. **Theme: Everyday access for all.**

A shopper speaks the product and the shelf price or discount they see (10 Indian languages).
The app finds the product, calculates the *real* discount from MRP, compares it with the registered store
price, and speaks the verdict back in the same language.

> "Aashirvaad atta, price 255, 30 percent off" → "Warning. MRP is 280 rupees and the price is 255. The real discount is 8.9 percent, not 30 percent."

## Run it

```bash
git clone <your-repo-url> && cd voice-price-check
docker compose up --build
```

Open http://localhost:3000 (use Chrome or Edge for the microphone; `localhost` counts as a secure context).
No `.env` file or API key is needed. Without a key the Claude panel shows "key not set" and the rule-based
parser is used.

Optional: `cp .env.example .env` and set `ANTHROPIC_API_KEY` to let Claude parse messy speech.

## Verdicts

| Verdict | Meaning |
|---|---|
| ✅ Verified | shelf price equals registered price and the claimed discount is correct |
| ⚠️ Discount mismatch | claimed % differs from (MRP − price) / MRP |
| 🔴 Outdated shelf price | shelf price differs from the registered store price |
| ℹ️ Info | only a product name was spoken: shows MRP, price, aisle, stock |

## Try these phrases

- English: `Aashirvaad atta price 255 rupees 30 percent off`, `Maggi shelf price 48`, `Where is sugar`
- Hindi: `पारले जी का दाम 90 रुपये`, `आटा 255 रुपये 30 प्रतिशत छूट`
- Punjabi: `ਨਮਕ 26 ਰੁਪਏ`
- Bengali: `আটা 255 টাকা 30 শতাংশ ছাড়` · Tamil: `கோதுமை மாவு 255 ரூபாய் 30 சதவீதம் தள்ளுபடி` · Telugu · Marathi · Gujarati · Kannada · Malayalam (tap the examples on the home screen)

## Environment variables

| Name | Required | Purpose |
|---|---|---|
| `ANTHROPIC_API_KEY` | No | enables Claude-based parsing |
| `ANTHROPIC_MODEL` | No | model name (default `claude-haiku-5-5`) |
| `PORT` | No | server port inside the container |

## Structure

```
server.js      Express API: /api/verify, /api/config, /api/health
lib.js         matching, number extraction, verdict logic, spoken messages (en/hi/pa)
data/          products.json (12 sample products, illustrative prices)
public/        single-page voice UI (Web Speech API for speech in and out)
test/          node:test unit tests (run: npm install && npm test)
```

## Known limits (prototype)

- Speech recognition and synthesis use the browser's Web Speech API; quality varies by browser and language, and
  Firefox has no recognition (typing fallback is provided).
- Spoken number words ("one forty") are not parsed; digits are.
- Product data is a static sample. In production this comes from the store's inventory/billing system.
- English, Hindi and Punjabi are the most tested. Bengali, Tamil, Telugu, Marathi, Gujarati, Kannada and Malayalam are beta: recognition and replies work, but the catalogue only has native-language names for 7 sample products and reply wording should be reviewed by native speakers. Voice availability depends on the device.

## Push to GitHub

```bash
git init && git add . && git commit -m "Voice Price Check prototype"
git branch -M main && git remote add origin <your-repo-url> && git push -u origin main
```
