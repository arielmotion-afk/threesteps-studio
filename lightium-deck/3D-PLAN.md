# Lightium deck · 3D plan

> **Superseded 6 Dec by [PLAN.md](PLAN.md)** (the current plan). Kept as history and for the teardown in section 1.

Status: plan only, nothing built. Interview Wed 16 Dec 2026 (15 days from today, 1 Dec).
Remote interview (screen share). 4 hero 3D moments; the projects are shown plainly so they're easy to understand.

---

## 1. How "The Last Boring Slide" actually works

I took apart the saved file (one 5 MB self-contained HTML).

**What's in it**
- three.js (minified, bundled) plus a custom presentation engine. No other libraries: no GSAP, no physics engine, no GLTF models.
- **No 3D model files at all.** Every object (the boat, the sea, the chain, the calendar, the debris) is procedural geometry built in code (custom BufferGeometry grids, InstancedMesh for repeated parts) and shaded with **custom GLSL shaders** (about 100 of them).
- The only images: one 4096×2048 Earth texture (for "select all") and 13 thumbnails of 800×450 (a scene overview). Fonts are embedded. Everything else is generated.

**The engine: every scene is a data object**
```js
{ id: "calendar", title: "2027", enterWith: "slam",          // transition into the scene
  hud: { color, font },                                        // page number / chrome per scene
  beats: [ { dur: 3.5, delay: .9, hold: 2.5, page: "20,365,011,074" },   // one beat = one click
           { dur: 6, hold: 3, ... } ],
  notes: [ "This is 2027 on the wall...", "Now size each day..." ],   // speaker notes per beat
  create(ctx) { /* build three.js objects, return an update(t) */ } }
```
- **Beats, not physics.** Each click starts a beat: a choreographed animation of `dur` seconds, then a `hold`. Motion uses a keyframe helper (`k(beat, from, to, ease)`) driven by time since the beat began, so it's deterministic, rehearsable and the same every run.
- **Render pipeline.** Each scene renders into off-screen targets (MSAA, depth, multiple outputs), then full-screen shader passes add the finish: colour grading through a LUT, paper texture, lens effects, custom shadow maps. One consistent finish is why 13 very different scenes feel like one film.
- **Transitions are shaders.** There are 8 named ones (fade, slam, fold, tear, flaps, wash, line, daybreak). Each blends the outgoing scene's render with the incoming one. The opening parodies PowerPoint (checkerboard, iris and blinds wipes) with the same technique.
- **Text lives in the world.** Text is drawn to canvas textures and either laid flat on screen or placed on 3D planes (`text.in3D()`), so the "2027" really is printed on the calendar.
- **The gag layer.** It opens as a deliberately boring Arial slide ("The Future of AI", then an agenda). It has a fake "Opening presentation" loader and PowerPoint-style selection boxes with handles. The page counter in the corner grows absurdly ("20,365,011,074").
- **Interaction is minimal.** The presenter presses → for each beat. There's no free camera and almost no mouse. The "interactivity" is choreography.
- **Writing.** One idea per scene, and the physical metaphor *is* the argument (anchor = a boat chained to a rising sea; 2027 = a calendar whose days resize). On-screen text is one line. The notes are stage directions ("Say it flatly. Let the slide be boring. Wait.").

**What made it work, so what to copy:** one idea per scene · the object does the explaining · choreographed timing (dur + hold) · one consistent finish · a surprise at the start.
**What not to copy:** its look, its scenes, its subject, and its opening gag (a fake boring slide in Arial, the default font, as a joke about corporate decks). We don't need a fake boring slide; the bubbles are already the opposite of one.

---

## 2. The shape: three acts

The rule: **fun at the start, once in the middle, and at the end. The work in between is shown plainly.**

| Act | Slides | Mode | Why |
|---|---|---|---|
| **1 · Who I am** | 1 title · 2 my path | Bubbles → **3D hero** | A memorable, personal opening. |
| **2 · My work** | 3 Lightricks · 4 Maestro · 5 Jamba + Ardent · 6 Notch · 7 YAAP + Wordtune · 8 How I work | **Clean screening room** (2D), one fun beat at 6 | The projects have to be easy to understand. No metaphors in the way: the work, big, with one line of context. |
| **3 · Lightium** | 9 from the outside · 10 first 90 days · 11 a taste · 12 close | **3D heroes** | Lightium in its own language: light, wafers, optics. |

**The beam is the thread.** It switches on at the end of slide 2, when it reaches the last, still-blank print. It "goes dark" while your work plays (act 2 is about the work, not the effects), and it comes back on at slide 9 when the talk turns to Lightium. On the close, it's the line that connects everything.

---

## 3. The four heroes

Chosen because each one carries an idea that's hard to say in words, and together they bookend the talk.

### Hero 1 · Slide 2 · The darkroom (opening)
A darkroom table with a row of developing trays. Each tray holds a blank print of photographic paper. On each click the beam sweeps over the next print and it **develops**, the image rising out of the white the way a real print does. In order: **Bezalel · HSLU Lucerne · Lightricks · AI21 Labs · Freelance**. The last tray holds a blank sheet with no label. The beam reaches it and it stays white: the next print isn't made yet. No assumptions, just an open question.
- **Why it's a hero:** it's personal (a visual-communication degree, a life in images) and it's about light (photo paper is light-sensitive, like their whole business). It turns a CV timeline into one simple, satisfying motion.
- **Clicks:** 1 Bezalel + HSLU develop · 2 the career prints develop · 3 the beam reaches the blank sheet; it stays white, and the beam carries on into the rest of the deck.
- **Build:** procedural: trays, table and prints are simple shapes. The "develop" is a small shader (a curve from white paper to the photo, with a slight warm tint early on). The prints use your real photos and work stills. **Lighting:** warm and dim but not deep red, so it reads clearly over a video call.

### Hero 2 · Slide 9 · The wafer and the lens (middle pivot)
A 200 mm wafer on a stand in amber cleanroom light. The glass bubble from slide 1 comes back as a **lens**. Each click it glides to a die, and through the lens that die reads one audience and what they need to believe.
- **Why it's a hero:** it carries the core argument (trust in manufacturing) and it's the turn from "me" to "you". The bubble coming back ties the whole deck together.
- **Clicks:** 1–4 one audience each (chip designers · module makers · investors · European partners).
- **Build:** procedural wafer (die grid in a shader), glass lens (three.js transmission material for real refraction), labels as in-world text.

### Hero 3 · Slide 10 · The wall calendar (first 90 days)
The 2027 calendar already built in 2D becomes a hanging paper object on a cobalt wall, slightly curled, lit from one side. The days fill phase by phase; a pin goes into OFC (7–11 March, day 63 if you start on 4 January).
- **Why it's a hero:** the plan becomes physical and dated, and "day 63" lands as a reason, not a slide bullet.
- **Clicks:** 1 Listen · 2 Foundations · 3 Rhythm · 4 the OFC pin · 5 the brand path.
- **Build:** the existing calendar redrawn onto a canvas texture (cheapest hero: the logic is done) on a lightly bent plane; pin and string as simple meshes.

### Hero 4 · Slides 11–12 · The modulator, then the pull-back (ending)
A lab bench. Your After Effects explainer plays on a monitor. Next to it, a small **Mach–Zehnder modulator**: the beam splits into two arms, the electrodes pulse, the light blinks on and off. On the last click the camera rises and pulls back until the whole world is visible: the darkroom, the wafer, the calendar, the bench, all on one beam. "Thank you. Questions?"
- **Why it's a hero:** it ends on their technology, done accurately, and the pull-back shows the whole talk as one line.
- **Clicks:** 1 play the explainer (cut to full screen) · 2 the modulator pulses · 3 pull back to the close.
- **Build:** procedural (chip, waveguides, electrodes, beam as glowing tubes); the explainer as a video texture plus a full-screen video. The camera path re-uses the beam spline.

**The fun beat in the middle:** slide 6's "CRAFT." reel inside the letters, which flies through the T into the Notch film. It's already built and works in 2D. Keep it.

---

## 3b. Transitions: 3D between slides, flat when it matters

Every move between slides is a 3D moment, but **whenever a project is on screen, the slide is flat and still**, so the work reads clearly. The motion lives in the 1–1.5 s between slides, never on top of the work.

Three options (wireframes in `drafts/hero-wireframes.html`):
- **A · Screens along the beam.** Act 2's project slides are screens standing along the beam in the same world. Transition: the camera pulls out of the current screen, glides along the beam and pushes into the next one, which then becomes the flat slide. Most continuous; the 4 heroes and the projects feel like one place.
- **B · The slide carousel.** Each slide is a physical slide in a projector carousel (a light-based object again). Transition: the slide lifts out, the carousel turns, the next one drops in and the projection fills the screen. Playful, nostalgic, a single repeating gesture.
- **C · The lens wipe.** The glass bubble from slide 1 rolls across the screen; through the lens you see the next slide, refracted, and behind it the new slide stays. Cheapest (one shader), the most "you", and works between any two slides, 2D or 3D.

Recommendation: **A for acts 1 and 3** (it's the world), and **C inside act 2** (fast between projects, keeps the bubble motif). B is the fun alternative if A feels like too much travel.

Over a screen share, keep every transition under 1.5 s with big, simple motion: no fine detail mid-move.

## 4. Act 2: the screening room (how the projects are shown)

Same template for every project, so they're easy to follow:

```
[ client · year ]                                     [ 04 / 12 ]
What it is, in one line.
What I did, in one line.

┌──────────────────────────────────────────────────────┐
│               the work, big: video playing             │
└──────────────────────────────────────────────────────┘
```

- **One project per slide**, or two only when they make one point (Jamba + Ardent = brands from zero).
- The work is **as big as possible**. Click once to make the video full screen; click again to return.
- **One line of context max**: what it is, what I did. The story goes in the speaker notes.
- **Look:** neutral dark "screening room" with the same type as the 3D scenes, no bubbles or glows. It's a calm background so the work carries the colour.
- **Slides:** 3 Lightricks (assets from you) · 4 Maestro + the sales lesson · 5 Jamba + Ardent · 6 Notch ("CRAFT." reel → Adam → orb) · 7 YAAP + Wordtune · 8 How I work (tools + 70/30, the only text slide).
- **Mostly done:** the current 2D slides 3–8 already have this content and the click builds. This is a restyle, not a rebuild.

---

## 5. Remote: what changes because it's a screen share

- **Video calls compress hard, at maybe 15–30 fps.** Fine grain, thin lines, small text and particles turn to mush, so:
  - type ≥ 40 px at 1080p, and no film grain;
  - 2 px+ lines, no fine particles, and a darkroom that's warm but not too dark;
  - camera flights of 1.5–2 s, eased, with no whip-pans.
- **Share a Chrome tab**, not the whole screen, with "optimise for video" (Zoom) or tab audio on (Meet/Teams) if the explainer has sound. **Ask the recruiter which platform** and rehearse on it with a friend.
- **Your laptop does three jobs at once** (the call, WebGL and video decoding). Test the fps *during a call*, plugged in, with other apps closed.
- **Presenter view:** a second window with notes, a timer and the next slide, so you can look at the camera instead of reading. Worth building in the shell.
- **Plan B, one key away:** each 3D hero is also recorded as an MP4. If WebGL stutters live, press V and the deck plays the recordings instead. The PDF is plan C, and the follow-up email afterwards.
- **After the call:** send a link or a PDF. A private hosted version is easy once you want it.

---

## 6. How to build it

**Shell (exists):** keys, click builds, speaker notes, PDF. Add the presenter window and the MP4 fallback switch.

**3D world (new):** one three.js renderer used only by acts 1 and 3. The four heroes are modules on one beam spline, each following the reference's beat model: `{ id, camera, beats: [{dur, hold}], build(ctx), update(t, beat) }`. Text: headlines as HTML overlays; in-world labels with `troika-three-text`. One finish: AgX tone mapping, one colour grade, soft shadows, bloom only on the beam.

**What other models make:**
- **Style frames (first, day 1–2):** one still per hero from an image model (Weavy or Figma Weave from this session) to lock the look.
- **Props (only if a scene needs them):** the lab bench, monitor and a wafer stand from text/image-to-3D (Meshy, Tripo, Rodin or Spline) as GLB, compressed with `gltf-transform`. Everything else is simple enough to model in code: the darkroom trays and prints, wafer, lens, calendar, chip and beam.
- **Code:** each hero is a self-contained module with the spec above, so it can go to another model or session one at a time.

**Accuracy (technical audience):** the modulator is a Mach–Zehnder interferometer; the wafer is 200 mm. Show the hero stills to someone in photonics before the 16th.

**Assets you supply:** Bezalel photos · 2–3 Lightricks pieces · the TFLN explainer.

---

## 7. Schedule (1 → 16 Dec)

| Days | What |
|---|---|
| 1–2 Dec | Style frames for the 4 heroes · restyle act 2 as the screening room · ask which video platform |
| 3–5 Dec | 3D world: renderer, beam spline, beats, overlays · Hero 1 (darkroom) as the test scene · rehearse it on a real call |
| 6–8 Dec | Hero 2 (wafer + lens) · Hero 3 (calendar) |
| 9–11 Dec | Hero 4 (modulator + pull-back) · your explainer in |
| 12–13 Dec | One finish pass · presenter view · timing against the notes |
| 14 Dec | Record MP4 fallbacks · PDF · photonics check · full rehearsal on the call platform |
| 15 Dec | Freeze. Bug fixes only. |

---

## 7a. Decisions log

- **1 Dec:** intro = title bubbles → into the thin film → one point of light (prototype built). Copy kept generic, not Lightium-specific.
- **1 Dec:** direction = space, light, fibers; restrained and professional (The Art of Waiting + references in `drafts/fiber-wireframes.html`).
- **1 Dec:** **path = the helix that unspools into a timeline** (`drafts/pass2.html`).
- **1 Dec:** keeps from the fiber sheet: B chaos → order (wafer), C light paths (transitions), D signal → tunnel (close).
- **1 Dec:** light project slides in the middle (cream / light blue); colour rules in 7b.
- **1 Dec:** transitions = three moves: bloom (dark → light), light path (between light slides), shrink (light → dark). *Placeholder: circle back.*
- **1 Dec:** slide 10 = **B · the layer stack**, as a placeholder; circle back.
- **1 Dec:** slide 10 is light and not a calendar (options in `drafts/pass2.html`).

## 7c. Space language (code)

`space/space.js` is the deck's 3D world as one three.js kit: one palette, one set of easings (`EASE`), one timing table (`TIME`, flights under 2 s for screen shares).

| Element | Factory | Reference |
|---|---|---|
| Stars with glints | `starfield()` | ref 7 |
| Fiber with light pulses | `fiber({ points })` | ref 4 |
| Glass sphere on a thread, thin-film shell | `glassSphere({ radius })` | The Art of Waiting |
| Particle streams | `streams()` | ref 6 |
| Wafer dies, chaos → order | `waferDies()` → `update(t, order)` | ref 3 |
| Light-streak floor | `streakPlane()` | ref 5 |
| Path: helix → timeline | `helix()` → `update(t, spool)` | your path |
| Type waveform → tunnel | `glyphTunnel()` → `update(t, twist)` | refs 1 + 2 |
| Spectral soap film | `filmMaterial()` | the intro |
| **Ray of light (hero)** | `lightRay()` | the manta reference: ~60k particles, wing wave, glowing edges, speckles, a tail that sheds light |

All scenes render through bloom (`UnrealBloomPass`) with neutral tone mapping, colour-managed once at the end.

Specimen: `space/index.html` (needs a local server: `python3 -m http.server`). Each slide's 3D scene is built from these factories, so the world stays consistent.

## 7b. Colour rules (decided 1 Dec)

**Palette:** neutrals cream `#F3EEE4`, light blue `#DDE8F5`, ink `#0A0D14` (type and space). Accents: yellow `#FFC93C`, violet `#6E4BFF`, red `#F2333C`.

**60-30-10:** about 60% neutral background, 30% the work itself (imagery carries the colour), 10% accent. **One accent per slide.**

**Each accent has a job, not a mood:**
| Accent | Job | Where |
|---|---|---|
| Yellow | **the light**: stars, beams, the thread through the deck | everywhere; on light slides only as a highlighter fill |
| Violet | **their world**: wafer, chips, the 90 days | slides 9–11 |
| Red | **remember this**: the lesson, OFC on the calendar | at most 2–3 moments in the whole deck |

**Contrast (WCAG: 4.5:1 for text, 3:1 for large text and shapes):**
| | on ink | on cream | on light blue |
|---|---|---|---|
| Yellow | 12.7 ✓ text | 1.3 ✗ fill only, ink type on it (12.7) | 1.2 ✗ fill only |
| Violet | 3.8: large/shapes only | 4.4: large text | 4.1: large text |
| Red | 4.9 ✓ | 3.4: large/shapes only | 3.2: large/shapes only |

Body text is always ink on light or white on dark; accents never carry small text.

**Because it's a screen share:** video compression stores colour at lower resolution than brightness, so thin, saturated red, blue and violet lines and text blur first. Use accents as solid fills and thick strokes (≥4 px at 1080p), avoid large saturated gradients (they band), and test on the real call.

Sources: [Ethos3](https://ethos3.com/color-rules-for-presentation-design/) · [Prezi, 60-30-10](https://prezi.com/blog/designer-tips-volume-2-common-color-mistakes-and-the-60-30-10-rule/) · [SlidesCarnival](https://www.slidescarnival.com/?p=24698) · [chroma subsampling guide](https://www.capcut.com/create/chroma-subsampling-guide-video-quality) · [Citrix on colour compression](https://docs.citrix.com/us/en/citrix-virtual-apps-desktops/2203-ltsr/graphics/thinwire/colorspace.html)

## 8. Token budget: fixed scope, no additions

The scope is frozen at what's listed here. Anything new replaces something on this list or waits until after the 16th.

**Working rules (agreed 1 Dec)**
- **This week (1–7 Dec) is design only:** wireframes and style frames, not builds.
- **Visual checks are low-res, one per round.**
- **Copy is parked.** Any copy note this week gets logged below, not acted on; one copy session next week on a cheaper model handles all of it.

**Copy notes parked for the copy session**
- Make "I'd love the next one to be taken in Zürich" and "If you hired me…" more matter-of-fact; no groveling, no assuming the job.

**Sessions (one focused session each, in this order)**

| # | When | Session | Size | Done when |
|---|---|---|---|---|
| 0 | 1 Dec | Intro prototype (done) | – | Plays on phone and laptop |
| – | 2–3 Dec | **You review, no tokens.** Pick: intro yes/no, which option per hero, which transition. Send all decisions in **one** message. | 0 | Decisions sent |
| 1 | 3–4 Dec | Act 2 "screening room": restyle the existing project slides (CSS and copy, no new features) | S | All project slides flat, clean, big |
| 2 | 4–6 Dec | 3D shell: put the intro into the deck, one shared renderer, beat model, fly-into-screen | L | Slides 1–2 are 3D, deck still navigable end to end |
| 3 | 6–8 Dec | Hero: wafer and lens (reuses the bubble film shader) | M | 4 audience beats work |
| 4 | 8–9 Dec | Hero: the calendar in 3D (ports the existing calendar) | M | Phases, OFC pin |
| 5 | 9–11 Dec | Hero: modulator and pull-back, with your explainer in | M | Plays your file, ends on the close |
| 6 | 12–13 Dec | Presenter view, record MP4 fallbacks, export PDF | S | Plan B works with WebGL switched off |
| 7 | 14 Dec | Fixes from the rehearsal only | S | No open bugs |
| – | 15 Dec | **Freeze.** No sessions. | 0 | – |

S ≈ a short session, M ≈ about half of today, L ≈ about today. This plan is roughly two to three more days like today, spread over two weeks.

**How to keep it cheap**
- **Decide from wireframes, not builds.** Each build-then-change round costs about 5× a wireframe round.
- **Batch feedback:** one message with every note per round, not one note at a time. Each round re-reads the files.
- **One screenshot check per session, at low resolution.** Images are the most expensive thing I look at.
- **Use a cheaper model for the mechanical work:** sessions 1, 6 and 7, copy edits and notes. Keep the strongest model for sessions 2–5 (3D and shaders).
- **You do these yourself, no tokens:** the TFLN explainer in After Effects, choosing the Bezalel and Lightricks images, wording tweaks straight in `SPEAKER-NOTES.md`, rehearsing.
- **Start each session by pointing at this file:** "Do session 3 from 3D-PLAN.md." That saves the re-explaining.

**Cut list if time or tokens run short (cut from the top)**
1. Calendar in 3D → keep the 2D calendar (already built).
2. Modulator in 3D → your explainer plays full screen in the 2D slot (already built).
3. 3D transitions between project slides → plain fades.
4. Never cut: the intro, the wafer and lens, the screening room, and plan B.

---

## Reference inbox (to look at later)

Instagram links can't be opened from the cloud session; when we look at these, send a short screen recording or save them to Pinterest.

- 3 Dec · Instagram · https://www.instagram.com/p/Dgfs52gmjQ4/
- 6 Dec · Instagram (carousel, image 7) · https://www.instagram.com/p/DfmrgHfjZPM/?img_index=7
- 6 Dec · Instagram · https://www.instagram.com/p/DgIdc7ko7eV/
