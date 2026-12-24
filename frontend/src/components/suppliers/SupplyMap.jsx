'use client';

import { useState } from 'react';
import { SUPPLY_MAP, ORIGINS, MARKETS } from '@/data/supplyMap';
import { BUYERS } from '@/data/company';

// Interactive world map for /for-suppliers: the visitor picks where they
// produce and which market to look at, and the map draws the route. The
// buttons beside the map are the real controls (keyboard and screen reader);
// the pins on the map are a pointer shortcut to the same state, since they
// sit too close together to be the only way in on a phone.

// A gentle arc between two points, bowed towards the top of the map.
function arc([x1, y1], [x2, y2]) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy) || 1;
  let nx = -dy / dist;
  let ny = dx / dist;
  if (ny > 0) { nx = -nx; ny = -ny; }
  const lift = dist * 0.22;
  const cx = (x1 + x2) / 2 + nx * lift;
  const cy = (y1 + y2) / 2 + ny * lift;
  return `M${x1} ${y1}Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x2} ${y2}`;
}

function BuyerLogo({ name }) {
  const buyer = BUYERS.find(b => b.name === name);
  if (!buyer) return null;
  return (
    <li className={`h-16 rounded-lg flex items-center justify-center px-3 ${buyer.dark ? 'bg-[#0b2d4f] border border-white/15' : 'bg-white'}`}>
      {buyer.logo ? (
        <img src={buyer.logo} alt={buyer.name} className="max-h-10 max-w-full w-auto object-contain" />
      ) : (
        <span className="font-fraunces italic text-base text-ink-900 text-center leading-tight">{buyer.name}</span>
      )}
    </li>
  );
}

export default function SupplyMap() {
  const [originId, setOriginId] = useState(ORIGINS[0].id);
  const [marketId, setMarketId] = useState(MARKETS[0].id);
  const origin = ORIGINS.find(o => o.id === originId);
  const market = MARKETS.find(m => m.id === marketId);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8 items-stretch" data-testid="supply-map">
      <div className="lg:col-span-2">
        <div className="flex flex-wrap items-center gap-2 mb-4 print:hidden" role="group" aria-label="Where do you produce?">
          <span className="text-xs uppercase tracking-widest text-frost-500 font-inter mr-1">I produce in</span>
          {ORIGINS.map(o => (
            <button
              key={o.id}
              type="button"
              aria-pressed={o.id === originId}
              onClick={() => setOriginId(o.id)}
              data-testid={`supply-origin-${o.id}`}
              className={`px-3.5 py-2 rounded-full text-sm font-inter font-medium border transition-colors ${o.id === originId ? 'bg-neon-700 border-neon-700 text-white' : 'border-white/20 text-white/85 hover:border-white/50 hover:bg-white/5'}`}
            >
              {o.label}
            </button>
          ))}
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/[0.03] overflow-hidden">
          <svg
            viewBox={`0 0 ${SUPPLY_MAP.width} ${SUPPLY_MAP.height}`}
            className="block max-w-none w-[150%] -ml-[28%] sm:w-full sm:ml-0 print:w-full print:ml-0"
            role="img"
            aria-label={`World map showing routes from ${origin.label} to the United Kingdom, Europe, the United States and Canada. ${market.label} is highlighted.`}
          >
            <image href={SUPPLY_MAP.src} width={SUPPLY_MAP.width} height={SUPPLY_MAP.height} />

            {/* Routes: every market gets one; the selected market's are lit. */}
            {MARKETS.flatMap(m => m.pins.map(pin => {
              const active = m.id === marketId;
              const d = arc(origin.at, pin.at);
              return (
                <g key={`${originId}-${pin.id}`}>
                  <path
                    d={d}
                    pathLength="1"
                    fill="none"
                    className="supply-route"
                    stroke={active ? '#F97316' : '#FFFFFF'}
                    strokeOpacity={active ? 1 : 0.28}
                    strokeWidth={active ? 2 : 1.1}
                    strokeLinecap="round"
                  />
                  {active && (
                    <circle r="3.2" fill="#FFFFFF" className="supply-traveller">
                      <animateMotion dur="3.2s" repeatCount="indefinite" path={d} />
                    </circle>
                  )}
                </g>
              );
            }))}

            {/* The other producing regions, dimmed until chosen. */}
            {ORIGINS.filter(o => o.id !== originId).map(o => (
              <g
                key={o.id}
                onClick={() => setOriginId(o.id)}
                className="cursor-pointer supply-pin"
              >
                <circle cx={o.at[0]} cy={o.at[1]} r="14" fill="transparent" />
                <circle cx={o.at[0]} cy={o.at[1]} r="4" fill="#0C2340" stroke="#FFFFFF" strokeOpacity="0.7" strokeWidth="1.4" />
              </g>
            ))}

            {/* The chosen origin. */}
            <g>
              <circle cx={origin.at[0]} cy={origin.at[1]} r="6" fill="#FFFFFF" className="supply-pulse" />
              <circle cx={origin.at[0]} cy={origin.at[1]} r="5.5" fill="#FFFFFF" />
              <circle cx={origin.at[0]} cy={origin.at[1]} r="2.4" fill="#0C2340" />
              <text x={origin.at[0]} y={origin.at[1] + 21} textAnchor="middle" className="hidden sm:block print:block font-inter" fill="#FFFFFF" fontSize="12" fontWeight="600">{origin.label}</text>
            </g>

            {/* Markets. */}
            {MARKETS.flatMap(m => m.pins.map(pin => {
              const active = m.id === marketId;
              return (
                <g
                  key={pin.id}
                  onClick={() => setMarketId(m.id)}
                  className="cursor-pointer supply-pin"
                  data-testid={`supply-pin-${pin.id}`}
                >
                  <circle cx={pin.at[0]} cy={pin.at[1]} r="14" fill="transparent" />
                  {active && <circle cx={pin.at[0]} cy={pin.at[1]} r="6" fill="#F97316" className="supply-pulse" />}
                  <circle cx={pin.at[0]} cy={pin.at[1]} r={active ? 6 : 4.5} fill="#F97316" stroke="#0C2340" strokeWidth="1.5" />
                  <text
                    x={pin.at[0] + pin.labelAt[0]}
                    y={pin.at[1] + pin.labelAt[1]}
                    textAnchor={pin.anchor}
                    className="hidden sm:block print:block font-inter"
                    fill="#FFFFFF"
                    fillOpacity={active ? 1 : 0.75}
                    fontSize="12"
                    fontWeight={active ? 700 : 500}
                  >
                    {pin.label}
                  </text>
                </g>
              );
            }))}
          </svg>
        </div>

        <p className="mt-3 text-xs text-frost-500 font-inter leading-relaxed">
          <span className="inline-block w-2 h-2 rounded-full bg-white align-middle mr-1.5" aria-hidden="true" />Where you produce
          <span className="inline-block w-2 h-2 rounded-full bg-neon-500 align-middle ml-4 mr-1.5" aria-hidden="true" />Our markets
          <span className="block sm:inline sm:ml-4 mt-1 sm:mt-0">Routes are illustrative. We welcome certified producers from every origin.</span>
        </p>
      </div>

      <div className="bg-white/5 border border-white/10 rounded-2xl p-5 sm:p-6 flex flex-col print:hidden">
        <div className="grid grid-cols-3 gap-1 p-1 bg-frost-900/60 border border-white/10 rounded-lg mb-6 print:hidden" role="group" aria-label="Market">
          {MARKETS.map(m => (
            <button
              key={m.id}
              type="button"
              aria-pressed={m.id === marketId}
              onClick={() => setMarketId(m.id)}
              data-testid={`supply-market-${m.id}`}
              className={`px-2 py-2 rounded-md text-xs sm:text-[13px] font-inter font-medium leading-tight transition-colors ${m.id === marketId ? 'bg-white text-ink-900' : 'text-white/80 hover:text-white hover:bg-white/5'}`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div aria-live="polite" className="flex-1 flex flex-col" data-testid="supply-market-panel">
          <p className="text-[11px] uppercase tracking-widest text-neon-500 font-inter mb-2">{origin.label} → {market.label}</p>
          <h3 className="font-fraunces text-2xl sm:text-3xl text-white mb-2">{market.label}</h3>
          <p className="text-sm text-frost-500 font-inter leading-relaxed mb-6">{market.line}</p>

          <p className="text-[11px] uppercase tracking-widest text-frost-500 font-inter mb-3">Trusted in this market</p>
          <ul className="grid grid-cols-2 gap-2.5">
            {market.buyers.map(name => <BuyerLogo key={name} name={name} />)}
          </ul>

          {origin.note && (
            <p className="mt-auto pt-6 text-xs text-frost-500 font-inter leading-relaxed">{origin.note}</p>
          )}
        </div>
      </div>
    </div>
  );
}
