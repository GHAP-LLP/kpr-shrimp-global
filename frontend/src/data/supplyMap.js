// Data for the interactive supply map on /for-suppliers.
//
// The base map (public/images/world-dots.svg) is a dotted world map drawn from
// Natural Earth land data (public domain) in the Natural Earth projection,
// 1000 x 434.7 units. Every `at` below is an [x, y] position in those units,
// projected from the same script — if the map is regenerated, regenerate these.
//
// Routes drawn between these points are schematic arcs, not shipping lanes.
// Buyer names must match `BUYERS` in company.js, and each buyer sits under a
// market only where the company profile places it there.

export const SUPPLY_MAP = { width: 1000, height: 434.7, src: '/images/world-dots.svg' };

export const ORIGINS = [
  { id: 'south-asia', label: 'South Asia', at: [720, 206.2], note: 'Our group’s home origin: Nellore, on India’s east coast.' },
  { id: 'south-east-asia', label: 'South-East Asia', at: [794, 215.7] },
  { id: 'latin-america', label: 'Latin America', at: [279.2, 259.1] },
  { id: 'africa', label: 'Africa', at: [606.1, 294.5] },
];

export const MARKETS = [
  {
    id: 'uk',
    label: 'United Kingdom',
    line: 'Our home market. A UK-registered company with a UK commercial team.',
    buyers: ['Yearsley Food', "Fisherman's Choice", 'Hillcrest Food', 'Nordic Seafood'],
    pins: [{ id: 'uk', label: 'UK', at: [497.1, 81.5], labelAt: [-9, -9], anchor: 'end' }],
  },
  {
    id: 'europe',
    label: 'Europe',
    line: 'Reaching European buyers through specialist seafood distributors.',
    buyers: ['Nordic Seafood'],
    pins: [{ id: 'europe', label: 'Europe', at: [530.7, 97.6], labelAt: [11, 4], anchor: 'start' }],
  },
  {
    id: 'north-america',
    label: 'North America',
    line: 'The United States and Canada, through major retail and seafood names.',
    buyers: ['Kroger', 'Bowl & Basket', 'Pacific Seafood'],
    pins: [
      { id: 'usa', label: 'United States', at: [262.7, 128.5], labelAt: [-11, 4], anchor: 'end' },
      { id: 'canada', label: 'Canada', at: [253.1, 79.7], labelAt: [-11, 4], anchor: 'end' },
    ],
  },
];
