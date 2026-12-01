# Lightium — 2nd-round deck · outline

Wed 16 Dec 2026 · 10–15 min slot · Frédéric Loizeau (CRO) + technical team
Role: Marketing Lead, Content & Brand (first marketing hire, works closely with sales)

Split: slides 1–8 = my story (~8 min) · slides 9–11 = Lightium (~5 min) · target ≤ 14 min.

| # | Slide | Light/dark | On screen | Media | Time |
|---|-------|-----------|-----------|-------|------|
| 1 | Title | Light · bubbles | ARIEL PAZ · Marketing Lead, Content & Brand · pills: Lightium, 16 Dec 2026 | Live bubble scene | 0:30 |
| 2 | My path | Light | "Lucerne, 2014. Zürich, next?" · timeline Bezalel → today: this interview | Lucerne photos, 2016 alpacas, an empty frame | 1:00 |
| 3 | Leading at scale | Dark | "Six designers. Then thirteen." · Lightricks roles · Motion / Graphic / 3D | **Placeholder: Lightricks visuals** | 1:00 |
| 4 | Making deep tech clear | Dark | "One visual language. Every surface." · lesson card: start from what sales needs | Maestro launch film, web explainer, sales deck, booth render | 1:30 |
| 5 | Brands from zero | Light | Jamba hackathon + Ardent ("closest to what Lightium needs") | One-pager, tee, landing loop · AR-1 datasheet, sales deck | 1:30 |
| 6 | Craft | Dark | Opens on CRAFT. with a reel playing inside the letters → click: flies through the T into the Notch film → "Brand moments, built from the real UI." | Reel (Maestro, Jamba, YAAP, Wordtune) → Notch Adam, orb still | 1:00 |
| 7 | Systems | Light | "Systems that ship without me." · YAAP + Wordtune | YAAP loop + episode stills, Wordtune film | 1:00 |
| 8 | How I work | Light | Brief → System → Templates · "AI does the first 70%…" · tool pills | – | 1:00 |
| 9 | From the outside | Light · bubbles | "The bottleneck isn't physics. It's trust in manufacturing." · 4 audiences | Live bubble scene (lens on TRUST) | 1:30 |
| 10 | First 90 days | Dark | "Start from what sales needs." · a 2027 wall calendar fills phase by phase; OFC (7–11 Mar, LA) lands on day 63 · brand path | Built in code; DAY1 is configurable | 1:30 |
| 11 | A taste | Dark | "How a TFLN modulator turns electricity into light." | **Slot: media/tfln-explainer.mp4** (plays automatically once the file exists) | 1:00 |
| 12 | Close | Dark · bubbles | THANK YOU. QUESTIONS? · threesteps.studio | Live bubble scene | 0:15 |

Total ≈ 12:45.

Joke slot: marked in speaker notes, slide 9 (or move to 11).

Design system: the threesteps.studio portfolio, extended. Ice chrome field `#E4E9F1`, ink `#060A16`, electric mint `#35F2BE` for highlights only; Mona Sans wide (headings), Inter Tight (body), Bricolage Grotesque (labels), all self-hosted in `fonts/`. Black pill chips for slide labels, 20px-radius white cards, the two breathing glows. Live WebGL bubble scenes (forked engine in `js/bubbles.js`) on the title and slide 9: glass lenses bending the type, which suits a photonics company. A dark 'Night' version of the same system is one keypress away (T).

Rules: no invented metrics, results, quotes or client numbers. Lightium's logo is not redesigned or reinterpreted anywhere.

## To do (Ariel)

- [ ] Bezalel photos for slide 2 (drop into `media/`, replace the two dashed frames)
- [ ] Lightricks visuals for slide 3 (2–3 pieces)
- [ ] TFLN explainer render → `media/tfln-explainer.mp4`
- [ ] Joke for slide 9
- [ ] Check the PIC Magazine paraphrase against the article
- [ ] Bezalel start year (slide 2 says "→ 2017")
- [ ] Rehearse with a timer; export a PDF backup (⌘P) the day before

## Notes

- Every slide builds on click ([data-step]); the speaker notes mark each **[click]**.
- Slide 10 assumes day 1 = Mon 4 Jan 2027. Change `DAY1` in `buildCalendar()` and the calendar, day count and note update.

- Media on slides 4–7 is referenced from the portfolio (`../images`, `../videos`, `../assets`), so open the deck from inside the repo.
- `media/` (personal photos) is git-ignored on this machine only, so it isn't pushed and a fresh checkout has empty frames.
- T flips every slide between light and dark; the default mixes them as in the table.
