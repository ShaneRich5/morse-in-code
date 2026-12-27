# Morse in Code

Type a sentence and watch it turn into Morse code, then play it. Paste Morse to
turn it back into words.

When you want to read it without help:

- **Learn** has 20 short lessons, two characters at a time. Hear a letter, see
  it, send it, then spell words with the letters you know.
- **Practice** drills letters or words four ways: listen, read, watch a lamp, or
  key them yourself and get feedback on your rhythm.

The lamp stays below three flashes a second, the safety limit for photosensitive
epilepsy. Progress is kept in your browser and goes nowhere else.

https://shanerich5.github.io/morse-in-code/

It installs to a phone's home screen and works offline. On Android and desktop
Chrome, use **Install the app** in the sound settings. On iPhone, use Share, then
Add to Home Screen.

## Sending between phones

**Signal** sends a message from one phone to another with nothing in between: no
server, no accounts, no internet. It's best effort.

| Sent as | Read by | Works on |
| --- | --- | --- |
| Sound | The other phone's microphone | Any modern phone or laptop |
| Light | A person | Any screen |
| Buzz | The other phone's motion sensor, touching | Sending: Chrome on Android. Feeling: Android and iPhone |

No iPhone browser lets a page vibrate the phone, so iPhones can receive a buzz
but not send one.

Messages open with the real start signal (KA, `-.-.-`) and close with the real
end signal (AR, `.-.-.`), so the listener can tell a message from noise. It reads
Morse from anywhere else too, such as a recording.

## Working on it

```sh
npm install
npm run dev
npm test
```

Then open http://localhost:3000/morse-in-code/.

Microphones and motion sensors need https. `localhost` counts, but to try two
phones, use the deployed site.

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

## The tour

The tour for each page is in `src/lib/tours.ts`: which part of the page to point
at, and what to say. It's shown with [driver.js](https://driverjs.com). The front
page and Signal start theirs on a first visit, and the question mark in the
header replays any of them.

## Hosting

Built with Next.js and exported as static files, since GitHub Pages has no
server. After the export, `scripts/build-service-worker.mjs` adds the offline
copy. Pushing to `main` builds and deploys it.
