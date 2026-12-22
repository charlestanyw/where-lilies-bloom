# Contributing to Where Lilies Bloom

You can help by playing through a feature, writing clearer instructions, or changing the game. Start with the [open issues](https://github.com/charlestanyw/where-lilies-bloom/issues).

## Run your first garden

Clone the repository and enter its directory. You’ll need Node.js 24 and Python 3. The local game and Node tests require no package installation or cloud account.

```sh
git clone https://github.com/charlestanyw/where-lilies-bloom.git
cd where-lilies-bloom
node --test
node build.cjs
python3 -m http.server 8179 --bind 127.0.0.1 --directory release
```

Open [your local garden](http://127.0.0.1:8179/). Walk to the florist, choose **Grow your first bouquet**, and try planting one of each colour. After editing a game file, run the build again and refresh. Use a fresh browser profile when checking the first-time experience.

## Pick a first contribution

| If you like… | Try this | What to share |
| --- | --- | --- |
| Playtesting | Wrap your first bouquet on a phone-sized screen. Watch for the first step where you have to guess what to tap. | Open a playtest issue with the exact step, screen size and what you expected to see. |
| Writing | Follow the [progression guide](docs/progression.md) in a local garden and compare the wording of a milestone with the in-game menu. | If the instructions differ, send a small correction with the menu path you verified. |
| Coding | Pick a builder rule in [the layout tests](test/layout.test.cjs). Look for an uncovered edge case, such as undoing a change next to a doorway. | Add a focused example in the relevant layout or builder test. Explain which player action it protects. |

Check the source repository’s open issues and pull requests before starting. For a larger feature, describe the player experience in an issue so others can discuss the scope. A small fix can go straight to a pull request.

## Find the right files

| Area | Implementation | Checks |
| --- | --- | --- |
| Garden, economy and saves | `src/florist.js`, `src/model.js` | `test/florist.test.cjs`, `test/world.test.cjs`, `test/update.test.cjs` |
| Cottage layout and builder | `src/layout.js`, `src/builder.js` | `test/layout.test.cjs`, `test/builder.test.cjs` |
| Scenes, menus and input | `src/art.js`, `src/studio.js`, `src/game.js`, root CSS | `test/session.test.cjs`, browser scripts in `qa/` |
| Cloud saves | `src/cloud.js`, `cloud/api/world.js` | `test/cloud.test.cjs` for offline client checks |

For a focused run, use a command like `node --test test/layout.test.cjs`. The [development notes](README.md#development) cover optional browser checks. Live cloud QA writes remote records. Use synthetic gardens for reports and tests, and keep personal backups and cloud codes private.

## Send a change

1. Create a branch in your source checkout with a descriptive name, for example `git switch -c clarify-bouquet-instructions`.
2. Edit the source files. For gameplay changes, run `node --test` and `node build.cjs`. Include the rebuilt HTML files if they changed. For a save format change, preserve old fixtures and exercise migration.
3. Try the affected player action locally. In the pull request, explain what changed and how a reviewer can reproduce it. A screenshot helps for visual changes.
4. Push your branch to the source repository or an accessible fork and open a pull request against the source default branch. Merging into main publishes the reviewed build.
