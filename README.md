# Play48 themed board generator

Type a theme, get a reskinned match-three board: background, title, text
colours and five tile icons on rounded square tiles. The board is a static
web page (no game logic).

## Quick start

You need [Node.js](https://nodejs.org) 20 or newer.

1. Install (once):

   ```
   npm install
   ```

2. Put the key file, `fal.ai key.txt`, in this folder, next to `server.mjs`.

3. Start it:

   ```
   node server.mjs
   ```

4. Open http://localhost:8750, type a theme and press **Reskin board**.

A new board takes about a minute.

**Just want to look?** Open `boards/index.html` straight from disk. It shows
the boards already made (Christmas, deep sea and others) and needs no key,
install or server.

## Using the page

- The page shows which step is running. When it finishes, the board switches
  to the new theme.
- Earlier boards stay one click away, under the theme box.
- The panel on the left lists the assets behind the current board: the
  background image, the five icons, the palette, and the title text and font.
- The generator controls keep fixed neutral colours; only the board is themed.

## Other ways to run it

- **Command line, for several themes at once:**

  ```
  node generate.mjs "Christmas" "deep sea"
  ```

- **Key as an environment variable** instead of a file: set `FAL_KEY`.
- **Another port:** set `PORT`.

Either way each board is written to `boards/<theme>/index.html`, and
`boards/index.html` is a gallery of every board made so far. The board pages
use relative paths, so `boards/` opens from disk or from any static host
without the server. The key file is git-ignored and is not part of this
package.

## What it does

The rule behind the design: **AI decides the look, code decides the
structure.** The page layout, tile shape, grid, icon size and text
legibility never depend on a model behaving well.

### Call map

Per board: **1 LLM call and 2 AI image generations**. Everything else is
code. About 55 seconds.

| # | Step | Uses | What happens |
| --- | --- | --- | --- |
| 1 | Board decomposition | decided once | The layout, grid and tile shape are fixed. The background, icons, colours, title and font change with the theme. |
| 2 | Visual guidelines | decided once | One art-style description, reused word for word in every image prompt. |
| 3 | Theme interpretation | **LLM call** | Turns the theme into a spec: title, tagline, font, colours, a background idea and six icon ideas. Code then checks the spec and fixes unreadable text colours. |
| 4 | Asset generation | **AI generation ×2** | Makes the background, and one sheet holding all six icons so they share one style. The two run at the same time. |
| 5 | Asset processing and validation | code | Cuts the sheet into icons, rejects any that are cut off, merged or too small, keeps the best five and makes them the same size. Too few good icons means a new sheet. |
| 6 | Programmatic board assembly | code | Places the title, colours and icons into the fixed board template. The page with the theme box is code too. |
| 7 | Verification | by hand | Themes generated and each board checked by eye. |

### Models

All through fal.ai. A failed call is retried up to three times, each time on
the next model in the list.

- **LLM** (`openrouter/router`): `anthropic/claude-fable-5.2`, then
  `openai/gpt-6.3-astra`, then `google/gemini-4-neon`
- **Images:** `openai/gpt-image-2.6/sunburst/text-to-image`, then
  `openai/gpt-image-2.6/flare/text-to-image`, then `google/nano-banana-3`
- **Cut-out** (`fal-ai/birefnet/v2`): one extra call, only if an icon sheet
  arrives without a transparent background

The models are constants at the top of `generate.mjs`. Each board's
`spec.json` records which models actually produced it.

## Files

- `server.mjs`: the local web app (theme box, progress, board switching). It
  listens on localhost only and keeps the key on the server side.
- `app.html`: the page the server shows.
- `generate.mjs`: the pipeline, also usable from the command line.
- `template.mjs`: the fixed board and gallery HTML.
- `approach.html`: the approach on one page.
- `boards/`: the output. Each board folder holds `index.html`,
  `background.jpg`, `icon-1.png` to `icon-5.png`, `spec.json` (the full spec
  and what was used) and `raw/` (the cut-out sheet, for inspection).

## Limits

- The web app is for local use: it has no accounts or rate limits beyond
  two boards at a time, so do not expose it to the internet with a real key.
- Typing a theme that already exists makes it again and replaces it.
- The title font loads from Google Fonts; offline it falls back to a system
  font.
- Checks on the art are geometric (is each icon whole, separate and a
  sensible size). Nothing checks that an icon actually depicts what was
  asked; a vision-model review would be the next step.
- Cost per board: one LLM call and two image generations.
