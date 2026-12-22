# lumina-ultra
lbchub.site — Builder Intelligence Terminal powered by LBC + Colosseum Copilot

## LBC Ultra AI chat

The floating **LBC Ultra AI** chat widget (`lbc-ultra-ai.js`) talks to
`POST /api/chat` on this same origin. That serverless function
(`api/chat.js`) forwards to the unified LBC AI API
(`https://lbc-ai-api.vercel.app/v1/chat`, fast tier by default) using the
server-side `LBC_API_KEY`. No API key ever reaches the browser.

The existing Builder Intelligence search (Base44 `lbcIntelligence`
function) is separate and unchanged.

### Deploy

1. Deploy this repo to Vercel (framework preset: Other / static, no build
   command needed; `api/chat.js` is picked up as a serverless function).
2. In Vercel → Project → Settings → Environment Variables, add
   `LBC_API_KEY` for **Production** — the same custom password set on the
   `lbc-ai-api` Vercel project. Never commit it to GitHub or put it in
   frontend code.
3. Redeploy, open the site, and test the LBC Ultra AI widget. If the
   variable is missing, the widget shows a clear setup-needed message.
4. When ready, point the `lbchub.site` domain at this Vercel project
   (Vercel → Project → Settings → Domains) and update DNS as Vercel
   instructs. Until then, lbchub.site keeps serving the current app.
