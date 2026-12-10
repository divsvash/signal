# One packet, end to end: 1G to 5G

An interactive scene that follows one short message, "hi this is how a packet
travels", from the phone in your hand to a server and back, showing what the
same journey costs on 1G, 2G, 3G, 4G, 5G and Wi-Fi.

Seven numbered stops. Pick a generation from the tabs and every stop re-reads
itself for that radio: the air interface, the channel, the bytes on the air, the
latency. Each stop also has an "Inside this stop" panel with the numbers behind
it (header sizes, symbol rates, resource blocks, where the milliseconds go).

## Running it

    npm run dev        # then open /journey/
    npm run build      # emits dist/journey/ alongside the original scene
    npm run test:journey

This lives in the `signal` repo next to the original scene, at `/journey/`. The
root page is untouched: `vite.config.js` lists both HTML entries, so the build
emits `dist/index.html` for the original scene and `dist/journey/index.html` for
this one. three.js comes from the repo's own `three` dependency.

## Architecture

    index.html           the page: stage, step list, card, controls, panel
    src/main.js          entry: boots the scene
    src/style.css        all styling, scoped under .sj3-root
    src/content/         the words and numbers (no rendering)
      generations.js     the six radios: band, bandwidth, rate, latency, air tag, notes
      steps.js           the seven stops: title, card body, three header rows
      inside.js          the depth panel per stop, per generation
    src/lib/             pure helpers
      math.js            clamp, fitDistance, easing
      text.js            the message, and its UTF-8 byte length
    src/scene/           the three.js scene, one concern per file
      index.js           boot: measure, wire the controls, start the loop
      stage.js           renderer, camera, canvas, resize and pixel ratio
      camera.js          camera fitting and the orbit controls
      layout.js          where everything sits: site x, mast heights, stop points
      route.js           the path the packet takes at each step, in world units
      packet.js          the travelling message, its trail, and its 1G wave form
      world.js           the static geometry: ground, the per-generation tower, path, markers
      air.js             the hop between handset and antenna, drawn differently per generation
      primitives.js      small mesh helpers (box, tube, glow)
      air-diagram.js     the per-generation air interface drawing in the card
      card.js            the step card: number, title, body, header rows
      labels.js          DOM label overlay, kept in sync with 3D positions
      panel.js           the "Inside this stop" overlay
      tour.js            moving between stops, and the play/pause state
      loop.js            the frame loop and the animation clock
      state.js           current step and generation, plus subscribers

Rules the code follows:

* content files hold data and return strings; they never touch the DOM or three.js
* `scene/index.js` is the only module the app imports, and it boots on import
* helpers in `lib/` are pure, which is what the tests cover
* one source of truth for the current step and generation (`state.js`)
* the depth panel's per-generation values are resolved in `content/inside.js`,
  so the renderer only ever sees plain strings

## The air, generation by generation

The side panel can say "OFDMA" and nobody sees it, so the scene draws the radio
mechanic itself, in `scene/air.js`, picked by `shape` in `content/generations.js`:

    1G  wave    one fat analog sine, no gaps: one call on one pair of frequencies
    2G  slots   one burst inside a ruler of eight timeslots, yours lit
    3G  band    four traces spread across the hop: everyone on the 5 MHz at once, told apart by code
    4G  lanes   a comb of eleven parallel subcarrier lanes, one of them carrying the packet
    5G  beam    a beam that leaves the antenna narrow and arrives wide, with short slots inside it
    Wi-Fi shared a short hop, with a laptop two metres away contending for the same channel

The antenna hardware changes with it: one plain panel on 1G, two on 2G, a radio
unit hung on the mast on 3G, element-array panels and a baseband cabinet on LTE,
a shorter mast with two small cells on 5G, a router on a shelf for Wi-Fi. Mast
heights differ too, so the hop itself is a different length and angle.

## Tests

`npm test` covers the pure parts and the content:

* byte counting (the card claims 31 bytes; the test holds it to that)
* camera fitting and easing
* every step, for every generation, produces a card body and three header rows
* every depth panel, for every generation, resolves to plain strings
* an unknown step throws instead of rendering an empty panel
* every route for every step and generation: it ends on its stop, the legs join
  up, the backhaul leg runs along the wire, and the reply comes back to the phone
* the packet's stops sit in front of the tower, core and server, never inside them
* every generation draws its own air shape, and no two share one

The geometry and the routes are unit-tested (`test/route.test.mjs`); the
rendering is verified visually, at desktop and phone widths, generation by
generation.

## Limits

* the numbers are representative, not measured: real throughput depends on
  signal, load and the operator's configuration
* 1G carried no data at all, so the message cannot exist on it; the scene shows
  the voice circuit instead of pretending otherwise
* one path is drawn (phone, tower, core, server); handover between towers, Wi-Fi
  roaming and the return path's own scheduling are described, not animated
* desktop-first layout; on a phone the step list collapses and the card sits
  under the scene, one stop at a time
