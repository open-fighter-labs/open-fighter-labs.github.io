# Open Fighter Labs

The Open Door is the first playable example on the Open Fighter Labs homepage. It includes six fighter previews, a captioned opening, one-player and local two-player matches, CPU spectating and a four-ending story. The in-browser match uses Story Director’s web engine and Character Engine exports. Desktop IKEMEN GO is a separate runtime.

## Create with AI

Open **Create with AI** on the homepage. The prompt builders work locally. Visitors choose their own writing or image tools and decide what to share. The site sends no prompts, artwork or drafts to a model or database.

- **Make a fighter** builds a guard pose prompt and previews a local PNG next to Tavi. This checks the design visually. Rigging, animation, export and playtesting happen in the linked tools.
- **Design a game** takes a premise and two to six fighters. Paste the writing assistant’s JSON response or try The Open Door sample. Review the four outcomes, choose a character to prepare their art prompt and download a Story Director draft. The sample leaves existing inputs alone. Save before leaving the page.
- **Community** opens prefilled GitHub issue forms for public showcases and feedback. A visitor decides whether to submit.

The draft conversion follows Story Director’s two-player browser format and assigns the roster kits in the same order as its draft compiler. Run its review and text duel commands against a downloaded sample after changing the draft structure.

## Review locally

The complete review ZIP includes all assets. Extract the archive, enter its root directory and run these commands with Node 24 and Python 3.

```sh
node scripts/verify.mjs
python3 -m http.server 8765 --bind 127.0.0.1 --directory public
```

Visit [the homepage](http://127.0.0.1:8765/). Use the arrow next to the game title to return to the homepage. [Controls](public/play/PLAY.md) include keyboard, gamepad and touch.

## Source and media

The source branch excludes 18 large files from Git history. A fresh checkout needs the six previews in `public/media/*.mp4`, five films in `public/play/story/*.mp4`, six `public/play/assets/fighter-*.js` files and `public/play/assets/roster.js`. Restore those paths from a trusted extracted review ZIP with `node scripts/restore.mjs /path/to/extracted-review` before serving the site. The restore script checks each file against the digests committed with the source.

The launch page reads the small catalog in `public/fighters.js`. It loads the game only on navigation and the preview videos only when selected. See [Story Director’s example](https://github.com/open-fighter-labs/story-director/tree/main/examples/the-open-door) for the original export process. The browser player adds a return link and validated query options for game mode and roster selection. Use `node scripts/verify.mjs --update` only after deliberately replacing reviewed game files.

## Browser checks

With Chromium and playwright-core 1.66.1 available to Node, run the following against the local server. Set CHROMIUM to change the browser executable. The checks use a real browser match and accelerated simulation. The separate ending test supplies both winner fixtures to verify the films and result downloads.

```sh
node scripts/review.cjs http://127.0.0.1:8765/
node scripts/endings.cjs http://127.0.0.1:8765/
node scripts/create.cjs http://127.0.0.1:8765/
```

## Hosting after review

The static output directory is `public/`. No build framework, account, database or deployment workflow is required. Serve the complete directory, including its restored assets. Relative paths support the site root and subdirectories. A source-only deployment will be incomplete.

For a future Pages or Vercel deployment, restore the approved media in the build environment and run the integrity check before uploading the static output. Serve larger files from object storage as the library grows. A future server-side API can supply the catalog or store opted-in results. Keep database credentials on the server. The current player saves results only as local downloads.

See [credits and licensing](public/NOTICE.txt). Review the distribution rights for the game assets before a public release.
