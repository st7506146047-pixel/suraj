/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { APIProvider, Map, AdvancedMarker, Pin } from '@vis.gl/react-google-maps';
import { Location } from '../types.js';
import { Settings, MapPin } from 'lucide-react';

const API_KEY =
  process.env.GOOGLE_MAPS_PLATFORM_KEY ||
  (import.meta as any).env?.VITE_GOOGLE_MAPS_PLATFORM_KEY ||
  (globalThis as any).GOOGLE_MAPS_PLATFORM_KEY ||
  '';

export const hasGoogleMapsKey = Boolean(API_KEY) && API_KEY !== 'YOUR_API_KEY' && API_KEY.trim() !== '';

interface GoogleMapComponentProps {
  riderCoords?: Location;
  shopCoords?: Location;
  deliveryCoords?: Location;
  onMapClick?: (coords: Location) => void;
  interactiveMode?: 'shop' | 'delivery' | 'none';
}

export default function GoogleMapComponent({
  riderCoords,
  shopCoords,
  deliveryCoords,
  onMapClick,
  interactiveMode = 'none',
}: GoogleMapComponentProps) {
  
  if (!hasGoogleMapsKey) {
    return (
      <div id="gmp-key-instructions" className="w-full aspect-[4/3] bg-pink-50/20 text-slate-700 rounded-2xl border border-pink-150 p-6 flex flex-col justify-center items-center text-center font-sans">
        <div className="h-12 w-12 rounded-full bg-pink-100 text-pink-600 flex items-center justify-center mb-4">
          <Settings size={24} className="animate-spin-slow" />
        </div>
        <h3 className="text-base font-bold text-pink-700 mb-2">Google Maps Core Deactivated</h3>
        <p className="text-xs text-slate-505 max-w-sm mb-4 leading-relaxed font-medium">
          The app is currently using the **Custom Virtual Simulator Map** which functions automatically! To activate real geographic satellite maps:
        </p>
        <div className="text-left text-xs bg-pink-50 border border-pink-100 p-4 rounded-xl space-y-2 font-mono text-pink-700 max-w-md">
          <p>1. Get an API key from Google Cloud Console.</p>
          <p>2. Open Settings (⚙️ Top Right Gear) → Secrets.</p>
          <p>3. Create secret <code className="text-pink-600 font-bold">GOOGLE_MAPS_PLATFORM_KEY</code>.</p>
          <p>4. Paste your API key as value. Rebuilds instantly.</p>
        </div>
      </div>
    );
  }

  // Fallback map camera defaults to active order positions or Boisar Station (Maharashtra)
  const center = deliveryCoords || shopCoords || { lat: 19.8021, lng: 72.7635 };

  return (
    <div id="google-maps-card" className="w-full aspect-[4/3] rounded-2xl overflow-hidden border border-pink-150 shadow-sm relative">
      <APIProvider apiKey={API_KEY} version="weekly">
        <Map
          defaultCenter={center}
          defaultZoom={13}
          mapId="DEMO_MAP_ID"
          gestureHandling="greedy"
          internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
          style={{ width: '100%', height: '100%' }}
          onClick={(e) => {
            if (interactiveMode !== 'none' && onMapClick && e.detail.latLng) {
               onMapClick(e.detail.latLng);
            }
          }}
        >
          {shopCoords && (
            <AdvancedMarker position={shopCoords} title="Pickup Shop">
              <Pin background="#db2777" glyphColor="#fff" scale={1.1} />
            </AdvancedMarker>
          )}

          {deliveryCoords && (
            <AdvancedMarker position={deliveryCoords} title="Delivery Address">
              <Pin background="#be185d" glyphColor="#fff" scale={1.1} />
            </AdvancedMarker>
          )}

          {riderCoords && (
            <AdvancedMarker position={riderCoords} title="Helper Location">
              <Pin background="#ec4899" glyphColor="#fff" scale={1.2}>
                <span className="text-[10px] font-bold">H</span>
              </Pin>
            </AdvancedMarker>
          )}
        </Map>
      </APIProvider>
      {interactiveMode !== 'none' && (
        <div className="absolute top-4 right-4 bg-pink-500 text-white font-bold px-3 py-1 text-xs rounded-lg shadow-md flex items-center gap-1 z-10 font-sans">
          <MapPin size={12} />
          <span>Click real map to set {interactiveMode === 'shop' ? 'Shop' : 'Address'}</span>
        </div>
      )}
    </div>
  );
}
