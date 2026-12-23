# Rorillion

A trivia game about Rory. Seven questions, 25 seconds each, and the less obvious your answer, the more points you get.

It's plain HTML, CSS and JavaScript. No accounts, no server, nothing to pay for.

## Put it online with GitHub Pages

1. Sign in at github.com and make a new repository. Name it `rorillion` and set it to Public.
2. Click **uploading an existing file** and drop in every file from this folder. Upload the files themselves, not the zip and not the folder around them.
3. Click **Commit changes**.
4. Go to **Settings**, then **Pages**. Under Branch pick `main` and `/ (root)`, then click **Save**.
5. Wait a minute or two and refresh that page. Your link will look like `https://YOURNAME.github.io/rorillion/`.

Shared results include that link on their own once the game is online.

## Try it on your computer

Double click `index.html`.

## Change questions, answers or rarities

Everything is in `questions.js`. Each answer is one line.

```js
{ answer: "Drag Path", rarity: "plankton", artist: "Twenty One Pilots", aliases: [] },
```

* `rarity` is `plankton` (10), `clever` (15), `schooler` (30), `rare` (60), `deep` (85) or `krillion` (100)
* `aliases` are other ways someone might type it
* `artist` and `explanation` are optional and show when the answer is revealed
* `vague` (on the question) lists guesses that are too general, so the game asks the player to be more specific
* `expected` (on the question) is how many answers each rarity should have. Update it when you add or move answers.

Then open `tests.html`. It checks the counts, duplicates, clashing aliases, that each question has exactly one 100 point answer, and a couple thousand typed guesses. You can also run `node tests.js`.

## Files

| File | What it does |
| --- | --- |
| `index.html` | The page |
| `styles.css` | The look and the animations |
| `game.js` | Timer, scoring, screens, sharing. Performance titles are near the top. |
| `questions.js` | All questions, answers, aliases and rarities |
| `matcher.js` | Typo and alias matching |
| `tests.html`, `tests.js` | Checks for the matcher and the questions |
| `lilita-one.woff2`, `figtree.woff2` | Fonts (both free under the SIL Open Font License) |

## Good to know

* Refreshing in the middle of a question keeps the game, but the clock keeps running.
* If time runs out while something is typed, it gets submitted.
* Anyone who digs through the page source can find the answers.
