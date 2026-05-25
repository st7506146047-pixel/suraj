/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Order, OrderStatus } from '../types.js';
import { 
  TrendingUp, BarChart3, Users, FileText, Settings, ShieldAlert,
  ChevronDown, ChevronUp, DollarSign, RotateCcw, AlertCircle, ShoppingCart,
  MapPin, Star, Sparkles, CheckCircle2, Clock, Trash2, HelpCircle,
  Lock, Unlock, Key, Eye, EyeOff, ShieldCheck
} from 'lucide-react';

interface OwnerDashboardProps {
  orders: Order[];
  onFetchOrders: () => void;
  courierStats?: Record<string, any>;
}

export default function OwnerDashboard({
  orders,
  onFetchOrders,
  courierStats = {}
}: OwnerDashboardProps) {
  // Filters & Search
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);

  // Security Credentials Layer
  const [ownerPasscode, setOwnerPasscode] = useState(() => {
    return localStorage.getItem('owner_passcode') || 'BoisarOwner2026';
  });
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return localStorage.getItem('is_owner_authenticated') === 'true';
  });
  const [passcodeInput, setPasscodeInput] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [passcodeError, setPasscodeError] = useState('');
  
  // Custom Passcode updating states
  const [isChangingPasscode, setIsChangingPasscode] = useState(false);
  const [newPasscode, setNewPasscode] = useState('');
  const [confirmNewPasscode, setConfirmNewPasscode] = useState('');
  const [showPasscodeTips, setShowPasscodeTips] = useState(false);
  
  // Custom Platform State overrides
  const [platformCommissionRate, setPlatformCommissionRate] = useState(20); // default 20% platform cut
  const [systemSurgeMultiplier, setSystemSurgeMultiplier] = useState(1.0); // manual admin surge modifier
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (passcodeInput === ownerPasscode) {
      setIsAuthenticated(true);
      localStorage.setItem('is_owner_authenticated', 'true');
      setPasscodeError('');
      setPasscodeInput('');
      showToast("🔐 Owner session unlocked successfully!");
    } else {
      setPasscodeError("Incorrect passcode sequence. Access denied.");
    }
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    localStorage.removeItem('is_owner_authenticated');
    showToast("🔒 Owner Suite locked securely.");
  };

  const handleUpdatePasscode = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPasscode) {
      showToast("Passcode cannot be empty!");
      return;
    }
    if (newPasscode.length < 4) {
      showToast("Passcode must be at least 4 characters.");
      return;
    }
    if (newPasscode !== confirmNewPasscode) {
      showToast("Passcodes do not match.");
      return;
    }
    setOwnerPasscode(newPasscode);
    localStorage.setItem('owner_passcode', newPasscode);
    setIsChangingPasscode(false);
    setNewPasscode('');
    setConfirmNewPasscode('');
    showToast("🔑 Owner Passcode updated successfully!");
  };

  // Calculations
  const nonCancelledOrders = orders; // currently all orders in mem are valid
  const completedOrders = orders.filter(o => o.status === 'delivered');
  const activeOrders = orders.filter(o => o.status !== 'delivered' && o.status !== 'pending');
  const pendingOrders = orders.filter(o => o.status === 'pending');

  // Billings
  const totalBillings = completedOrders.reduce((sum, o) => sum + (o.pricing?.total || 10.0), 0);
  const platformEarnings = (totalBillings * platformCommissionRate) / 100;
  const captainEarnings = totalBillings - platformEarnings;

  const estimatedActiveValue = activeOrders.reduce((sum, o) => sum + (o.pricing?.total || 10.0), 0);

  // Category counts for visual custom chart
  const categories: Record<string, { count: number; color: string; bg: string }> = {
    grocery: { count: 0, color: 'text-pink-600', bg: 'bg-pink-500' },
    medicine: { count: 0, color: 'text-emerald-600', bg: 'bg-emerald-500' },
    household: { count: 0, color: 'text-blue-600', bg: 'bg-blue-500' },
    other: { count: 0, color: 'text-amber-600', bg: 'bg-amber-500' }
  };

  let totalItemsCount = 0;
  orders.forEach(o => {
    o.items.forEach(itm => {
      const cat = itm.category || 'other';
      if (categories[cat]) {
        categories[cat].count += itm.quantity;
        totalItemsCount += itm.quantity;
      } else {
        categories['other'].count += itm.quantity;
        totalItemsCount += itm.quantity;
      }
    });
  });

  // Filtered orders list
  const filteredOrders = orders.filter(o => {
    const matchesSearch = 
      o.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      o.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      o.shopName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (o.riderName && o.riderName.toLowerCase().includes(searchTerm.toLowerCase()));
    
    if (statusFilter === 'all') return matchesSearch;
    return o.status === statusFilter && matchesSearch;
  });

  // Admin mutation request to cancel/release order, or complete order
  const handleAdminStatusOverride = async (orderId: string, targetStatus: OrderStatus) => {
    try {
      const response = await fetch(`/api/orders/${orderId}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: targetStatus })
      });
      if (response.ok) {
        onFetchOrders();
        showToast(`Override successful: Order ${orderId} switched to "${targetStatus}"`);
      } else {
        showToast("Overwriting order status failed.");
      }
    } catch (err) {
      console.error(err);
      showToast("Cannot connect to server API.");
    }
  };

  // Toggle helper function
  const toggleRow = (id: string) => {
    setExpandedOrderId(expandedOrderId === id ? null : id);
  };

  if (!isAuthenticated) {
    return (
      <div id="owner-auth-container" className="max-w-md mx-auto my-12 animate-fade-in space-y-6">
        {/* Toast Notification */}
        {toastMessage && (
          <div className="fixed bottom-5 right-5 z-55 bg-slate-905 text-white border border-pink-500/20 px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2 font-sans text-xs">
            <Sparkles size={14} className="text-pink-500 animate-spin" />
            <span>{toastMessage}</span>
          </div>
        )}

        <div className="bg-white border border-pink-150 rounded-3xl p-8 shadow-md space-y-6">
          <div className="text-center space-y-3">
            <div className="inline-flex h-14 w-14 rounded-2xl bg-pink-100 text-pink-600 items-center justify-center shadow-inner relative">
              <Lock size={28} className="animate-pulse" />
              <div className="absolute -top-1 -right-1 h-3.5 w-3.5 rounded-full bg-pink-500 border-2 border-white animate-ping" />
            </div>
            
            <h2 className="text-xl font-black text-pink-950 tracking-tight">Owner Dashboard Locked</h2>
            <p className="text-xs text-slate-500 leading-normal max-w-sm mx-auto">
              Please enter the secure platform owner access passcode. Customers and pilots do not have permission to view or modify this suite.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest block">
                Enter Security Key Sequence
              </label>
              <div className="relative">
                <input
                  type={showPasscode ? "text" : "password"}
                  value={passcodeInput}
                  onChange={(e) => {
                    setPasscodeInput(e.target.value);
                    if (passcodeError) setPasscodeError('');
                  }}
                  placeholder="••••••••••••"
                  className="w-full bg-slate-50/50 border border-slate-200 text-slate-900 rounded-xl py-3 px-4 text-sm font-mono text-center tracking-widest focus:outline-none focus:ring-1 focus:ring-pink-500/50 focus:bg-white transition"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => setShowPasscode(!showPasscode)}
                  className="absolute right-3 top-3 bg-transparent text-slate-400 hover:text-slate-600 transition cursor-pointer"
                >
                  {showPasscode ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {passcodeError && (
                <p className="text-[11px] font-medium text-rose-500 font-sans mt-1 text-center font-bold">
                  ⚠️ {passcodeError}
                </p>
              )}
            </div>

            <button
              type="submit"
              className="w-full bg-pink-500 hover:bg-pink-600 active:bg-pink-700 text-white font-bold py-3.5 px-4 rounded-xl text-xs transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer uppercase tracking-wider"
            >
              <Unlock size={13} />
              <span>Verify and Unlock Suite</span>
            </button>
          </form>

          {/* Hint Dropdown */}
          <div className="border-t border-pink-50 pt-4 text-center">
            <button
              type="button"
              onClick={() => setShowPasscodeTips(!showPasscodeTips)}
              className="text-[10px] font-mono text-pink-600 hover:text-pink-700 font-bold underline cursor-pointer"
            >
              {showPasscodeTips ? "Hide Access Credentials Hint" : "Reveal Access Credentials Hint"}
            </button>
            
            {showPasscodeTips && (
              <div className="mt-2.5 bg-pink-50/40 border border-pink-100 p-3 rounded-xl text-[10px] leading-normal text-pink-950 font-mono text-left space-y-1">
                <p className="font-extrabold flex items-center gap-1 text-pink-850">
                  <Key size={10} /> Default Credentials:
                </p>
                <p>Passcode: <code className="bg-white px-1.5 py-0.5 rounded border border-pink-150 font-bold block text-center select-all my-1 text-xs text-pink-700">{ownerPasscode}</code></p>
                <p className="text-slate-500 text-[9px] leading-snug">
                  *This security code can be updated anytime inside settings once you unlock the dashboard.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div id="owner-dashboard-container" className="space-y-6">
      
      {/* Toast notifier */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-55 bg-slate-900 text-white border border-pink-500/20 px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2 animate-bounce font-sans text-xs">
          <Sparkles size={14} className="text-pink-500 animate-spin" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* HEADER BANNER FOR OWNER */}
      <div className="bg-gradient-to-r from-pink-500 to-pink-600 text-white rounded-3xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 text-xs font-semibold backdrop-blur-md">
            <TrendingUp size={12} />
            <span>Platform Owner Suite</span>
          </div>
          <h2 className="text-2xl font-black tracking-tight">System Operational Overview</h2>
          <p className="text-pink-50 text-xs leading-normal max-w-xl font-medium">
            Real-time visual monitoring audit. Adjust platform tax fees, inspect itemized customer groceries demand charts, verify active driver commissions logs and directly override server status loops.
          </p>
        </div>

        {/* Global Admin Configuration Settings */}
        <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/15 space-y-3 min-w-[260px]">
          <h3 className="text-xs font-mono font-bold uppercase tracking-wider flex items-center gap-1.5">
            <Settings size={12} />
            <span>Platform Parameters</span>
          </h3>
          <div className="space-y-2.5 text-xs">
            {/* Commission Rate Sliders */}
            <div>
              <div className="flex justify-between text-[10px] mb-1 font-semibold text-pink-50">
                <span>Platform Commission Rate:</span>
                <span className="font-mono font-bold text-white bg-pink-700/60 px-1.5 py-0.2 rounded">{platformCommissionRate}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="40"
                value={platformCommissionRate}
                onChange={(e) => setPlatformCommissionRate(Number(e.target.value))}
                className="w-full accent-white cursor-pointer h-1 rounded"
              />
            </div>
            {/* Simulation manual surge triggers */}
            <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-2 text-[10px]">
              <span className="text-pink-50 font-semibold">Simulated Surge Premium:</span>
              <div className="flex items-center gap-1">
                {[1.0, 1.2, 1.5, 2.0].map(mult => (
                  <button
                    key={mult}
                    onClick={() => {
                      setSystemSurgeMultiplier(mult);
                      showToast(`Simulated system demand factor set to ${mult}x`);
                    }}
                    className={`px-1.5 py-0.5 rounded text-[10px] font-mono cursor-pointer transition font-bold ${
                      systemSurgeMultiplier === mult 
                        ? 'bg-white text-pink-600 font-extrabold shadow' 
                        : 'bg-white/10 text-white hover:bg-white/20'
                    }`}
                  >
                    {mult}x
                  </button>
                ))}
              </div>
            </div>

            {/* Security Configurations & Dynamic Lock Session */}
            <div className="border-t border-white/15 pt-2.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-pink-50 font-bold text-[9px] uppercase font-mono tracking-wider">Dashboard Security</span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="bg-rose-500 hover:bg-rose-600 text-white font-black px-2 py-1 rounded-lg text-[9px] flex items-center gap-1 cursor-pointer transition hover:scale-[1.03] active:scale-[0.98] shadow-sm font-mono uppercase"
                  title="Securely lock this session immediately"
                >
                  <Lock size={10} />
                  <span>Lock Session</span>
                </button>
              </div>

              {!isChangingPasscode ? (
                <button
                  type="button"
                  onClick={() => setIsChangingPasscode(true)}
                  className="w-full bg-white/10 hover:bg-white/15 text-white font-bold py-1 px-2.5 rounded-xl text-[10px] flex items-center justify-center gap-1.5 cursor-pointer transition border border-white/15 hover:border-white/30"
                >
                  <Key size={11} />
                  <span>Change Dashboard Passcode</span>
                </button>
              ) : (
                <form onSubmit={handleUpdatePasscode} className="bg-pink-950/40 p-2.5 rounded-xl border border-white/10 space-y-2">
                  <div className="space-y-1">
                    <input
                      type="password"
                      placeholder="New Secure Passcode"
                      value={newPasscode}
                      onChange={(e) => setNewPasscode(e.target.value)}
                      className="w-full bg-white text-slate-800 placeholder-slate-400 rounded-lg px-2 py-1 text-[11px] focus:outline-none focus:ring-1 focus:ring-pink-500/50"
                    />
                    <input
                      type="password"
                      placeholder="Confirm New Passcode"
                      value={confirmNewPasscode}
                      onChange={(e) => setConfirmNewPasscode(e.target.value)}
                      className="w-full bg-white text-slate-800 placeholder-slate-400 rounded-lg px-2 py-1 text-[11px] focus:outline-none focus:ring-1 focus:ring-pink-500/50"
                    />
                  </div>
                  <div className="flex gap-1.5 justify-end text-[10px]">
                    <button
                      type="button"
                      onClick={() => {
                        setIsChangingPasscode(false);
                        setNewPasscode('');
                        setConfirmNewPasscode('');
                      }}
                      className="bg-transparent hover:bg-white/10 text-white font-bold px-2 py-0.5 rounded cursor-pointer transition"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="bg-emerald-500 hover:bg-emerald-600 text-white font-bold px-2 py-0.5 rounded cursor-pointer flex items-center gap-0.5 transition hover:scale-[1.02]"
                    >
                      <ShieldCheck size={10} />
                      Save
                    </button>
                  </div>
                </form>
              )}
            </div>

          </div>
        </div>
      </div>

      {/* METRICS BENTO GRID */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1: Total Gross Billings */}
        <div className="bg-white border border-pink-100 rounded-3xl p-5 shadow-xs flex items-center gap-4">
          <div className="h-12 w-12 rounded-2xl bg-pink-100 text-pink-600 flex items-center justify-center shrink-0">
            <DollarSign size={24} />
          </div>
          <div className="min-w-0">
            <div className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest leading-none">Gross Billings</div>
            <div className="text-xl font-bold font-mono text-slate-800 mt-1.5">${totalBillings.toFixed(2)}</div>
            <p className="text-[9px] text-slate-500 mt-0.5 mt-1 font-semibold">From completed {completedOrders.length} drops</p>
          </div>
        </div>

        {/* Metric 2: Owner Income */}
        <div className="bg-white border border-pink-100 rounded-3xl p-5 shadow-xs flex items-center gap-4">
          <div className="h-12 w-12 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
            <TrendingUp size={24} />
          </div>
          <div className="min-w-0">
            <div className="text-[10px] font-mono font-bold text-emerald-600 uppercase tracking-widest leading-none">Platform Cut ({platformCommissionRate}%)</div>
            <div className="text-xl font-bold font-mono text-emerald-700 mt-1.5">${platformEarnings.toFixed(2)}</div>
            <p className="text-[9px] text-slate-500 mt-0.5 mt-1 font-semibold">Net Owner Platform Earnings</p>
          </div>
        </div>

        {/* Metric 3: Captain Commissions */}
        <div className="bg-white border border-pink-100 rounded-3xl p-5 shadow-xs flex items-center gap-4">
          <div className="h-12 w-12 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
            <Users size={24} />
          </div>
          <div className="min-w-0">
            <div className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest leading-none">Captains Yield ({100 - platformCommissionRate}%)</div>
            <div className="text-xl font-bold font-mono text-amber-700 mt-1.5">${captainEarnings.toFixed(2)}</div>
            <p className="text-[9px] text-slate-500 mt-0.5 mt-1 font-semibold">Earned by our courier fleet</p>
          </div>
        </div>

        {/* Metric 4: Direct Pipeline Values */}
        <div className="bg-white border border-pink-100 rounded-3xl p-5 shadow-xs flex items-center gap-4">
          <div className="h-12 w-12 rounded-2xl bg-blue-100 text-blue-600 flex items-center justify-center shrink-0">
            <Clock size={24} />
          </div>
          <div className="min-w-0">
            <div className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest leading-none">Active Pipeline</div>
            <div className="text-xl font-bold font-mono text-blue-700 mt-1.5">${estimatedActiveValue.toFixed(2)}</div>
            <p className="text-[9px] text-slate-500 mt-0.5 mt-1 font-semibold">{activeOrders.length} active + {pendingOrders.length} pending</p>
          </div>
        </div>
      </div>

      {/* MID-SECTION GRAPHS BREAKDOWN */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left column: SVG analytical bar distribution chart */}
        <div className="lg:col-span-4 bg-white border border-pink-150 rounded-3xl p-5 shadow-sm space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <BarChart3 size={16} className="text-pink-500" />
              <span>Category Errand Demand</span>
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5 leading-normal">
              Breakdown of individual item items ordered across our delivery catalog:
            </p>
          </div>

          <div className="space-y-4">
            {Object.keys(categories).map(catKey => {
              const data = categories[catKey];
              const percentage = totalItemsCount > 0 ? (data.count / totalItemsCount) * 100 : 0;
              return (
                <div key={catKey} className="space-y-1 text-xs">
                  <div className="flex justify-between items-center font-mono">
                    <span className="capitalize font-semibold text-slate-700 flex items-center gap-1">
                      <span className={`h-2.5 w-2.5 rounded-full ${data.bg}`} />
                      {catKey}
                    </span>
                    <span className="text-slate-500 text-[10px]">
                      {data.count} items ({percentage.toFixed(0)}%)
                    </span>
                  </div>
                  {/* Slider bar mockup using percentage */}
                  <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden flex">
                    <div 
                      className={`${data.bg} transition-all duration-1000`} 
                      style={{ width: `${percentage || 5}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="border-t border-pink-50 pt-3 text-center">
            <span className="text-[10px] text-slate-500 font-mono">
              Total Catalog Quantities Monitored: <strong className="text-slate-700 font-bold">{totalItemsCount} pieces</strong>
            </span>
          </div>
        </div>

        {/* Right column: Captain Leaders list */}
        <div className="lg:col-span-8 bg-white border border-pink-150 rounded-3xl p-5 shadow-sm space-y-4 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <Users size={16} className="text-pink-500" />
              <span>Active Transporter Fleets Overview</span>
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5 leading-normal">
              Performance metrics for registered delivery personnel. Ratings reflect direct customer submissions:
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {Object.keys(courierStats).map(capName => {
              const stats = courierStats[capName];
              // Calculate representative earnings for this pilot
              const completionsCount = orders.filter(o => o.riderName === capName && o.status === 'delivered').length;
              const accumulatedGross = orders
                .filter(o => o.riderName === capName && o.status === 'delivered')
                .reduce((sum, o) => sum + (o.pricing?.total || 10), 0);
              const dispatchEarnings = (accumulatedGross * (100 - platformCommissionRate)) / 100;

              return (
                <div key={capName} className="bg-pink-50/20 hover:bg-pink-55/35 border border-pink-100 p-4 rounded-2xl flex flex-col justify-between transition space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-slate-800 text-xs sm:text-sm">{capName}</h4>
                      <p className="text-[10px] text-slate-500 mt-0.5 font-semibold">Courier Team</p>
                    </div>
                    <div className="flex items-center gap-0.5 bg-pink-100 px-2 py-0.5 rounded-md border border-pink-200 text-[10px] text-pink-700 font-mono font-bold">
                      <Star size={10} className="fill-pink-500 text-pink-500 shrink-0" />
                      <span>{stats?.averageRating || "5.0"}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-center text-[10px] font-mono leading-tight">
                    <div className="bg-white border border-pink-100 p-1.5 rounded-xl">
                      <span className="text-slate-400 block uppercase">Completed</span>
                      <span className="text-slate-800 font-extrabold text-xs block mt-1">{completionsCount} drops</span>
                    </div>
                    <div className="bg-white border border-pink-100 p-1.5 rounded-xl">
                      <span className="text-slate-400 block uppercase font-medium">Captain Yield</span>
                      <span className="text-pink-600 font-extrabold text-xs block mt-1">${dispatchEarnings.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="bg-pink-50/30 border border-pink-100/50 p-2.5 rounded-xl text-[10px] font-mono text-slate-500 leading-normal flex items-start gap-1.5">
            <ShieldAlert size={14} className="text-pink-500 shrink-0 mt-0.5" />
            <span>
              <strong>Owner Notice:</strong> Captain earnings calculations adjust automatically based on your Platform commission rate above. Drivers receive payout instantly on completion of checkout & client handoff.
            </span>
          </div>

        </div>

      </div>

      {/* CORE SEARCHABLE ORDERS DATABASE LOG */}
      <div id="master-orders-audit-card" className="bg-white border border-pink-150 rounded-3xl p-5 shadow-sm space-y-4">
        
        {/* Header toolbar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-pink-100 pb-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <FileText size={18} className="text-pink-500" />
              <span>Full Orders Audit Stream ({filteredOrders.length})</span>
            </h3>
            <p className="text-xs text-slate-505 mt-0.5 leading-normal">
              Direct access terminal to observe item checklists, customer contact registries, and force-override server loops.
            </p>
          </div>

          {/* Quick controls filter */}
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              placeholder="Search ID, customer, store, rider..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-white border border-pink-150 text-slate-800 placeholder-slate-400 text-xs rounded-xl px-3 py-2 w-full md:w-56 focus:outline-none focus:ring-1 focus:ring-pink-500 font-medium"
            />
            
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-white border border-pink-150 text-slate-700 text-xs rounded-xl px-3 py-2 focus:outline-none focus:ring-1 focus:ring-pink-500 font-medium cursor-pointer"
            >
              <option value="all">Any Status</option>
              <option value="pending">Pending</option>
              <option value="to_shop">En Route to Shop</option>
              <option value="picked_up">Picked Up (Shopping)</option>
              <option value="delivering">Delivering</option>
              <option value="delivered">Delivered</option>
            </select>
          </div>
        </div>

        {/* Master Data Grid Table */}
        <div className="overflow-x-auto rounded-2xl border border-pink-100/80">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-pink-50/50 text-slate-500 uppercase tracking-wider font-mono text-[10px] border-b border-pink-100">
                <th className="p-3">Order ID</th>
                <th className="p-3">Customer Info</th>
                <th className="p-3">Store Location</th>
                <th className="p-3 text-center">Items Count</th>
                <th className="p-3">Fare (Total)</th>
                <th className="p-3 text-center">Status</th>
                <th className="p-3">Assigned Captain</th>
                <th className="p-3 text-right">Expansion Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-pink-50 font-sans">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-slate-450 italic">
                    No orders matching selected criteria was found in real-time server directories.
                  </td>
                </tr>
              ) : (
                filteredOrders.map((ord) => {
                  const isExpanded = expandedOrderId === ord.id;
                  return (
                    <React.Fragment key={ord.id}>
                      <tr className={`hover:bg-pink-50/30 transition-colors ${isExpanded ? 'bg-pink-50/15' : ''}`}>
                        <td className="p-3 font-mono font-bold text-slate-700">{ord.id}</td>
                        <td className="p-3">
                          <p className="font-semibold text-slate-800">{ord.customerName}</p>
                          <p className="text-[10px] text-slate-500 leading-normal line-clamp-1">{ord.deliveryAddress}</p>
                        </td>
                        <td className="p-3">
                          <p className="font-semibold text-slate-800">{ord.shopName}</p>
                          <p className="text-[10px] text-slate-500 leading-normal line-clamp-1">{ord.shopAddress}</p>
                        </td>
                        <td className="p-3 text-center font-mono font-semibold text-slate-600">
                          {ord.items.length} units
                        </td>
                        <td className="p-3 font-mono font-extrabold text-pink-600 text-xs">
                          ${(ord.pricing?.total || 10.0).toFixed(2)}
                        </td>
                        <td className="p-3 text-center">
                          <span className={`inline-block px-2.5 py-0.5 rounded-full font-bold uppercase text-[9px] ${
                            ord.status === 'delivered' 
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' 
                              : ord.status === 'pending'
                              ? 'bg-cyan-100 text-cyan-800 border border-cyan-200' 
                              : 'bg-pink-100 text-pink-700 border border-pink-200'
                          }`}>
                            {ord.status}
                          </span>
                        </td>
                        <td className="p-3">
                          {ord.riderName ? (
                            <p className="font-semibold text-slate-800 flex items-center gap-1">
                              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                              {ord.riderName}
                            </p>
                          ) : (
                            <p className="text-slate-450 italic font-medium">Auto-dispatching...</p>
                          )}
                        </td>
                        <td className="p-3 text-right">
                          <button
                            onClick={() => toggleRow(ord.id)}
                            className="bg-pink-50 border border-pink-100 text-pink-700 hover:bg-pink-100 px-3 py-1 rounded-xl font-bold cursor-pointer transition text-[10px] inline-flex items-center gap-1.5"
                          >
                            <span>Details</span>
                            {isExpanded ? <ChevronUp size={11} /> : <ChevronDown size={11} />}
                          </button>
                        </td>
                      </tr>

                      {/* Expanded panel details for Override & Tracking */}
                      {isExpanded && (
                        <tr className="bg-pink-50/5">
                          <td colSpan={8} className="p-4 bg-pink-50/10 border-l-2 border-pink-500">
                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 text-xs font-sans">
                              {/* Left details */}
                              <div className="lg:col-span-4 space-y-3">
                                <div>
                                  <h4 className="font-bold text-slate-900 border-b border-pink-100/50 pb-1.5 mb-1.5 uppercase tracking-wider text-[10px] font-mono flex items-center gap-1 text-pink-700">
                                    <ShoppingCart size={11} /> Items Checklist Verification
                                  </h4>
                                  <ul className="space-y-1.5 font-mono text-[11px] text-slate-700 max-h-[140px] overflow-y-auto pr-1">
                                    {ord.items.map((it) => (
                                      <li key={it.id} className="flex justify-between items-center bg-white p-1.5 rounded border border-pink-50/60">
                                        <span className="flex items-center gap-1.5 font-medium truncate shrink-0">
                                          <span className={`block h-2 w-2 rounded-full ${it.checked ? 'bg-emerald-500' : 'bg-slate-350'}`} />
                                          {it.name}
                                        </span>
                                        <span className="text-slate-500 text-[10px] font-bold">Qty {it.quantity}</span>
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              </div>

                              {/* Center details */}
                              <div className="lg:col-span-4 space-y-3">
                                <div>
                                  <h4 className="font-bold text-slate-900 border-b border-pink-100/50 pb-1.5 mb-1.5 uppercase tracking-wider text-[10px] font-mono flex items-center gap-1 text-pink-700">
                                    <ShieldAlert size={11} /> Overriding Status Controls (Forces State)
                                  </h4>
                                  <p className="text-[10px] text-slate-500 leading-normal mb-2.5">
                                    Force order status manually if couriers get stuck. This modifies server timeline states in real-time.
                                  </p>
                                  <div className="flex flex-wrap gap-1.5">
                                    {['pending', 'to_shop', 'picked_up', 'delivering', 'delivered'].map((stVal) => (
                                      <button
                                        key={stVal}
                                        onClick={() => handleAdminStatusOverride(ord.id, stVal as OrderStatus)}
                                        disabled={ord.status === stVal}
                                        className={`px-2.5 py-1.5 rounded-lg border text-[10px] font-mono font-bold tracking-tight capitalize cursor-pointer transition ${
                                          ord.status === stVal
                                            ? 'bg-pink-100 border-pink-300 text-pink-700 font-extrabold cursor-not-allowed'
                                            : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700'
                                        }`}
                                      >
                                        {stVal === 'to_shop' ? 'Heading To Shop' : stVal === 'picked_up' ? 'Picked up (Shopping)' : stVal}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              </div>

                              {/* Right details */}
                              <div className="lg:col-span-4 space-y-2 font-mono text-[10px]">
                                <h4 className="font-bold text-slate-900 border-b border-pink-100/50 pb-1.5 mb-1.5 uppercase tracking-wider text-[10px] font-mono text-pink-700">
                                  System Telemetry
                                </h4>
                                <div className="space-y-1 bg-white p-2.5 rounded-xl border border-pink-50 leading-relaxed text-slate-600">
                                  <p><strong className="text-slate-800 font-bold">Created:</strong> {new Date(ord.createdAt).toLocaleString()}</p>
                                  <p><strong className="text-slate-800 font-bold">Client Phone:</strong> {ord.customerPhone}</p>
                                  <p><strong className="text-slate-800 font-bold">ETA Estimate:</strong> {ord.etaMinutes ? `${ord.etaMinutes} mins` : 'No driver matched'}</p>
                                  <p><strong className="text-slate-800 font-bold">Fare Breakout:</strong> Base: ${ord.pricing?.base?.toFixed(2)} | Dist: ${ord.pricing?.distanceFee?.toFixed(2)} | Surge: ${ord.pricing?.surgeFee?.toFixed(2)}</p>
                                  {ord.notes && (
                                    <p className="mt-1 bg-pink-50/50 p-1 rounded font-sans italic text-slate-700">"{ord.notes}"</p>
                                  )}
                                </div>
                              </div>

                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

      </div>

    </div>
  );
}
