# Lightium deck · 3D plan

Status: plan only, nothing built. Interview Wed 16 Dec 2026 (15 days from today, 1 Dec).
Slide 1 stays as it is (the bubbles). From slide 2, the deck becomes one 3D world.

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
**What not to copy:** its look, its scenes, its fake-PowerPoint gag as-is, its subject.

---

## 2. The concept for your deck: one beam of light, through your real work

Lightium turns electrical signals into light. So the whole deck is **one continuous beam** that the camera follows. Each slide is a physical "station" the beam passes through, each on its own bold colour field (the HUMAN.md idea).

**Your real work is the star, not decoration.** Every project is shown properly: films play on surfaces in the world, and at the key moment the camera **flies into the screen**, so the real film plays full screen at full quality. Then you click and fly back out to the world.

### Photonics accuracy: this audience will notice
The technical team designs optics for a living, so the metaphors have to be physically right:
- A **prism only splits white (multi-wavelength) light.** A single-colour beam doesn't fan into a spectrum. Either start with a white beam, or (better for a foundry) use a **beam splitter / 1×4 splitter**: one input, four outputs of the same colour, the way an MMI splitter on a photonic chip works.
- A **TFLN modulator is a Mach–Zehnder interferometer.** Light splits into two arms, the electric field changes the refractive index in one arm (the electro-optic effect), and recombining the arms turns that phase change into on/off intensity. Show that, not a generic "chip that glows".
- The wafer is **200 mm**.
- Ask someone you trust in photonics to sanity-check the stills before the 16th.

---

## 3. Scene by scene

Tiers set the effort: **H** = hero scene (custom shaders, the "wow"), **M** = medium, **S** = simple. Recommendation: build the 4 hero scenes to Last-Boring-Slide quality and keep the rest clean.

| # | Station: the physical object | The one idea | Your real work in it | Beats (clicks) | Tier |
|---|---|---|---|---|---|
| 2 | **Swiss yellow hiking signpost in the snow.** Arrow signs: Bezalel, Luzern, Lightricks, AI21 Labs, Freelance… the last one, "Zürich", lights up. Lucerne polaroids clipped to the post, snow falling. | Twelve years later, back to Switzerland. | Lucerne photos + Bezalel photos | 1 early signs · 2 career signs · 3 Zürich sign + Lightium | M |
| (opt.) | **The boring slide.** Before the signpost: your interview brief as a plain Arial slide ("Educational and employment history. Technical achievements. Tools/methodologies."). The beam burns through it. | You asked for a few slides. | – | 1 the beam cuts the slide open | S |
| 3 | **A long studio table.** 6 desks with monitors; 7 more drop in. Then all 13 screens play the **same** animation, perfectly in sync. | 6 → 13 designers; "motion standards" = everyone moving to one rhythm. | Lightricks pieces on the monitors (you supply) | 1 desks drop in · 2 screens sync | M |
| 4 | **The splitter.** The beam enters a glass splitter and becomes 4 beams, each lighting a standing screen: launch film, web explainer, sales deck, booth. A yellow sticky note lands on the splitter: the lesson. | One visual language, every surface. | Maestro films + deck + booth render | 1 four beams light up · 2 fly into the launch film · 3 back out, sticky note | **H** |
| 5 | **Two cardboard boxes.** Lids open; real paper flies out: the Jamba one-pager, tee, badges; then the Ardent AR-1 datasheet and deck pages fanning like a flip-book. | Brands from zero. Ardent = the sales kit. | Jamba kit, Ardent datasheet + deck | 1 Jamba box · 2 Ardent box · 3 the datasheet comes to camera | M |
| 6 | **A cinema.** The projector beam is *our* beam. On screen: "CRAFT." with your reel inside the letters (already built in 2D, it becomes the screen texture). Camera flies through the T into the Notch film. The orb floats in the dark. | Brand moments built from the real UI. | Reel, Notch Adam, Notch orb | 1 fly into the T · 2 orb | **H** |
| 7 | **A conveyor belt.** YAAP episodes roll past a press that stamps the identity onto each one. An empty chair with a "back in 5" sign. | Systems that ship without me. | YAAP episode stills, Descript templates, Wordtune | 1 belt starts · 2 Wordtune lane | M |
| 8 | **A giant keyboard.** BRIEF / SYSTEM / TEMPLATES keys press down in turn. Tool keycaps (AE, Figma, Rive, Lottie, Descript, Weavy, Kling, Veo, Runway, Claude Code). A bar of 10 blocks: 7 grey ones drop in by machine, 3 mint ones placed by hand. | AI does the first 70%, I do the 30%. | – | 1–3 the three keys · 4 the 70/30 blocks | S |
| 9 | **A 200 mm wafer under the glass bubble lens** (callback to slide 1), in amber cleanroom light. Each click, the lens glides to a die and that audience's need appears. | It's trust in manufacturing. | – | 1–4 one audience per die | **H** |
| 10 | **The 2027 wall calendar** on a cobalt wall: already built in 2D, it becomes a hanging paper object. Days fill per phase; a pin on OFC (7–11 March, day 63). | Start from what sales needs. | – | 1–3 phases · 4 OFC pin · 5 brand path | M (port) |
| 11 | **The lab bench.** A monitor plays your After Effects TFLN explainer; next to it a small Mach–Zehnder modulator with the beam flickering on and off as the electrodes pulse. | A taste. | Your AE explainer | 1 play | **H** |
| 12 | **Pull back.** The camera rises until the whole world is visible: every station on one beam, ending at the Zürich sign. "Thank you. Questions?" | The journey, in one shot. | – | – | S |

---

## 4. How to build it

**Keep what works:** the current deck shell (keys, click builds, speaker notes, PDF export) and slide 1. Add one three.js world behind it.

**Engine (copy the idea, not the code)**
- `world.js`: one renderer, one scene graph, one camera.
- Each station is a module: `{ id, anchor, camera: {pos, look}, beats: [{dur, hold}], build(ctx), update(t, beat) }`. This is the same beat model as the reference: deterministic and rehearsable.
- The camera travels on a CatmullRom spline that follows the beam between stations (about 1.8 s, eased).
- **"Fly into the screen":** animate the camera to fill the frame with the in-world screen, then crossfade to a real full-screen `<video>` for full quality, and reverse on the next click.
- **Text:** headlines stay as HTML overlays (crisp and easy to edit). In-world labels use SDF text (`troika-three-text`) or canvas textures.

**One finish across every scene** (this is what makes it feel expensive)
- AgX or ACES tone mapping, one colour LUT, subtle film grain, soft contact shadows, bloom only on the beam.
- One floor/sweep per station in that station's colour field.

**Where other models come in**
- **Complex props → generated 3D:** cinema seats + projector, cardboard box with hinged flaps, office chair, studio desk + monitor, cleanroom wafer stand, lab bench. Use a text- or image-to-3D tool (Meshy, Tripo, Rodin, or Spline), export GLB, then compress with `gltf-transform` (Meshopt + KTX2). Budget: under 30k triangles per prop, real-world scale in metres, PBR materials, no text baked into textures.
- **Style frames first:** generate one still per scene with an image model (Weavy / Figma Weave work from this session too) to lock the look before anyone writes code. The first step is a one-page storyboard of 11 frames.
- **Procedural (code, no models):** the beam, the signpost signs, keyboard, keycaps, conveyor, calendar, wafer + dies, lens, splitter, snow. These are simple shapes, and code keeps them sharp and editable.
- **Code generation:** each station is a self-contained module with a clear spec (section 3 + the props list), so it can be handed to another model or session one at a time.

**Assets you need to supply**
- Bezalel photos
- 2–3 Lightricks pieces
- the TFLN explainer
- optionally a portrait

---

## 5. Risks and decisions

- **Remote or in person?** If the interview is on Zoom or Teams, screen-sharing heavy WebGL and video can stutter. Plan B is ready either way: **record each scene as a video** (built into the plan) plus the PDF.
- **Scope.** Thirteen Last-Boring-Slide-grade scenes took its author a long time. In 15 days, 4 hero scenes + 6 clean ones is realistic; ten heroes is not.
- **The brief asks for "a few slides" in 10–15 minutes.** The world must never slow you down: each station is one idea and 1–3 clicks, with camera flights under 2 seconds.
- **Your laptop is the target.** Test there early, plus on a projector, at 60 fps.
- **Don't touch their logo.** Lightium appears only as text ("Zürich · Lightium").

---

## 6. Schedule (1 → 16 Dec)

| Days | What | Output |
|---|---|---|
| 1–2 Dec | Lock the storyboard; generate style frames for the 4 hero scenes; decide on the optional "boring slide" opener | 11 frames, one look |
| 3–5 Dec | World engine: camera rail, beam, beats, overlay text, fly-into-screen; station 2 (signpost) as the test scene | Navigable skeleton, slides 2–12 as grey boxes |
| 6–9 Dec | Hero scenes: splitter (4), cinema (6), wafer + lens (9), modulator bench (11) | Four finished heroes |
| 9–11 Dec | Medium/simple scenes 3, 5, 7, 8, 10, 12; generated props in | Whole deck in 3D |
| 12–13 Dec | One finish pass (grading, grain, shadows); TFLN explainer in; timing pass against the speaker notes | Final look |
| 14 Dec | Rehearse with a timer; record backup videos; export PDF; photonics sanity check | Plan B ready |
| 15 Dec | Freeze. Only fix bugs. | – |

**Next step:** pick the 4 hero scenes (or swap some), say yes or no to the "boring slide" opener, and tell me whether the interview is in person or remote.
