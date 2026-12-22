# career-catcher

A Game Boy style mini game about one career: four offices, 19 memories to collect, a trophy in each room, and a Gold Rush at the end. In a hurry? Pick **CAREER SUMMARY** on the title screen to read the whole thing on one page.

**[View it live →](https://sinemonie.github.io/career-catcher/)**

## Controls

| Action | Keyboard | On screen |
| --- | --- | --- |
| Move | Arrows or WASD | D-pad |
| Talk, confirm | Z, J or Space | A |
| Back | X, K or Esc | B |
| Career-dex | Enter | START |
| How to play | Shift | SELECT |
| Sound: off (default), on, effects only | M | SOUND button |

Progress is saved in the browser on each device.

## Run it locally

No build and no dependencies. Serve the folder:

```
python3 -m http.server
```

Opening `index.html` straight from disk also works, but without music (browsers block loading it that way).

## Files

- `index.html`: page, console shell and script order
- `css/style.css`: shell and in-game boxes; `css/ending.css`: title menu layout, summary page, sound button
- `js/data.js`: all career content (offices, roles, facts, rooms, characters, contact links)
- `js/art.js`, `js/assets.js`: palette, pixel sprites, embedded images. Buildings, characters and plants are from the Tiny Swords pack (see Credits), with team colours recoloured per company; furniture is original, drawn to match it
- `js/world.js`, `js/core.js`, `js/render.js`: map, movement and dialogue, drawing
- `js/catches.js`, `js/rush.js`: office catches, Gold Rush
- `js/music.js`, `music/`: which track plays where, and the tracks
- `js/npcs.js`, `js/audio.js`, `js/save.js`: characters, sound effects, saved progress
- `js/ui.js`, `js/ending.js`, `js/main.js`: HUD and Career-dex, title menu and summary, main loop

## Contact links

Fill in `CONTACT_LINKS` near the top of `js/data.js`. The summary page shows them at the end; an empty list hides the section.

```js
const CONTACT_LINKS=[
  { label:"LinkedIn", url:"https://..." },
  { label:"Email", url:"mailto:..." }
];
```

## Credits

Buildings, characters, trees and other scenery: [Tiny Swords](https://pixelfrog-assets.itch.io/tiny-swords) by Pixel Frog. Some pieces are recoloured to match each company.

The pack's licence allows use and modification in personal and commercial projects, but not redistributing, reselling or repackaging the assets, even modified. The copies embedded in `js/assets.js` are here only to run this game: please don't extract or reuse them. Get the pack from the link above instead.

Music: [High Quality 16-bit RPG Music](https://hydrogene.itch.io/high-quality-16-bit-music) by HydroGene, released under CC0 (free for any use, credit optional). Compressed and trimmed to loop.
