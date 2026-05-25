/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { Location, MapPresetLocation } from '../types.js';
import { MapPin, ShoppingBag, Store, Navigation, Map as MapIcon, ChevronRight } from 'lucide-react';

interface MapSimulatorProps {
  riderCoords?: Location;
  shopCoords?: Location;
  deliveryCoords?: Location;
  status?: string;
  onMapClick?: (coords: Location) => void;
  interactiveMode?: 'shop' | 'delivery' | 'none';
}

// Map geographic bounds centered on Boisar Station (Maharashtra) to our viewport percentages
const bounds = {
  minLat: 19.775, // Boisar South (~3km from station)
  maxLat: 19.825, // Boisar North (~2.5km from station)
  minLng: 72.730, // Boisar West (~3.5km from station)
  maxLng: 72.790, // Boisar East (~3km from station)
};

export function coordsToPercent(lat: number, lng: number): { x: number; y: number } {
  const dLat = bounds.maxLat - bounds.minLat;
  const dLng = bounds.maxLng - bounds.minLng;
  
  // Y is inverted in screen coordinates (0 at top, 100 at bottom)
  const y = 100 - ((lat - bounds.minLat) / dLat) * 100;
  const x = ((lng - bounds.minLng) / dLng) * 100;
  
  return {
    x: Math.max(2, Math.min(98, x)),
    y: Math.max(2, Math.min(98, y)),
  };
}

export function percentToCoords(x: number, y: number): Location {
  const dLat = bounds.maxLat - bounds.minLat;
  const dLng = bounds.maxLng - bounds.minLng;
  
  const lat = bounds.minLat + (1 - y / 100) * dLat;
  const lng = bounds.minLng + (x / 100) * dLng;
  
  return { lat, lng };
}

export default function MapSimulator({
  riderCoords,
  shopCoords,
  deliveryCoords,
  status = 'pending',
  onMapClick,
  interactiveMode = 'none',
}: MapSimulatorProps) {
  const [hoverCoords, setHoverCoords] = useState<{ x: number; y: number } | null>(null);

  // Map locations
  const riderPt = useMemo(() => riderCoords ? coordsToPercent(riderCoords.lat, riderCoords.lng) : null, [riderCoords]);
  const shopPt = useMemo(() => shopCoords ? coordsToPercent(shopCoords.lat, shopCoords.lng) : null, [shopCoords]);
  const deliveryPt = useMemo(() => deliveryCoords ? coordsToPercent(deliveryCoords.lat, deliveryCoords.lng) : null, [deliveryCoords]);

  // Handle click on canvas to input coordinates
  const handleCanvasClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (interactiveMode === 'none' || !onMapClick) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    onMapClick(percentToCoords(x, y));
  };

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (interactiveMode === 'none') {
      setHoverCoords(null);
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setHoverCoords({ x, y });
  };

  // Pre-drawn local streets around Boisar, Maharashtra
  const streets = [
    // Horizontal streets
    { name: "Boisar Station Road", y: 33, labelX: 10 },
    { name: "Tarapur Road", y: 66, labelX: 10 },
    { name: "Navapur Road", y: 15, labelX: 80 },
    { name: "Betegaon Road", y: 85, labelX: 80 },
    // Vertical streets
    { name: "MIDC Industrial Road", x: 25, labelY: 90 },
    { name: "Khaira Bypass Road", x: 50, labelY: 90 },
    { name: "Chinchani Road", x: 75, labelY: 90 },
  ];

  return (
    <div id="visual-map-card" className="relative w-full aspect-[4/3] bg-[#fffbfb] rounded-2xl overflow-hidden border border-pink-150 shadow-sm select-none">
      {/* Background Grid Pattern */}
      <div className="absolute inset-0 bg-grid-pattern opacity-15 pointer-events-none" style={{ backgroundImage: 'radial-gradient(#ec4899 0.5px, transparent 0.5px)', backgroundSize: '16px 16px' }} />
      
      {/* Simulated HUD elements */}
      <div id="sim-hud-overlay" className="absolute top-4 left-4 z-10 bg-white/95 backdrop-blur-md px-3 py-2 rounded-lg border border-pink-150 text-[10px] font-mono text-pink-600 flex items-center gap-2 shadow-xs">
        <span className="flex h-1.5 w-1.5 rounded-full bg-pink-500 animate-pulse" />
        <span className="font-bold">LIVE RADAR : GPS INTERACTIVE MAP</span>
      </div>

      {interactiveMode !== 'none' && (
        <div id="interactive-hud-instructions" className="absolute top-4 right-4 z-10 bg-pink-500 text-white px-3 py-1.5 rounded-lg text-xs font-sans font-bold flex items-center gap-1.5 shadow-md animate-bounce">
          <MapPin size={14} />
          <span>Click map to pin {interactiveMode === 'shop' ? 'Pickup Store' : 'Your Drop Address'}</span>
        </div>
      )}

      {/* SVG Map Layout */}
      <svg
        id="visual-map-canvas"
        className={`w-full h-full ${interactiveMode !== 'none' ? 'cursor-crosshair' : 'cursor-default'}`}
        onClick={handleCanvasClick}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHoverCoords(null)}
      >
        {/* Neighborhood parks and rivers */}
        <rect x="5%" y="45%" width="12%" height="15%" fill="#fce7f3" rx="8" opacity="0.65" />
        <rect x="60%" y="10%" width="20%" height="15%" fill="#fce7f3" rx="12" opacity="0.65" />
        <path d="M -10,95 Q 30,75 55,105 T 110,120" stroke="#fbcfe8" strokeWidth="12" fill="none" opacity="0.75" />

        {/* Draw Roads */}
        {streets.map((st, idx) => (
          st.hasOwnProperty('y') ? (
            // Horizontal Road
            <g key={`h-road-${idx}`}>
              <line
                x1="-5%"
                y1={`${st.y}%`}
                x2="105%"
                y2={`${st.y}%`}
                stroke="#ffe4e6"
                strokeWidth="28"
                strokeLinecap="round"
              />
              <line
                x1="-5%"
                y1={`${st.y}%`}
                x2="105%"
                y2={`${st.y}%`}
                stroke="#ffffff"
                strokeWidth="24"
                strokeLinecap="round"
              />
              <line
                x1="-5%"
                y1={`${st.y}%`}
                x2="105%"
                y2={`${st.y}%`}
                stroke="#f472b6"
                strokeWidth="1"
                strokeDasharray="6 8"
              />
              <text
                x={`${st.labelX}%`}
                y={`${(st.y ?? 0) - 8}%`}
                fill="#ec4899"
                fontSize="8"
                fontFamily="monospace"
                className="opacity-75 uppercase tracking-widest pointer-events-none font-bold"
              >
                {st.name}
              </text>
            </g>
          ) : (
            // Vertical Road
            <g key={`v-road-${idx}`}>
              <line
                x1={`${st.x}%`}
                y1="-5%"
                x2={`${st.x}%`}
                y2="105%"
                stroke="#ffe4e6"
                strokeWidth="28"
                strokeLinecap="round"
              />
              <line
                x1={`${st.x}%`}
                y1="-5%"
                x2={`${st.x}%`}
                y2="105%"
                stroke="#ffffff"
                strokeWidth="24"
                strokeLinecap="round"
              />
              <line
                x1={`${st.x}%`}
                y1="-5%"
                x2={`${st.x}%`}
                y2="105%"
                stroke="#f472b6"
                strokeWidth="1"
                strokeDasharray="6 8"
              />
              <text
                x={`${(st.x ?? 0) + 1.2}%`}
                y={`${st.labelY}%`}
                fill="#ec4899"
                fontSize="8"
                fontFamily="monospace"
                transform={`rotate(-90, ${st.x}, ${st.labelY})`}
                className="opacity-75 uppercase tracking-widest pointer-events-none font-bold"
              >
                {st.name}
              </text>
            </g>
          )
        ))}

        {/* Route Line Connector: draws from shop to customer, pulsing */}
        {shopPt && deliveryPt && (
          <g>
            <path
              d={`M ${shopPt.x} ${shopPt.y} L ${deliveryPt.x} ${deliveryPt.y}`}
              stroke="#f472b6"
              strokeWidth="6"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="5, 5"
              className="opacity-30"
            />
            <path
              d={`M ${shopPt.x} ${shopPt.y} L ${deliveryPt.x} ${deliveryPt.y}`}
              stroke="#db2777"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="opacity-80"
            />
          </g>
        )}

        {/* Route line for Rider to Active Target */}
        {riderPt && shopPt && deliveryPt && (status === 'to_shop' || status === 'accepted') && (
          <line
            x1={`${riderPt.x}%`}
            y1={`${riderPt.y}%`}
            x2={`${shopPt.x}%`}
            y2={`${shopPt.y}%`}
            stroke="#db2777"
            strokeWidth="3"
            strokeDasharray="4 4"
            className="animate-[dash_2s_linear_infinite]"
          />
        )}

        {riderPt && deliveryPt && status === 'delivering' && (
          <line
            x1={`${riderPt.x}%`}
            y1={`${riderPt.y}%`}
            x2={`${deliveryPt.x}%`}
            y2={`${deliveryPt.y}%`}
            stroke="#ff007f"
            strokeWidth="3"
            strokeDasharray="4 4"
            className="animate-[dash_2s_linear_infinite]"
          />
        )}

        {/* Interactive Hover Point Indicator */}
        {interactiveMode !== 'none' && hoverCoords && (
          <g>
            <circle
              cx={`${hoverCoords.x}%`}
              cy={`${hoverCoords.y}%`}
              r="24"
              fill={interactiveMode === 'shop' ? '#db2777' : '#ec4899'}
              fillOpacity="0.15"
              stroke={interactiveMode === 'shop' ? '#db2777' : '#ec4899'}
              strokeWidth="1"
              strokeDasharray="2 2"
              className="animate-spin"
              style={{ transformOrigin: `${hoverCoords.x}% ${hoverCoords.y}%` }}
            />
            <circle
              cx={`${hoverCoords.x}%`}
              cy={`${hoverCoords.y}%`}
              r="6"
              fill={interactiveMode === 'shop' ? '#db2777' : '#ec4899'}
              className="animate-pulse"
            />
          </g>
        )}
      </svg>

      {/* Styled Floating UI Markers (HTML Overlays anchored to percentage matching) */}
      
      {/* 1. PICKUP GROCERY/PHARMACY SHOP MARKER */}
      {shopPt && (
        <div
          id="shop-map-pin"
          className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center group transition-all duration-300 z-20"
          style={{ left: `${shopPt.x}%`, top: `${shopPt.y}%` }}
        >
          {/* Label tooltip */}
          <div className="bg-white border border-pink-200 text-pink-700 text-[9px] font-mono font-bold py-0.5 px-2 rounded-md shadow-sm opacity-90 mb-1 pointer-events-none whitespace-nowrap transform scale-95 origin-bottom transition-all">
            PICKUP STORE
          </div>
          <div className="flex items-center justify-center h-9 w-9 bg-pink-500 text-white font-bold rounded-full shadow-md border-2 border-white transition-transform group-hover:scale-110">
            <Store size={18} />
          </div>
          <div className="h-1.5 w-1.5 bg-pink-500 rounded-full animate-ping mt-1" />
        </div>
      )}

      {/* 2. CUSTOMER RESIDENCE MARKER */}
      {deliveryPt && (
        <div
          id="customer-map-pin"
          className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center group transition-all duration-300 z-20"
          style={{ left: `${deliveryPt.x}%`, top: `${deliveryPt.y}%` }}
        >
          <div className="bg-white border border-pink-200 text-pink-700 text-[9px] font-mono font-bold py-0.5 px-2 rounded-md shadow-sm opacity-90 mb-1 pointer-events-none whitespace-nowrap transform scale-95 origin-bottom transition-all">
            DELIVERY PIN
          </div>
          <div className="flex items-center justify-center h-9 w-9 bg-pink-700 text-white rounded-full shadow-md border-2 border-white transition-transform group-hover:scale-110">
            <MapPin size={18} />
          </div>
          <div className="h-1.5 w-1.5 bg-pink-700 rounded-full animate-ping mt-1" />
        </div>
      )}

      {/* 3. MOVING RIDER TRUCKER/MOTORCYCLE MARKER */}
      {riderPt && riderCoords && (
        <div
          id="rider-map-pin"
          className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center z-30 transition-all duration-1000 ease-out"
          style={{ left: `${riderPt.x}%`, top: `${riderPt.y}%` }}
        >
          <div className="bg-pink-500 text-white font-bold px-2 py-0.5 rounded-full text-[9px] font-mono shadow-sm border border-pink-600 mb-1 flex items-center gap-1">
            <Navigation className="animate-pulse" size={8} fill="currentColor" />
            <span>HELPER ACTIVE</span>
          </div>
          <div className="flex items-center justify-center h-10 w-10 bg-pink-500 rounded-full shadow-lg border-4 border-white text-white animate-bounce">
            <Navigation className="transform rotate-[135deg]" size={16} fill="currentColor" />
          </div>
        </div>
      )}

      {/* Map legend bottom bar */}
      <div id="map-legend-bar" className="absolute bottom-3 left-3 right-3 bg-white/95 backdrop-blur-md px-3 py-1.5 rounded-lg border border-pink-100 text-[10px] flex items-center justify-between text-slate-600 font-mono shadow-sm">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1">
            <span className="block w-2.5 h-2.5 bg-pink-500 rounded-full" />
            <span className="font-bold text-slate-700">Store</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="block w-2.5 h-2.5 bg-pink-700 rounded-full" />
            <span className="font-bold text-slate-700">Destination</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="block w-2.5 h-2.5 bg-pink-400 rounded-full" />
            <span className="font-bold text-slate-700">Helper Mobile</span>
          </div>
        </div>
        <div className="text-[9px] text-pink-600 font-bold animate-pulse uppercase">
          Tracking Live • GPS Synced
        </div>
      </div>
    </div>
  );
}
