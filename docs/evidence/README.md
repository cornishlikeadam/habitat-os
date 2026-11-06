# Running-prototype evidence

The canonical media and machine-readable capture manifest live in [`public/evidence/`](../../public/evidence/). The Projects page links to those files; there is no second room implementation or separate demonstration scene.

## What is captured

- Entry door opened using the existing room UI.
- Layout A → Layout B using the existing on-screen layout button.
- Furniture grabbed/moved by the unchanged MediaPipe → GestureRules → Zustand action path.
- Illustrative turning-circle and route overlays after the furniture interaction.

The input segment is **recorded hand-video replay, not a live webcam demonstration**. The user requested this capture mode. A separate moving hand inset shows the original hand pixels and the inferred skeleton, outside the room geometry.

## Input provenance

Source: [Gesture Pinch.ogv](https://commons.wikimedia.org/wiki/File:Gesture_Pinch.ogv), own work by GRPH3B18 (November 3, 2011), [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).

Original download: `https://upload.wikimedia.org/wikipedia/commons/b/b6/Gesture_Pinch.ogv`.

The footage was converted to H.264, rescaled to a 640×480 capture canvas, and played at 0.6× speed for a repeatable demonstration. The capture browser overrides its camera-input boundary with that canvas’s MediaStream. The original application receives video pixels and runs the same MediaPipe model and gesture rules it uses for a webcam. No hand landmark coordinates, furniture transforms, or store actions are injected. The capture-only route and provenance labels do not ship in the application bundle.

The source footage and its adapted input clip retain CC BY-SA 3.0 attribution and terms. The walkthrough includes that attributed clip as an input demonstration; its capture/adaptation is offered under CC BY-SA 3.0. This does not relicense the application code, source reference documents, textures, or character assets, whose separate terms remain in the README.

## Reproduce

Use a local build or the verified deployed URL. Install the Playwright CLI, its browser, and FFmpeg (`npx playwright install ffmpeg`) for recording; system FFmpeg is used only to encode the delivered MP4. The application itself needs neither Playwright nor FFmpeg.

1. Open the room in a new, isolated Playwright browser session.
2. Run the callback in `scripts/capture-input.js` with the CLI’s `run-code` command. It installs the recorded input and an explicit provenance label, enables tracking, and waits for the tracker to be ready.
3. Start a 1440×900, 25 fps CLI video recording, then run `scripts/capture-walkthrough.js`. It uses visible UI controls and plays the hand clip; it fails if a real `Holding …` tracking status is never reached.
4. Stop the recording immediately after the callback completes. Convert to H.264/yuv420p MP4 with faststart. Confirm 30–60 seconds with `ffprobe` and inspect contact-sheet frames before publishing.
5. Preserve the four screenshots and update the manifest’s build, date, duration, hashes, and input mode. Do not change source geometry to improve the capture.

Example CLI calls (the scripts are single Playwright callbacks):

```bash
npx @playwright/cli -s=evidence open http://localhost:3000
npx @playwright/cli -s=evidence run-code "$(cat scripts/capture-input.js)"
npx @playwright/cli -s=evidence video-start output/playwright/chatham-evidence.webm --size 1440x900 --fps 25
npx @playwright/cli -s=evidence run-code "$(cat scripts/capture-walkthrough.js)"
npx @playwright/cli -s=evidence video-stop
ffmpeg -i output/playwright/chatham-evidence.webm -t 48 -c:v libx264 -pix_fmt yuv420p -movflags +faststart public/evidence/chatham-walkthrough.mp4
```

## Claim boundaries

This evidence demonstrates the listed interactions in the running prototype, including an input replay through MediaPipe. It does not establish live-webcam usability across people/cameras, verified dimensions, complete collision prevention, actual reach, compliance, or accessibility audit results. All overlay measurements are illustrative.
