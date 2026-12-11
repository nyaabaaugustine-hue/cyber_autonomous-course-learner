# Getting the teaching content out of a lesson

Read this in Phase 3. The aim is the *explanation*, including why the instructor does something, not
just the words.

## 1. Priority of sources

1. **Course transcript / downloadable notes.** Look for a "Download transcript", "Resources",
   "Attachments" or "Lesson notes" link. This is usually the cleanest and fully legal source.
2. **Platform captions.** Turn CC on, read the on-screen cues, or read `textTracks`. Captions keep
   timestamps, which you need for references.
3. **Audio transcription.** Only when captions are missing, and only when the platform itself offers
   the audio (or a download button) to the user and its terms allow it. Use Whisper or faster-whisper
   on that file. Prefer the `base` or `small` model for speed, `medium` for technical terms.
4. **Visual analysis.** Screenshots of slides, code, dashboards and demonstrations, read with vision.

Use two or more sources where you can. Speech gives intent; the screen gives the exact values.

## 2. Captions and transcripts

- YouTube-style players expose captions through the CC menu and often a "Show transcript" panel.
  Read the panel text rather than clicking through cues one by one.
- HTML5 video: `video.textTracks` gives tracks; setting `mode='showing'` lets you read `cues`
  (`startTime`, `endTime`, `text`). Clean the text by removing cue numbers, inline tags and duplicate
  line breaks.
- VTT/SRT cleaning: drop headers (`WEBVTT`, `Kind:`, `Language:`), timing lines, `<c>` tags, and
  repeated rolling lines. Join sentences, then re-split by topic and keep the timestamps.
- Keep a timestamp map: `00:00 intro`, `02:14 first formula`, `07:40 demo`. Approximate re-sync is
  fine; do not claim exact seconds you did not read.

## 3. Audio transcription

Steps, when allowed:

1. Check that the platform itself offers the audio or a download option to the user and permits its
   use. If it does not, stop: no workaround, no extracting streams from the player.
2. Use only the file the platform gives the user, into a temporary folder outside the library.
3. Transcribe with timestamps:

```
whisper audio.mp3 --model small --output_format vtt
```

or, with the `faster-whisper` Python package (it is a library, not a command):

```python
from faster_whisper import WhisperModel
model = WhisperModel("small")
segments, _ = model.transcribe("audio.mp3", language="en")
for s in segments:
    print(f"{s.start:.1f} --> {s.end:.1f}  {s.text.strip()}")
```

4. Store the cleaned transcript in a temporary folder, not in the library. The library holds your
   notes, not the provider's words.
5. Delete the audio and raw transcript when the lesson notes are saved.

Quality checks: numbers, product names and technical terms are where Whisper fails. Confirm them
against the screen, the course text or the platform captions before you write them into notes.

## 4. Visual analysis

- Screenshot the frame at the moment the instructor builds something: menu path, formula, code
  block, dashboard layout, settings dialog.
- Read the screenshot with vision and write down what you see: "Data > Add calculated field >
  formula `SUM(Impressions)`".
- Prefer text you can copy from the DOM or a code block over text you read from a picture.
- If the demo moves quickly, take two screenshots (before and after) and describe the change.

## 5. Chunking long videos

For lessons over 15 minutes:

1. Split into 3-5 minute chunks by timestamp.
2. Write one line of notes per chunk while you go.
3. Merge at the end into the lesson template. This keeps the context small and stops the middle of a
   long lesson from being skipped.

## 6. What "processed" means

Playback started is not learning. A lesson counts as processed when your notes answer:

- What problem does this lesson solve?
- What are the steps or the rule?
- What did the instructor specifically warn about?
- What could I now do in the tool that I could not do before?

If you cannot answer these, go back to the content or mark the lesson `partial`.

## 7. Legal and ethical limits

- Do not download or keep DRM-protected media. Do not defeat protection of any kind.
- Do not publish transcripts. Notes in your own words are the deliverable.
- Keep quotations short and attributed ("the instructor calls this the 'golden rule of blending'").
- If the course forbids recording, use only captions, text and screenshots the platform shows you.
