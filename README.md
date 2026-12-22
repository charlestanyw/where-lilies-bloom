# Where Lilies Bloom

Grow lilies, run a florist cart and build a cottage in a small browser game. [Play Where Lilies Bloom](https://whereliliesbloom.vercel.app/). For an offline copy, open [Where Lilies Bloom](dist/Where%20Lilies%20Bloom.html). All graphics, sounds, and scripts are built in. Local files and the hosted page have separate saves.

## Contribute

Playtest a new garden, improve the player guide, or change how the game works. The [contributor guide](CONTRIBUTING.md) has a local quickstart, starter tasks and instructions for opening a pull request in the source repository.

## Play

Tap a path to walk, use arrow keys or WASD, or choose a destination on the map. Meet and name the cat. Read the fictional letters at the mailbox.

Start with 60 coins. Choose Florist → Grow your first bouquet and plant one of each colour. The timers show when you can collect a stem. Lilies bloom after 30 seconds and watering helps. The starter cart earns one coin per hour plus two per blooming plant, including time away. Upgrades multiply this rate by 1.5 and 2. Passive sales leave flowers in place. Take cuttings for the florist, choose a recipe and paper, and wrap a bouquet for immediate income. Bees, string lights and koi appear at 75, 300 and 900 lifetime earnings. Check Bag for your progress and pressed petals.

## Neighbourhood

Visit Florist → Neighbourhood to see what comes next. Collect all four pressed petals for a picnic invitation. Help at the evening market for coloured lanterns and collect nine postcards after the koi arrive. [Progression and rewards](docs/progression.md) covers timings and save behaviour.

## Build

Choose Build → Add room to preview an extension. For a blank canvas choose Rooms → New plan → New floor plan. Drag opposite corners to draw a room. Add partitions, doors, windows and a balcony. Keep a clear route from the entrance to every room. Use Decor for furniture, Garden for landscaping and Paint for finishes. The exterior is a stylized cottage. The interior follows the floor plan.

The first 30 floor tiles are free. Review the price before saving. Undo and redo work in the current draft. Cancel discards the draft after confirmation. A saved draft can be resumed after interruption. A draft based on a changed house is protected from overwriting it.

## Saves

Use one tab. Progress saves locally first. Clearing site data or closing a private session can lose progress. Export a backup in Settings before changing devices or browsers. Treat the backup as personal. If storage fails, play pauses to protect the last confirmed save. Where supported, Web Locks prevent two tabs from editing at once. Revision checks alone cannot guarantee atomic multi-tab writes.

### Optional cloud saves

At https://whereliliesbloom.vercel.app/ choose Settings → Cloud save → Create cloud save on the device with the existing garden. Copy the code somewhere private. On a second device paste it under Cloud save, find the garden and confirm. The code grants full access. There is no email recovery. Disconnecting removes this browser’s connection and leaves the remote copy intact.

Use Sync now and wait for Synced before changing devices. Saved builds travel with the world. Unfinished drafts stay local. The game checks on open, foreground and reconnect, batches edits, and attempts a final sync when hidden. Browser shutdown can interrupt it. If two devices edit independently, review both gardens and export a backup before choosing. Opening the remote world also preserves one local pre-import backup. Exported files contain the world without the access code.

The separate whereliliesbloom-saves Vercel project runs cloud/api/world.js with a private production Blob store. Deploy API changes from cloud/ with the Vercel CLI linked to that project. Keep secrets, .env files and .vercel metadata out of Git. The client uses a random 128-bit code, Web Crypto AES-GCM and a separate SHA-256-derived bearer token. Conditional writes reject stale versions. Origin checks restrict browser access but cannot prevent scripted usage of public signup. Check Hobby quotas if sync stops. Keep local exports.

With Playwright installed, node qa/cloud-api.cjs tests the live API and node qa/cloud.cjs preview exercises the candidate with live storage. Run node qa/cloud.cjs after publishing. These checks write synthetic records.

## Development

Use Node 24. Run `node --test` for model, storage, gesture, lighting and session checks. Run `node build.cjs` to regenerate the standalone files in the root, dist and release folders. Serve only the release folder with `python3 -m http.server 8179 --bind 127.0.0.1 --directory release`. The optional `node qa/browser.cjs` smoke test uses Playwright 1.62.1 and installed Google Chrome. It creates an isolated profile and checks the served build, including tab locking and phone-sized layouts.

The browser loads classic scripts in game.html order. Florist handles income and recipes, layout handles the tile grid, model owns v4 state and migrations, art paints the scenes, studio and builder provide interactive menus, and game ties input, rendering and persistence together.

Run `node qa/mobile.cjs` with Playwright WebKit installed and the release server running. It exercises touch input with an iPhone profile at four viewport sizes and waits for a real planting cycle. This is desktop WebKit emulation. Device-specific Safari behavior requires a separate iOS check.

For desktop browser coverage, run `node qa/desktop.cjs` with Playwright, Chrome, Firefox and WebKit. The command exercises mouse drawing, shortcuts, gardening, bouquet sales and reload. Run `node qa/stories.cjs` to check the progression update.

## Shipping updates

Edit `game.html` and the source modules, run `node --test` and `node build.cjs`, then include the generated HTML in your pull request. Merging to main updates the game. The root `index.html` is the standalone game and Vercel serves the matching copy from `release/`.

Keep https://whereliliesbloom.vercel.app/ as the player link. Check the served
HTML against release/index.html after deployment. Saves belong to that browser
profile and origin. Use Settings → Export backup before changing browser, device
or domain or clearing site data. Private sessions can discard saves on close.
Each changed build snapshots the previous valid world before writing. Settings →
Review pre-update world lets the player inspect it before confirming a restore.
Keep old save fixtures and add migration tests before changing the save schema.

Vercel automatically deploys pushes to main. Local edits and build.cjs stay
local. For a release check with Playwright and Chrome installed, use a new
temporary file path for each run. The before step captures synthetic progress
from production in an isolated browser. Run after once Vercel reports Ready.

```sh
save="$(mktemp -d)/test-world.json"
node build.cjs &&
node qa/update.cjs before "$save" &&
node qa/update.cjs preview "$save"
# Merge the reviewed pull request after the preview passes.
# Once the new production deployment is ready
node qa/update.cjs after "$save"
```
