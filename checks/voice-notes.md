# Voice clip review

On December 23, 2026, I compared the first 15 cuts with nearby Nepali automatic captions from the 10 uploads listed in [sources.txt](../src/voices/sources.txt). The captions suggest that the narrator speaks all 15 lines. I excluded three cuts from the game and soundboard because they came close to a change of speaker.

| Clip | What to check | Alternative |
| --- | --- | --- |
| `kakra` | Someone in the crowd appears to say the same word at 67.72 seconds. The cut starts at 68.259, just before the narrator addresses the audience at 68.32. Check the opening for overlap. | `kakra-original` |
| `test-short` | The request for a test ride follows a short answer. The last word could be part of the question or an answer from the owner. | `test-ride` |
| `no-brakes` | The rider repeats a warning. The cut ends at 4.098 seconds and the captions mark a reply at 4.20. Check the final syllable. | `brake` |

The other 12 cuts have clearer context. The five lines in the downhill ride follow the narrator's progress toward the pharmacy. The rider discusses braking and overtaking in `brake` and `boost`. In `para`, `pickup` and `bye`, the narrator continues a running commentary. In `test-ride` and `kakra-original`, the first marked reply comes after the cut.

The second selection added 12 clips from five of the same uploads. They cover a taxi warning, a passenger warning, commentary about the bike, reactions to the race and a sign-off. I checked the uploader, nearby dialogue, automatic caption timings, waveform boundaries and decoded levels. The new clips measured between -16.77 and -16.41 LUFS, with true peaks at or below -1.40 dBTP. Each of the 24 included clips has its own soundboard button.

Automatic captions can miss speaker changes and word boundaries. No source video frames were available locally. I did not verify the speaker or wording by ear. Permission to redistribute the clips remains unconfirmed.
