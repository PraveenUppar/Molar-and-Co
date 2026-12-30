# Going live

Do these in order. After step 1 the website, booking form and built-in assistant all work. Steps 2 and 3 add AI replies and WhatsApp.

## 1. Put it on Cloudflare

Do the first deploy from your computer, because it creates the database:

```
npx wrangler login
npm run deploy
npx wrangler secret put STAFF_PASSWORD
```

Choose a long staff password. The dashboard is at `/staff` on your site's address. The database tables create themselves.

If the deploy writes a `database_id` into `wrangler.jsonc`, commit it.

**Deploy on every push:** Cloudflare dashboard > Workers & Pages > `molar-and-co` > Settings > Builds > connect the GitHub repository. Leave the build command empty and keep `npx wrangler deploy`.

## 2. Turn on AI replies

1. Create an account at [platform.claude.com](https://platform.claude.com), add credit, and set a **monthly spend limit**.
2. Create an API key, then store it. Paste it only when this command asks:

```
npx wrangler secret put ANTHROPIC_API_KEY
```

Test it in the chat on your site, in English, Kannada and Hindi. If the key, credit or connection fails, the built-in answers take over by themselves. Those can book in English only.

## 3. Connect WhatsApp

You need a phone number for the clinic's assistant. Use a fresh SIM: a number connected this way normally stops working in the ordinary WhatsApp app.

1. At [developers.facebook.com](https://developers.facebook.com), create a **Business** app and add **WhatsApp**.
2. In WhatsApp > API Setup, add the number. Copy its **Phone number ID** into `WHATSAPP_PHONE_ID` in `wrangler.jsonc`.
3. In Business settings > System users, create a system user, give it your app and WhatsApp account, and generate a token that never expires, with `whatsapp_business_messaging` and `whatsapp_business_management`.
4. In App settings > Basic, copy the **App secret**.
5. Store these. For the verify token, make up any long word:

```
npx wrangler secret put WHATSAPP_TOKEN
npx wrangler secret put WHATSAPP_APP_SECRET
npx wrangler secret put WHATSAPP_VERIFY_TOKEN
npm run deploy
```

6. In WhatsApp > Configuration, set the callback address to `https://YOUR-SITE/webhook/whatsapp`, enter the same verify token, and subscribe to **messages**.
7. Add a payment method in WhatsApp Manager, and switch the app to **Live**.
8. Put the new number in `whatsapp` in `src/content.ts`, so the site's buttons open it.

Send "hello" from your own phone. If nothing comes back, run `npx wrangler tail` and send it again: the reason is printed.

### Message templates

WhatsApp lets you write freely for 24 hours after a patient's last message. After that you need templates Meta has approved. Create these four in WhatsApp Manager > Message templates, language **English** (`en`), category **Utility**, with exactly these names:

| Name | Text |
|---|---|
| `visit_confirmed` | Hello {{1}}, your {{2}} on {{3}} at {{4}} is confirmed. Reply here if you need to change it. |
| `visit_not_possible` | Hello {{1}}, we could not keep your {{2}} on {{3}} at {{4}}. Please reply with another day that suits you. |
| `visit_reminder` | Hello {{1}}, a reminder of your {{2}} on {{3}} at {{4}}. Reply here if you need to change it. |
| `visit_followup` | Hello {{1}}, how are you after your {{2}}? Please reply with a rating from 1 to 5, and tell us if anything is bothering you. |

Reminders go out the day before a confirmed visit and follow-ups the day after, between 10 am and 7 pm. Meta may decide that the follow-up is Marketing, which costs more.

## What it costs to run

**Cloudflare:** the free plan is enough for one clinic to start with.

**WhatsApp:** since 1 October 2026, each number gets 1,000 free replies a month. Replies after that, and every template, are charged. See [Meta's prices](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing). Without a payment method, Meta stops delivering messages.

**Claude:** our estimate, not a measured bill. Check the real figure in the Claude Console after the first week.

| `CLAUDE_MODEL` in `wrangler.jsonc` | About, per reply | About, for 500 replies a month |
|---|---|---|
| `claude-opus-5-6` (set now) | ₹2 to ₹3 | ₹1,000 to ₹1,500 |
| `claude-sonnet-5-6` | ₹1 to ₹1.50 | ₹500 to ₹750 |
| `claude-haiku-5-5` | under ₹0.10 | under ₹50 |

Compare these with your ₹999 to ₹2,999 monthly fee. Before using a cheaper model with patients, test it with the same 20 or so real questions, in all three languages, including a few medical ones. `AI_DAILY_LIMIT` caps the AI replies in a day.

## Before using it for a real clinic

- Put the clinic's facts in `src/content.ts`, remove the banner in `Header.tsx`, the sample notes in `Assistant.tsx`, `Booking.tsx` and `Footer.tsx`, and the `noindex` line in `index.html`.
- Publish a privacy notice. Patients' messages are stored in the clinic's database and pass through Meta and Anthropic, who keep them for a time under their own rules.
- Decide how long to keep old chats. Nothing is deleted automatically.
- Ask a dentist at the clinic to read the treatments in `src/content.ts` and the "Medical questions" part of `worker/assistant.ts`.
- Each clinic needs its own copy: its own Cloudflare project, database, WhatsApp number and keys.
