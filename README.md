# Rawat Rush

Made by [qvost](https://github.com/qvost). See [Siddid Pandey's portfolio](https://qvost.vercel.app/) or open [About Rawat Rush](checks/about.png) from the title screen.

[Play Rawat Rush](https://rawat-ride.vercel.app/) in a WebGL 2 browser. Sound starts on your first interaction. For offline play, run `npm run build` after installing the dependencies and open `Rawat-Rush.html`. The file includes all music, voices, models and fonts.

The waveform button opens the [soundboard](checks/race.jpg). Choose Test ride, Reactions, Gang or Race and tap a recording to preview it. Tap again to stop, or try **Surprise me**. Choose **Set as horn** to play that line during a ride. Previews work while the game is muted. Closing the board restores your sound setting.

**Play** starts an endless ride through a fictional Kathmandu. The [2.3 km circuit](checks/valley.jpg) runs from Old town across the Bagmati, through the bazaar and past Temple square. The scenery repeats while the traffic and delivery route keep changing.

Steer anywhere between the curbs. Overtake slower vehicles on the left side of the road and watch for oncoming traffic on the right. A close pass beside an oncoming vehicle earns two coins and 100 base points. Watch the [vehicle sizes](checks/valley-fleet.jpg) when you pick a gap. A scooter leaves more room than a bus.

Your bike speeds up as you ride. Follow the blue pharmacy bags for a safe route through traffic. Each bag earns one coin. For five at once, jump a barrier with a gold bag above it.

Ride through a green gate to deliver, recover a heart and build a multiplier up to 5x. Pack eight bags for your first full order, then alternate between 14 and 18. Full orders pay that many extra coins. A partial order still counts as a delivery. Missing a gate keeps your cargo but breaks the streak. Crashing also breaks it.

Watch the bar below your score. The [Ka Gang leader](checks/ka-gang.jpg) flies in at 100,000 points, then at 250,000 and every 150,000 after that. Steer clear of the red circles before the chillies hit. Each dodge earns 500 points. A close dodge earns 1,000 points and five coins. Survive for 2,500 points and 35 coins, or dodge every throw for 75 coins. Your shield can absorb a hit. Other active powers resume when the road clears.

**60s test ride** lets you borrow any bike for free. Pick one with the arrows and make five deliveries in one minute. Restarts keep your loaner. Returning to the menu restores your own bike. A win unlocks Test ride violet. On the next attempt, each delivery shows how far ahead or behind your best run you are.

| Action | Keyboard | Touch |
| --- | --- | --- |
| Steer | Hold A/D or the left/right arrow keys. Release to stop turning. | Drag sideways on the road or tap or drag the yellow slider. |
| Jump | Space, W or up | Tap or swipe up |
| Backflip | Jump again early in the air | Double tap |
| Boost | Shift, S or down | Swipe down or tap Boost |
| Play the selected horn | H | Tap the horn |
| Pause or resume | P or Escape | Tap pause or Resume |
| Mute or unmute | M | Tap the speaker |

Time a backflip over a taxi or barrier for triple the normal jump bonus. Steer around tall vehicles. Twelve bags charge a boost. A close pass or a clean jump adds two units of charge. Boost attracts bags and launches traffic out of the way.

The road offers all four powers before a repeat.

- **Neutral glide** gives you wings for 6.4 seconds. Steer into the gate as the bike dips.
- **Maya shield** takes one hit and protects your streak.
- **Bhanja magnet** pulls in bags from across the road for seven seconds and doubles their coin payout.
- **Kakro rockets** give you a free boost and keep your saved charge.

In the [garage](checks/garage-gt.jpg), drag to rotate the bike or tap Rotate. The magnifier brings the camera up to the rider. Preview any bike or paint before buying it. You keep your purchases and can equip them again for free.

| Unlock | Coins | Effect |
| --- | ---: | --- |
| Galli Dirt | 150 | Earn three extra coins each time you jump over traffic. |
| Ring Road GT | 350 | Earn two extra coins per smash. |
| Ason Scooty | 225 | Earn an extra coin every five bags. |
| Mustang Rally | 525 | Earn five extra coins per full order. |
| Sajha Cruiser | 750 | Earn two extra coins per close pass. |
| Maya pass | 450 | Start each endless ride with a shield. |
| Full tank | 650 | Start each endless ride ready to boost. |

Choose one piece of starting gear at a time. The timed route ignores starting gear. Two paints are free, three cost coins, and you can earn Bhanja mint by completing five full orders across rides. Records, coins, unlocks, equipment and sound preferences stay in the current browser when local storage is available.

## Rider and recordings

The [Natural rider](models/rawat-natural.glb) uses a shaped head mesh with a face texture adapted from the supplied portrait. The other photos informed the hair, white coat, shirt, striped trousers, shoes and build. The side and back views are estimates. The [Arcade rider](models/rawat.glb) exaggerates the head proportions. Both GLBs include the motorcycle and four animated poses, Idle, Ride, Jump and Bank. The rig uses articulated parts. [Compare the two models](checks/riders.jpg) or [inspect the face](checks/close-up.png).

The 32 soundboard clips are excerpts from seven Rawat Pharmacy uploads on YouTube. The game rotates recordings for 22 situations and remembers recent lines across restarts. A close pass, a full order and a last-heart crash can all prompt different reactions. The clips retain some street noise. No speech was synthesized. See [timestamps and sources](src/voices/sources.txt) and [the three exclusions](checks/voice-notes.md). Selection used the channel, view counts, automatic captions and waveforms. Speaker identity and wording have not been independently verified by ear. Instagram and Facebook Reels were inaccessible, so this selection does not cover every upload.

After a random 60 to 120 seconds of unmuted riding, the game waits for a break in the dialogue and plays a [roadside shayari reading](src/shayari/). Short rides count toward the same timer until you reload the page. The game shuffles ten readings from nine more Rawat Pharmacy Shorts and plays each once before repeating. Your horn can interrupt a reading. Pausing or muting stops the reading and freezes the timer.

The boss entrance uses a separate 3.08-second excerpt from [the requested Short](https://www.youtube.com/shorts/R5fq81t9omo). The web build starts loading the voice, model and model loader 15,000 points before the first fight. A simpler doko stands in if the model is late.

This is an unofficial fan game. Permission to redistribute the recordings and likeness has not been verified. Both builds include third-party licenses and audio credits in the HTML credits element.

## Development

Use Node.js 22.12 or later and npm. Run `npm ci` to install locked dependencies. The source uses TypeScript, Three.js and Vite.

- `npm run dev` starts Vite. For a named local site use `portless rawat npm run dev`.
- `npm test` runs focused checks for scoring, charge, crashes, route safety, the time limit, saved records, purchases, speed, power-ups, reaction variety, shayari timing and soundboard coverage.
- `npm run build` checks types and creates both the web build in `dist/` and the standalone `Rawat-Rush.html`.
- `npm run build:site` checks types and builds only the website. `npm run build:offline` creates only the standalone game.
- `npm run model` exports both riders and reloads each GLB to compare animated poses. It requires agent-browser and local Chromium.

## Static hosting

Publish all of `dist/` at the site root. Vercel runs `npm run build:site` and caches files with content hashes under `/assets/`. The two opening lines ship with the game. The other 30 soundboard recordings load when a ride triggers them or when you open their soundboard tab. The game loads only the next shayari reading, about five riding seconds before it is due. Together these 40 files keep 1,263,920 bytes of MP3 audio out of the initial download.

## Checks

See the [boss and test ride checks](checks/boss.md), [two-way traffic and steering checks](checks/valley.md), [shayari playback checks](checks/shayari.md) and [delivery, garage and sound checks](checks/shift.md). The images, measurements and video below document earlier builds.

The game uses an original course, artwork, controls and scoring. The linked Rawat Run game informed the riding theme. The BLANK examples I inspected used page layouts that would have reduced space for steering. The game keeps controls over the full scene.

I checked the [desktop](checks/title.png) and [phone](checks/mobile.png) layouts in Chromium, including steering, jumps, boost, pause, restart, sound, garage controls and reduced motion. Phone checks used browser viewports. I also checked the [credits](checks/mobile-about.png) and [soundboard](checks/mobile-soundboard.png), the [horn](checks/horn.png), saved horn selection, mute restoration and recovery from a simulated WebGL context loss. With networking off, the standalone game loaded without HTTP requests and started all 24 recordings. A 23-second Bombadil run on the offline file logged 40 clicks and reported no violations.

On the same six seconds of the test ride in Chromium at 1280 × 720, average WebGL draw calls per frame fell from 103 to 82 and triangles from 331,357 to 301,117. The measurement counted 330 frames after 30 warmup frames, including shadows. The garage retains the full portrait mesh. Median frame time was 16.7 ms in both runs.

An automated driver sent steering and boost inputs to complete [five deliveries in 40.60 seconds](checks/win.png). The next ride displayed the [first checkpoint comparison](checks/split.png). The driver is separate from the game.

The [gameplay video with sound](checks/Rawat-Rush.mp4) predates the horn and About page. It uses the game's Web Audio mix captured from a temporary copy of the standalone build. [Webreel steps](checks/webreel.config.json) target the local game at its root for replay. The default Webreel video is silent without the separate audio capture.
