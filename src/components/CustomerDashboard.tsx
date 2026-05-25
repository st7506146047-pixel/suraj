/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Order, OrderItem, OrderCategory, Location, MapPresetLocation, PricingBreakdown } from '../types.js';
import MapSimulator from './MapSimulator.js';
import GoogleMapComponent, { hasGoogleMapsKey } from './GoogleMapComponent.js';
import ChatInterface from './ChatInterface.js';
import { 
  ArrowRight, Plus, ShoppingBasket, Truck, Clock, Sparkles, MapPin, 
  Store, ClipboardCheck, ShoppingBag, Eye, Phone, HelpCircle, RefreshCw, Star 
} from 'lucide-react';

const BOISAR_STATION_COORDS: Location = { lat: 19.8021, lng: 72.7635 };

export function getDistanceKm(c1: Location, c2: Location): number {
  const R = 6371; // Earth's radius in km
  const dLat = (c2.lat - c1.lat) * (Math.PI / 180);
  const dLng = (c2.lng - c1.lng) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(c1.lat * (Math.PI / 180)) *
      Math.cos(c2.lat * (Math.PI / 180)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

const SHOP_PRESETS: MapPresetLocation[] = [
  { name: "Boisar Central Bazaar", address: "Boisar Station Road, Betegaon, Boisar, MH", coords: { lat: 19.8035, lng: 72.7650 } },
  { name: "Tarapur MIDC Chemist", address: "Tarapur MIDC Industrial Estate, Boisar, MH", coords: { lat: 19.8150, lng: 72.7480 } },
  { name: "Navapur Road Superstore", address: "Navapur Rd, Khaira, Boisar, MH", coords: { lat: 19.7920, lng: 72.7310 } },
  { name: "Boisar East Corner Mart", address: "Katkar Rd, Betegaon, Boisar, MH", coords: { lat: 19.8080, lng: 72.7820 } },
];

const DELIVERY_PRESETS: MapPresetLocation[] = [
  { name: "Ostwal Empire (Wing C)", address: "Ostwal Empire, Boisar West, Maharashtra", coords: { lat: 19.7915, lng: 72.7595 } },
  { name: "CIDCO Colony Residence (H-5)", address: "CIDCO Colony, Tarapur Road, Boisar, Maharashtra", coords: { lat: 19.8120, lng: 72.7490 } },
  { name: "Betegaon Housing Society (Plot 42)", address: "Betegaon, Boisar East, Maharashtra", coords: { lat: 19.8150, lng: 72.7750 } },
  { name: "Palghar Road Apartments (Block A)", address: "Palghar Road, Khaira, Boisar, Maharashtra", coords: { lat: 19.7750, lng: 72.7610 } },
];

interface CustomerDashboardProps {
  orders: Order[];
  onFetchOrders: () => void;
  activeTrackingId: string | null;
  onSelectActiveOrder: (id: string | null) => void;
  courierStats?: Record<string, any>;
}

export default function CustomerDashboard({
  orders,
  onFetchOrders,
  activeTrackingId,
  onSelectActiveOrder,
  courierStats = {},
}: CustomerDashboardProps) {
  // Order creation states
  const [customerName, setCustomerName] = useState('John Doe');
  const [customerPhone, setCustomerPhone] = useState('555-0144');
  const [notes, setNotes] = useState('');
  
  // Package Weight size selection
  const [packageWeight, setPackageWeight] = useState<'light' | 'medium' | 'heavy'>('light');
  const [pricingEstimate, setPricingEstimate] = useState<PricingBreakdown | null>(null);
  const [estimating, setEstimating] = useState(false);

  // Locations states
  const [shopPresetIdx, setShopPresetIdx] = useState(0);
  const [shopCoords, setShopCoords] = useState<Location>(SHOP_PRESETS[0].coords);
  const [shopName, setShopName] = useState(SHOP_PRESETS[0].name);
  const [shopAddress, setShopAddress] = useState(SHOP_PRESETS[0].address);

  const [deliveryPresetIdx, setDeliveryPresetIdx] = useState(0);
  const [deliveryCoords, setDeliveryCoords] = useState<Location>(DELIVERY_PRESETS[0].coords);
  const [deliveryAddress, setDeliveryAddress] = useState(DELIVERY_PRESETS[0].name);

  // Map settings
  const [mapType, setMapType] = useState<'simulated' | 'google'>(hasGoogleMapsKey ? 'google' : 'simulated');
  const [interactiveMapMode, setInteractiveMapMode] = useState<'shop' | 'delivery' | 'none'>('none');

  // Grocery Item entry
  const [itemName, setItemName] = useState('');
  const [itemQty, setItemQty] = useState(1);
  const [itemCat, setItemCat] = useState<OrderCategory>('grocery');
  const [itemList, setItemList] = useState<Omit<OrderItem, 'id' | 'checked'>[]>([
    { name: 'Organic Bananas (Bunch)', quantity: 1, category: 'grocery' },
    { name: 'Pain Relief Ibuprofen', quantity: 1, category: 'medicine' },
    { name: 'Scented Trash Bags (Small)', quantity: 1, category: 'household' },
  ]);

  // Local state for delivery ratings and reviews input
  const [ratingInput, setRatingInput] = useState<number>(5);
  const [reviewTextInput, setReviewTextInput] = useState('');
  const [reviewsSubmitting, setReviewsSubmitting] = useState(false);
  const [showLocalItemsWarning, setShowLocalItemsWarning] = useState(false);

  useEffect(() => {
    setRatingInput(5);
    setReviewTextInput('');
  }, [activeTrackingId]);

  // AI Copilot Recommendations State
  const [aiSuggestions, setAiSuggestions] = useState<string[]>([]);
  const [isLoadingAi, setIsLoadingAi] = useState(false);

  // Poll active order
  const activeOrder = orders.find(o => o.id === activeTrackingId);

  useEffect(() => {
    // Sync presets on mount/select change
    if (shopPresetIdx !== -1) {
      setShopCoords(SHOP_PRESETS[shopPresetIdx].coords);
      setShopName(SHOP_PRESETS[shopPresetIdx].name);
      setShopAddress(SHOP_PRESETS[shopPresetIdx].address);
    }
  }, [shopPresetIdx]);

  useEffect(() => {
    if (deliveryPresetIdx !== -1) {
      setDeliveryCoords(DELIVERY_PRESETS[deliveryPresetIdx].coords);
      setDeliveryAddress(DELIVERY_PRESETS[deliveryPresetIdx].name);
    }
  }, [deliveryPresetIdx]);

  // Dynamic pricing estimator call
  const fetchPricingEstimate = async () => {
    setEstimating(true);
    try {
      const response = await fetch('/api/pricing/estimate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          shopCoords,
          deliveryCoords,
          packageWeight
        })
      });
      if (response.ok) {
        const data = await response.json();
        setPricingEstimate(data);
      }
    } catch (err) {
      console.error("Failed to estimate dynamic price on server:", err);
    } finally {
      setEstimating(false);
    }
  };

  useEffect(() => {
    fetchPricingEstimate();
  }, [shopCoords, deliveryCoords, packageWeight]);

  // Request AI Suggestions from server using user items
  const fetchAiSuggestions = async () => {
    setIsLoadingAi(true);
    try {
      const response = await fetch('/api/ai/suggest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: itemList,
          notes,
          category: itemCat,
        }),
      });
      const data = await response.json();
      if (data.suggestions) {
        setAiSuggestions(data.suggestions);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoadingAi(false);
    }
  };

  useEffect(() => {
    // Fetch suggestions when list changes
    if (itemList.length > 0) {
      const timer = setTimeout(() => {
        fetchAiSuggestions();
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [itemList]);

  const handleAddItem = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!itemName.trim()) return;
    setItemList([...itemList, { name: itemName.trim(), quantity: itemQty, category: itemCat }]);
    setItemName('');
    setItemQty(1);
  };

  const handleRemoveItem = (index: number) => {
    setItemList(itemList.filter((_, idx) => idx !== index));
  };

  const handleAddSuggestedItem = (name: string) => {
    // Determine category based on item keyword triggers
    let cat: OrderCategory = 'grocery';
    const lower = name.toLowerCase();
    if (lower.includes('cough') || lower.includes('pill') || lower.includes('advil') || lower.includes('tablet') || lower.includes('lozenges') || lower.includes('medicine') || lower.includes('bandage')) {
      cat = 'medicine';
    } else if (lower.includes('wipe') || lower.includes('sponge') || lower.includes('detergent') || lower.includes('paper') || lower.includes('towels') || lower.includes('bag')) {
      cat = 'household';
    }
    setItemList([...itemList, { name, quantity: 1, category: cat }]);
    setAiSuggestions(aiSuggestions.filter(item => item !== name));
  };

  const handleCreateOrder = () => {
    if (itemList.length === 0) {
      alert("Please add at least 1 item to your list!");
      return;
    }

    const distToStation = getDistanceKm(deliveryCoords, BOISAR_STATION_COORDS);
    if (distToStation > 7.0) {
      alert(`Our service is only available for customers residing within 7 km from Boisar Station, Maharashtra. Your location is currently ${distToStation.toFixed(2)} km away.`);
      return;
    }

    // Customer finalizes list: display warning pop up that only local items can be delivered
    setShowLocalItemsWarning(true);
  };

  const confirmAndSubmitOrder = async () => {
    setShowLocalItemsWarning(false);
    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          customerPhone,
          deliveryAddress,
          deliveryCoords,
          shopName,
          shopAddress,
          shopCoords,
          items: itemList,
          notes,
          packageWeight,
        }),
      });
      
      const newOrder = await response.json();
      onFetchOrders();
      onSelectActiveOrder(newOrder.id);
      
      // Clear inputs
      setNotes('');
      setItemList([]);
    } catch (err) {
      console.error("Failed to post order:", err);
    }
  };

  const handleSendMessage = async (text: string) => {
    if (!activeTrackingId) return;
    try {
      const response = await fetch(`/api/orders/${activeTrackingId}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sender: 'customer', text }),
      });
      if (response.ok) {
        onFetchOrders();
      }
    } catch (error) {
      console.error("Message error:", error);
    }
  };

  const handleSubmitRating = async () => {
    if (!activeOrder) return;
    setReviewsSubmitting(true);
    try {
      const response = await fetch(`/api/orders/${activeOrder.id}/rate`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rating: ratingInput,
          reviewText: reviewTextInput
        })
      });
      if (response.ok) {
        onFetchOrders();
      } else {
        const errData = await response.json();
        alert(errData.error || "Failed to make rating review choice.");
      }
    } catch (err) {
      console.error("Failed to submit rating on server:", err);
    } finally {
      setReviewsSubmitting(false);
    }
  };

  const handleMapClick = (coords: Location) => {
    if (interactiveMapMode === 'shop') {
      setShopCoords(coords);
      setShopName("Custom Marker Point");
      setShopAddress(`Lat: ${coords.lat.toFixed(4)}, Lng: ${coords.lng.toFixed(4)}`);
      setShopPresetIdx(-1); // Set to custom
    } else if (interactiveMapMode === 'delivery') {
      setDeliveryCoords(coords);
      setDeliveryAddress(`Custom Point (${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)})`);
      setDeliveryPresetIdx(-1);
    }
    setInteractiveMapMode('none');
  };

  return (
    <div id="customer-view" className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      
      {/* Dynamic Pop-up warning: available locally only */}
      {showLocalItemsWarning && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-pink-150 rounded-3xl p-6 max-w-md w-full shadow-2xl relative space-y-4">
            <div className="flex items-center gap-3 border-b border-pink-100 pb-3">
              <div className="p-2.5 bg-pink-100 text-pink-600 rounded-xl shrink-0">
                <ShoppingBag size={24} />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-pink-950 uppercase tracking-tight">Fulfillment Warning</h3>
                <p className="text-[10px] font-mono text-slate-400">Local Supply Restriction Policy</p>
              </div>
            </div>

            <div className="space-y-3">
              <p className="text-xs text-slate-700 leading-relaxed font-sans">
                Please double-check your checklist requirements. Our pilot network can only buy and deliver items that are <strong>available locally</strong> at the selected merchant store.
              </p>
              <div className="bg-pink-50/50 border border-pink-100 p-3 rounded-2xl text-[11px] font-mono text-pink-950 leading-normal space-y-1">
                <span className="font-bold block">🚨 Non-Deliverable Items:</span>
                <p>• Items not physically stocked in {shopName || "the store"}.</p>
                <p>• Heavy bulk goods with non-standard postage metrics.</p>
              </div>
              <p className="text-[11px] text-slate-500 font-medium italic">
                By clicking "Agree & Submit List", you consent that unfilled items will be excluded on-site by your helper.
              </p>
            </div>

            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowLocalItemsWarning(false)}
                className="w-1/2 border border-slate-200 text-slate-600 hover:bg-slate-50 font-bold py-2.5 rounded-xl text-xs transition cursor-pointer text-center"
              >
                Go Back & Edit
              </button>
              <button
                type="button"
                onClick={confirmAndSubmitOrder}
                className="w-1/2 bg-pink-500 hover:bg-pink-600 active:bg-pink-700 text-white font-bold py-2.5 rounded-xl text-xs transition shadow-md flex items-center justify-center gap-1.5 cursor-pointer uppercase tracking-wider"
              >
                <span>Agree & Submit</span>
                <ArrowRight size={12} />
              </button>
            </div>
          </div>
        </div>
      )}
      
      {/* LEFT COLUMN: ACTIVE TRACKING (IF AVAILABLE) OR CREATE NEW ORDER FORM */}
      <div className="lg:col-span-7 space-y-6">
        
        {activeOrder ? (
          /* ================= ACTIVE ORDER STATUS TRACKING PANEL ================= */
          <div id="customer-tracking-panel" className="bg-white border border-pink-150 rounded-3xl p-6 shadow-md space-y-6 relative overflow-hidden">
            {/* Ambient subtle glow based on status */}
            <div className={`absolute top-0 right-0 w-32 h-32 blur-3xl opacity-20 pointer-events-none rounded-full transition-all duration-1000 ${
              activeOrder.status === 'delivered' ? 'bg-emerald-200' : 'bg-pink-200'
            }`} />

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-pink-100 pb-5">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-bold tracking-widest text-[#db2777] bg-pink-100 border border-pink-200 px-2.5 py-0.5 rounded-full uppercase">
                    {activeOrder.status}
                  </span>
                  <span className="text-slate-500 text-xs font-mono">{activeOrder.id}</span>
                </div>
                <h2 className="text-xl font-bold text-slate-900 mt-1">Real-time Order Route</h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  id="back-list-btn"
                  onClick={() => onSelectActiveOrder(null)}
                  className="bg-pink-500 hover:bg-pink-650 text-white text-xs font-semibold px-4 py-2 rounded-xl transition-all shadow-sm shrink-0 cursor-pointer"
                >
                  Create New Order
                </button>
                <button
                  id="manual-sync-btn"
                  onClick={() => onFetchOrders()}
                  className="p-2 border border-pink-150 hover:bg-pink-50 rounded-xl text-pink-600 transition cursor-pointer"
                  title="Force Refresh Data"
                >
                  <RefreshCw size={14} className="animate-spin-slow" />
                </button>
              </div>
            </div>

            {/* Quick delivery state overview */}
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 bg-pink-50/50 p-4 rounded-2xl border border-pink-100 font-mono">
              <div className="flex items-center gap-3">
                <div id="eta-badge" className="p-2.5 bg-pink-100 text-pink-600 rounded-xl">
                  <Clock size={18} />
                </div>
                <div>
                  <div className="text-[10px] text-slate-500 uppercase font-bold">Estimated Delivery</div>
                  <div className="text-xs font-bold text-pink-950">
                    {activeOrder.status === 'delivered' ? 'Arrived!' : activeOrder.riderName ? `${activeOrder.etaMinutes || 5} min remaining` : 'Waiting for Partner...'}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div id="shipper-badge" className="p-2.5 bg-pink-100 text-pink-600 rounded-xl">
                  <Truck size={18} />
                </div>
                <div>
                  <div className="text-[10px] text-slate-500 uppercase font-bold">Fulfillment Partner</div>
                  <div className="text-xs font-bold text-pink-950 flex items-center gap-1.5 flex-wrap">
                    <span className="truncate max-w-[110px]">{activeOrder.riderName ? activeOrder.riderName : 'Finding nearby guy...'}</span>
                    {activeOrder.riderName && courierStats[activeOrder.riderName] && (
                      <span className="text-[10px] text-pink-600 bg-pink-100 px-1.5 py-0.5 rounded border border-pink-200 font-bold font-mono flex items-center gap-0.5" title="Average Courier Rating">
                        <Star size={9} className="fill-pink-500 text-pink-500" />
                        {courierStats[activeOrder.riderName].averageRating}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 col-span-2 md:col-span-1">
                <div id="items-badge" className="p-2.5 bg-pink-100 text-pink-600 rounded-xl">
                  <ShoppingBag size={18} />
                </div>
                <div>
                  <div className="text-[10px] text-slate-500 uppercase font-bold">Purchased State</div>
                  <div className="text-xs font-bold text-pink-950">
                    {activeOrder.items.filter(i => i.checked).length} / {activeOrder.items.length} items check
                  </div>
                </div>
              </div>
            </div>

            {/* RATING AND REVIEW SYSTEM IF DELIVERED */}
            {activeOrder.status === 'delivered' && (
              <div id="courier-rating-card" className="bg-pink-50 border border-pink-200 rounded-3xl p-5 space-y-4 shadow relative">
                <div className="flex items-center justify-between font-sans">
                  <div className="flex items-center gap-2">
                    <Star className="text-pink-500 fill-pink-500" size={18} />
                    <h3 className="text-sm font-bold text-pink-950 uppercase tracking-wider">Rate Your Helper</h3>
                  </div>
                  <span className="text-[9px] font-mono bg-pink-100 text-pink-700 border border-pink-200 px-2 py-0.5 rounded-full font-bold">ERRAND COMPLETE</span>
                </div>

                {activeOrder.rating ? (
                  /* Thank you state if already rated */
                  <div className="space-y-2 font-sans bg-white p-4 rounded-xl border border-pink-100">
                    <div className="flex items-center gap-1">
                      <span className="text-xs font-semibold text-slate-700">You rated {activeOrder.riderName || 'the rider'}:</span>
                      <div className="flex items-center gap-0.5 ml-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            size={12}
                            className={`${
                              star <= (activeOrder.rating || 0)
                                ? 'text-pink-500 fill-pink-500'
                                : 'text-pink-100'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                    {activeOrder.reviewText && (
                      <p className="text-xs text-slate-700 font-medium italic">"{activeOrder.reviewText}"</p>
                    )}
                    {activeOrder.ratedAt && (
                      <p className="text-[9px] font-mono text-slate-500">Rated: {new Date(activeOrder.ratedAt).toLocaleString()}</p>
                    )}
                  </div>
                ) : (
                  /* Editable Star rating block */
                  <div className="space-y-3 font-sans">
                    <p className="text-xs text-slate-700 leading-normal">
                      Excellent dropoff! Share your high-quality feedback to keep the peer support network premium. How was <strong>{activeOrder.riderName || 'the helper'}</strong>?
                    </p>

                    <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
                      <div className="flex items-center gap-1 bg-white px-3 py-2 rounded-xl border border-pink-150">
                        <span className="text-xs font-mono text-slate-500 mr-2">Stars:</span>
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setRatingInput(star)}
                            className="text-pink-200 hover:text-pink-500 p-0.5 transition cursor-pointer"
                          >
                            <Star
                              size={18}
                              className={`${
                                star <= ratingInput
                                  ? 'text-pink-500 fill-pink-500 shadow-sm'
                                  : 'text-pink-100'
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                      <span className="text-xs font-mono font-medium text-pink-600">
                        {ratingInput === 5 ? '⭐ Outstanding Service' :
                         ratingInput === 4 ? '⭐ Good Deliveries' :
                         ratingInput === 3 ? '⭐ Met expectations' :
                         ratingInput === 2 ? '⭐ Disappointed' : '⭐ Poor Experience'}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <textarea
                        value={reviewTextInput}
                        onChange={(e) => setReviewTextInput(e.target.value)}
                        placeholder="Write a brief, honest review of your helper's communication, speed, or accuracy..."
                        rows={2}
                        maxLength={120}
                        className="w-full bg-white border border-pink-150 text-slate-800 text-xs rounded-xl px-3 py-2 focus:outline-none focus:ring-1 focus:ring-pink-500 placeholder-pink-300 font-sans"
                      />
                    </div>

                    <div className="flex justify-end gap-2 text-xs">
                      <button
                        type="button"
                        disabled={reviewsSubmitting}
                        onClick={handleSubmitRating}
                        className="bg-pink-500 hover:bg-pink-650 active:bg-pink-700 disabled:bg-slate-250 text-white font-bold py-2.5 px-4 rounded-xl transition shadow-sm w-full sm:w-auto cursor-pointer"
                      >
                        {reviewsSubmitting ? 'Posting feedback...' : 'Submit Review'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Simulated Live Route Map Rendering */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-pink-700 uppercase tracking-widest flex items-center gap-1 font-bold">
                  <Eye size={12} className="text-pink-500" /> Track Journey Map
                </span>
                
                {/* Switcher Maps types */}
                <div className="flex rounded-md p-0.5 bg-pink-50 border border-pink-150">
                  <button
                    onClick={() => setMapType('simulated')}
                    className={`px-2 py-0.5 rounded text-[10px] cursor-pointer ${mapType === 'simulated' ? 'bg-pink-500 text-white font-bold' : 'text-pink-700 hover:text-pink-950'}`}
                  >
                    Sim Grid
                  </button>
                  <button
                    onClick={() => setMapType('google')}
                    className={`px-2 py-0.5 rounded text-[10px] cursor-pointer ${mapType === 'google' ? 'bg-pink-500 text-white font-bold' : 'text-pink-700 hover:text-pink-950'}`}
                  >
                    Google Satellite
                  </button>
                </div>
              </div>

              {mapType === 'simulated' ? (
                <MapSimulator
                  riderCoords={activeOrder.riderLocation}
                  shopCoords={activeOrder.shopCoords}
                  deliveryCoords={activeOrder.deliveryCoords}
                  status={activeOrder.status}
                />
              ) : (
                <GoogleMapComponent
                  riderCoords={activeOrder.riderLocation}
                  shopCoords={activeOrder.shopCoords}
                  deliveryCoords={activeOrder.deliveryCoords}
                />
              )}
            </div>

            {/* Checklist items list */}
            <div id="order-checklist" className="bg-pink-50/10 border border-pink-100 p-4 rounded-2xl relative">
              <h3 className="text-xs font-bold uppercase tracking-wider text-pink-900 mb-3 flex items-center gap-1.5 font-mono">
                <ClipboardCheck size={14} className="text-pink-500" /> Live Shopping Checklist
              </h3>
              <p className="text-[10px] text-slate-500 mb-3 leading-relaxed">
                Watch the driver check items off your list on their mobile device in real-time as they browse the store.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-[180px] overflow-y-auto pr-1">
                {activeOrder.items.map((item) => (
                  <div 
                    key={item.id} 
                    className={`flex items-center justify-between p-2.5 rounded-xl border transition-all duration-300 font-mono text-xs ${
                      item.checked 
                        ? 'bg-emerald-50 border-emerald-100 text-emerald-950' 
                        : 'bg-white border-pink-100 text-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className={`h-4 w-4 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                        item.checked 
                          ? 'bg-emerald-500 border-emerald-400 text-white' 
                          : 'border-pink-200'
                      }`}>
                        {item.checked && (
                          <svg className="h-3 w-3 " fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                          </svg>
                        )}
                      </div>
                      <span className={`truncate ${item.checked ? 'line-through opacity-60 font-semibold' : ''}`}>
                        {item.name}
                      </span>
                    </div>
                    <span className="text-[10px] bg-pink-50 border border-pink-100 text-pink-700 px-2 py-0.5 rounded shrink-0">
                      Qty {item.quantity}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Logs Timeline */}
            <div id="order-timeline-journey" className="space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-pink-900 font-mono">Order Progress Logs</h3>
              <div className="relative border-l-2 border-pink-150 ml-2.5 pl-5 space-y-4 font-sans">
                {activeOrder.timeline.map((log, idx) => (
                  <div key={idx} className="relative">
                    {/* Ring timeline marker */}
                    <span className={`absolute -left-[27px] top-1 h-3.5 w-3.5 rounded-full border-2 border-white ${
                      activeOrder.status === log.status 
                        ? 'bg-pink-500 animate-pulse outline outline-2 outline-pink-200' 
                        : 'bg-pink-200'
                    }`} />
                    <div className="flex items-baseline justify-between text-xs">
                      <h4 className={`font-semibold ${activeOrder.status === log.status ? 'text-pink-600' : 'text-slate-700'}`}>
                        {log.label}
                      </h4>
                      <span className="text-[10px] text-slate-505 font-mono">
                        {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-650 mt-0.5 font-medium">{log.description}</p>
                  </div>
                ))}
              </div>
            </div>

          </div>
        ) : (
          /* ================= NEW ORDER PLACEMENT REQUEST FORM ================= */
          <div id="customer-create-order-panel" className="bg-white border border-pink-150 rounded-3xl p-6 shadow-md space-y-6">
            <div className="border-b border-pink-100 pb-4">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <ShoppingBasket className="text-pink-500" />
                <span>Publish a New Delivery Request</span>
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Enter your item list, select your preferred nearby store, specify your coordinates, and let a peer-to-peer driver fill your drop!
              </p>
            </div>

            {/* Geofence Area Notice Badge */}
            <div className="bg-pink-50 border border-pink-100 p-3 rounded-2xl flex items-center justify-between text-[11px] font-mono">
              <span className="text-pink-700 font-bold">Boisar Station Service Range</span>
              <span className="text-pink-600 bg-white border border-pink-150 px-2.5 py-0.5 rounded-full font-bold">7 KM RADIUS</span>
            </div>

            {/* 1. Standard Customer Register Fields */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-mono text-pink-850 uppercase tracking-wider font-bold">Your Registered Name</label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full bg-pink-50/20 border border-pink-150 text-slate-800 text-xs rounded-xl px-3 py-2.5 focus:outline-none focus:ring-1 focus:ring-pink-500"
                  placeholder="Enter your name"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-mono text-pink-850 uppercase tracking-wider font-bold">Your Drop Phone Number</label>
                <input
                  type="text"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="w-full bg-pink-50/20 border border-pink-150 text-slate-800 text-xs rounded-xl px-3 py-2.5 focus:outline-none focus:ring-1 focus:ring-pink-500"
                  placeholder="Drop-off contact phone"
                />
              </div>
            </div>

            {/* 2. Map-Based Destination Store and Customer House */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Pickup Store SELECT */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-mono text-pink-850 uppercase tracking-wider flex items-center gap-1 font-bold">
                    <Store size={12} className="text-pink-500" /> Pickup Store
                  </label>
                  <button
                    onClick={() => setInteractiveMapMode('shop')}
                    className={`text-[10px] font-mono px-2 py-0.5 rounded border transition-colors cursor-pointer ${
                      interactiveMapMode === 'shop' 
                        ? 'bg-pink-500 text-white font-bold border-pink-400' 
                        : 'border-pink-150 text-pink-600 hover:text-pink-800'
                    }`}
                  >
                    {interactiveMapMode === 'shop' ? 'Setting PIN...' : 'Place Map PIN'}
                  </button>
                </div>
                {interactiveMapMode !== 'shop' ? (
                  <select
                    value={shopPresetIdx}
                    onChange={(e) => setShopPresetIdx(Number(e.target.value))}
                    className="w-full bg-white border border-pink-150 text-slate-800 text-xs rounded-xl px-3 py-2.5 focus:outline-none cursor-pointer"
                  >
                    {SHOP_PRESETS.map((preset, idx) => (
                      <option key={idx} value={idx}>{preset.name} - {preset.address.split(',')[0]}</option>
                    ))}
                    <option value={-1}>Custom Location PIN Set</option>
                  </select>
                ) : (
                  <div className="flex items-center gap-2 bg-pink-50 p-2.5 rounded-xl border border-pink-200 text-pink-600 text-xs font-mono">
                    <span className="flex h-1.5 w-1.5 rounded-full bg-pink-500 animate-pulse" />
                    <span>Click on map to mark Shop!</span>
                  </div>
                )}
                {shopPresetIdx === -1 && (
                  <div className="text-[10px] font-mono text-pink-500 px-1 truncate">
                    📍 Lat: {shopCoords.lat.toFixed(4)}, Lng: {shopCoords.lng.toFixed(4)}
                  </div>
                )}
              </div>

              {/* Delivery Address SELECT */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-mono text-pink-850 uppercase tracking-wider flex items-center gap-1 font-bold">
                    <MapPin size={12} className="text-pink-500" /> Delivery Address
                  </label>
                  <button
                    onClick={() => setInteractiveMapMode('delivery')}
                    className={`text-[10px] font-mono px-2 py-0.5 rounded border transition-colors cursor-pointer ${
                      interactiveMapMode === 'delivery' 
                        ? 'bg-pink-500 text-white font-bold border-pink-400' 
                        : 'border-pink-150 text-pink-600 hover:text-pink-800'
                    }`}
                  >
                    {interactiveMapMode === 'delivery' ? 'Setting Address PIN...' : 'Place Map PIN'}
                  </button>
                </div>
                {interactiveMapMode !== 'delivery' ? (
                  <select
                    value={deliveryPresetIdx}
                    onChange={(e) => setDeliveryPresetIdx(Number(e.target.value))}
                    className="w-full bg-white border border-pink-150 text-slate-800 text-xs rounded-xl px-3 py-2.5 focus:outline-none cursor-pointer"
                  >
                    {DELIVERY_PRESETS.map((preset, idx) => (
                      <option key={idx} value={idx}>{preset.name}</option>
                    ))}
                    <option value={-1}>Custom Location PIN Set</option>
                  </select>
                ) : (
                  <div className="flex items-center gap-2 bg-pink-50 p-2.5 rounded-xl border border-pink-200 text-pink-600 text-xs font-mono">
                    <span className="flex h-1.5 w-1.5 rounded-full bg-pink-500 animate-pulse" />
                    <span>Click map to place address marker!</span>
                  </div>
                )}
                {deliveryPresetIdx === -1 && (
                  <div className="text-[10px] font-mono text-pink-500 px-1 truncate">
                    📍 Lat: {deliveryCoords.lat.toFixed(4)}, Lng: {deliveryCoords.lng.toFixed(4)}
                  </div>
                )}
              </div>
            </div>

            {/* Small interactive map preview inside form */}
            <div className="space-y-1.5 bg-pink-50/40 p-3 rounded-2xl border border-pink-150">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono text-pink-800 uppercase tracking-widest flex items-center gap-1 font-bold">📍 Interactive Placement Canvas</span>
                <span className="text-[9px] font-mono text-pink-600 font-bold">Dual Map Sync Enabled</span>
              </div>
              <MapSimulator
                shopCoords={shopCoords}
                deliveryCoords={deliveryCoords}
                interactiveMode={interactiveMapMode}
                onMapClick={handleMapClick}
              />
            </div>

            {/* 3. Drop Item Entry Checklist UI */}
            <div className="space-y-3 bg-white border border-pink-150 p-4 rounded-2xl">
              <label className="text-xs font-bold font-mono text-pink-905 uppercase tracking-wider block">Add Items to list</label>
              <form onSubmit={handleAddItem} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <div className="sm:col-span-6">
                  <input
                    type="text"
                    value={itemName}
                    onChange={(e) => setItemName(e.target.value)}
                    className="w-full bg-pink-50/20 border border-pink-150 text-slate-800 text-xs rounded-xl px-3 py-2 focus:outline-none placeholder-pink-300 font-sans"
                    placeholder="Egg, Aspirin, Soap loaf..."
                    maxLength={40}
                  />
                </div>
                <div className="sm:col-span-3 flex gap-1">
                  <select
                    value={itemCat}
                    onChange={(e) => setItemCat(e.target.value as OrderCategory)}
                    className="bg-white border border-pink-150 text-slate-700 text-xs rounded-xl px-2.5 py-1 flex-1 focus:outline-none font-sans"
                  >
                    <option value="grocery">Grocery 🍏</option>
                    <option value="medicine">Medicine 💊</option>
                    <option value="household">House 🏠</option>
                    <option value="other">Other 📦</option>
                  </select>
                </div>
                <div className="sm:col-span-3 flex gap-1.5 items-center">
                  <input
                    type="number"
                    min="1"
                    max="99"
                    value={itemQty}
                    onChange={(e) => setItemQty(Math.max(1, Number(e.target.value)))}
                    className="w-12 bg-pink-50/20 border border-pink-150 text-slate-800 text-center text-xs rounded-xl py-2 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="flex-1 bg-pink-500 hover:bg-pink-600 text-white py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1 shadow-sm cursor-pointer shrink-0"
                  >
                    <Plus size={14} /> Add
                  </button>
                </div>
              </form>

              {/* Shopping List Table */}
              <div id="shopping-entry-list" className="space-y-1.5 max-h-[140px] overflow-y-auto pr-1">
                {itemList.length === 0 ? (
                  <div className="text-center p-6 border border-dashed border-pink-150 rounded-xl text-xs text-slate-500">
                    Your grocery & chore list is empty. Add items above to build your cart list!
                  </div>
                ) : (
                  itemList.map((item, index) => (
                    <div key={index} className="flex items-center justify-between bg-pink-50/40 border border-pink-100 p-2 rounded-xl text-xs font-mono">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] bg-pink-100 border border-pink-200 px-1.5 py-0.5 rounded text-pink-700 font-bold">
                          {item.category.toUpperCase()}
                        </span>
                        <span className="text-slate-800 font-sans font-medium">{item.name}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-slate-550 text-[11px] font-semibold">Qty: {item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(index)}
                          className="text-pink-600 hover:text-red-400 text-[10px] font-bold px-1 transition cursor-pointer"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* AI COPILOT SUGGESTIONS PANEL */}
            {itemList.length > 0 && (
              <div id="ai-copilot-suggestions" className="bg-pink-50/70 border border-pink-200 p-4 rounded-2xl space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-pink-600 font-sans">
                    <Sparkles size={14} className="animate-pulse" />
                    <span>Smart AI Forgotten Suggestions</span>
                  </div>
                  {isLoadingAi && (
                    <span className="text-[9px] font-mono text-pink-600/60 animate-pulse">Consulting Gemini Model...</span>
                  )}
                </div>
                <p className="text-[10px] text-slate-600 leading-relaxed font-sans font-medium">
                  Based on your current items, our Gemini-2.5 model recommends adding these helpful matching goods:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {isLoadingAi ? (
                    <div className="h-6 w-full bg-pink-100/40 border border-pink-150 animate-pulse rounded-lg" />
                  ) : aiSuggestions.length === 0 ? (
                    <span className="text-[9px] font-mono text-slate-500">Enter more items to generate relevant matches.</span>
                  ) : (
                    aiSuggestions.map((sug, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleAddSuggestedItem(sug)}
                        className="bg-white border border-pink-150 hover:border-pink-300 text-[10px] text-pink-700 hover:text-pink-850 px-2.5 py-1 rounded-lg transition font-medium flex items-center gap-1 cursor-pointer"
                      >
                        <Plus size={10} />
                        <span>{sug}</span>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* package Weight / size selector */}
            <div className="space-y-3 bg-white border border-pink-150 p-4 rounded-2xl">
              <div className="flex items-center justify-between">
                <label className="text-xs font-mono text-pink-900 uppercase tracking-wider flex items-center gap-1.5 font-bold">
                  <ShoppingBag size={14} className="text-pink-500" />
                  <span>Parcel Dimensions & Weight</span>
                </label>
                <span className="text-[9px] font-mono text-pink-700 bg-pink-50 px-2 py-0.5 rounded border border-pink-150 font-bold">SELECT CHORE SIZE</span>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                {[
                  { value: 'light', label: 'Light / Env', desc: 'Envelope, small pill bottles, soft package (no extra fee)' },
                  { value: 'medium', label: 'Medium Bag', desc: 'Grocery sacks, small households, light box (+$2.00 fee)' },
                  { value: 'heavy', label: 'Heavy/Bulk', desc: 'Bulk cartons, multiple gallons, heavy households (+$5.00 fee)' },
                ].map((wt) => (
                  <button
                    key={wt.value}
                    type="button"
                    onClick={() => setPackageWeight(wt.value as any)}
                    className={`px-3 py-2.5 rounded-xl border text-center transition-all cursor-pointer flex flex-col justify-between h-full ${
                      packageWeight === wt.value
                        ? 'border-pink-500 bg-pink-50 text-pink-700 shadow-sm'
                        : 'border-pink-100 bg-white text-slate-700 hover:border-pink-300 hover:bg-pink-50/20'
                    }`}
                  >
                    <span className="text-[11px] font-bold block">{wt.label}</span>
                    <span className="text-[8px] leading-tight text-slate-500 mt-1 block font-mono">{wt.desc}</span>
                  </button>
                ))}
              </div>

              {/* Dynamic Pricing Estimate Breakdown Panel */}
              {pricingEstimate && (
                <div className="border-t border-pink-100 pt-3 mt-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono text-pink-750 uppercase tracking-wider font-bold">Dynamic Pricing Summary</span>
                    <div className="flex items-center gap-1">
                      {pricingEstimate.demandLevel === 'surge' && (
                        <span className="text-[9px] font-mono font-bold bg-red-400/10 text-red-600 border border-red-200 px-2 py-0.5 rounded-full animate-bounce">⚡ SURGE DEMAND</span>
                      )}
                      {pricingEstimate.demandLevel === 'high' && (
                        <span className="text-[9px] font-mono font-bold bg-pink-100 text-pink-700 border border-pink-200 px-2 py-0.5 rounded-full">🔥 HIGH DEMAND</span>
                      )}
                      {pricingEstimate.demandLevel === 'normal' && (
                        <span className="text-[9px] font-mono font-bold bg-slate-100 text-slate-650 border border-slate-200 px-2 py-0.5 rounded-full">● NORMAL LOAD</span>
                      )}
                      {pricingEstimate.demandLevel === 'low' && (
                        <span className="text-[9px] font-mono font-bold bg-emerald-100 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full">🌿 CALM DEMAND</span>
                      )}
                    </div>
                  </div>

                  <div className="bg-pink-50/30 border border-pink-100 rounded-xl p-3 space-y-2 text-[11px] font-mono">
                    <div className="flex justify-between items-center text-slate-505 font-medium">
                      <span>Base Chore Fare</span>
                      <span className="text-slate-800 font-bold">${pricingEstimate.base.toFixed(2)}</span>
                    </div>

                    <div className="flex justify-between items-center text-slate-505 font-medium">
                      <span>Route Distance Fee ({pricingEstimate.distanceKm} km x $1.50)</span>
                      <span className="text-slate-800 font-bold">${pricingEstimate.distanceFee.toFixed(2)}</span>
                    </div>

                    <div className="flex justify-between items-center text-slate-505 font-medium font-medium">
                      <span>Parcel Weight Supplement</span>
                      <span className="text-slate-800 font-bold">${pricingEstimate.weightFee.toFixed(2)}</span>
                    </div>

                    {pricingEstimate.surgeMultiplier > 1 && (
                      <div className="flex justify-between items-center text-red-600 font-semibold">
                        <span>Demand Multiplier ({pricingEstimate.surgeMultiplier}x)</span>
                        <span>+${pricingEstimate.surgeFee.toFixed(2)}</span>
                      </div>
                    )}

                    <div className="border-t border-pink-100 pt-2 flex justify-between items-center text-sm font-bold text-slate-900">
                      <span className="font-sans">Guaranteed Payout</span>
                      <span className="text-pink-600 font-mono text-base">${pricingEstimate.total.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Note Details textarea */}
            <div className="space-y-1.5">
              <label className="text-xs font-mono text-pink-850 uppercase tracking-wider font-bold">Helper Directions & Special Requests</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={2}
                className="w-full bg-white border border-pink-150 text-slate-800 text-xs rounded-xl px-3 py-2.5 focus:outline-none focus:ring-1 focus:ring-pink-500 placeholder-pink-300 font-sans font-medium"
                placeholder="E.g. Ring the bell, call when outside, or select gluten-free brand alternatives..."
                maxLength={150}
              />
            </div>

            {/* Geofence Check Indicator */}
            {(() => {
              const distanceToStation = getDistanceKm(deliveryCoords, BOISAR_STATION_COORDS);
              const hasGeofenceError = distanceToStation > 7.0;
              return (
                <div className={`p-4 rounded-2xl border flex items-start gap-3 transition-all ${
                  hasGeofenceError 
                    ? 'bg-rose-50 border-rose-200 text-rose-900' 
                    : 'bg-emerald-50/70 border-emerald-150 text-emerald-950 text-xs'
                }`}>
                  <div className={`p-1.5 rounded-lg font-mono font-bold text-[10px] uppercase shrink-0 ${
                    hasGeofenceError ? 'bg-rose-500 text-white animate-pulse' : 'bg-emerald-500 text-white'
                  }`}>
                    {distanceToStation.toFixed(1)} KM
                  </div>
                  <div className="space-y-1 font-sans text-xs">
                    {hasGeofenceError ? (
                      <>
                        <h4 className="font-bold text-rose-700">Out of Delivery Range</h4>
                        <p className="text-[11px] leading-relaxed text-rose-600">
                          Boisar Station Deliveries are exclusive to users residing within <strong>7 km</strong> from Boisar Station, Maharashtra. Please pick/drag your delivery pin closer.
                        </p>
                      </>
                    ) : (
                      <>
                        <h4 className="font-bold text-emerald-800 font-semibold">Available in Service Area</h4>
                        <p className="text-[11px] leading-relaxed text-emerald-600">
                          Your location is {distanceToStation.toFixed(2)} km from Boisar Station. Live peer service is active!
                        </p>
                      </>
                    )}
                  </div>
                </div>
              );
            })()}

            {/* Submit Order action */}
            {(() => {
              const distanceToStation = getDistanceKm(deliveryCoords, BOISAR_STATION_COORDS);
              const hasGeofenceError = distanceToStation > 7.0;
              return (
                <button
                  id="submit-order-btn"
                  type="button"
                  disabled={hasGeofenceError}
                  onClick={handleCreateOrder}
                  className={`w-full font-bold py-3.5 rounded-xl text-sm transition-all shadow-md flex items-center justify-center gap-2 ${
                    hasGeofenceError 
                      ? 'bg-slate-200 text-slate-500 cursor-not-allowed border border-slate-250' 
                      : 'bg-pink-500 hover:bg-pink-600 active:bg-pink-700 text-white cursor-pointer'
                  }`}
                >
                  <span>Publish Help Errand Request</span>
                  <ArrowRight size={16} />
                </button>
              );
            })()}
          </div>
        )}

      </div>

      {/* RIGHT COLUMN: ACTIVE ORDER CHAT SIDEBAR (IF TRACKING) OR PENDING OFFERS LISTS */}
      <div className="lg:col-span-5 space-y-6">
        
        {activeOrder ? (
          /* ================= CHAT COMPONENT DURING CO-ORDINATION ================= */
          <div className="space-y-4">
            <ChatInterface
              chat={activeOrder.chat}
              onSendMessage={handleSendMessage}
              currentUserRole="customer"
              otherPartyName={activeOrder.riderName || "Searching Rider"}
            />
            {activeOrder.riderPhone && (
              <div className="bg-pink-50 border border-pink-100 p-3.5 rounded-xl flex items-center justify-between text-xs font-mono">
                <div className="flex items-center gap-2">
                  <Phone size={14} className="text-pink-500" />
                  <span className="text-slate-500">Driver Phone:</span>
                  <span className="text-slate-900 font-semibold">{activeOrder.riderPhone}</span>
                </div>
                <span className="text-[9px] text-emerald-600 animate-pulse bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded-full uppercase font-bold">Rider Phone Online</span>
              </div>
            )}
          </div>
        ) : (
          /* ================= LIST OF ACTIVE OFFERS SUBMITTED BY CUSTOMER ================= */
          <div className="bg-white border border-pink-150 rounded-3xl p-5 shadow-sm space-y-4">
            <div className="border-b border-pink-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <ShoppingBasket size={18} className="text-pink-500" />
                <span>Your Live Outgoing Requests ({orders.length})</span>
              </h3>
              <p className="text-[11px] text-slate-500 leading-normal">
                Select any previous or currently active request to launch the GPS live tracker.
              </p>
            </div>

            <div className="space-y-3 max-h-[400px] overflow-y-auto pr-1">
              {orders.length === 0 ? (
                <div className="text-center p-8 text-xs text-slate-500 font-mono">
                  No requests listed on this server. Check "Rider View" or publish a new order!
                </div>
              ) : (
                orders.map((ord) => {
                  const isActive = ord.id === activeTrackingId;
                  return (
                    <div
                      key={ord.id}
                      onClick={() => onSelectActiveOrder(ord.id)}
                      className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                        isActive
                          ? 'bg-pink-500 text-white border-pink-500 shadow-sm'
                          : 'bg-pink-50/50 hover:bg-pink-100/30 border-pink-100 text-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[10px] font-mono mb-2">
                        <span className={isActive ? 'text-pink-100' : 'text-slate-500'}>
                          ID: {ord.id} • {new Date(ord.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                        <span className={`px-2 py-0.5 rounded-full font-bold uppercase text-[9px] ${
                          ord.status === 'delivered'
                            ? isActive ? 'bg-white/20 text-white' : 'bg-emerald-100 text-emerald-700'
                            : isActive ? 'bg-white/20 text-white' : 'bg-cyan-100 text-cyan-700'
                        }`}>
                          {ord.status}
                        </span>
                      </div>

                      <h4 className="text-xs font-bold leading-snug truncate">
                        {ord.shopName} → {ord.deliveryAddress.split(',')[0]}
                      </h4>

                      <div className="flex items-center justify-between mt-3">
                        <span className={`text-[10px] font-mono ${isActive ? 'text-pink-100 font-semibold' : 'text-slate-550'}`}>
                          📦 {ord.items.length} items to pickup
                        </span>
                        <div id={`view-order-${ord.id}-tag`} className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider">
                          <span>Track Live</span>
                          <ArrowRight size={10} />
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

      </div>

    </div>
  );
}
