# GraspVLM Project Website (`project-hub/`)

Self-contained static academic project page for **GraspVLM: An Efficient Vision-Language Model with Atomic Grasp Blocks for Generalizable Open-Vocabulary Robotic Grasping** (`https://graspvlm.github.io/`).

## Directory Structure

- `index.html` — Single-page GitHub Pages entry point.
- `styles/main.css` — Obsidian & lime academic editorial design system (responsive desktop & mobile).
- `scripts/data.js` — Authoritative cue manifests for the 6-category (60 novel objects) cluttered grasping gallery and 4-scene continuous table clearing rollouts, plus optional YouTube embed configuration.
- `scripts/main.js` — Scroll-spy navigation, benchmark/ablation tab switchers, synchronized video + wrist-view SVG players, click-to-zoom lightbox, and BibTeX copy control.
- `assets/` — Curated, web-optimized static assets only:
  - `photos/` — Hero studio image (`cover_hero_piper_dark.png`) and 60-object test suite (`setup-objects-dark.jpg`).
  - `figures/` — Core vector diagrams (`architecture-dark.svg`, `real-world-quantitative-dark.svg`, `setup-platform-dark.svg`), 8 curated benchmark hero previews (`benchmarks/`), 60 synchronized wrist-view SVGs (`wall/`), and 40 continuous clearing wrist-view SVGs (`continuous/`).
  - `videos/` — Web-optimized faststart H.264 MP4s (`presentation-video.mp4` at 720p ~35 MB, 6 category walls at ~3.6 MB each, 4 continuous scenes at ~4.3 MB each).

## Local Preview

```bash
cd project-hub
python3 -m http.server 8080
```

Then open `http://localhost:8080` in a browser.

## Deployment & Customization Notes

1. **GitHub Pages**: Publish the contents of `project-hub/` directly to the root of the `graspvlm.github.io` repository (all files are under GitHub's 50 MB soft limit and 100 MB hard limit).
2. **Switch Presentation Video to YouTube**: In `scripts/data.js`, set `window.VLG_CONFIG.YOUTUBE_ID = "<YOUR_YOUTUBE_ID>"`. You may then optionally remove `assets/videos/presentation-video.mp4` from the deployed repo.
3. **Update Paper / Code Links**: Replace `href="#"` and remove `data-soon` + `.soon-tag` on the Paper and Code pills in `index.html` once arXiv and GitHub URLs are public.
4. **Anonymous Review Mode**: Add `class="anonymous-site"` to `<body>` in `index.html` to hide authors, affiliations, resource buttons, and BibTeX cleanly for double-blind venues.
