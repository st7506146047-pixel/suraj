/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Order, OrderStatus } from '../types.js';
import MapSimulator from './MapSimulator.js';
import GoogleMapComponent, { hasGoogleMapsKey } from './GoogleMapComponent.js';
import ChatInterface from './ChatInterface.js';
import { 
  CheckCircle, Navigation, Phone, ShoppingBag, Eye, Store, ClipboardList,
  MessageSquare, Grid, CheckSquare, Compass, ArrowRight, UserCheck, MapPin, Star 
} from 'lucide-react';

interface RiderDashboardProps {
  orders: Order[];
  onFetchOrders: () => void;
  activeRiderJobId: string | null;
  onSelectRiderJob: (id: string | null) => void;
  courierStats?: Record<string, any>;
}

export default function RiderDashboard({
  orders,
  onFetchOrders,
  activeRiderJobId,
  onSelectRiderJob,
  courierStats = {},
}: RiderDashboardProps) {
  // Captain profile register (Rider)
  const [riderName, setRiderName] = useState('Alex Rivera');
  const [riderPhone, setRiderPhone] = useState('555-0150');
  const [profileSaved, setProfileSaved] = useState(true);
  const [showReviewsDropdown, setShowReviewsDropdown] = useState(false);

  // Map settings
  const [mapType, setMapType] = useState<'simulated' | 'google'>(hasGoogleMapsKey ? 'google' : 'simulated');

  // Local state of rejected/declined order IDs by this captain
  const [rejectedOrderIds, setRejectedOrderIds] = useState<string[]>([]);

  const pendingOrders = orders.filter(o => o.status === 'pending' && !rejectedOrderIds.includes(o.id));
  const activeJob = orders.find(o => o.id === activeRiderJobId);

  const handleDeclineOrder = (orderId: string) => {
    setRejectedOrderIds(prev => [...prev, orderId]);
  };

  // Claim Order Handler
  const handleClaimOrder = async (orderId: string) => {
    try {
      const response = await fetch(`/api/orders/${orderId}/accept`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          riderName,
          riderPhone,
        }),
      });

      if (response.ok) {
        onFetchOrders();
        onSelectRiderJob(orderId);
      } else {
        const data = await response.json();
        alert(data.error || "Claim failed.");
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Toggle item checkbox
  const handleToggleItem = async (itemId: string, currentChecked: boolean) => {
    if (!activeRiderJobId) return;
    try {
      const response = await fetch(`/api/orders/${activeRiderJobId}/items/${itemId}/toggle`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ checked: !currentChecked }),
      });
      if (response.ok) {
        onFetchOrders();
      }
    } catch (err) {
      console.error("Item sync failure:", err);
    }
  };

  // Status Step Transitions (to_shop -> picked_up -> delivering -> delivered)
  const handleUpdateStatus = async (nextStatus: OrderStatus) => {
    if (!activeRiderJobId) return;
    try {
      const response = await fetch(`/api/orders/${activeRiderJobId}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (response.ok) {
        onFetchOrders();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleSendMessage = async (text: string) => {
    if (!activeRiderJobId) return;
    try {
      const response = await fetch(`/api/orders/${activeRiderJobId}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sender: 'rider', text }),
      });
      if (response.ok) {
        onFetchOrders();
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div id="rider-view-root" className="space-y-6">
      
      {/* RIDER PRIVATE IDENTIFICATION CONFIG */}
      <div className="bg-white border border-pink-150 rounded-3xl p-5 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 font-sans">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-pink-500 text-white font-bold flex items-center justify-center shadow-inner">
              <Compass size={20} className="animate-spin-slow" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Captain Portal Operations</h3>
              <p className="text-xs text-slate-505">Accept or decline requests, manage checklists, coordinate with customers, and drive real-time simulated satellites trackers.</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {profileSaved ? (
              <div className="flex flex-col items-end gap-1.5">
                <div className="flex items-center gap-3 bg-pink-50 border border-pink-100 px-4 py-2 rounded-xl">
                  <div className="text-right">
                    <div className="text-[10px] text-pink-700 font-mono font-bold">ACTIVE CAPTAIN</div>
                    <div className="text-xs font-bold text-slate-800 flex items-center justify-end gap-1.5">
                      <span>{riderName}</span>
                      {courierStats[riderName] && (
                        <span className="text-[10px] text-pink-600 bg-pink-100 px-1.5 py-0.5 rounded border border-pink-200 font-mono font-bold flex items-center gap-0.5">
                          <Star size={9} className="fill-pink-500 text-pink-500" />
                          {courierStats[riderName].averageRating}
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() => setProfileSaved(false)}
                    className="text-pink-600 hover:text-pink-700 text-xs font-mono font-bold cursor-pointer"
                  >
                    Edit
                  </button>
                </div>
                {courierStats[riderName] && courierStats[riderName].totalRatings > 0 && (
                  <button
                    onClick={() => setShowReviewsDropdown(!showReviewsDropdown)}
                    className="text-[10px] font-mono text-slate-500 hover:text-pink-600 flex items-center gap-1 mt-0.5 transition cursor-pointer"
                  >
                    <span>{showReviewsDropdown ? '▼ Hide' : '▲ Show'} received customer reviews ({courierStats[riderName].totalRatings})</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2 bg-pink-55/20 p-2 rounded-xl border border-pink-150">
                <input
                  type="text"
                  value={riderName}
                  onChange={(e) => setRiderName(e.target.value)}
                  placeholder="Rider Name"
                  className="bg-white border border-pink-150 text-slate-850 text-xs px-2 py-1.5 rounded focus:outline-none w-28 font-medium font-sans"
                />
                <input
                  type="text"
                  value={riderPhone}
                  onChange={(e) => setRiderPhone(e.target.value)}
                  placeholder="Rider Phone"
                  className="bg-white border border-pink-150 text-slate-850 text-xs px-2 py-1.5 rounded focus:outline-none w-28 font-medium font-sans"
                />
                <button
                  onClick={() => setProfileSaved(true)}
                  className="bg-pink-500 hover:bg-pink-600 text-white text-xs font-bold px-3 py-1.5 rounded-lg flex items-center gap-1 cursor-pointer"
                >
                  <UserCheck size={12} /> Save
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Reviews Dropdown list */}
        {profileSaved && showReviewsDropdown && courierStats[riderName] && (
          <div className="mt-4 pt-4 border-t border-pink-100 space-y-3 font-sans animate-fade-in text-slate-800">
            <h4 className="text-xs font-mono text-pink-700 font-bold uppercase tracking-wider flex items-center gap-1">
              <Star size={11} className="text-pink-500 fill-pink-500" />
              <span>Customer Star Reviews received for {riderName}</span>
            </h4>
            
            {/* Star Chart Breakdown */}
            <div className="grid grid-cols-5 gap-2 bg-pink-50/50 p-2.5 rounded-xl border border-pink-150 text-[10px] text-slate-500 font-mono text-center">
              {[5, 4, 3, 2, 1].map(stars => (
                <div key={stars} className="bg-white p-1 rounded-md border border-pink-100 flex flex-col justify-center shadow-xs">
                  <span className="text-slate-500 font-semibold">{stars} ★</span>
                  <span className="text-pink-600 font-bold text-xs mt-0.5">{courierStats[riderName].starBreakdown?.[stars] || 0}</span>
                </div>
              ))}
            </div>

            <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
              {courierStats[riderName].reviews.length === 0 ? (
                <div className="text-center p-4 text-slate-400 text-xs italic">
                  No written reviews received yet. Deliver packages to claim ratings from clients!
                </div>
              ) : (
                courierStats[riderName].reviews.map((rev: any, idx: number) => (
                  <div key={idx} className="bg-pink-50/20 border border-pink-100 p-3 rounded-xl space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-1">
                        <span className="font-bold text-slate-800">{rev.customerName}</span>
                        <div className="flex items-center gap-0.5 ml-1">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              size={10}
                              className={`${
                                star <= rev.rating ? 'text-pink-500 fill-pink-500' : 'text-pink-100'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                      <span className="text-[9px] text-slate-400 font-mono">
                        {new Date(rev.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                      </span>
                    </div>
                    {rev.reviewText ? (
                      <p className="text-xs text-slate-700 italic font-medium">"{rev.reviewText}"</p>
                    ) : (
                      <p className="text-[10px] text-slate-400 italic">No message left.</p>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {activeJob ? (
        /* ================= ACTIVE Transporter WORKSPACE ================= */
        <div id="rider-active-workspace" className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Workspace Action Hub: Route, items checklist */}
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white border border-pink-150 rounded-3xl p-6 shadow-sm space-y-6">
              
              <div className="flex items-center justify-between border-b border-pink-100 pb-4">
                <div>
                  <span className="text-[10px] font-mono font-bold text-pink-700 bg-pink-100 border border-pink-250 px-2.5 py-0.5 rounded-full uppercase">
                    ACTIVE JOB: {activeJob.id}
                  </span>
                  <h2 className="text-lg font-bold text-slate-900 mt-1.5">Delivery Route Steps</h2>
                </div>
                <button
                  id="release-job-btn"
                  onClick={() => onSelectRiderJob(null)}
                  className="bg-pink-50 hover:bg-pink-100 text-pink-700 border border-pink-200 hover:border-pink-300 text-xs px-3.5 py-1.5 rounded-xl transition cursor-pointer font-bold"
                >
                  All Jobs Portal
                </button>
              </div>

              {/* Customer summary */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-pink-50/55 p-4 rounded-2xl border border-pink-100 font-sans text-xs">
                <div className="space-y-1">
                  <div className="text-[10px] font-mono text-slate-500 uppercase font-bold">Customer Dropoff</div>
                  <div className="font-bold text-slate-800">{activeJob.customerName}</div>
                  <div className="text-slate-650 leading-normal flex items-start gap-1 font-medium">
                    <MapPin size={12} className="text-pink-500 shrink-0 mt-0.5" />
                    <span>{activeJob.deliveryAddress}</span>
                  </div>
                </div>

                <div className="space-y-1 border-t md:border-t-0 md:border-l border-pink-150 pt-3 md:pt-0 md:pl-4">
                  <div className="text-[10px] font-mono text-slate-500 uppercase font-bold">Store Location</div>
                  <div className="font-bold text-slate-800">{activeJob.shopName}</div>
                  <div className="text-slate-650 leading-normal flex items-start gap-1 font-medium">
                    <Store size={12} className="text-pink-500 shrink-0 mt-0.5" />
                    <span>{activeJob.shopAddress}</span>
                  </div>
                </div>

                <div className="space-y-1 border-t md:border-t-0 md:border-l border-pink-150 pt-3 md:pt-0 md:pl-4">
                  <div className="text-[10px] font-mono text-pink-700 uppercase font-bold">Guaranteed Payout</div>
                  {activeJob.pricing ? (
                    <div className="font-mono text-[10px] text-slate-750">
                      <div className="text-base font-bold text-pink-600">${activeJob.pricing.total.toFixed(2)}</div>
                      <div className="text-[9px] text-slate-500 mt-0.5 leading-tight font-medium">
                        Base: ${activeJob.pricing.base.toFixed(2)} | Dist: ${activeJob.pricing.distanceFee.toFixed(2)} ({activeJob.pricing.distanceKm} km)
                        {activeJob.pricing.weightFee > 0 && ` | Size: +$${activeJob.pricing.weightFee.toFixed(2)}`}
                        {activeJob.pricing.surgeFee > 0 && ` | Surge: +$${activeJob.pricing.surgeFee.toFixed(2)}`}
                      </div>
                    </div>
                  ) : (
                    <div className="text-sm font-bold text-slate-900">$10.00</div>
                  )}
                </div>
              </div>

              {/* Active phase transition state controls */}
              <div id="rider-phase-controls" className="bg-pink-55/15 border border-pink-100 p-5 rounded-2xl space-y-3.5">
                <span className="text-[10px] font-mono font-bold text-pink-600 tracking-wider uppercase block">Step-By-Step Controls</span>
                
                {activeJob.status === 'to_shop' && (
                  <div className="space-y-3">
                    <p className="text-xs text-slate-700 leading-relaxed font-sans font-medium">
                      You are currently en route to **{activeJob.shopName}**. Use the tracking dashboard grid to see your progress towards the target point.
                    </p>
                    <button
                      id="step-arrive-shop-btn"
                      onClick={() => handleUpdateStatus('picked_up')}
                      className="w-full bg-pink-500 hover:bg-pink-650 text-white font-bold py-3 rounded-xl text-xs sm:text-sm shadow-md flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                    >
                      <Store size={16} />
                      <span>Arrived at Shop & Begin Shopping Checklist</span>
                    </button>
                  </div>
                )}

                {activeJob.status === 'picked_up' && (
                  <div className="space-y-3">
                    <p className="text-xs text-slate-700 leading-relaxed font-sans font-medium">
                      You have arrived. Tick off items on the shopping checklist below as you load them in your cart!
                    </p>
                    <button
                      id="step-checkout-btn"
                      onClick={() => handleUpdateStatus('delivering')}
                      className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-3 rounded-xl text-xs sm:text-sm shadow-md flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                    >
                      <CheckCircle size={16} />
                      <span>Shopping Finished — Pack & Start Driving Dropoff</span>
                    </button>
                  </div>
                )}

                {activeJob.status === 'delivering' && (
                  <div className="space-y-3">
                    <p className="text-xs text-slate-700 leading-relaxed font-sans font-medium">
                      You are currently driving drops toward the customer address at **{activeJob.deliveryAddress}**.
                    </p>
                    <button
                      id="step-delivered-btn"
                      onClick={() => handleUpdateStatus('delivered')}
                      className="w-full bg-pink-500 hover:bg-pink-600 text-white font-bold py-3 rounded-xl text-xs sm:text-sm shadow-md flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                    >
                      <CheckSquare size={16} />
                      <span>Delivered dropoff to customer door</span>
                    </button>
                  </div>
                )}

                {activeJob.status === 'delivered' && (
                  <div className="text-center py-2">
                    <div className="inline-flex h-9 w-9 bg-emerald-100 text-emerald-600 rounded-full items-center justify-center mb-2">
                      <CheckCircle size={18} />
                    </div>
                    <p className="text-xs font-bold text-emerald-600 font-mono">DROP COMPLETED SUCCESSFULLY!</p>
                    <p className="text-[11px] text-slate-500 mt-1 font-sans font-medium">Excellent job! You are clear to take other pending requests.</p>
                  </div>
                )}
              </div>

              {/* ROUTE TRACKING MAP */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-pink-700 font-bold uppercase tracking-widest flex items-center gap-1">
                    <Navigation size={12} className="text-pink-500 animate-pulse" /> Live Navigation GPS Map
                  </span>

                  <div className="flex rounded-md p-0.5 bg-pink-50 border border-pink-100">
                    <button
                      onClick={() => setMapType('simulated')}
                      className={`px-2 py-0.5 rounded text-[10px] cursor-pointer ${mapType === 'simulated' ? 'bg-pink-500 text-white font-bold' : 'text-pink-700'}`}
                    >
                      Grid
                    </button>
                    <button
                      onClick={() => setMapType('google')}
                      className={`px-2 py-0.5 rounded text-[10px] cursor-pointer ${mapType === 'google' ? 'bg-pink-500 text-white font-bold' : 'text-pink-700'}`}
                    >
                      Google
                    </button>
                  </div>
                </div>

                {mapType === 'simulated' ? (
                  <MapSimulator
                    riderCoords={activeJob.riderLocation}
                    shopCoords={activeJob.shopCoords}
                    deliveryCoords={activeJob.deliveryCoords}
                    status={activeJob.status}
                  />
                ) : (
                  <GoogleMapComponent
                    riderCoords={activeJob.riderLocation}
                    shopCoords={activeJob.shopCoords}
                    deliveryCoords={activeJob.deliveryCoords}
                  />
                )}
              </div>

              {/* RIDER-SIDE INTERACTIVE SHOPPING CHECKLIST */}
              <div id="rider-item-checklist" className="bg-white p-4 rounded-2xl border border-pink-150 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-pink-900 font-mono flex items-center gap-1.5">
                    <ClipboardList size={14} className="text-pink-500" /> Items Shopping Checklist
                  </h3>
                  <span className="text-[10px] text-slate-500 font-mono">
                    {activeJob.items.filter(i => i.checked).length} / {activeJob.items.length} Checked
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-[220px] overflow-y-auto pr-1">
                  {activeJob.items.map((item) => (
                    <div 
                      key={item.id}
                      onClick={() => activeJob.status === 'picked_up' && handleToggleItem(item.id, item.checked)}
                      className={`flex items-center justify-between p-3 rounded-xl border transition-all duration-300 font-mono text-xs ${
                        activeJob.status !== 'picked_up'
                          ? 'opacity-70 bg-slate-50 border-slate-200 text-slate-450 cursor-not-allowed'
                          : 'cursor-pointer hover:border-pink-300 bg-white border-pink-100'
                      } ${
                        item.checked 
                          ? 'bg-emerald-50/70 border-emerald-200/65 text-emerald-700' 
                          : 'text-slate-800'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className={`h-4 w-4 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                          item.checked 
                            ? 'bg-emerald-500 border-emerald-400 text-white' 
                            : 'border-slate-300 bg-white'
                        }`}>
                          {item.checked && (
                            <svg className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                            </svg>
                          )}
                        </div>
                        <span className={`truncate capitalize ${item.checked ? 'line-through opacity-60 font-medium' : 'font-bold'}`}>
                          {item.name}
                        </span>
                      </div>
                      <span className="text-[10px] bg-slate-100 border border-slate-200 text-slate-600 px-2 py-0.5 rounded shrink-0 font-bold">
                        Qty {item.quantity}
                      </span>
                    </div>
                  ))}
                </div>
                {activeJob.status !== 'picked_up' && (
                  <p className="text-[9px] text-slate-400 font-mono leading-normal text-center">
                    Note: checklist checkbox interaction is only active during the "picked_up" (At Shop Shopping) phase.
                  </p>
                )}
              </div>

              {/* Customers Notes */}
              {activeJob.notes && (
                <div className="bg-pink-50/25 border border-pink-100 p-4 rounded-2xl text-xs font-sans">
                  <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wide block font-bold">Customer Chores requests:</span>
                  <p className="text-slate-700 italic mt-1 leading-relaxed font-medium">"{activeJob.notes}"</p>
                </div>
              )}

            </div>
          </div>

          {/* Messenger sidebar */}
          <div className="lg:col-span-5 space-y-4">
            <ChatInterface
              chat={activeJob.chat}
              onSendMessage={handleSendMessage}
              currentUserRole="rider"
              otherPartyName={activeJob.customerName}
            />
            {activeJob.customerPhone && (
              <div className="bg-pink-50 border border-pink-100 p-3.5 rounded-xl flex items-center justify-between text-xs font-mono">
                <div className="flex items-center gap-2">
                  <Phone size={14} className="text-pink-500" />
                  <span className="text-slate-500">Customer Phone:</span>
                  <span className="text-slate-900 font-semibold">{activeJob.customerPhone}</span>
                </div>
                <span className="text-[9px] text-pink-700 bg-pink-100 border border-pink-200 px-2 py-0.5 rounded-full uppercase font-bold">Encrypted Hotline</span>
              </div>
            )}
          </div>

        </div>
      ) : (
        /* ================= AVAILABLE OFFERS DASHBOARD GRID ================= */
        <div id="rider-job-offers-panel" className="bg-white border border-pink-150 rounded-3xl p-6 shadow-sm space-y-5">
          <div className="border-b border-pink-100 pb-3">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <ClipboardList className="text-pink-500" size={18} />
              <span>Available Delivery Opportunities ({pendingOrders.length})</span>
            </h2>
            <p className="text-xs text-slate-500 mt-1 leading-normal">
              Browse delivery drops uploaded by registered local customers. Pick your job, visit the store, fulfill checklist, and deliver to receive drop credits!
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pendingOrders.length === 0 ? (
              <div className="md:col-span-2 text-center py-12 border border-pink-100 rounded-2xl bg-pink-50/15 text-slate-500 font-mono text-xs">
                <div>No pending offers found on servers. Try to:</div>
                <div className="mt-3 text-pink-600 font-bold">1. Switch tabs to "Customer View"</div>
                <div className="mt-1 text-pink-600 font-bold">2. Draft and post a custom request.</div>
                <div className="mt-1 text-pink-600 font-bold">3. Switch back here to accept it as a rider!</div>
              </div>
            ) : (
              pendingOrders.map((ord) => (
                <div key={ord.id} className="bg-pink-50/20 rounded-2xl border border-pink-100 p-4 flex flex-col justify-between hover:border-pink-300 transition">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="text-slate-500">JOB OFFER: {ord.id}</span>
                      <span className="bg-pink-100 border border-pink-200 text-pink-700 px-2.5 py-0.5 rounded-full font-bold uppercase text-[9px]">
                        Available
                      </span>
                    </div>

                    <div>
                      <h3 className="text-xs text-slate-500 font-mono uppercase tracking-wider">Pickup From</h3>
                      <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5 mt-0.5">
                        <Store size={12} className="text-pink-500 shrink-0" />
                        <span>{ord.shopName}</span>
                      </div>
                      <p className="text-[10px] text-slate-500 truncate mt-0.5">{ord.shopAddress}</p>
                    </div>

                    <div>
                      <h3 className="text-xs text-slate-500 font-mono uppercase tracking-wider">Dropoff To</h3>
                      <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5 mt-0.5">
                        <MapPin size={12} className="text-pink-500 shrink-0" />
                        <span>{ord.customerName}</span>
                      </div>
                      <p className="text-[10px] text-slate-500 truncate mt-0.5">{ord.deliveryAddress}</p>
                    </div>

                    <div className="border-t border-pink-100 pt-2.5 space-y-2">
                      <div className="flex items-center justify-between font-mono text-[10px]">
                        <span className="text-slate-500">🎒 {ord.items.length} shopping items</span>
                        <span className="text-slate-500 font-semibold bg-white border border-pink-100 px-1.5 py-0.5 rounded capitalize">
                          Size: {ord.packageWeight || 'Light'}
                        </span>
                      </div>
                      
                      {ord.pricing && (
                        <div className="bg-white border border-pink-100 p-2.5 rounded-xl space-y-1 text-[9px] font-mono text-slate-600">
                          <div className="flex justify-between">
                            <span>Base Work Fare:</span>
                            <span className="text-slate-800 font-medium">${ord.pricing.base.toFixed(2)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Travel Mileage:</span>
                            <span className="text-slate-800 font-bold">{(ord.pricing.distanceKm || 0).toFixed(1)} km (${(ord.pricing.distanceFee || 0).toFixed(2)})</span>
                          </div>
                          {ord.pricing.weightFee > 0 && (
                            <div className="flex justify-between">
                              <span>Parcel Supplement:</span>
                              <span className="text-slate-800 font-medium">${ord.pricing.weightFee.toFixed(2)}</span>
                            </div>
                          )}
                          {ord.pricing.surgeFee > 0 && (
                            <div className="flex justify-between text-pink-600 font-semibold">
                              <span>Demand Premium ({ord.pricing.surgeMultiplier}x):</span>
                              <span>+${ord.pricing.surgeFee.toFixed(2)}</span>
                            </div>
                          )}
                          <div className="border-t border-pink-100 pt-1 flex justify-between font-bold text-xs text-pink-600">
                            <span className="text-slate-700">Guaranteed Income:</span>
                            <span>${(ord.pricing.total || 0).toFixed(2)}</span>
                          </div>
                        </div>
                      )}
                    </div>

                    {ord.notes && (
                      <p className="text-[10px] text-slate-600 italic bg-white border border-pink-100 p-2 rounded-lg line-clamp-2">
                        "{ord.notes}"
                      </p>
                    )}
                  </div>

                  <div className="flex gap-2 text-xs mt-5">
                    <button
                      type="button"
                      onClick={() => handleDeclineOrder(ord.id)}
                      className="flex-1 bg-white hover:bg-pink-50/20 border border-pink-200 text-pink-600 hover:text-pink-700 font-bold py-2.5 rounded-xl transition flex items-center justify-center cursor-pointer"
                    >
                      Decline
                    </button>
                    <button
                      id={`accept-job-${ord.id}-btn`}
                      onClick={() => handleClaimOrder(ord.id)}
                      className="flex-[2] bg-pink-500 hover:bg-pink-600 text-white font-bold py-2.5 rounded-xl transition flex items-center justify-center gap-1 cursor-pointer shadow-sm"
                    >
                      <span>Accept Offer</span>
                      <ArrowRight size={12} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

    </div>
  );
}
