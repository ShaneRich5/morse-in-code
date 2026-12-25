# Morse in Code

Type a sentence and watch it turn into Morse code, then play it. Paste Morse to
turn it back into words.

https://shanerich5.github.io/morse-in-code/

## Working on it

```sh
npm install
npm run dev
npm test
```

Then open http://localhost:3000/morse-in-code/.

## How the engine works

Everything about Morse itself is in `src/lib`, with no UI attached.

- `morse.ts` translates, and works out when each mark starts and ends.
- `audio.ts` plays that timing as sound, buzzes and marks on a paper tape.
- `tone-listener.ts` measures 17 pitches every 5 ms with the Goertzel
  algorithm. A Morse tone puts nearly all its energy in one pitch; voices and
  clatter don't. That is how it picks a beep out of a noisy room.
- `buzz-listener.ts` does the same job for a phone vibrating against this one,
  using motion readings that arrive only about 60 times a second.
- `decoder.ts` works out the sender's speed from the marks themselves, allows
  for echo, and rereads the whole message as it grows, so early mistakes correct
  themselves.

The tests include simulated rooms (noise, echo, someone talking) and simulated
buzzing phones, in `src/lib/__tests__/simulate.ts`.

## Hosting

Built with Next.js and exported as static files, since GitHub Pages has no
server. Pushing to `main` builds and deploys it.
