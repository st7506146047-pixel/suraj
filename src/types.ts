/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type OrderCategory = 'grocery' | 'medicine' | 'household' | 'other';

export interface OrderItem {
  id: string;
  name: string;
  quantity: number;
  category: OrderCategory;
  checked: boolean; // Toggled by Rider while shopping
}

export type OrderStatus = 'pending' | 'accepted' | 'to_shop' | 'picked_up' | 'delivering' | 'delivered';

export interface Location {
  lat: number;
  lng: number;
}

export interface OrderChat {
  id: string;
  sender: 'customer' | 'rider' | 'system';
  text: string;
  timestamp: string;
}

export interface TimelineEntry {
  status: OrderStatus;
  timestamp: string;
  label: string;
  description: string;
}

export interface PricingBreakdown {
  base: number;
  distanceFee: number;
  weightFee: number;
  surgeMultiplier: number;
  surgeFee: number;
  total: number;
  distanceKm: number;
  demandLevel: 'low' | 'normal' | 'high' | 'surge';
}

export interface Order {
  id: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  deliveryCoords: Location;
  shopName: string;
  shopAddress: string;
  shopCoords: Location;
  items: OrderItem[];
  status: OrderStatus;
  notes: string;
  riderName?: string;
  riderPhone?: string;
  riderLocation?: Location;
  createdAt: string;
  chat: OrderChat[];
  timeline: TimelineEntry[];
  etaMinutes?: number; // Estimated time of arrival
  pricing?: PricingBreakdown;
  packageWeight?: 'light' | 'medium' | 'heavy';
  rating?: number;
  reviewText?: string;
  ratedAt?: string;
}

export interface MapPresetLocation {
  name: string;
  address: string;
  coords: Location;
}
