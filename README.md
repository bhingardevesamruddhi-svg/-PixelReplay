# PixelReplay

A vanilla HTML, CSS and JavaScript pixel studio. Open index.html or serve this folder with `python -m http.server 8004 --bind 127.0.0.1` and visit http://localhost:8004. For static hosting, deploy this directory without a build command.

![Pixel landscape in the studio](screenshots/studio.png)

## Try it

Load sample and press Replay to watch the sunset take shape. Pause, change speed and resume, or stop to restore the finished image. To start fresh, use Clear or change the grid size. Changing size or loading the sample replaces history after confirmation. Save PNG before leaving the page. The drawing lives in memory only.

Use Pencil, Eraser, four-way Fill or Pick. Select a swatch or custom ink. Toggle the grid independently. With the board focused, move with arrow keys and paint with Space. Undo with Ctrl/Cmd + Z and redo with Ctrl/Cmd + Shift + Z or Ctrl + Y.

## How does one drag become one undo step?

The board is a CSS grid of DOM cells. Pointer capture keeps the stroke active when the pointer leaves the board. draw() interpolates between successive grid positions to fill gaps. The changes Map uses the cell index as its key. paint() remembers the first before value and updates only the after value on revisits. commit() drops unchanged entries and appends a single stroke on release. Clear and Fill also each count as one stroke.

## What happens after undo and a new edit?

cursor counts applied strokes in historyList. Undo decrements it and applies before values. Redo applies after values then advances it. If A, B, C are followed by undo and D, commit() truncates at cursor 2 before appending D. The result is A, B, D. A no-op leaves redo intact.

## How is replay isolated?

![Replay paused midway](screenshots/replay.png)

Replay clears only the displayed cell backgrounds. replayStep() draws one stroke per timer up to cursor. It never calls paint() or commit(). Editing is locked while replaying, including while paused. restore() cancels the timer and redraws from pixels, preserving undo and redo. The only canvas is temporary and used for exporting a 1024 × 1024 transparent PNG.

## Browser checks

Chromium checks covered drag and retrace, undo/redo branching, undoable clear, fill, replay with a pending redo, pause and stop, PNG download and a 390 px layout width.
