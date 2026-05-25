/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import { Order, OrderItem, OrderStatus, Location, OrderCategory, PricingBreakdown } from "./src/types.js";

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini API
const apiKey = process.env.GEMINI_API_KEY;
let ai: any = null;
if (apiKey && apiKey !== "MY_GEMINI_API_KEY") {
  try {
    ai = new GoogleGenAI({ apiKey });
    console.log("Gemini AI SDK initialized on backend.");
  } catch (err) {
    console.error("Failed to initialize Gemini Client:", err);
  }
}

interface Review {
  orderId: string;
  customerName: string;
  riderName: string;
  rating: number; // 1-5
  reviewText: string;
  createdAt: string;
}

// Pre-seeded reviews for system riders
let reviews: Review[] = [
  {
    orderId: "ORD-INIT-99",
    customerName: "Sarah Connor",
    riderName: "Alex Rivera",
    rating: 5,
    reviewText: "Incredibly fast delivery! The organic apples were crisp and sweet, picked perfectly first try.",
    createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    orderId: "ORD-INIT-98",
    customerName: "James Carter",
    riderName: "Alex Rivera",
    rating: 4,
    reviewText: "Nice courier. Everything was checked off but delivery was slightly delayed by traffic.",
    createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    orderId: "ORD-INIT-97",
    customerName: "Ada Lovelace",
    riderName: "Jordan Cross",
    rating: 5,
    reviewText: "Quick pharmacy run! Safe delivery direct to my door. Perfect communication.",
    createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString()
  }
];

// Memory Database
let orders: Order[] = [
  {
    id: "ORD-101",
    customerName: "Hannah Jenkins",
    customerPhone: "555-0199",
    deliveryAddress: "Ostwal Empire (Wing C), Boisar West, MH",
    deliveryCoords: { lat: 19.7915, lng: 72.7595 },
    shopName: "Boisar Central Bazaar",
    shopAddress: "Boisar Station Road, Betegaon, Boisar, MH",
    shopCoords: { lat: 19.8035, lng: 72.7650 },
    status: "delivering",
    notes: "Please select fresh organic apples, make sure they are crisp!",
    items: [
      { id: "i1", name: "Organic Honeycrisp Apples", quantity: 5, category: "grocery", checked: true },
      { id: "i2", name: "Whole Milk 1 Gallon", quantity: 1, category: "grocery", checked: true },
      { id: "i3", name: "Sourdough Bread loaf", quantity: 1, category: "grocery", checked: true },
      { id: "i4", name: "Paper Towels (6 pack)", quantity: 1, category: "household", checked: true }
    ],
    riderName: "Alex Rivera",
    riderPhone: "555-0150",
    riderLocation: { lat: 19.7980, lng: 72.7620 }, // halfway from shop to customer
    createdAt: new Date(Date.now() - 30 * 60 * 1000).toISOString(), // 30 mins ago
    timeline: [
      { status: "pending", timestamp: new Date(Date.now() - 30 * 60 * 1000).toISOString(), label: "Order Placed", description: "Your list of requested items was created." },
      { status: "accepted", timestamp: new Date(Date.now() - 25 * 60 * 1000).toISOString(), label: "Accepted by Rider", description: "Rider Alex Rivera accepted to fill your order." },
      { status: "to_shop", timestamp: new Date(Date.now() - 24 * 60 * 1000).toISOString(), label: "Rider Heading to Shop", description: "Alex is heading to Boisar Central Bazaar." },
      { status: "picked_up", timestamp: new Date(Date.now() - 8 * 60 * 1000).toISOString(), label: "Items Picked Up", description: "Alex has bought all items and checked them off." },
      { status: "delivering", timestamp: new Date(Date.now() - 5 * 60 * 1000).toISOString(), label: "Out for Delivery", description: "Alex is driving to your address." }
    ],
    chat: [
      { id: "c1", sender: "system", text: "Alex Rivera is shopping for your items.", timestamp: new Date(Date.now() - 20 * 60 * 1000).toISOString() },
      { id: "c2", sender: "rider", text: "Hey! They were out of regular Sourdough, got the sliced rustic instead. Hope that's fine!", timestamp: new Date(Date.now() - 15 * 60 * 1000).toISOString() },
      { id: "c3", sender: "customer", text: "Yes, that's absolutely perfect. Thank you!", timestamp: new Date(Date.now() - 13 * 60 * 1000).toISOString() }
    ],
    etaMinutes: 4,
    packageWeight: "medium",
    pricing: {
      base: 3.50,
      distanceFee: 1.15,
      weightFee: 2.00,
      surgeMultiplier: 1.0,
      surgeFee: 0.00,
      total: 6.65,
      distanceKm: 0.77,
      demandLevel: "normal"
    }
  },
  {
    id: "ORD-102",
    customerName: "Marcus Vance",
    customerPhone: "555-0182",
    deliveryAddress: "Betegaon Housing Society (Plot 42), Boisar East, MH",
    deliveryCoords: { lat: 19.8150, lng: 72.7750 },
    shopName: "Tarapur MIDC Chemist",
    shopAddress: "Tarapur MIDC Industrial Estate, Boisar, MH",
    shopCoords: { lat: 19.8150, lng: 72.7480 },
    status: "pending",
    notes: "Urgent: Need the cough syrup before evening.",
    items: [
      { id: "i5", name: "Robitussin Cough Syrup (DM)", quantity: 1, category: "medicine", checked: false },
      { id: "i6", name: "Vitamin C Chewable Tablets 500mg", quantity: 1, category: "medicine", checked: false },
      { id: "i7", name: "Kleenex Facial Tissues (3 pack)", quantity: 1, category: "household", checked: false }
    ],
    createdAt: new Date(Date.now() - 5 * 60 * 1000).toISOString(), // 5 mins ago
    timeline: [
      { status: "pending", timestamp: new Date(Date.now() - 5 * 60 * 1000).toISOString(), label: "Order Placed", description: "Your order is listed and waiting to be claimed by an available rider." }
    ],
    chat: [],
    packageWeight: "light",
    pricing: {
      base: 3.50,
      distanceFee: 1.50,
      weightFee: 0.00,
      surgeMultiplier: 1.0,
      surgeFee: 0.00,
      total: 5.00,
      distanceKm: 1.0,
      demandLevel: "normal"
    }
  },
  {
    id: "ORD-100",
    customerName: "Theresa May",
    customerPhone: "555-0111",
    deliveryAddress: "Palghar Road Apartments (Block A), Khaira, MH",
    deliveryCoords: { lat: 19.7750, lng: 72.7610 },
    shopName: "Boisar Central Bazaar",
    shopAddress: "Boisar Station Road, Betegaon, Boisar, MH",
    shopCoords: { lat: 19.8035, lng: 72.7650 },
    status: "delivered",
    notes: "Leave package at front porch please.",
    items: [
      { id: "i10", name: "Dish Soap", quantity: 1, category: "household", checked: true },
      { id: "i11", name: "AA Alkaline Batteries", quantity: 2, category: "other", checked: true }
    ],
    riderName: "Alex Rivera",
    riderPhone: "555-0150",
    riderLocation: { lat: 19.7750, lng: 72.7610 },
    createdAt: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
    timeline: [
      { status: "pending", timestamp: new Date(Date.now() - 60 * 60 * 1000).toISOString(), label: "Order Placed", description: "Created house chore list." },
      { status: "accepted", timestamp: new Date(Date.now() - 55 * 60 * 1000).toISOString(), label: "Rider Accepted", description: "Alex Rivera taking order." },
      { status: "delivered", timestamp: new Date(Date.now() - 15 * 60 * 1000).toISOString(), label: "Dropoff Succeeded", description: "Drop delivered to door." }
    ],
    chat: [],
    packageWeight: "light",
    pricing: {
      base: 3.50,
      distanceFee: 1.20,
      weightFee: 0.00,
      surgeMultiplier: 1.0,
      surgeFee: 0.00,
      total: 4.70,
      distanceKm: 0.8,
      demandLevel: "normal"
    },
    rating: 5,
    reviewText: "Excellent dropoff! Found my door quickly.",
    ratedAt: new Date(Date.now() - 10 * 60 * 1000).toISOString()
  }
];

// Helper to calculate distance in KM between two points
function getDistance(c1: Location, c2: Location): number {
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

// Design a dynamic pricing model
function calculatePricing(shopCoords: Location, deliveryCoords: Location, packageWeight: 'light' | 'medium' | 'heavy'): PricingBreakdown {
  const base = 3.50; // Base chore/courier pick fare
  const distanceKm = getDistance(shopCoords, deliveryCoords);
  const distanceFee = Number((distanceKm * 1.50).toFixed(2)); // $1.50 per km drive

  let weightFee = 0.00;
  if (packageWeight === 'medium') {
    weightFee = 2.00;
  } else if (packageWeight === 'heavy') {
    weightFee = 5.00;
  }

  // Demand surge calculation based on current local hours
  const hour = new Date().getHours();
  let surgeMultiplier = 1.0;
  let demandLevel: 'low' | 'normal' | 'high' | 'surge' = 'normal';

  if (hour >= 22 || hour < 6) {
    surgeMultiplier = 1.4; // Night differential surge
    demandLevel = 'surge';
  } else if ((hour >= 11 && hour <= 13) || (hour >= 17 && hour <= 19)) {
    surgeMultiplier = 1.25; // Rush hour surge
    demandLevel = 'high';
  } else if (hour >= 14 && hour < 17) {
    surgeMultiplier = 1.1;
    demandLevel = 'normal';
  } else {
    surgeMultiplier = 1.0;
    demandLevel = 'low';
  }

  // Server workload surge factor (simulates supply/demand)
  const activeOrdersCount = orders.filter(o => o.status !== 'delivered').length;
  if (activeOrdersCount >= 3) {
    surgeMultiplier += 0.20;
    demandLevel = 'surge';
  }

  surgeMultiplier = Number(surgeMultiplier.toFixed(2));

  const subtotal = base + distanceFee + weightFee;
  const total = Number((subtotal * surgeMultiplier).toFixed(2));
  const surgeFee = Number((total - subtotal).toFixed(2));

  return {
    base,
    distanceFee,
    weightFee,
    surgeMultiplier,
    surgeFee,
    total,
    distanceKm: Number(distanceKm.toFixed(2)),
    demandLevel
  };
}

// Periodically Tick the simulation to move riders in real-time (every 3 seconds)
setInterval(() => {
  let changed = false;
  orders = orders.map((order) => {
    if (!order.riderLocation) return order;

    let target: Location | null = null;
    let speed = 0.0003; // degrees of lat/lng shift per tick

    if (order.status === "to_shop") {
      target = order.shopCoords;
    } else if (order.status === "delivering") {
      target = order.deliveryCoords;
    }

    if (target) {
      const { lat, lng } = order.riderLocation;
      const dLat = target.lat - lat;
      const dLng = target.lng - lng;
      const distance = Math.sqrt(dLat * dLat + dLng * dLng);

      // If very close to target, auto-arrive or snap
      if (distance < 0.0007) {
        order.riderLocation = { ...target };
        if (order.status === "to_shop") {
          // Stay in shop style, but notify
          // We don't automatically shift status to picked_up, the rider does that manually!
          order.etaMinutes = 1;
        } else if (order.status === "delivering") {
          order.etaMinutes = 0;
        }
      } else {
        // Move towards target
        const ratio = speed / distance;
        const newLat = lat + dLat * Math.min(1, ratio);
        const newLng = lng + dLng * Math.min(1, ratio);
        order.riderLocation = { lat: newLat, lng: newLng };

        // Calculate real-world-like distance
        const distKm = getDistance(order.riderLocation, target);
        // Say, average speed is 30 km/h (0.5 km/min)
        order.etaMinutes = Math.max(1, Math.round(distKm / 0.5));
      }
      changed = true;
    }

    return order;
  });
}, 3000);

// API Endpoints

// 1. Estimate delivery pricing
app.post("/api/pricing/estimate", (req, res) => {
  const { shopCoords, deliveryCoords, packageWeight } = req.body;
  if (!shopCoords || !deliveryCoords) {
    return res.status(400).json({ error: "Missing coordinates for pricing calculation." });
  }
  const estimate = calculatePricing(shopCoords, deliveryCoords, packageWeight || "light");
  res.json(estimate);
});

// 2. Get all orders
app.get("/api/orders", (req, res) => {
  res.json(orders);
});

// 3. Get specific order
app.get("/api/orders/:id", (req, res) => {
  const order = orders.find((o) => o.id === req.params.id);
  if (!order) {
    return res.status(404).json({ error: "Order not found" });
  }
  res.json(order);
});

// 4. Create active order with pricing
app.post("/api/orders", (req, res) => {
  const { customerName, customerPhone, deliveryAddress, deliveryCoords, shopName, shopAddress, shopCoords, items, notes, packageWeight } = req.body;

  if (!customerName || !deliveryAddress || !shopAddress || !items || items.length === 0) {
    return res.status(400).json({ error: "Missing required fields for creating order." });
  }

  // Assign nice unique IDs for items and order
  const sanitizedItems: OrderItem[] = items.map((item: any, idx: number) => ({
    id: `item-${Date.now()}-${idx}`,
    name: item.name,
    quantity: item.quantity || 1,
    category: item.category || "other",
    checked: false
  }));

  const finalShopCoords = shopCoords || { lat: 19.8035, lng: 72.7650 };
  const finalDeliveryCoords = deliveryCoords || { lat: 19.7915, lng: 72.7595 };
  const finalWeight = packageWeight || "light";

  // Enforce geofencing range from Boisar Station, Maharashtra (19.8021, 72.7635)
  const BOISAR_STATION_COORDS = { lat: 19.8021, lng: 72.7635 };
  const distToStation = getDistance(finalDeliveryCoords, BOISAR_STATION_COORDS);
  if (distToStation > 7.0) {
    return res.status(400).json({ error: `Our service is currently restricted to customers residing within 7 km of Boisar Station. Your address is ${distToStation.toFixed(2)} km away.` });
  }

  const pricingBreakdown = calculatePricing(finalShopCoords, finalDeliveryCoords, finalWeight);

  const newOrder: Order = {
    id: `ORD-${Math.floor(100 + Math.random() * 900)}`,
    customerName,
    customerPhone: customerPhone || "555-0100",
    deliveryAddress,
    deliveryCoords: finalDeliveryCoords,
    shopName: shopName || "Shop",
    shopAddress,
    shopCoords: finalShopCoords,
    items: sanitizedItems,
    status: "pending",
    notes: notes || "",
    createdAt: new Date().toISOString(),
    chat: [
      { id: `c-init`, sender: "system", text: "Order matching channel activated.", timestamp: new Date().toISOString() }
    ],
    timeline: [
      { status: "pending", timestamp: new Date().toISOString(), label: "Order Placed", description: "Your requests have been posted successfully with dynamically estimated pricing." }
    ],
    packageWeight: finalWeight,
    pricing: pricingBreakdown
  };

  orders.unshift(newOrder);
  res.status(201).json(newOrder);
});

// 4. Accept / Claim an order (Rider job claim)
app.put("/api/orders/:id/accept", (req, res) => {
  const { riderName, riderPhone } = req.body;
  const order = orders.find((o) => o.id === req.params.id);

  if (!order) {
    return res.status(404).json({ error: "Order not found" });
  }

  if (order.status !== "pending") {
    return res.status(400).json({ error: "Order has already been claimed by another rider." });
  }

  order.riderName = riderName || "Alex Rider";
  order.riderPhone = riderPhone || "555-RIDE";
  order.status = "accepted";
  
  // Set initial rider location slightly away from the shop
  order.riderLocation = {
    lat: order.shopCoords.lat + (Math.random() - 0.5) * 0.015,
    lng: order.shopCoords.lng + (Math.random() - 0.5) * 0.015,
  };

  const timestamp = new Date().toISOString();
  order.timeline.push(
    { status: "accepted", timestamp, label: "Rider Accepted", description: `${order.riderName} is taking your order!` },
    { status: "to_shop", timestamp, label: "En route to shop", description: `Rider is on their way to ${order.shopName}.` }
  );
  order.status = "to_shop"; // set immediately to movement phase

  order.chat.push({
    id: `c-system-${Date.now()}`,
    sender: "system",
    text: `${order.riderName} joined the delivery.`,
    timestamp
  });

  res.json(order);
});

// 5. Update order checkout / checklist state (Rider marking items checked off)
app.put("/api/orders/:id/items/:itemId/toggle", (req, res) => {
  const order = orders.find((o) => o.id === req.params.id);
  if (!order) {
    return res.status(404).json({ error: "Order not found" });
  }

  const { checked } = req.body;
  const item = order.items.find((i) => i.id === req.params.itemId);
  if (!item) {
    return res.status(404).json({ error: "Item not found" });
  }

  item.checked = checked;
  res.json(order);
});

// 6. Update general order status (Go to shop -> Picked up -> Out for delivery -> Delivered)
app.put("/api/orders/:id/status", (req, res) => {
  const { status } = req.body;
  const order = orders.find((o) => o.id === req.params.id);

  if (!order) {
    return res.status(404).json({ error: "Order not found" });
  }

  const validTransitions: Record<OrderStatus, OrderStatus[]> = {
    pending: ["accepted"],
    accepted: ["to_shop", "pending"],
    to_shop: ["picked_up"],
    picked_up: ["delivering"],
    delivering: ["delivered"],
    delivered: []
  };

  order.status = status as OrderStatus;
  const timestamp = new Date().toISOString();

  let label = "Status Updated";
  let description = "Order is processing.";

  if (status === "picked_up") {
    label = "Items Picked Up";
    description = `Rider purchased all requested items at ${order.shopName}.`;
    // Autocomplete checking remaining items
    order.items.forEach(i => i.checked = true);
  } else if (status === "delivering") {
    label = "Out for Delivery";
    description = `Rider has left ${order.shopName} and is en route to ${order.deliveryAddress}.`;
  } else if (status === "delivered") {
    label = "Delivered Succeeded";
    description = "Rider arrived at your location and dropped off the delivery. Enjoy!";
  }

  order.timeline.push({ status, timestamp, label, description });

  order.chat.push({
    id: `c-system-${Date.now()}`,
    sender: "system",
    text: `Status changed: ${label}`,
    timestamp
  });

  res.json(order);
});

// 7. Send chat message
app.post("/api/orders/:id/chat", async (req, res) => {
  const { sender, text } = req.body;
  const order = orders.find((o) => o.id === req.params.id);

  if (!order) {
    return res.status(404).json({ error: "Order not found" });
  }

  const newMessage = {
    id: `msg-${Date.now()}-${Math.random()}`,
    sender: sender as "customer" | "rider",
    text,
    timestamp: new Date().toISOString()
  };

  order.chat.push(newMessage);

  // Cool Simulated Smart Replies!
  // If the user sends a message, and they are in individual simulator mode with a simulated rider,
  // let's auto-reply with a smart Gemini reply or system acknowledgment.
  if (sender === "customer" && order.riderName) {
    // If we have AI, use Gemini API for simulated rider smart reply!
    if (ai) {
      try {
        const prompt = `You are a real-time freelance delivery rider named ${order.riderName} (phone: ${order.riderPhone}). 
You are currently delivering an order for ${order.customerName}. 
The current status of the order is "${order.status}". 
The shopping list is: ${order.items.map(i => `${i.quantity}x ${i.name} [${i.category}] (${i.checked ? 'Bought' : 'Not bought yet'})`).join(', ')}.
The delivery destination address is: ${order.deliveryAddress}.
The store you are buying from is: ${order.shopName}.
The customer just messaged you: "${text}".

Fulfill your role dynamically! Respond in character as a helpful, slightly-rushed, friendly delivery rider. Reply in 1 or 2 sentences max. Keep it very conversational. No markdown block formulas, no robot words, just standard texting style.`;

        const response = await ai.models.generateContent({
          model: "gemini-2.5-flash",
          contents: prompt
        });

        const replyText = response?.text?.trim() || "Sounds good! I'm on it.";

        setTimeout(() => {
          order.chat.push({
            id: `msg-ai-${Date.now()}`,
            sender: "rider",
            text: replyText,
            timestamp: new Date().toISOString()
          });
        }, 1500);

      } catch (aiErr) {
        console.error("Gemini chatbot reply error:", aiErr);
        // Fallback simulated reply based on status
        generateSimulatedRiderReply(order, text);
      }
    } else {
      // Fallback local simulated reply mechanics
      generateSimulatedRiderReply(order, text);
    }
  }

  res.json(order);
});

function generateSimulatedRiderReply(order: Order, text: string) {
  setTimeout(() => {
    let reply = "Got it! Thanks for telling me.";
    const lower = text.toLowerCase();
    if (lower.includes("where") || lower.includes("status") || lower.includes("far")) {
      if (order.status === "to_shop") {
        reply = `I'm currently on my way to ${order.shopName}. Should be there in about ${order.etaMinutes || 2} minutes!`;
      } else if (order.status === "picked_up") {
        reply = `I am at ${order.shopName} checking out the items. I'll head your way shortly!`;
      } else if (order.status === "delivering") {
        reply = `I'm on the road heading to you now! ETA is ${order.etaMinutes || 3} mins. see you soon.`;
      } else if (order.status === "delivered") {
        reply = "I've already dropped this off at your door! Let me know if you found it.";
      }
    } else if (lower.includes("add") || lower.includes("extra") || lower.includes("forgot")) {
      reply = "If I'm still at the store, I can try to grab that for you! Put it in the items if you can!";
    } else if (lower.includes("thank") || lower.includes("thanks")) {
      reply = "You're very welcome! Glad to help out.";
    }

    order.chat.push({
      id: `msg-sim-${Date.now()}`,
      sender: "rider",
      text: reply,
      timestamp: new Date().toISOString()
    });
  }, 1000);
}

// 8. Gemini item assistant to recommend extra items
app.post("/api/ai/suggest", async (req, res) => {
  const { items, address, notes, category } = req.body;

  if (!ai) {
    // If no key, return high-quality static recommendations
    const defaults: Record<string, string[]> = {
      grocery: ["Fresh Bananas", "Organic Eggs (Dozen)", "Whole Wheat Bread", "Salted Butter"],
      medicine: ["Advil Pain Reliever", "Band-Aid Premium Pack", "Cough Relief Lozenges", "Hydration Electrolyte Pack"],
      household: ["Clorox Disinfecting Wipes", "Heavy Duty Sponge (3-pack)", "Dish Soap", "Premium Toilet Paper (4-pack)"],
      other: ["AA Alkaline Batteries", "Multi-purpose Tape", "Reusable Shopping Bag"]
    };
    const recs = defaults[category || "grocery"] || defaults.grocery;
    return res.json({ suggestions: recs });
  }

  try {
    const listStr = items && Array.isArray(items) ? items.map((i: any) => `${i.name} (Qty ${i.quantity})`).join(", ") : "no items yet";
    const prompt = `A user is making a chore/delivery request for their ${category || 'grocery'} order.
Their current list is: [${listStr}].
Additional Delivery Note: "${notes || 'none'}".
Identify the theme of this list and suggest 4 highly logical, helpful, or commonly forgotten extra items the customer might want to add to their shopping List.
For example, if they have milk and butter, recommend bread or eggs. If they have cold syrup, recommend tea or honey.
Provide the output as a clean raw JSON array of strings containing ONLY the titles of the suggested items. Example: ["Green Tea Bags", "Organic Honey", "Eucalyptus Tissues", "Throat Lozenges"]. Respond ONLY with valid JSON. No markdown backticks, no wrap text, just the raw array.`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt
    });

    let text = response?.text?.trim() || "[]";
    // clean up potential markdown wrapping
    if (text.startsWith("```json")) {
      text = text.substring(7);
    }
    if (text.endsWith("```")) {
      text = text.substring(0, text.length - 3);
    }
    text = text.trim();

    const suggestions = JSON.parse(text);
    res.json({ suggestions });
  } catch (err) {
    console.error("Failed to fetch suggestions from Gemini API:", err);
    res.json({ suggestions: ["Fresh Milk", "White Eggs", "Sliced Bread", "Salted Butter"] });
  }
});

// 9. Leave a rating and review for delivery personnel
app.put("/api/orders/:id/rate", (req, res) => {
  const { rating, reviewText } = req.body;
  const order = orders.find((o) => o.id === req.params.id);

  if (!order) {
    return res.status(404).json({ error: "Order not found" });
  }

  if (order.status !== "delivered") {
    return res.status(400).json({ error: "Can only rate completed/delivered orders." });
  }

  const numericRating = Math.min(5, Math.max(1, Number(rating) || 5));
  order.rating = numericRating;
  order.reviewText = reviewText || "";
  order.ratedAt = new Date().toISOString();

  // If rider is assigned, store review globally to accumulate average rating
  if (order.riderName) {
    // Delete any previous rating for this order ID in the global review database first to avoid double counting
    reviews = reviews.filter(r => r.orderId !== order.id);
    
    reviews.push({
      orderId: order.id,
      customerName: order.customerName,
      riderName: order.riderName,
      rating: numericRating,
      reviewText: order.reviewText,
      createdAt: order.ratedAt
    });
  }

  res.json(order);
});

// 10. Display average ratings on courier profiles & retrieve general reviews
app.get("/api/couriers/stats", (req, res) => {
  // We want to calculate average rating and collect written reviews for each rider
  const col: Record<string, { totalRating: number; count: number; reviewsList: Array<any> }> = {};

  // Initialize statistics for seeded riders so they are always visible:
  const ridersList = ["Alex Rivera", "Jordan Cross", "Alex Rider", "Chris Taylor"];
  ridersList.forEach(name => {
    col[name] = { totalRating: 0, count: 0, reviewsList: [] };
  });

  // Calculate from reviews database
  reviews.forEach((rev) => {
    const rider = rev.riderName;
    if (!col[rider]) {
      col[rider] = { totalRating: 0, count: 0, reviewsList: [] };
    }
    col[rider].totalRating += rev.rating;
    col[rider].count += 1;
    col[rider].reviewsList.push({
      orderId: rev.orderId,
      customerName: rev.customerName,
      rating: rev.rating,
      reviewText: rev.reviewText,
      createdAt: rev.createdAt
    });
  });

  // Compute final averages
  const stats: Record<string, { averageRating: number; totalRatings: number; starBreakdown: Record<number, number>; reviews: Array<any> }> = {};
  
  Object.keys(col).forEach((rider) => {
    const data = col[rider];
    const avg = data.count > 0 ? Number((data.totalRating / data.count).toFixed(2)) : 5.0; // default 5 for brand new riders
    
    // Sort reviews latest first
    const sortedReviews = data.reviewsList.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    stats[rider] = {
      averageRating: avg,
      totalRatings: data.count,
      reviews: sortedReviews,
      starBreakdown: {
        5: sortedReviews.filter(r => r.rating === 5).length,
        4: sortedReviews.filter(r => r.rating === 4).length,
        3: sortedReviews.filter(r => r.rating === 3).length,
        2: sortedReviews.filter(r => r.rating === 2).length,
        1: sortedReviews.filter(r => r.rating === 1).length,
      }
    };
  });

  res.json(stats);
});

// Setup Vite Dev server or production static serving
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    // Development mode
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
    console.log("Integrative Vite dev development middleware loaded.");
  } else {
    // Production mode
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
    console.log("Serving production static built assets from /dist.");
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`P2P Delivery Server listening on http://0.0.0.0:${PORT} in ${process.env.NODE_ENV || 'development'} mode.`);
  });
}

startServer();
