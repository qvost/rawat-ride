# Roadside shayari playback

Tested December 26, 2026 in Chromium using phone-sized viewports. The browser checks observed Web Audio sources, playback times and gain values. Ride time below is the sum of active frame intervals capped at 110 ms per frame, as in the game.

- **Web build, 360 × 740.** The menu requested no shayari. After four restarts about 14 seconds apart, the browser requested just one 55,484-byte clip at 63.29 seconds of riding. The 5.46-second reading started at 68.24 seconds and finished during play. Music gain went from 0.8 to 0.176 and recovered to 0.799.
- **Offline file, 375 × 735.** With networking disabled, a 7.908-second reading started at 68.75 seconds of riding. Pressing the horn cut it short after 0.843 seconds of audio time. The selected 2.012-second horn played and music gain returned to 0.795. The file made no HTTP requests.
- **Interruption checks.** A separate test build exposed the mixer and ride to the driver. With traffic frozen and the countdown advanced for each draw, all ten different clips started in one rotation. Pause and mute each kept 35 seconds on the timer through a simulated 49-second update. A delayed download completed during pause and started once on resume. Muting stopped speech and unmuting restored the music. Restart played only the greeting.

The [scheduler tests](../tests/shayari.test.ts) check three rotations, the delay before loading, a busy voice channel and recovery from a failed request. All ten MP3s matched their web files and the embedded offline audio byte for byte. Both builds include the [sources, timestamps and limits of the audio checks](../src/voices/sources.txt).
