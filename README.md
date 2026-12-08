# Founder Zero

Your AI CEO. Tell it about your idea once and it works like a cofounder: writes your pitch deck, grills you like an investor, maps your competitors, checks your runway and plans your next thirty days.

**Live:** https://founder-zero.pages.dev

## What is inside

- **Venture briefing** - one form, everything else builds on it
- **Idea Lab** - named venture ideas with a first weekend step
- **Boardroom** - bring a messy problem, get a sequenced operational answer
- **Pitch Deck** - 12-slide AI deck, 6 themes, export to PDF / HTML / PPTX-ready
- **Stress Test** - a teardown of the weakest parts of the idea
- **Investor Grill** - rapid-fire investor questions with scored answers
- **Pitch Simulator** - a full investor meeting, start to finish, with a panel of 7 scripted investors (voice out, speech in where available), preset trios or "Surprise me"
- **One-pager** - the investor leave-behind, AI-written, click-to-edit, prints to a clean A4 PDF or downloads as a single HTML file
- **SWOT, Competitor map, Interview script** - thinking tools grounded in the briefing
- **Cap table, Numbers, Runway** - the calculators investors run in their head
- **30-Day Plan** - a week-by-week operating plan sized to your hours
- **Arsenal** - 82 free-tier tools a first-time founder actually needs
- **Elevator Pitch studio** - 30/60/90 second pitches, a rewrite pass, and a practice room with pace and filler-word scoring

## Stack

Static front end (vanilla JS, no build step) plus three Cloudflare Pages Functions:

| Path | Role |
| --- | --- |
| `functions/api/health.js` | Liveness check |
| `functions/api/ai.js` | Gemini proxy with per-IP rate limiting and a small cache (free-tier friendly) |
| `functions/api/state.js` | KV-backed venture sync store (120-day TTL) |

Secrets live in the Cloudflare project (`GEMINI_API_KEY`, KV binding `FZ_KV`), never in this repo.

## Run it

```
npx wrangler pages dev .        # local with functions
npx serve .                     # static only (AI features need the functions)
```

Deploy: `npx wrangler pages deploy . --project-name founder-zero`

## AI disclosure

Built with AI assistance: an AI assistant helped fix bugs and resolve issues during development. Runtime AI text generation uses Google Gemini (free tier). Fonts: Bricolage Grotesque and Inter (Google Fonts, OFL).
