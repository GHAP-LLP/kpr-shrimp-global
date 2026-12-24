// Regenerates the dotted world map behind the supply map on /for-suppliers,
// and prints the projected pin positions used in src/data/supplyMap.js.
//
// Its three packages are not project dependencies. Run it from a scratch folder:
//   mkdir /tmp/mapgen && cd /tmp/mapgen && npm init -y
//   npm i d3-geo topojson-client world-atlas
//   node <repo>/frontend/scripts/gen-world-dots.mjs <repo>/frontend/public/images/world-dots.svg
// Land data: Natural Earth 1:50m (public domain), via the world-atlas package.
// If you change a pin's longitude/latitude here, copy the printed coordinates
// into src/data/supplyMap.js — the map and the pins must share one projection.
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

// Resolve the packages from the folder the script is run in, not from the repo.
const require = createRequire(pathToFileURL(process.cwd() + '/'));
const { geoNaturalEarth1, geoContains } = await import(pathToFileURL(require.resolve('d3-geo')).href);
const { feature } = await import(pathToFileURL(require.resolve('topojson-client')).href);

const out = process.argv[2];
const topo = JSON.parse(readFileSync(require.resolve('world-atlas/land-50m.json')));
const land = feature(topo, topo.objects.land);

const W = 1000;
const projection = geoNaturalEarth1().fitWidth(W, { type: 'Sphere' });
const yTop = projection([0, 84])[1];
const yBottom = projection([0, -57])[1];

const STEP = 6.2;
const parts = [];
let n = 0;
let row = 0;
for (let y = yTop; y <= yBottom; y += STEP * 0.866, row++) {
  const offset = row % 2 ? STEP / 2 : 0;
  for (let x = offset; x <= W; x += STEP) {
    const ll = projection.invert([x, y]);
    if (!ll || Math.abs(ll[0]) > 180 || Math.abs(ll[1]) > 90) continue;
    // invert() can return points outside the sphere outline: re-project to check
    const back = projection(ll);
    if (Math.abs(back[0] - x) > 0.5 || Math.abs(back[1] - y) > 0.5) continue;
    if (geoContains(land, ll)) {
      parts.push(`M${x.toFixed(1)} ${(y - yTop).toFixed(1)}h0`);
      n++;
    }
  }
}
const H = +(yBottom - yTop).toFixed(1);
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><path d="${parts.join('')}" fill="none" stroke="#94A3B8" stroke-opacity=".75" stroke-width="2.5" stroke-linecap="round"/></svg>\n`;
writeFileSync(out, svg);

const PINS = {
  india: [79.99, 14.45],
  uk: [-1.2, 53.4],
  europe: [12.5, 48.2],
  usa: [-92, 38.5],
  canada: [-104, 54],
  southAsia: [79.99, 14.45],
  southEastAsia: [106.5, 11.5],
  latinAmerica: [-79.5, -2],
  africa: [38.5, -13],
};
const coords = {};
for (const [k, ll] of Object.entries(PINS)) {
  const [x, y] = projection(ll);
  coords[k] = [+x.toFixed(1), +(y - yTop).toFixed(1)];
}
console.log(JSON.stringify({ W, H, dots: n, bytes: svg.length, coords }, null, 1));
