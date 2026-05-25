/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { Order } from './types.js';
import CustomerDashboard from './components/CustomerDashboard.js';
import RiderDashboard from './components/RiderDashboard.js';
import OwnerDashboard from './components/OwnerDashboard.js';
import { 
  Compass, User, Truck, Sparkles, MessageSquareCode, 
  HelpCircle, Info, Layers, RefreshCw, LayoutGrid, BarChart3, ShieldCheck,
  Smartphone, Download, QrCode, ExternalLink, Share2
} from 'lucide-react';

export default function App() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [courierStats, setCourierStats] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  const [showDownloadModal, setShowDownloadModal] = useState(false);
  const [hasShownToast, setHasShownToast] = useState(false);

  // Active tracking state for Customer
  const [activeTrackingId, setActiveTrackingId] = useState<string | null>(null);

  // Active job state for Rider
  const [activeRiderJobId, setActiveRiderJobId] = useState<string | null>(null);

  // App viewpoint mode: Customer (User), Rider (Captain), Owner, or splitscreen Dual mode
  const [viewMode, setViewMode] = useState<'customer' | 'rider' | 'owner' | 'dual'>('dual');

  // Sync state with server API
  const fetchOrders = async () => {
    try {
      const resp = await fetch('/api/orders');
      if (resp.ok) {
        const data = await resp.json();
        setOrders(data);
      }
    } catch (err) {
      console.error("Network poll failure:", err);
    }
  };

  const fetchCourierStats = async () => {
    try {
      const resp = await fetch('/api/couriers/stats');
      if (resp.ok) {
        const data = await resp.json();
        setCourierStats(data);
      }
    } catch (err) {
      console.error("Failed to fetch courier stats:", err);
    }
  };

  const fetchAll = async () => {
    await fetchOrders();
    await fetchCourierStats();
    setLoading(false);
  };

  // Initial fetch and 3s real-time poll
  useEffect(() => {
    fetchAll();
    const interval = setInterval(() => {
      fetchAll();
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div id="application-container" className="min-h-screen bg-pink-50/50 text-slate-900 flex flex-col font-sans transition-all selection:bg-pink-200 selection:text-pink-950">
      
      {/* 1. HEADER BRAND BAR */}
      <header id="application-header" className="border-b border-pink-150 bg-white/95 backdrop-blur-xl sticky top-0 z-50 px-4 md:px-8 py-4 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <div id="brand-avatar" className="h-9 w-9 rounded-xl bg-gradient-to-tr from-pink-400 to-pink-500 text-white flex items-center justify-center font-bold shadow-lg shadow-pink-500/10">
            <HelpCircle size={18} />
          </div>
          <div>
            <h1 className="text-sm font-bold uppercase tracking-wider text-pink-950 font-mono flex items-center gap-1.5">
              <span>Help</span>
              <span className="text-[10px] text-pink-600 bg-pink-100 border border-pink-200 px-2 py-0.5 rounded-full font-bold tracking-normal lowercase">v2.0-pink</span>
            </h1>
            <p className="text-[10px] text-slate-600 font-medium">Real-time Peer-to-Peer Assistant & community Router</p>
          </div>
        </div>

        {/* View Switcher Controls */}
        <div id="view-mode-tabs" className="flex flex-wrap gap-1 rounded-xl p-1 bg-pink-100/30 border border-pink-150">
          <button
            id="tab-customer-btn"
            onClick={() => setViewMode('customer')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
              viewMode === 'customer' 
                ? 'bg-pink-500 text-white shadow font-bold' 
                : 'text-pink-800 hover:text-pink-950 hover:bg-white/60'
            }`}
          >
            <User size={13} />
            <span>Customer View</span>
          </button>
          
          <button
            id="tab-rider-btn"
            onClick={() => setViewMode('rider')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
              viewMode === 'rider' 
                ? 'bg-pink-500 text-white shadow font-bold' 
                : 'text-pink-800 hover:text-pink-950 hover:bg-white/60'
            }`}
          >
            <Compass size={13} />
            <span>Captain (Rider) View</span>
          </button>

          <button
            id="tab-owner-btn"
            onClick={() => setViewMode('owner')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
              viewMode === 'owner' 
                ? 'bg-pink-500 text-white shadow font-bold' 
                : 'text-pink-800 hover:text-pink-950 hover:bg-white/60'
            }`}
          >
            <BarChart3 size={13} />
            <span>Owner Dashboard</span>
          </button>

          <button
            id="tab-dual-btn"
            onClick={() => setViewMode('dual')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
              viewMode === 'dual' 
                ? 'bg-pink-500 text-white shadow font-bold' 
                : 'text-pink-800 hover:text-pink-950 hover:bg-white/60'
            }`}
            title="Splitscreen Customer + Rider (Best for instant testing!)"
          >
            <LayoutGrid size={13} />
            <span>Dual Simulator</span>
          </button>
        </div>
      </header>

      {/* 2. LIVE SEEDED BANNER EXPLAINER */}
      <div id="info-callout" className="bg-pink-100/40 border-b border-pink-200 px-4 md:px-8 py-2.5 flex items-start gap-2.5 text-xs">
        <Info size={14} className="text-pink-500 shrink-0 mt-0.5" />
        <p className="text-pink-950 leading-normal font-mono text-[10px]">
          <strong className="text-pink-600 font-semibold">[DEMONSTRATION PLAYGROUND]</strong> Use the <span className="bg-white text-pink-600 px-1 py-0.5 rounded border border-pink-200">Dual Workspace</span> to see both screens side-by-side. Add an item on the Customer list & watch it dynamically populate on the Rider's checklist! Change status to watch the courier vehicle crawl down the virtual Mountain View map in real-time.
        </p>
      </div>

      {/* 3. DOCK WORKSPACES LAYOUT */}
      <main id="workspace-main" className="flex-1 px-4 md:px-8 py-6">
        {loading ? (
          <div className="flex-1 flex flex-col justify-center items-center py-24 text-center">
            <RefreshCw size={36} className="animate-spin text-pink-500 mb-4" />
            <p className="text-sm text-pink-700 font-mono">Syncing operational data state with node servers...</p>
          </div>
        ) : (
          <div className="h-full">
            {/* Customer Only View */}
            {viewMode === 'customer' && (
              <div className="animate-fade-in">
                <CustomerDashboard
                  orders={orders}
                  onFetchOrders={fetchAll}
                  activeTrackingId={activeTrackingId}
                  onSelectActiveOrder={setActiveTrackingId}
                  courierStats={courierStats}
                />
              </div>
            )}

            {/* Rider Only View */}
            {viewMode === 'rider' && (
              <div className="animate-fade-in">
                <RiderDashboard
                  orders={orders}
                  onFetchOrders={fetchAll}
                  activeRiderJobId={activeRiderJobId}
                  onSelectRiderJob={setActiveRiderJobId}
                  courierStats={courierStats}
                />
              </div>
            )}

            {/* Owner Only View */}
            {viewMode === 'owner' && (
              <div className="animate-fade-in">
                <OwnerDashboard
                  orders={orders}
                  onFetchOrders={fetchAll}
                  courierStats={courierStats}
                />
              </div>
            )}

            {/* Dual Splitscreen View */}
            {viewMode === 'dual' && (
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-8 border-t border-pink-150 pt-2 animate-fade-in">
                
                {/* Customer Column */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b border-pink-200 pb-2">
                    <h2 className="text-sm font-bold uppercase tracking-wider text-pink-900 font-mono flex items-center gap-1.5">
                      <User size={14} className="text-pink-500" />
                      <span>Workspace 1: CUSTOMER SCREEN</span>
                    </h2>
                    <span className="text-[9px] font-mono text-pink-700 bg-white border border-pink-150 px-2 py-0.5 rounded-full">USER MODE</span>
                  </div>
                  <CustomerDashboard
                    orders={orders}
                    onFetchOrders={fetchAll}
                    activeTrackingId={activeTrackingId}
                    onSelectActiveOrder={setActiveTrackingId}
                    courierStats={courierStats}
                  />
                </div>

                {/* Rider Column */}
                <div className="space-y-4 border-t xl:border-t-0 xl:border-l border-pink-150 pt-6 xl:pt-0 xl:pl-8">
                  <div className="flex items-center justify-between border-b border-pink-200 pb-2">
                    <h2 className="text-sm font-bold uppercase tracking-wider text-pink-900 font-mono flex items-center gap-1.5">
                      <Compass size={14} className="text-pink-500" />
                      <span>Workspace 2: DELIVERY CAPTAIN SCREEN</span>
                    </h2>
                    <span className="text-[9px] font-mono text-pink-700 bg-white border border-pink-150 px-2 py-0.5 rounded-full">CAPTAIN MOBILE STATE</span>
                  </div>
                  <RiderDashboard
                    orders={orders}
                    onFetchOrders={fetchAll}
                    activeRiderJobId={activeRiderJobId}
                    onSelectRiderJob={setActiveRiderJobId}
                    courierStats={courierStats}
                  />
                </div>

              </div>
            )}
          </div>
        )}

        {/* 4. MOBILE DOWNLOAD & GITHUB EXPORT PREVIEW CARD */}
        <section id="mobile-app-promo" className="mt-12 bg-gradient-to-br from-pink-600 to-pink-800 text-white rounded-3xl p-6 md:p-8 relative overflow-hidden shadow-xl border border-pink-500 animate-fade-in">
          {/* Ambient glowing background blobs */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-pink-400/20 rounded-full blur-3xl -translate-y-12 translate-x-12 pointer-events-none" />
          <div className="absolute -bottom-24 -left-24 w-80 h-80 bg-pink-500/10 rounded-full blur-2xl pointer-events-none" />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10">
            {/* Promo Info Column */}
            <div className="lg:col-span-7 space-y-5">
              <span className="bg-white/10 border border-white/20 text-white font-mono uppercase tracking-[0.2em] font-extrabold text-[9px] px-3 py-1 rounded-full inline-block backdrop-blur-md">
                📱 Take Boisar Peer Help Mobile
              </span>
              
              <h3 className="text-xl md:text-2xl font-black tracking-tight leading-tight">
                Download the Peer-to-Peer Help App on Android & iOS
              </h3>
              
              <p className="text-xs text-pink-100 font-medium leading-relaxed max-w-xl">
                Get instant push updates, real-time navigator GPS tracking, and publish errand requests directly from your mobile device. Our stack is pre-configured to build into a standalone mobile app instantly.
              </p>

              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="button"
                  id="install-apk-btn"
                  onClick={() => setShowDownloadModal(true)}
                  className="bg-white hover:bg-pink-50 text-pink-900 font-bold px-5 py-3 rounded-xl text-xs flex items-center gap-2 transition-all shadow-md active:scale-95 cursor-pointer hover:shadow-lg"
                >
                  <Smartphone size={14} className="text-pink-600 animate-bounce" />
                  <span>Install Mobile Web/APK Client</span>
                </button>

                <a
                  href="data:text/plain;charset=utf-8,BOISAR%20PEER-TO-PEER%20HELP%20APP%20-%20LOCAL%20SETUP%20INSTRUCTIONS%0A%3D%3D%3D%3D%3D%3D%3D%3D%3D%3D%3D%3D%3D%3D%3D%3D%3D%3D%3D%3D%3D%3D%3D%3D%3D%3D%3D%3D%3D%3D%3D%3D%3D%3D%3D%3D%3D%3D%3D%3D%3D%3D%3D%3D%3D%3D%3D%3D%0A%0AHow%20to%20run%20this%20full-stack%20program%20on%20your%20own%20local%20computer%3A%0A%0A1.%20DOWNLOAD%20SOURCE%20ZIP%3A%0A%20%20%20Click%20the%20Settings%20%28Gear%29%20menu%20on%20the%20very%20top-right%20of%20your%20Google%20AI%20Studio%20Build%20screen.%20Select%20'Export'%20-%3E%20'Download%20ZIP'.%0A%0A2.%20EXTRACT%20%26%20INSTALL%3A%0A%20%20%20Open%20your%20terminal%20in%20the%20extracted%20directory%20and%20run%3A%0A%20%20%20%20%20npm%20install%0A%0A3.%20BOOT%20DEVELOPMENT%20SERVERS%3A%0A%20%20%20Run%20the%20express%2Fvite%20pipeline%3A%0A%20%20%20%20%20npm%20run%20dev%0A%0A4.%20BUILD%20NATIVE%20MOBILE%20APKS%20via%20Capacitor%3A%0A%20%20%20You%20can%20easily%20generate%20native%20mobile%20APK%2Fipa%20wrappers%20using%20Capacitor%3A%0A%20%20%2520%20%20npx%20cap%20init%0A%20%20%20%20%20npm%20install%20%40capacitor%2Fcore%20%40capacitor%2Fcli%20%40capacitor%2Fandroid%0A%20%20%2520%20%20npx%20cap%20add%20android%0A%20%20%2520%20%20npm%20run%20build%20%26%20npx%20cap%20sync%0A%20%2520%20%20npx%20cap%20open%20android%0A%0AHave%20fun%21%20Designed%20exclusively%20for%20Boisar%20Station%20neighborhoods%20%287%20KM%20Radius%20limit%29."
                  download="Boisar_HelpApp_Developer_Guide.txt"
                  className="bg-pink-700/50 hover:bg-pink-700/80 text-pink-50 border border-pink-400/30 hover:border-pink-300 font-semibold px-5 py-3 rounded-xl text-xs flex items-center gap-2 transition active:scale-95"
                  title="Download offline setup scripts"
                >
                  <Download size={14} />
                  <span>Download Code Setup ZIP Guide</span>
                </a>
              </div>
            </div>

            {/* Simulated Phone Mockup Screen */}
            <div className="lg:col-span-5 flex justify-center">
              <div className="w-[210px] h-[360px] bg-slate-900 border-[6px] border-slate-800 rounded-[36px] shadow-2xl relative overflow-hidden flex flex-col font-sans transition-all hover:scale-105 duration-300">
                {/* Speaker pill notch */}
                <div className="absolute top-1.5 left-1/2 -translate-x-1/2 w-16 h-3 bg-slate-800 rounded-full z-20" />
                
                {/* Phone screen UI */}
                <div className="flex-1 bg-pink-50/70 p-3 pt-6 flex flex-col text-[10px] space-y-2 text-slate-800 relative select-none">
                  {/* Mock Phone App Header */}
                  <div className="flex items-center justify-between border-b border-pink-150 pb-1 text-[9px] font-bold text-pink-900">
                    <span className="font-mono">⚡ Help Boisar</span>
                    <span className="text-emerald-600">● Live GPS</span>
                  </div>

                  {/* Mock Active Errand Card */}
                  <div className="bg-white border border-pink-150 rounded-2xl p-2 shadow-sm space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-[8px] text-pink-700 bg-pink-100 px-1 py-0.5 rounded">ORD-101</span>
                      <span className="text-[7px] font-mono text-emerald-600 bg-emerald-50 px-1 py-0.5 rounded font-extrabold uppercase animate-pulse">Out for Delivery</span>
                    </div>
                    <p className="font-sans font-bold text-slate-900 leading-tight">Groceries from Central Bazaar</p>
                    
                    {/* Simulated Navigator Path */}
                    <div className="space-y-1 bg-slate-50 p-1.5 rounded-lg border border-slate-100 text-[8px]">
                      <div className="flex items-center gap-1">
                        <div className="h-1.5 w-1.5 rounded-full bg-pink-500 shrink-0" />
                        <span className="text-slate-500 truncate">Boisar Station Rd</span>
                      </div>
                      <div className="border-l border-dashed border-pink-300 ml-[2.5px] h-2" />
                      <div className="flex items-center gap-1">
                        <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 shrink-0" />
                        <span className="text-slate-900 truncate font-semibold">Ostwal Empire Wing C</span>
                      </div>
                    </div>
                  </div>

                  {/* Mock Stats Bubble */}
                  <div className="bg-gradient-to-r from-pink-500 to-pink-600 text-white p-2 rounded-2xl shadow-sm text-center">
                    <p className="text-[7px] font-mono uppercase tracking-widest text-pink-100 font-bold">Local Courier Proximity</p>
                    <p className="text-[14px] font-black tracking-tight mt-0.5">7 KM Service Range</p>
                  </div>

                  {/* Micro simulated map UI */}
                  <div className="flex-1 bg-slate-100 rounded-2xl border border-slate-200 overflow-hidden relative min-h-16 flex items-center justify-center p-1 font-mono text-[7px] text-slate-400">
                    <div className="absolute inset-0 bg-transparent opacity-10 flex flex-col justify-between p-1.5">
                      <div className="h-0.5 w-full bg-slate-600" />
                      <div className="h-0.5 w-full bg-slate-600" />
                      <div className="h-0.5 w-full bg-slate-600" />
                    </div>
                    <span className="text-center bg-white/90 text-pink-800 border border-pink-150 px-1.5 py-0.5 rounded-full font-bold">🎯 Boisar Junction</span>
                  </div>

                  {/* Instantly Install Call to Action */}
                  <button
                    type="button"
                    onClick={() => setShowDownloadModal(true)}
                    className="w-full bg-pink-500 text-white font-bold py-1.5 rounded-xl uppercase text-[8px] tracking-wide text-center"
                  >
                    Click to Open Setup
                  </button>
                </div>
                
                {/* Phone home indicator */}
                <div className="h-1 w-20 bg-slate-700 mx-auto mb-2 rounded-full relative z-20" />
              </div>
            </div>
          </div>
        </section>

        {/* 5. INTERACTIVE INSTALLATION SYSTEM MODAL */}
        {showDownloadModal && (
          <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md z-[100] flex items-center justify-center p-4">
            <div className="bg-white border border-pink-150 rounded-[32px] p-6 md:p-8 max-w-lg w-full shadow-2xl relative space-y-6 animate-fade-in text-slate-800">
              
              {/* Close Button badge */}
              <button
                type="button"
                onClick={() => setShowDownloadModal(false)}
                className="absolute top-4 right-4 h-8 w-8 rounded-full border border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-900 font-bold flex items-center justify-center cursor-pointer transition text-sm"
              >
                ✕
              </button>

              {/* Header */}
              <div className="flex items-center gap-3 border-b border-pink-100 pb-4">
                <div className="h-12 w-12 rounded-2xl bg-pink-100 text-pink-600 flex items-center justify-center shrink-0">
                  <Smartphone size={24} />
                </div>
                <div>
                  <h3 className="text-md font-black text-pink-950 uppercase tracking-tight">Boisar Help App Mobile Launcher</h3>
                  <p className="text-[10px] font-mono text-slate-400">PWA Server Wrap & Standalone Instructions</p>
                </div>
              </div>

              {/* Body Tabs / Contents */}
              <div className="space-y-4 text-xs font-sans">
                <p className="text-slate-600 leading-relaxed font-sans text-xs">
                  This application features a modern <strong>Progressive Web App (PWA)</strong> structure. You do not need to download sketchy packages or configure complicated development kits to use it natively on any smartphone!
                </p>

                {/* Instructions Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Android Card Setup */}
                  <div className="bg-slate-50/80 border border-slate-205 p-4 rounded-2xl space-y-2">
                    <span className="text-[9px] font-mono font-bold text-pink-600 uppercase tracking-widest block">Option 1: For Android</span>
                    <h4 className="font-bold text-slate-900">Chrome Add-To-Home</h4>
                    <ol className="list-decimal pl-4 space-y-1 text-[11px] text-slate-600 leading-normal font-sans">
                      <li>Open <code className="bg-white px-1 select-all font-mono border text-[9px] text-pink-800 break-all">{window.location.href}</code> on your phone's browser.</li>
                      <li>Wait for the address bar prompt, or click the <strong>3-Dot Settings Menu</strong> in Chrome.</li>
                      <li>Select <strong>"Install App"</strong> or <strong>"Add to Home Screen"</strong> directly.</li>
                    </ol>
                  </div>

                  {/* iOS Device Card */}
                  <div className="bg-slate-50/80 border border-slate-205 p-4 rounded-2xl space-y-2">
                    <span className="text-[9px] font-mono font-bold text-pink-600 uppercase tracking-widest block">Option 2: For Apple iOS</span>
                    <h4 className="font-bold text-slate-900">Safari Share & Install</h4>
                    <ol className="list-decimal pl-4 space-y-1 text-[11px] text-slate-600 leading-normal font-sans">
                      <li>Open this application inside your iPhone's <strong>Safari Browser</strong>.</li>
                      <li>Click the blue <strong>"Share" icon</strong> (box with arrow pointing up) at the footer.</li>
                      <li>Scroll down and tap <strong>"Add to Home Screen"</strong> to get a full-bleed app experience without address bars.</li>
                    </ol>
                  </div>
                </div>

                {/* Simulated QR Code for Scan-to-Phone Setup */}
                <div className="bg-pink-50/50 border border-pink-100 p-4 rounded-2xl flex flex-col md:flex-row items-center gap-4 text-center md:text-left">
                  <div className="w-20 h-20 bg-white border border-pink-150 p-2 rounded-xl shrink-0 flex flex-wrap justify-between p-1.5">
                    {/* Simulated visual QR Code pattern */}
                    <div className="w-5 h-5 bg-pink-700" />
                    <div className="w-5 h-5 bg-pink-700" />
                    <div className="w-5 h-5 bg-transparent" />
                    <div className="w-5 h-5 bg-pink-700" />
                    <div className="w-5 h-5 bg-transparent" />
                    <div className="w-5 h-5 bg-pink-700" />
                    <div className="w-5 h-5 bg-pink-700" />
                    <div className="w-5 h-5 bg-transparent" />
                    <div className="w-5 h-5 bg-pink-700" />
                    <div className="w-5 h-5 bg-pink-700" />
                    <div className="w-5 h-5 bg-transparent" />
                    <div className="w-5 h-5 bg-pink-700" />
                    <div className="w-5 h-5 bg-pink-700" />
                    <div className="w-5 h-5 bg-pink-700" />
                    <div className="w-5 h-5 bg-transparent" />
                    <div className="w-5 h-5 bg-pink-700" />
                  </div>
                  <div className="space-y-1">
                    <p className="font-bold text-pink-950 flex items-center justify-center md:justify-start gap-1">
                      <QrCode size={12} />
                      <span>Instantly Scan to Open</span>
                    </p>
                    <p className="text-[11px] text-slate-600 leading-normal max-w-xs font-sans">
                      Scan this computer preview with your phone's camera app to easily open this platform directly on your mobile screen!
                    </p>
                  </div>
                </div>

                {/* Download developer helper ZIP button */}
                <div className="bg-slate-100 border border-slate-200 p-3.5 rounded-2xl block text-[11px] text-slate-500 font-mono text-center">
                  💻 Want to compile into an Android APK with Android Studio? 
                  <span className="block mt-1 font-bold text-slate-700">Please Export ZIP from Settings (gear icon in AI Studio header)</span>
                </div>
              </div>

              {/* Actions Footer */}
              <div className="flex gap-2 text-xs font-bold pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowDownloadModal(false)}
                  className="w-full bg-pink-600 hover:bg-pink-700 text-white py-3 rounded-xl transition text-center uppercase tracking-wider"
                >
                  Close Installer Preview
                </button>
              </div>

            </div>
          </div>
        )}
      </main>

      {/* 6. FOOTER CREDITS */}
      <footer id="application-footer" className="border-t border-pink-150 bg-white/45 text-center py-6 text-xs text-pink-850 font-mono">
        <p>Help peer-to-peer delivery platform • Designed for decentralized errands</p>
        <p className="text-[9px] mt-1 text-pink-600">Boisar Junction, Maharashtra, India • Live Simulation Engine Online</p>
      </footer>

    </div>
  );
}
