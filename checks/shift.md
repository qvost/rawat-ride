# Rawat Rush ride checks

December 26, 2026. These checks cover the local game. The desktop and phone layouts ran in Chromium with disposable browser storage. The phone checks used browser viewports.

## Rides and purchases

- The [number on the speedometer](maya.jpg) comes from the bike's current speed. In an endless simulation at 60 steps per second with traffic and pickups removed, it read 43 km/h at the start, 68 at 100 m, 87 at 500 m, 101 at 1 km, 114 at 2 km and 127 at 5 km. Ordinary cruising approaches 140 km/h. Boost still adds speed. The 60-second course keeps its own pace.
- A separate 5.5 km simulation followed the bag trail past moving traffic and reached every clinic. The route offered all four powers before repeating one. Automated tests also finished the timed course at 24 and 60 steps per second.
- In a [timed run](shift-win.jpg) at 360 × 740, a temporary driver sent 29 steering and boost inputs. The rider delivered five full orders in 44.11 game seconds with three hearts, earned 256 coins and unlocked both prize paints. Buying Galli Dirt left 106 coins after reload. The driver and playback counters only ran in a test copy.
- A separate reduced-motion check started with an older save holding 950 coins. Buying [Galli Dirt](garage-dirt.jpg), [Ring Road GT](garage-gt.jpg) and Maya pass emptied the wallet. Full tank was then unaffordable. Switching back to Galli Dirt cost nothing. Reload kept both bikes, the pass, paint ownership and the old best score. Starting and restarting endless mode gave the rider a shield. The timed ride started without it. A separate check at 320 × 568 confirmed that Full tank starts endless mode with boost available.

## Recordings and cues

The [Race board](race.jpg) adds eight recordings. Each of the 32 clips has a ride trigger. The rotation tracks actual starts so a canceled request still has a chance on the next ride. In the timed run above, Web Audio started 15 lines, 14 distinct. The two rocket pickups played `kakra-original` and `surprise`. The two glides played `neutral` and `hold`. The exact mix varies with the route, driving and decode time.

- In [On Neutral to Rawat Pharmacy](https://www.youtube.com/watch?v=ceXGDDC9eyc&t=104s), the rider doubts he can coast all the way. The game gives him [folding wings](glide.jpg) and cuts the engine revs while he coasts.
- The chase in [Fz V.3 Vs Ronin 225](https://www.youtube.com/shorts/MdJ80pj_-M0) supplied the impatient calls for traffic and speed. The passenger warning around 81 seconds and the blue bag in the supplied photo inspired the [Bhanja magnet](magnet.jpg).
- The rider explains a turn about 97 seconds into [the test ride](https://www.youtube.com/shorts/MVdntdRfGRM). That line can now play on a backflip. The [Maya sign-off](https://www.youtube.com/shorts/hdTQTPwo30w) inspired the shield.

The powers are game inventions. [Clip timings and credits](../src/voices/sources.txt) use the uploader's public videos, automatic Nepali captions and waveform checks. Wording and speaker identity still need confirmation by ear. Permission to redistribute the clips has not been established.

## Startup and rendering

- The web build inlines two greetings and keeps 30 MP3s totaling 581,640 bytes separate. With networking disabled, the standalone file reloaded to the menu, loaded all eight Race waveforms, played Neutral, cleared its highlight, resumed a paused ride and banked five coins on exit. Reload showed 922 coins, up from 917.
- The music now renders in a worker. In a cold 320 × 568 Chromium run with software WebGL, the loop started 91 ms after the click. The earlier timer-based version took 24.6 seconds on a cold run. These are single observations on this host. With a seeded noise source the worker and fallback produced identical left and right samples.
- All four cases in [the delayed horn check](../tests/slow-horn.browser.js) passed on the standalone game. A pending or failed request left music at 0.8 gain. Mute kept the master at zero. Restart played the 1.444-second greeting instead of the late horn. After speech, music recovered above 0.799 in each case.
- [Pharmacy before and after](pharmacy.jpg) uses a side camera for inspection. The windows now open onto recessed counters, shelves and a shopkeeper. At a matched 1280 × 800 view the street and shop pass kept 55 draw calls and six textures. Triangles rose from 200,920 to 210,286. This comparison isolates scenery and excludes the new ride effects.
- The garage uses separate preview and purchase controls. The press-and-release selection in [Action Wheel](https://experiments.thisiswhitespace.com/action-wheel) would make it easy to buy by accident. The BLANK garage component needed a different rendering stack, and authenticated registry source access was unavailable. The two bike models use the game's existing rider rig.
- A 60-second Bombadil pass on the offline file logged 74 clicks and no property violations. The time limit ended the last reload. Earlier and final traces stayed outside the game. The standalone build contains no test driver.
