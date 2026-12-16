# Salintha & Tharushi — Wedding Invitation

Monday, 18 January 2027 · 6.30 PM – 11.00 PM · Asliya Golden Cassendra, Kurunegala

## Run locally

```
npm install
npm run dev
```

## Pages

- `/` – the invitation
- `/{guestName}?p={prefix}` – personalised invitation (e.g. `/Sanjaya?p=mr` → "Mr. Sanjaya")
- `/admin` – generate personal links and WhatsApp messages

## RSVP & wishes

Replies are saved to a Google Sheet (tabs **RSVP** and **Wishes**). See
[google-apps-script/SETUP.md](google-apps-script/SETUP.md), then paste the Web App URL into
`src/utils/rsvp.ts`.

Wedding details live in `src/components/EleganzaSections.tsx` (`WEDDING`) and the couple's names in
`src/utils/guest.ts` (`COUPLE`).
