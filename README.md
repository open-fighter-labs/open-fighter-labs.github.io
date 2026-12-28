# Open Fighter Labs

[Play The Open Door](https://open-fighter-labs.github.io/) · [Create with AI](https://open-fighter-labs.github.io/#create) · [Share a project or give feedback](https://open-fighter-labs.github.io/#community)

The Open Door is the first playable example on the Open Fighter Labs homepage. It includes six fighter previews, a captioned opening, one-player and local two-player matches, CPU spectating and a four-ending story. The in-browser match uses Story Director’s web engine and Character Engine exports. Desktop IKEMEN GO is a separate runtime.

## Create with AI

Open **Create with AI** on the homepage. The prompt builders work locally. Visitors choose their own writing or image tools and decide what to share. The site sends no prompts, artwork or drafts to a model or database.

- **Make a fighter** builds a guard pose prompt and previews a local PNG next to Tavi. This checks the design visually. Rigging, animation, export and playtesting happen in the linked tools.
- **Design a game** takes a premise and two to six fighters. Paste the writing assistant’s JSON response or try The Open Door sample. Review the four outcomes, choose a character to prepare their art prompt and download a Story Director draft. The sample leaves existing inputs alone. Save before leaving the page.
- **Community** opens prefilled GitHub issue forms for public showcases and feedback. A visitor decides whether to submit.

The draft conversion follows Story Director’s two-player browser format and assigns the roster kits in the same order as its draft compiler. Run its review and text duel commands against a downloaded sample after changing the draft structure.

## FightCheck

[Scan a fighter](https://open-fighter-labs.github.io/fightcheck/) or jump to [Tavi](https://open-fighter-labs.github.io/fightcheck/#tavi) and [Genpaku](https://open-fighter-labs.github.io/fightcheck/#genpaku). The [FightCheck repository](https://github.com/open-fighter-labs/fightcheck) deploys the scanner and the embedded video to its own Pages path. A local homepage server needs that release’s FightCheck.html served as /fightcheck/index.html to follow those links.

## Proving Grounds

Open `#proving-grounds` to review three uncut rounds from Arin’s CPU level 8 run and Tavi’s throw comparison. The six-fighter report records one round per fighter before Tavi’s repair. The two ten-fight benchmarks are separate tests. The original author field in each desktop pack is preserved so the six file hashes match the archived benchmark.

Keep the four MP4s and two fighter ZIPs in the separate `grounds-v1` GitHub release. Stage all six files from `public/grounds` before deploying this version. The workflow verifies the downloads against `public/grounds/checksums.json`. For an offline review, place the matching files in that folder and skip the release download.

## Review locally

Use Node 24 and Python 3. Clone the source and restore the separately tracked game files. If you have the complete review ZIP, extract it and skip to the verification step.

```sh
git clone --single-branch https://github.com/open-fighter-labs/open-fighter-labs.github.io.git
cd open-fighter-labs.github.io
git fetch --depth=1 origin media/open-door-v1
git worktree add --detach ../open-door-media 8e748e663d6cc25c25db1ad641e631df52a2017b
gh release download grounds-v1 --dir public/grounds --pattern '*.mp4' --pattern '*.zip'
node scripts/restore.mjs ../open-door-media
```

Verify the package and start the local server.

```sh
node scripts/verify.mjs
python3 -m http.server 8765 --bind 127.0.0.1 --directory public
```

Visit [the homepage](http://127.0.0.1:8765/). Use the arrow next to the game title to return to the homepage. [Controls](public/play/PLAY.md) include keyboard, gamepad and touch.

## Source and media

The [media branch](https://github.com/open-fighter-labs/open-fighter-labs.github.io/tree/media/open-door-v1) keeps 18 large files separate from the source history. A fresh checkout needs the six previews in `public/media/*.mp4`, five films in `public/play/story/*.mp4`, six `public/play/assets/fighter-*.js` files and `public/play/assets/roster.js`. Restore those paths from a trusted extracted review ZIP with `node scripts/restore.mjs /path/to/extracted-review` before serving the site. The restore script checks each file against the digests committed with the source.

The launch page reads the small catalog in `public/fighters.js`. It loads the game only on navigation and the preview videos only when selected. See [Story Director’s example](https://github.com/open-fighter-labs/story-director/tree/main/examples/the-open-door) for the original export process. The browser player adds a return link and validated query options for game mode and roster selection. Use `node scripts/verify.mjs --update` only after deliberately replacing reviewed game files.

## Browser checks

With Chromium and playwright-core 1.66.1 available to Node, run the following against the local server. Set CHROMIUM to change the browser executable. The checks use a real browser match and accelerated simulation. The separate ending test supplies both winner fixtures to verify the films and result downloads.

```sh
node scripts/grounds.cjs http://127.0.0.1:8765/
node scripts/review.cjs http://127.0.0.1:8765/
node scripts/endings.cjs http://127.0.0.1:8765/
node scripts/create.cjs http://127.0.0.1:8765/
```

## Deployment

GitHub Pages deploys the contents of `public/` after a push to `main`. The [workflow](.github/workflows/pages.yml) checks out a pinned media revision and verifies the files against the source manifests. When changing media, update the revision here and in the workflow alongside the reviewed manifests.

For other static hosting, first restore the same assets, run `node scripts/verify.mjs`, and serve `public/`. No database is required. The game saves results as local downloads.

See [credits and licensing](public/NOTICE.txt). The software notices and asset rights are separate.
