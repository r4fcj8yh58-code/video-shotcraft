---
name: sa3ed-shorts-3d
description: Sa3ed Shorts 3D (by Sa3ed @Sa3edAi). Builds viral vertical animated story shorts in the "flat 2D cartoon characters inside an inked, painted 3D world" style, Arabic first (any dialect) and English, end to end. Guides a beginner step by step: niche, 10 fact-checked ideas, their own characters, a script on the viral paradox formula, voice tips (ElevenLabs), then the finished 1080x1920 MP4 rendered with three.js inside Remotion. Use when the user asks for an animated/cartoon short, a 3D story short, a Shorts/Reels/TikTok cartoon, "like the bridge/soldiers videos", or in Arabic: شورتس أنيميشن، كرتون ثلاثي الأبعاد، قصة متحركة، فيديو كرتون، مهارة صاعد.
---

# Sa3ed Shorts 3D: niche → idea → characters → script → voice → finished short

**Look:** flat 2D "bean-head" cartoon characters (canvas-drawn cards with dark plum outlines) standing in a colourful
3D world. The world has black ink lines on every edge, hand-painted textures, warm light with blue-violet shadows,
lens blur behind the subject, and slow gliding cameras. The light turns to night blue at the moment of explanation.
**Output:** 1080x1920, 30 fps, exactly as long as the voice.

**Engine:** the open-source MIT project **github.com/mromidev/claude-animated-shorts** (three.js + Remotion, by Mr omi).
It provides the look values, the ink, lens and grade passes, the character pen and the sound synths.
This skill adds:
- the beginner journey;
- Arabic scripts, voice blocks and text;
- the user's own characters and channel profile;
- Windows-friendly setup and checks.

---

## 0. If this skill arrived as files in the chat
The user may drop the zip and say something like "ثبّت هذي المهارة" or "install this skill". Then:
1. Read this whole file and follow it. Don't explain what a skill is.
2. Install it. If a personal skills folder exists (`~/.claude/skills/`), copy this folder there as `sa3ed-shorts-3d/`.
   - If it doesn't exist, say in one line that the skill is ready for this chat only.
3. Reply in one short line in the user's language (for example "تمام، المهارة جاهزة ✅ نبدأ؟"), then go to **Stage 1**.
   - Don't run the heavy setup yet. It runs in Stage 5, after the voice.

## 1. Talking to the user
- **Language:** reply in the language of the user's messages from the very first reply. For an Arabic user, every message, option, task list, error and delivery note is in simple everyday Arabic. Match their dialect if they write in one; otherwise use a light "white" dialect that every Arab understands. Keep file names and commands in English, on their own line.
- **One question per message**, with numbered options or AskUserQuestion buttons. Beginners never see code unless they ask.
- **Profile memory:** after the interview, save the user's answers to `~/sa3ed-shorts/channel.md` (template: `templates/channel.md`). The next time, read it and skip every question already answered. Ask only "same channel, new idea?"
- Keep a task list visible while working, and say what is happening in plain words ("بجهّز الشخصيات…").

## 2. Hard rules
- **Originality:** stories, characters, shots and voice are always the user's own. Never copy a creator's script, characters or shots, even if the user sends one of their videos. Take the *principles* (formula, light, camera), never the content.
  - Never put another channel's name in the voice-over or description.
- **Facts:** anything presented as true is checked with a web search before it is offered.
  - Label every idea **حقيقة موثقة / رواية مختلف عليها / أسطورة** (or True / Disputed / Legend).
  - A legend is never stated as fact. Frame it as a legend; it often makes the best twist.
- **People and religion:** no real living people as characters or jokes. No prophets, companions or sacred figures as characters. No jokes about religion, sects, tribes or nationalities. Nothing graphic, nothing political.
- **Voice:** never re-time or edit the user's voice. The picture is timed to it, and every visual reaction lands 0-3 frames before its word.
- **Before the long render:** always show a stills sheet and wait for an OK. After the OK, finish without stopping.

## Stage 1: Where are we starting? (ask once)
"من وين نبدأ؟"
1. **الصوت جاهز**: upload the voice file, plus the script if they have it. Go to Stage 5.
2. **عندي سكريبت**: tighten it per Stage 4, give recording tips, and wait for the voice.
3. **أبدأ من الصفر** (recommended for beginners): go to Stage 2.

## Stage 2: Niche and ideas
1. **Niche.** Offer 10 niches that fit this style, each with 2-3 sharper angles:
   - weird history
   - strange laws and customs
   - inventions by accident
   - science "why it happens"
   - money and economics
   - psychology
   - animals' strange abilities
   - survival stories
   - Arab and Islamic history and science
   - "what if…"
   Let them pick or write their own. Warn in one line that copying an existing channel's exact niche and stories doesn't grow a channel. A fresh angle does.
2. **Length.** Ask once:
   - **30–45 s (recommended for new channels):** Arabic ~60–95 words, English ~110–165.
   - **45–60 s:** Arabic ~95–125 words, English ~165–220.
   - Arabic narration runs about **2–2.5 words/s**, English about **3.7 words/s**.
3. **10 ideas** in one message, numbered. Each idea gets:
   - **Title:** 5–8 words, curiosity first.
   - **Hook:** the first spoken sentence, a paradox stated as fact.
   - **Twist:** the last line.
   - **Why it animates well:** 2–3 big visual moments.
   - **Label:** True / Disputed / Legend.
   Mix eras and places. For Arabic users, include Arab and Islamic stories and search in Arabic too. They reply with a number or "more".

## Stage 3: Their characters and look (this is what makes it *their* channel)
1. **Cast.** Ask "تبي شخصية رئيسية ثابتة لقناتك، ولا شخصيات حسب القصة؟"
   - **Fixed host:** ask "متكلم واحد ولا اثنين؟" Recommend one.
   - **Story characters:** design the story's cast.
2. **Three options.** Draw 3 different cast options with the Pen API (`toon.ts` style rules, section 6) and render them as one test sheet image to show the user.
   - The options differ in head shape detail, outfits, colour palette and accessories.
   - Never reuse the bridge template's soldiers or any reference channel's characters as-is.
   - If the user sends a video link and says "مثل هذا الستايل", study frames for **principles only** (palette, light, line weight, camera), then design new characters.
3. **Look preset.** Pick a default together:
   - warm day → golden;
   - night-blue explanation;
   - interior / office;
   - desert;
   - sea.
4. Save the choices to `channel.md`.

## Stage 4: Script (the viral formula)
1. **Hook (sentence 1, no intro):** the paradox as a fact.
2. **Setting:** 1–2 lines with a concrete detail (place, time, a number).
3. **Escalation:** 2–4 beats, each bigger than the last. One exaggeration joke.
4. **Pivot:** Arabic «تدري ليش؟» / «والسبب؟» / «لكن…», English "You see,". It leads into the real mechanism, often through an everyday analogy. **The light turns night-blue here.**
5. **Payoff:** short and ironic, on the very last words. The video ends on the last word.

Rules:
- **Sentences:** Arabic 6–12 words, English 8–15.
- **Numbers and years** are written as words, so the voice reads them right.
- **Foreign names** are spelled in Arabic letters for Arabic scripts.
- **Never describe what the viewer already sees.**
- **Facts:** the facts and their sources go at the top of `SCRIPT.md`.

Deliver all of this in one message:
- **The script**, in a copyable block, with the word count and the estimated length.
- **A voice block**, ready to paste into ElevenLabs. Details in `references/arabic.md`:
  - tashkeel on hard words only;
  - one or two Eleven v3 audio tags per paragraph;
  - parts split at sentence ends if it is over about 700 characters.
- **Recording tips**, in `references/arabic.md` → Voice.
- **The visual plan:** 4–6 lines, one per big shot.
- **The ask:** "لما يجهز الصوت ارفعه هنا وأنا أصنع الفيديو كامل."

## Stage 5: Build (after the voice is uploaded)
### 5.0 Setup (first time only, takes a few minutes)
- **Windows:** `powershell -ExecutionPolicy Bypass -File <skill>/tools/setup.ps1 -Project "$HOME/sa3ed-shorts"`
- **macOS/Linux:** `bash <skill>/tools/setup.sh ~/sa3ed-shorts`

The setup does five things:
1. Checks Node 18+, Python 3, ffmpeg and git, and says plainly what is missing.
2. Clones the MIT engine to `<project>/_engine/`.
3. Creates a Remotion project with `@remotion/three`.
4. Copies the templates to `src/videos/bridge/`, `scripts/` and `audio/`.
5. Installs the Python packages: numpy, scipy, pillow and faster-whisper.
6. Pins package versions that were tested together.
7. Applies the Sa3ed patch: `tools/patch_postkick.py`, without which every still comes out as a blank sky-blue page.

If something is missing, give the user the one exact install command and wait.
- **Big temp folder:** set `REMOTION_TMP` to a folder on a drive with 20+ GB free. Every bundle copies `public/` there.
- **Never disable TLS** or route around a proxy.

### 5.1 Timing
Run `python <skill>/tools/words.py voice.mp3 --script SCRIPT.txt --lang ar --out work/words.json`.
- It returns word timings and keeps the script's spelling, so a misheard dialect word can't change the text.
- **Check:** pauses fall at sentence ends, and total frames = round(duration × 30).

### 5.2 Shot plan (`work/PLAN.md`, before any code)
Write one row per shot: frames, words, place, light, camera, characters and poses, effects and SFX.
- **Frame 0** is already the hook image.
- **One shot per phrase.** Illustrate every sentence literally, and let the props carry the jokes.
- **Shot sizes:** vary them. Hook MCU → wide reveal → two-shot → insert close-up → reaction close-up → environment move for the payoff.
- **Cuts:** hard cuts only on a jump in place or time, with a 6-frame white flash. Prefer continuous camera moves.

### 5.3 Make the short (start from the template)
1. Copy `src/videos/bridge/` to `src/videos/<slug>/` and register a new composition in `src/Root.tsx`.
   - The copy is already patched. If a still ever comes out as a plain light-blue page, run `python <skill>/tools/patch_postkick.py src/videos/<slug>/Bridge.tsx`.
2. Rewrite these files:
   - `story.ts`: SHOTS, CAMS, KICKS, DOF and FOREGROUND.
   - the `build.ts` layout: the world.
   - the `cast.ts` roles: who stands where and does what.
   - new outfits and props in the same style.
3. Read the engine's own `SKILL.md` and `references/` before editing. It holds the measured look values, the gotchas and the readability traps.
   - **Keep its look values.** That's the style.
   - Change the story, not the look.
4. **No Kenney models?** `loadKit()` skips missing props. Build the world from primitives with painted canvas textures:
   - houses: boxes + roof prisms + painted plaster, brick or wood;
   - dunes: squashed spheres;
   - palms: cylinders + leaf cards.
   Kenney kits are CC0 (kenney.nl), so you can download them into `public/<slug>/kenney/` if you need them.
5. **Arabic text inside the world** (a sign, a label, a carved word):
   - Draw the whole string on a canvas with an Arabic-capable font, `direction = 'rtl'`.
   - Never draw letter by letter. Never add letter spacing. Never reverse the string.
   - 1–4 words, no tashkeel.
   - Zoom on it in the stills check.

### 5.4 Look check (always before the long render)
1. Render stills at each shot's middle, plus the key actions:
   - `node scripts/bridge-stills.mjs out/<slug>/x_ <frames> 0.5`
   - Make a sheet with `python scripts/sbs_sheet.py`, or a simple grid.
2. Fix these traps:
   - camera inside a wall;
   - a prop closer than ~2 m to the lens;
   - railings across faces;
   - mirrored or broken Arabic text;
   - a static hold of 4 frames or more;
   - missing ink.
3. Send the sheet to the user with a one-line summary per shot, and wait for "OK".

### 5.5 Sound
Use the engine's `audio/` synths. Rewrite the cue table for the story.
- **Ask once** (save the answer in channel.md): "تبي موسيقى خفيفة تحت الصوت، ولا مؤثرات بس؟"
  - **Effects only:** skip music.py.
  - **With music:** the score sits well under the voice.
- **SFX** go on real events only (whooshes on big moves, thunks, creaks, a sting on the twist), and stay under the voice.
- **Lock picture timing before making the sound.**

### 5.6 Render and deliver
1. Render in the background and report progress:
   `npx remotion render src/index.ts <Comp> out/<slug>/video.mp4 --codec h264 --crf 16`
   Add `--scale 1.3333` for 2K.
2. Mux the mix with `-map 0:v:0 -map 1:a:0`. Remotion writes a silent track.
3. QA with `python scripts/short_qa.py`. It catches black, white, frozen or pop frames. Fix anything it finds.
4. **Captions** (ask once, save the answer): "تبي كابشن على الشاشة؟"
   - If yes: Arabic word by word, whole words right-to-left in a bold Arabic font, lower-middle, inside the safe area.
5. Deliver the MP4 with a few lines in the user's language: what each shot shows.
   - Then offer the next idea from the list, or tweaks.

## 6. Character rules (from the engine, keep them)
- **Head:** bean head (h/w ≈ 0.93), dark plum ink, no blush.
- **Body:** about 3.5 head-heights tall, stick limbs about 0.055 of the head width, ink-dot hands.
- **Never frozen:** blinks every 0.5–2.3 s, idle sway, walk bob 3–7 %.
- **Cards are lit** by the scene light and cast a contact shadow. The world ink never outlines them.
- **The user's identity:** new outfits, colours and props per channel. Their host keeps the same outfit across videos, written in channel.md.

## 7. Files in this skill
| Path | What |
|---|---|
| `tools/setup.ps1`, `tools/setup.sh` | One-time project setup |
| `tools/patch_postkick.py` | Fixes blank frames from the post chain in Remotion (applied by setup) |
| `tools/words.py` | Word timings (faster-whisper) aligned to the script, Arabic-aware |
| `references/arabic.md` | Arabic script rules, the voice block, ElevenLabs settings and alternatives, RTL text and captions |
| `references/interview.md` | The exact Arabic wording of every question |
| `templates/channel.md` | The user's channel profile |
| `NOTICE.md` | Credits and licenses |
