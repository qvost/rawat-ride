# Rawat Rush

Made by [qvost](https://github.com/qvost). See [Siddid Pandey's portfolio](https://qvost.vercel.app/) or open [About Rawat Rush](checks/about.png) from the title screen.

[Play Rawat Rush](https://rawat-ride.vercel.app/) in a WebGL 2 browser. Sound starts on your first interaction. For offline play, run `npm run build` after installing the dependencies and open `Rawat-Rush.html`. The file includes all music, voices, models and fonts.

The waveform button opens the [soundboard](checks/soundboard.png). Choose Test ride, Reactions or Gang and tap a recording to preview it. Tap again to stop, or try **Surprise me**. Choose **Set as horn** to play that line during a ride. Previews work while the game is muted. Closing the board restores your sound setting.

**Play** starts an endless ride through a fictional Kathmandu. Follow the coins to find gaps in traffic. Green pharmacy gates complete a delivery, restore a heart and increase your multiplier up to 5x. Missing a gate or crashing breaks the streak.

**60s test ride** gives you one minute to make five deliveries on a repeatable route. A win unlocks Test ride violet. On the next attempt, each delivery shows how far ahead or behind your best run you are.

| Action | Keyboard | Touch |
| --- | --- | --- |
| Steer | A and D or left and right | Swipe sideways or tap the arrows |
| Jump | Space, W or up | Tap or swipe up |
| Backflip | Jump again early in the air | Double tap |
| Boost | Shift, S or down | Swipe down or tap Boost |
| Play the selected horn | H | Tap the horn |
| Pause or resume | P or Escape | Tap pause or Resume |
| Mute or unmute | M | Tap the speaker |

Time a backflip over a taxi or barrier for triple the normal jump bonus. Steer around buses and vans. Twelve coins charge a boost. A close pass or a clean jump adds two units of charge. Boost attracts coins and launches traffic out of the way. Pick up a kakro to fire the cucumber rockets and keep your saved charge.

In **Garage**, drag to rotate the bike or use the Rotate button. The magnifier brings the camera up to the rider. Two paints are free, three cost coins and the sixth is the test ride prize. Records, coins, paint and sound preferences stay in the current browser when local storage is available.

## Rider and recordings

The [Natural rider](models/rawat-natural.glb) uses a shaped head mesh with a face texture adapted from the supplied portrait. The other photos informed the hair, white coat, shirt, striped trousers, shoes and build. The side and back views are estimates. The [Arcade rider](models/rawat.glb) exaggerates the head proportions. Both GLBs include the motorcycle and four animated poses, Idle, Ride, Jump and Bank. The rig uses articulated parts. [Compare the two models](checks/riders.jpg) or [inspect the face](checks/close-up.png).

The 24 voice clips are excerpts from seven Rawat Pharmacy uploads on YouTube. The test ride request starts the challenge. A close pass by a taxi can trigger "Agadi taxi!" The cucumber line plays when you pick up the kakro and fire the rockets. The clips retain some street noise. No speech was synthesized. See [timestamps and sources](src/voices/sources.txt) and [the three exclusions](checks/voice-notes.md). Selection used the channel, view counts, automatic captions and waveforms. Speaker identity and wording have not been independently verified by ear. Instagram and Facebook Reels were inaccessible, so this selection does not cover every upload.

This is an unofficial fan game. Permission to redistribute the recordings and likeness has not been verified. Both builds include third-party licenses and audio credits in the HTML credits element.

## Development

Use Node.js 22.12 or later and npm. Run `npm ci` to install locked dependencies. The source uses TypeScript, Three.js and Vite.

- `npm run dev` starts Vite. For a named local site use `portless rawat npm run dev`.
- `npm test` runs focused checks for scoring, charge, crashes, route safety, the time limit, saved records, paint unlocks, reaction variety and soundboard coverage.
- `npm run build` checks types and creates both the web build in `dist/` and the standalone `Rawat-Rush.html`.
- `npm run build:site` checks types and builds only the website. `npm run build:offline` creates only the standalone game.
- `npm run model` exports both riders and reloads each GLB to compare animated poses. It requires agent-browser and local Chromium.

## Static hosting

Publish all of `dist/` at the site root. Vercel runs `npm run build:site` and caches files with content hashes under `/assets/`. The two opening lines ship with the game. The other 22 recordings load when a ride triggers them or when you open their soundboard tab. This defers 419,288 bytes of MP3 audio until needed.

## Checks

The game uses an original course, artwork, controls and scoring. The linked Rawat Run game informed the riding theme. The BLANK examples I inspected used page layouts that would have reduced space for steering. The game keeps controls over the full scene.

I checked the [desktop](checks/title.png) and [phone](checks/mobile.png) layouts in Chromium, including steering, jumps, boost, pause, restart, sound, garage controls and reduced motion. Phone checks used browser viewports. I also checked the [credits](checks/mobile-about.png) and [soundboard](checks/mobile-soundboard.png), the [horn](checks/horn.png), saved horn selection, mute restoration and recovery from a simulated WebGL context loss. With networking off, the standalone game loaded without HTTP requests and started all 24 recordings. A 23-second Bombadil run on the offline file logged 40 clicks and reported no violations.

On the same six seconds of the test ride in Chromium at 1280 × 720, average WebGL draw calls per frame fell from 103 to 82 and triangles from 331,357 to 301,117. The measurement counted 330 frames after 30 warmup frames, including shadows. The garage retains the full portrait mesh. Median frame time was 16.7 ms in both runs.

An automated driver sent steering and boost inputs to complete [five deliveries in 40.60 seconds](checks/win.png). The next ride displayed the [first checkpoint comparison](checks/split.png). The driver is separate from the game.

The [gameplay video with sound](checks/Rawat-Rush.mp4) predates the horn and About page. It uses the game's Web Audio mix captured from a temporary copy of the standalone build. [Webreel steps](checks/webreel.config.json) target the local game at its root for replay. The default Webreel video is silent without the separate audio capture.
