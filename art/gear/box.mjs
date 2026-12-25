// The measures of the map for art/gear/hard.py: node art/gear/box.mjs
import fs from 'node:fs'; import * as M from '../../src/work-map.js';
fs.writeFileSync(new URL('./out/map.json', import.meta.url), JSON.stringify({ BOXES: M.BOXES, NEEDLE: M.NEEDLE, PLATFORM: M.PLATFORM, ROPE: M.ROPE, SPOT: { shears: M.SPOT.shears }, CHAIRS: M.CHAIRS, BOBBINS: M.BOBBINS }));
