# Two-way traffic and free steering

[Four districts](valley.jpg) · [Phone layout](valley-mobile.jpg) · [All 30 traffic models](valley-fleet.jpg)

The fictional route stretches 2,304 m across 96 blocks. The scenery repeats, while the endless ride generates new traffic, roadworks and bag trails. Traffic in the left lane travels with Rawat. Vehicles on the right approach him. A close oncoming pass awards two coins and 100 points before the streak multiplier.

The district images come from a temporary replay build. It used the game's simulation and camera, followed the next blue bag and held the scene at selected distances. The vehicle sheet renders the game meshes individually. Each model fills its own space, so their sizes on the sheet are relative to the frame. In play the scooter is 0.88 m wide and the deluxe coach is 2.60 m wide.

## Checks on December 26, 2026

- Both builds and all 31 unit tests passed. The 24 and 60 fps simulations finished the timed route. A separate driver made five left, right or release decisions per second without boosting and finished all five deliveries in 50.69 seconds.
- A 60 fps simulation followed the next bag, power or gate in 600 endless rides of 5.5 km each. It delivered at all 13,200 clinics with zero crashes, missed gates, shield saves or vehicle smashes. None of 30 riders parked on the center line completed that distance. These checks establish that the trail is passable. They do not measure human difficulty.
- Each of the 30 models has unique geometry. The wheel bottoms and mesh dimensions agreed with the collision data within 0.000001 m. The models average 2,026 triangles each. Wheels are fixed to the traffic bodies. For each of the first six long rides, every complete rotation in both directions included all 30 models.
- A close pass on the outside of a Ring Road bus could hide the bike. The chase camera now follows lateral movement more closely. A vehicle fades where it crosses the view of the bike. I checked the pass again from both sides, along with each curb in portrait orientation.
- Chromium at 390 × 844 accepted held keys, release, a road drag and the steering slider. The bike stayed at the same position when I paused with the left arrow held, released it during pause and resumed. All four checks in `tests/pause-gesture.mjs` passed, including recovery after simulated WebGL loss. The delayed horn played once and the music returned to its normal level.
- With networking disabled and reduced motion enabled, Chromium loaded the standalone game at 360 × 740, started a ride, accepted steering and paused with zero HTTP requests. A separate 25-second Bombadil session recorded 39 clicks and reported no property violation. The browser driver disconnected at the time limit. Phone checks used Chromium viewports. Physical devices remain untested.

## Control choices

[Karl Koch's interaction examples](https://karlkoch.me/writing/10-principles-for-fluid-ui) informed the direct drag gesture. Reversing a drag immediately changes the target, even at the curb. The [Vercel interface guidelines](https://vercel.com/design/guidelines) informed the tap alternative and keyboard support. A native range input lets the player choose a position without dragging across traffic.
