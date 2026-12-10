# Arabic: script, voice, text

## Dialect
- **Default:** a light white dialect that every Arab understands (هذا، تحتاج، كيف، الحين، كثير). Avoid strongly local words.
- **When the user writes in a dialect,** write in that dialect, for example Egyptian, Gulf, Iraqi or Levantine.
- **After the script,** add one line: «تبيه بلهجة ثانية أو فصحى؟ اكتبها وأعيد كتابته.»
- **Never mix** fusha and dialect in one script.

## Script rules
- **Sentences:** 6–12 words. Short sentences hit harder.
- **Numbers as words:** «خمسة وعشرين يوم», not «25 يوم».
- **Punctuation for the voice:**
  - «،» and «.» for breaths;
  - «…» before a reveal;
  - «؟» for questions.
- **Pivot words:** «تدري ليش؟»، «والسبب؟»، «لكن…»، «والمفاجأة؟».
- **The last sentence is the twist.** No "subscribe" inside the short.

## Voice block (paste into ElevenLabs)
- **Model: Eleven v3** (older models read the [tags] aloud).
- **Tashkeel** only on names and words with more than one reading. Too much tashkeel makes the voice stiff.
- **Audio tags** in English, one or two per paragraph, only where they fit: [curious] [excited] [serious] [whispers] [dramatic pause] [laughs softly].
- **Split into parts** (أ، ب، ج…) at sentence ends when the text is over about 700 characters. Then generate part by part and check each.
- **Settings to start from:**
  - Stability: **Natural** (about 50 %);
  - Speed: **0.95–1.05**;
  - a deep, warm Arabic narrator voice.
  Try the first two sentences before generating everything.
- **Export:** MP3 44.1 kHz or WAV, no music.

## Voice: tools (best first)
1. **ElevenLabs** (elevenlabs.io): the best Arabic quality and tags. Recommended.
2. **Google AI Studio, Gemini TTS** (aistudio.google.com): free to try. You describe the tone in plain words.
3. **MiniMax Audio** (minimax.io/audio): strong Arabic voices and voice cloning.
4. **Fish Audio** (fish.audio): community voices, cloning.
5. **The user's own voice** (phone + a quiet room): the most human. Remove the tags and tashkeel before recording.

Check every tool's current terms and plan for commercial use before monetising.

## Arabic text in the picture
- **Draw whole strings, never letter by letter:** canvas `ctx.direction = 'rtl'`, an Arabic-capable font (for example Alexandria, Cairo, Lalezar or Readex Pro from Google Fonts, all OFL), and the right text alignment.
- **Never** add letter spacing, reverse the string, or use a Latin-only font. Those break the joining.
- **Signs:** 1–4 words, no tashkeel, and an unlit or emissive material so the side light doesn't grey them out.
- **Captions** (only if the user wants them):
  - one or two words at a time, timed to `words.json`;
  - bold Arabic font, white with a thin dark outline;
  - lower-middle, inside the safe area (above the bottom 20 %);
  - whole words only, right-to-left.
