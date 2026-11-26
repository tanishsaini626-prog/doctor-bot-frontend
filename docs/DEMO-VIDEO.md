# MediBot — 90-second demo video storyboard

Everything in this video costs **zero rupees** to produce: the website is live,
the terminal demo runs the real engine, and the hero widget speaks real Hindi
via the browser's built-in voice. Record once, use everywhere (README, LinkedIn,
pitches).

## Setup before recording (2 minutes)

1. **Terminal A** — the call engine:
   ```bash
   cd C:\Users\saini\doctor-bot-backend
   STORE=memory npm run demo
   ```
2. **Browser** — open https://doctor-bot-frontend.vercel.app (or localhost:5173)
   and log into the dashboard at /app in a second tab.
3. **Screen recorder** — Windows: `Win+Alt+R` (Xbox Game Bar). Record at 1080p.
4. Hide bookmarks bar, close personal tabs, use a clean browser profile.

## The shot list

| # | Time | What's on screen | What you say (voice-over) |
|---|---|---|---|
| 1 | 0:00–0:08 | Landing page hero, slowly scroll | "Small clinics in India lose patients every day — because nobody can answer the phone while seeing patients." |
| 2 | 0:08–0:25 | Click **"Hear it"** then **"Play call"** on the hero widget; the transcript animates and the bot speaks in Hindi | "This is MediBot. It answers in Hindi, collects the name, date, time and reason…" |
| 3 | 0:25–0:35 | Let it reach the green "✓ Booked" line | "…reads everything back, and only books when the patient confirms. Nothing wrong ever gets saved." |
| 4 | 0:35–0:55 | Switch to **Terminal A**, run `npm run demo` again and let it play | "This isn't a mock-up. Every line here is the actual engine answering real webhooks — the exact TwiML Twilio speaks on a live phone call." |
| 5 | 0:55–1:15 | Dashboard tab: appointments table shows the booking; click through Calendar, then Call Log and expand the transcript | "The clinic sees everything instantly — the appointment, the calendar, and the full call transcript with what the bot did at every step." |
| 6 | 1:15–1:25 | Analytics page: charts | "Plus analytics: calls per day, peak hours, top reasons patients give." |
| 7 | 1:25–1:35 | Back to landing, scroll to pricing, stop on the demo form | "MediBot — the Hindi receptionist that never misses a call. Book a demo at the link below." |

## Recording tips

- Do the voice-over **after** recording the screen (record mic separately or
  re-narrate over muted footage) — much easier than talking while clicking.
- Keep mouse movements slow; zoom the browser to 125% so text reads well.
- The hero widget's replay button lets you redo shot 2–3 until the timing is nice.
- End card: the live URL + "Built by Tanish Saini".

## After recording

- Trim to ≤90s, export 1080p, upload unlisted to YouTube first to check quality.
- Embed in the frontend README (thumbnail + link), the audio repo README, and
  pin a post on LinkedIn with 3 bullet points and the video.
