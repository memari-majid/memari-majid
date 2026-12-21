# GitHub profile

`README.md` is the public profile page. Keep the first-person introduction brief and link to the evidence behind each project.

## Editing

- Keep the descriptive alt text and linked photo credit with `assets/wasatch-banner.jpg`. Update both if the image changes.
- Check contributions against the linked paper, project page or public code. Distinguish a prototype from a deployed service.
- Put detailed music research in `research/music-roots-and-listening.md`. Keep acoustic measurements, historical sources and listener reactions separate.
- When revising the worked example, preserve the recording identifier, analysis steps and limits on what the measurement shows.

## Review

Preview `README.md` as GitHub Markdown. Check the banner, attribution and research links, then verify that paper links resolve to the works described. There is no build step.

## Where files go

- Save every file inside this repo. Never write to ~/Desktop, ~/Downloads, ~/Documents outside GitHub, ~/.codex, /tmp or any other location on this Mac. Use a gitignored folder inside the repo for scratch work.
- Extra git worktrees go in .worktrees/<name> inside the repo, and old snapshots go in .archive/.
- Large files (rendered video, audio, big PDFs) stay local inside the repo and are gitignored. Everything else is committed and pushed.
