# Sonora

Sonora is an ear training game for notes, chords and scales. Practice with piano, acoustic guitar or violin sounds and match pitches on your own instrument using a microphone. Switch between Spanish solfège and English letter names using the language link in the header.

## Play

- **Guess the sound** — Listen to a note or a chord. Pick the matching piano key and, for chords, the chord quality. Scores start at 100 per round. Each semitone of distance within the octave costs 15 points, and the wrong chord quality or octave costs 30. The minimum score is zero.
- **Repeat the scale** — Listen up to three times per round and play eight notes on the on-screen piano. The octave changes automatically when you wrap around. Each completed or aborted attempt uses one of five tries. Correct sequences earn 100, 80, 60, 40 or 20 points. Five misses reveal the solution and score zero.
- **Play the note** — Connect a microphone, listen to the reference, then play one note at a time. A correct answer earns 100, 70 or 40 points on successive attempts. After three misses, the game awards zero and advances automatically.
- **Read the note** — Identify the written pitch on the piano without an audio cue. Any octave works. A correct answer earns 100 points and each semitone of error costs 15.
- **Test mic** — Check the detected note and octave without affecting your score. Hold each note briefly and leave a short pause before repeating it.

Each game lasts ten rounds. Changing difficulty starts a new game.

## Utilities

- **Metronome** — Set 30–240 BPM with the slider, single-step controls or tap tempo. Choose 2/4, 3/4, 4/4 or 6/8. In 6/8 the click follows eighth notes, with an optional secondary accent on the fourth click.
- **Acoustic guitar tuner** — Pluck a single open string. Auto mode follows the nearest of E2, A2, D3, G3, B3 and E4. Select a string manually when tuning from farther away. The meter shows frequency and cents relative to standard tuning at A4 = 440 Hz. Green means within five cents.

The metronome keeps playing in other browser tabs unless the browser or device suspends audio. Switching tools stops playback. The microphone disconnects when you switch tools or hide the tab.

## Difficulty

| Level | Guess the sound | Play the note |
| --- | --- | --- |
| Easy | Seven natural notes, major chords with natural roots, unlimited replays | Seven natural notes in any octave |
| Intermediate (default) | Twelve notes, major and minor chords, unlimited replays | Twelve notes in any octave |
| Advanced | 24 notes across two octaves or four chord types (major, minor, diminished and dominant seventh), one replay per round | Match the note and octave from C4 to B5 |

Staff reading has four levels. Easy uses natural notes in treble clef. Intermediate alternates between treble and bass clefs. Advanced adds sharps and flats. Expert includes up to two ledger lines above and below the staff.

Scale practice starts with major and natural minor scales on seven natural tonics. Intermediate adds harmonic minor and Dorian on all twelve tonics. Advanced adds Lydian and Mixolydian. All levels allow three listens per round.

The microphone game allows unlimited replays. Enharmonic pairs such as C♯ and D♭ share the same pitch. Use the ♯ / ♭ switch to choose a spelling independently of difficulty.

## Run locally

Serve the static files from the repository root with Python 3.

    python3 -m http.server 8000 --directory dist

Open [Spanish](http://localhost:8000/) or [English](http://localhost:8000/?lang=en). No application build or server-side code is required. Deploy the contents of the dist directory over HTTPS for microphone access outside localhost.

## Microphone and privacy

Sonora uses the Web Audio API to estimate pitch on the device. It does not record or upload microphone audio. Input is ignored while the reference plays. The microphone disconnects when you leave the section or hide the tab. Use headphones and a quiet room for the best results. Background music, chords, very short notes and sustained overtones can affect recognition. Pitch detection assumes A4 = 440 Hz.

## Tests

Use Node.js 20 or newer. Run the following from the project root.

    npm ci
    npm test

The tests use synthetic tones and a simulated DOM. Verify microphone permissions, sound output and input sensitivity on physical devices before a public release.

## Credits

- Staff symbols use outlines from [Bravura](https://github.com/steinbergmedia/bravura) by Steinberg Media Technologies under the [SIL Open Font License](dist/Bravura-LICENSE.txt).

- Instrument samples from [Tone.js Instruments by nbrosowsky](https://github.com/nbrosowsky/tonejs-instruments), distributed under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). The excerpts were trimmed, normalized and converted to mono MP3. Playback adjusts pitch to cover the full range.
- [DM Sans](https://github.com/google/fonts/tree/main/ofl/dmsans) is distributed under the [SIL Open Font License](dist/OFL.txt).
