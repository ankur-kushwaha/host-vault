'use client';

import React, { useState, useMemo, useEffect } from 'react';
import {
  LayoutDashboard,
  Package,
  Armchair,
  ClipboardCheck,
  Plus,
  Search,
  Building2,
  ChevronDown,
  ChevronRight,
  AlertTriangle,
  CheckCircle2,
  ShoppingBag,
  Wrench,
  ArrowRight,
  Copy,
  Check,
  RefreshCw,
  ShieldCheck,
  MapPin,
  X,
  Layers,
  Sofa,
  BedDouble,
  BedSingle,
  UtensilsCrossed,
  Bath,
  Sun,
  DoorOpen,
  Menu,
  FolderPlus,
  LayoutGrid,
  ListFilter
} from 'lucide-react';

// ============================================================================
// INITIAL REALISTIC AIRBNB HOST DATA (INR ₹, 7-ROOM + SPOT/ZONE ATTRIBUTES)
// ============================================================================

interface Property {
  id: string;
  name: string;
  shortName: string;
  location: string;
  status: string;
  nextCheckIn: string;
  lastGuest: string;
}

interface RoomDef {
  id: string;
  name: string;
  icon: string;
  properties: string[];
}

interface ConsumableItem {
  id: string;
  propertyId: string;
  roomId: string;
  subLocation: string;
  name: string;
  category: string;
  currentQty: number;
  parLevel: number;
  reorderThreshold: number;
  unit: string;
  unitCost: number;
  supplier: string;
}

interface AssetItem {
  id: string;
  propertyId: string;
  roomId: string;
  subLocation: string;
  name: string;
  brandModel: string;
  purchaseDate: string;
  purchaseCost: number;
  warrantyExpiry: string;
  serialId: string;
  condition: string;
  notes: string;
  repairEstimate: number;
}

interface RoomStats {
  assetsCount: number;
  consumablesCount: number;
  totalItems: number;
  spotsCount: number;
  lowConsumablesCount?: number;
  damagedAssetsCount?: number;
  hasCriticalAlert?: boolean;
  hasWarningAlert?: boolean;
  totalAssetValue: number;
  healthScore: number;
}

interface SpotGroup {
  spotName: string;
  assets: AssetItem[];
  consumables: ConsumableItem[];
}

interface AddModalConfig {
  type: 'asset' | 'consumable';
  roomId: string;
  subLocation: string;
}

interface AssetCheck {
  status: string;
  note: string;
}

interface AddItemPayload {
  propertyId: string;
  roomId: string;
  subLocation?: string;
  name: string;
  category?: string;
  currentQty?: number | string;
  parLevel?: number | string;
  unit?: string;
  unitCost?: number | string;
  supplier?: string;
  brandModel?: string;
  purchaseDate?: string;
  purchaseCost?: number | string;
  warrantyExpiry?: string;
  serialId?: string;
  condition?: string;
  notes?: string;
}

const PROPERTIES: Property[] = [
  {
    id: 'prop-1',
    name: '3BHK Luxury Suite - Sector 39, Gurugram',
    shortName: 'Sector 39 Suite (3BHK)',
    location: 'Gurugram, Sector 39',
    status: 'Turnover Pending',
    nextCheckIn: 'Today, 3:00 PM',
    lastGuest: 'Rohan Sharma (4 Nights)'
  },
  {
    id: 'prop-2',
    name: '2BHK Modern Loft - Nikoo Homes, Bengaluru',
    shortName: 'Nikoo Homes Loft (2BHK)',
    location: 'Bengaluru, Bhartiya City',
    status: 'Guest Checked-In',
    nextCheckIn: '14 Dec, 2:00 PM',
    lastGuest: 'Ananya Verma (2 Nights)'
  }
];

const INITIAL_ROOMS: RoomDef[] = [
  { id: 'living', name: 'Living & Dining Room', icon: 'sofa', properties: ['prop-1', 'prop-2'] },
  { id: 'master-bed', name: 'Master Bedroom', icon: 'bed-double', properties: ['prop-1', 'prop-2'] },
  { id: 'guest-bed-1', name: 'Guest Bedroom 1', icon: 'bed-single', properties: ['prop-1', 'prop-2'] },
  { id: 'guest-bed-2', name: 'Guest Bedroom 2', icon: 'bed-single', properties: ['prop-1'] },
  { id: 'kitchen', name: 'Kitchen & Utility', icon: 'utensils', properties: ['prop-1', 'prop-2'] },
  { id: 'bathrooms', name: 'Bathrooms', icon: 'bath', properties: ['prop-1', 'prop-2'] },
  { id: 'balcony', name: 'Balcony & Outdoor', icon: 'sun', properties: ['prop-1', 'prop-2'] }
];

const ROOM_SPOT_SUGGESTIONS: Record<string, string[]> = {
  living: ['Media & TV Unit', 'Sofa & Lounge Seating', '6-Seater Dining Zone', 'Entryway Console'],
  'master-bed': ['Sliding Wardrobe', 'King Bed & Nightstands', 'TV Console & Wall', 'Dressing Area'],
  'guest-bed-1': ['Wall Almirah', 'Queen Bed & Side Tables', 'Work Desk Corner'],
  'guest-bed-2': ['Wall Almirah', 'Twin Daybed & Window', 'Storage Chest'],
  kitchen: ['Overhead Cabinets', 'Countertop & Appliances', 'Under-Sink & Pantry', 'Utility & Laundry Corner'],
  bathrooms: ['Vanity & Mirror Cabinet', 'Shower & Wet Zone', 'Linen Rack'],
  balcony: ['Pergola Seating', 'Planters & Lighting', 'Utility Railing'],
  default: ['Main Wardrobe / Cabinet', 'Center Seating / Bed', 'Wall & Shelf Unit']
};

const INITIAL_CONSUMABLES: ConsumableItem[] = [
  // Living & Dining Room
  {
    id: 'con-1',
    propertyId: 'prop-1',
    roomId: 'living',
    subLocation: '6-Seater Dining Zone',
    name: 'Guest Welcome Basket (Filter Coffee + Cookies + Water)',
    category: 'Guest Welcome Kit',
    currentQty: 1,
    parLevel: 5,
    reorderThreshold: 2,
    unit: 'kits',
    unitCost: 340,
    supplier: 'Zepto Instant'
  },
  {
    id: 'con-2',
    propertyId: 'prop-1',
    roomId: 'living',
    subLocation: 'Entryway Console',
    name: 'Lemongrass Reed Diffuser & Refill Oil (200ml)',
    category: 'Ambience & Scent',
    currentQty: 3,
    parLevel: 4,
    reorderThreshold: 2,
    unit: 'bottles',
    unitCost: 420,
    supplier: 'Amazon Business'
  },
  {
    id: 'con-3',
    propertyId: 'prop-2',
    roomId: 'living',
    subLocation: '6-Seater Dining Zone',
    name: 'Artisanal Welcome Snack & Kombucha Pack',
    category: 'Guest Welcome Kit',
    currentQty: 4,
    parLevel: 4,
    reorderThreshold: 2,
    unit: 'kits',
    unitCost: 390,
    supplier: 'Blinkit'
  },
  // Master Bedroom
  {
    id: 'con-4',
    propertyId: 'prop-1',
    roomId: 'master-bed',
    subLocation: 'Sliding Wardrobe',
    name: '300TC Percale King Bed Linen & Duvet Set (Spare)',
    category: 'Linens & Bedding',
    currentQty: 2,
    parLevel: 4,
    reorderThreshold: 2,
    unit: 'sets',
    unitCost: 1850,
    supplier: 'LinenHouse Hospitality'
  },
  {
    id: 'con-19',
    propertyId: 'prop-1',
    roomId: 'master-bed',
    subLocation: 'Sliding Wardrobe',
    name: 'Cedarwood Anti-Moisture Wardrobe Sachets',
    category: 'Ambience & Scent',
    currentQty: 2,
    parLevel: 6,
    reorderThreshold: 2,
    unit: 'packs',
    unitCost: 160,
    supplier: 'Amazon Business'
  },
  {
    id: 'con-20',
    propertyId: 'prop-1',
    roomId: 'master-bed',
    subLocation: 'King Bed & Nightstands',
    name: 'Lavender Pillow Mist & Sleep Mask Amenity Kit',
    category: 'Guest Welcome Kit',
    currentQty: 3,
    parLevel: 4,
    reorderThreshold: 2,
    unit: 'kits',
    unitCost: 210,
    supplier: 'Forest Essentials'
  },
  {
    id: 'con-5',
    propertyId: 'prop-2',
    roomId: 'master-bed',
    subLocation: 'Sliding Wardrobe',
    name: '300TC Percale King Bed Linen & Duvet Set',
    category: 'Linens & Bedding',
    currentQty: 3,
    parLevel: 3,
    reorderThreshold: 1,
    unit: 'sets',
    unitCost: 1850,
    supplier: 'LinenHouse Hospitality'
  },
  // Guest Bedroom 1
  {
    id: 'con-6',
    propertyId: 'prop-1',
    roomId: 'guest-bed-1',
    subLocation: 'Wall Almirah',
    name: 'Queen Cotton Bedsheet & Pillowcase Pair',
    category: 'Linens & Bedding',
    currentQty: 3,
    parLevel: 4,
    reorderThreshold: 2,
    unit: 'sets',
    unitCost: 1450,
    supplier: 'LinenHouse Hospitality'
  },
  {
    id: 'con-7',
    propertyId: 'prop-2',
    roomId: 'guest-bed-1',
    subLocation: 'Wall Almirah',
    name: 'Spare Microfiber Pillow Protectors (Zippered)',
    category: 'Linens & Bedding',
    currentQty: 1,
    parLevel: 4,
    reorderThreshold: 2,
    unit: 'pcs',
    unitCost: 280,
    supplier: 'Amazon Business'
  },
  // Guest Bedroom 2 (3BHK only)
  {
    id: 'con-8',
    propertyId: 'prop-1',
    roomId: 'guest-bed-2',
    subLocation: 'Wall Almirah',
    name: 'Twin Bed Linen & Fleece Throw Set',
    category: 'Linens & Bedding',
    currentQty: 2,
    parLevel: 3,
    reorderThreshold: 1,
    unit: 'sets',
    unitCost: 1200,
    supplier: 'LinenHouse Hospitality'
  },
  // Kitchen & Utility
  {
    id: 'con-9',
    propertyId: 'prop-1',
    roomId: 'kitchen',
    subLocation: 'Countertop & Appliances',
    name: 'Nespresso Compatible Coffee Pods (Pack of 10)',
    category: 'Kitchen & Pantry',
    currentQty: 0,
    parLevel: 4,
    reorderThreshold: 2,
    unit: 'boxes',
    unitCost: 550,
    supplier: 'Blue Tokai / Zepto'
  },
  {
    id: 'con-10',
    propertyId: 'prop-1',
    roomId: 'kitchen',
    subLocation: 'Under-Sink & Pantry',
    name: 'Dishwasher All-in-One Tablets',
    category: 'Cleaning Supplies',
    currentQty: 14,
    parLevel: 20,
    reorderThreshold: 8,
    unit: 'tabs',
    unitCost: 28,
    supplier: 'Blinkit'
  },
  {
    id: 'con-11',
    propertyId: 'prop-2',
    roomId: 'kitchen',
    subLocation: 'Countertop & Appliances',
    name: 'South Indian Drip Coffee & Organic Tea Assortment',
    category: 'Kitchen & Pantry',
    currentQty: 2,
    parLevel: 6,
    reorderThreshold: 3,
    unit: 'boxes',
    unitCost: 240,
    supplier: 'Zepto'
  },
  {
    id: 'con-12',
    propertyId: 'prop-2',
    roomId: 'kitchen',
    subLocation: 'Utility & Laundry Corner',
    name: 'Laundry Detergent Liquid Pods',
    category: 'Cleaning Supplies',
    currentQty: 0,
    parLevel: 15,
    reorderThreshold: 5,
    unit: 'pods',
    unitCost: 35,
    supplier: 'Blinkit'
  },
  // Bathrooms
  {
    id: 'con-13',
    propertyId: 'prop-1',
    roomId: 'bathrooms',
    subLocation: 'Linen Rack',
    name: 'Luxury Bath Towels (600 GSM White)',
    category: 'Bathroom & Toiletries',
    currentQty: 3,
    parLevel: 8,
    reorderThreshold: 4,
    unit: 'pcs',
    unitCost: 480,
    supplier: 'LinenHouse Hospitality'
  },
  {
    id: 'con-14',
    propertyId: 'prop-1',
    roomId: 'bathrooms',
    subLocation: 'Shower & Wet Zone',
    name: 'Artisanal Body Wash & Shampoo Dispenser Refill (500ml)',
    category: 'Bathroom & Toiletries',
    currentQty: 2,
    parLevel: 4,
    reorderThreshold: 2,
    unit: 'bottles',
    unitCost: 390,
    supplier: 'Forest Essentials'
  },
  {
    id: 'con-15',
    propertyId: 'prop-1',
    roomId: 'bathrooms',
    subLocation: 'Vanity & Mirror Cabinet',
    name: '3-Ply Bamboo Toilet Tissue Rolls',
    category: 'Bathroom & Toiletries',
    currentQty: 9,
    parLevel: 12,
    reorderThreshold: 5,
    unit: 'rolls',
    unitCost: 45,
    supplier: 'Blinkit'
  },
  {
    id: 'con-16',
    propertyId: 'prop-2',
    roomId: 'bathrooms',
    subLocation: 'Linen Rack',
    name: 'Luxury Bath Towels (600 GSM White)',
    category: 'Bathroom & Toiletries',
    currentQty: 6,
    parLevel: 6,
    reorderThreshold: 3,
    unit: 'pcs',
    unitCost: 480,
    supplier: 'LinenHouse Hospitality'
  },
  // Balcony & Outdoor
  {
    id: 'con-17',
    propertyId: 'prop-1',
    roomId: 'balcony',
    subLocation: 'Pergola Seating',
    name: 'Citronella Outdoor Mosquito Repellent Candles',
    category: 'Outdoor & Utility',
    currentQty: 1,
    parLevel: 4,
    reorderThreshold: 2,
    unit: 'jars',
    unitCost: 220,
    supplier: 'Blinkit'
  },
  {
    id: 'con-18',
    propertyId: 'prop-2',
    roomId: 'balcony',
    subLocation: 'Planters & Lighting',
    name: 'Microfiber Glass & Railing Cleaning Cloths',
    category: 'Cleaning Supplies',
    currentQty: 5,
    parLevel: 6,
    reorderThreshold: 2,
    unit: 'pcs',
    unitCost: 85,
    supplier: 'Amazon Business'
  }
];

const INITIAL_ASSETS: AssetItem[] = [
  // Living & Dining Room
  {
    id: 'ast-1',
    propertyId: 'prop-1',
    roomId: 'living',
    subLocation: 'Media & TV Unit',
    name: 'Sony Bravia 55" 4K Smart Google TV',
    brandModel: 'Sony KD-55X74L',
    purchaseDate: '2024-08-15',
    purchaseCost: 54900,
    warrantyExpiry: '2027-08-15',
    serialId: 'SNY-BRV-8841',
    condition: 'Excellent',
    notes: 'Wall-mounted, Netflix & Prime logged into Guest Profile.',
    repairEstimate: 0
  },
  {
    id: 'ast-2',
    propertyId: 'prop-1',
    roomId: 'living',
    subLocation: '6-Seater Dining Zone',
    name: '6-Seater Solid Teak Dining Table & Bouclé Chairs',
    brandModel: 'Urban Ladder Malmö',
    purchaseDate: '2024-05-10',
    purchaseCost: 48500,
    warrantyExpiry: '2027-05-10',
    serialId: 'UL-DIN-3012',
    condition: 'Good',
    notes: 'Tempered glass top protector placed.',
    repairEstimate: 0
  },
  {
    id: 'ast-16',
    propertyId: 'prop-1',
    roomId: 'living',
    subLocation: 'Sofa & Lounge Seating',
    name: 'L-Shaped Linen Sectional Sofa & Velvet Cushions',
    brandModel: 'Pepperfry Casa',
    purchaseDate: '2024-05-12',
    purchaseCost: 62000,
    warrantyExpiry: '2027-05-12',
    serialId: 'PPF-SOF-9912',
    condition: 'Excellent',
    notes: 'Fabric Scotchgard protected.',
    repairEstimate: 0
  },
  {
    id: 'ast-3',
    propertyId: 'prop-2',
    roomId: 'living',
    subLocation: 'Media & TV Unit',
    name: 'LG 43" 4K UHD Smart WebOS TV',
    brandModel: 'LG 43UR7500PSC',
    purchaseDate: '2024-09-12',
    purchaseCost: 32900,
    warrantyExpiry: '2027-09-12',
    serialId: 'LG-TV-5521',
    condition: 'Excellent',
    notes: 'Magic Remote with protective silicone sleeve.',
    repairEstimate: 0
  },
  // Master Bedroom
  {
    id: 'ast-4',
    propertyId: 'prop-1',
    roomId: 'master-bed',
    subLocation: 'King Bed & Nightstands',
    name: 'King Orthopedic Memory Foam Mattress + Upholstered Bed',
    brandModel: 'Wakefit Plus 8-inch',
    purchaseDate: '2024-05-01',
    purchaseCost: 29500,
    warrantyExpiry: '2031-05-01',
    serialId: 'WKF-KNG-1102',
    condition: 'Excellent',
    notes: 'Waterproof zippered mattress encasement installed.',
    repairEstimate: 0
  },
  {
    id: 'ast-17',
    propertyId: 'prop-1',
    roomId: 'master-bed',
    subLocation: 'Sliding Wardrobe',
    name: 'Godrej Electronic Digital Safe Locker (15L)',
    brandModel: 'Godrej NX Pro Biometric',
    purchaseDate: '2024-06-10',
    purchaseCost: 8900,
    warrantyExpiry: '2027-06-10',
    serialId: 'GDJ-SAF-4410',
    condition: 'Excellent',
    notes: 'Bolted inside left wardrobe compartment; reset instructions laminated.',
    repairEstimate: 0
  },
  {
    id: 'ast-18',
    propertyId: 'prop-1',
    roomId: 'master-bed',
    subLocation: 'Sliding Wardrobe',
    name: 'Philips Steam Iron + Foldable Ironing Board + 16 Wooden Hangers',
    brandModel: 'Philips GC1905',
    purchaseDate: '2024-07-18',
    purchaseCost: 3400,
    warrantyExpiry: '2026-07-18',
    serialId: 'PHL-IRN-1092',
    condition: 'Good',
    notes: 'Stored in tall utility section of Sliding Wardrobe.',
    repairEstimate: 0
  },
  {
    id: 'ast-5',
    propertyId: 'prop-2',
    roomId: 'master-bed',
    subLocation: 'King Bed & Nightstands',
    name: 'Daikin 1.5 Ton 5-Star Inverter Split AC',
    brandModel: 'Daikin MTKM50U',
    purchaseDate: '2024-03-30',
    purchaseCost: 45500,
    warrantyExpiry: '2029-03-30',
    serialId: 'DKN-AC-8812',
    condition: 'Good',
    notes: 'Indoor coil & filter jet-washed in Nov 2026.',
    repairEstimate: 0
  },
  // Guest Bedroom 1
  {
    id: 'ast-6',
    propertyId: 'prop-1',
    roomId: 'guest-bed-1',
    subLocation: 'Work Desk Corner',
    name: 'Ergonomic Work Desk + Mesh Office Chair + Deco Wi-Fi Node',
    brandModel: 'Urban Ladder Apollo',
    purchaseDate: '2024-04-18',
    purchaseCost: 18500,
    warrantyExpiry: '2027-04-18',
    serialId: 'UL-DSK-7731',
    condition: 'Good',
    notes: 'Includes TP-Link Deco mesh node & warm task lamp.',
    repairEstimate: 0
  },
  {
    id: 'ast-19',
    propertyId: 'prop-1',
    roomId: 'guest-bed-1',
    subLocation: 'Wall Almirah',
    name: 'Foldable Luggage Rack + 12 Anti-Slip Velvet Hangers',
    brandModel: 'IKEA Mulig',
    purchaseDate: '2024-06-05',
    purchaseCost: 2600,
    warrantyExpiry: 'N/A',
    serialId: 'IKA-LUG-2231',
    condition: 'Good',
    notes: 'Stored neatly inside Wall Almirah.',
    repairEstimate: 0
  },
  {
    id: 'ast-7',
    propertyId: 'prop-2',
    roomId: 'guest-bed-1',
    subLocation: 'Queen Bed & Side Tables',
    name: 'Queen Sheesham Bed + Spring Mattress',
    brandModel: 'Pepperfry Amberville',
    purchaseDate: '2024-06-22',
    purchaseCost: 24500,
    warrantyExpiry: '2027-06-22',
    serialId: 'PPF-QN-4019',
    condition: 'Good',
    notes: 'Clean and verified.',
    repairEstimate: 0
  },
  // Guest Bedroom 2 (3BHK only)
  {
    id: 'ast-8',
    propertyId: 'prop-1',
    roomId: 'guest-bed-2',
    subLocation: 'Twin Daybed & Window',
    name: 'Twin Daybed with Trundle + Blackout Curtains',
    brandModel: 'IKEA Hemnes',
    purchaseDate: '2024-07-04',
    purchaseCost: 22900,
    warrantyExpiry: '2026-07-04',
    serialId: 'IKA-HMN-6610',
    condition: 'Good',
    notes: 'Ideal for kids or solo guests.',
    repairEstimate: 0
  },
  // Kitchen & Utility
  {
    id: 'ast-9',
    propertyId: 'prop-1',
    roomId: 'kitchen',
    subLocation: 'Utility & Laundry Corner',
    name: 'Bosch 7kg Front Load Washing Machine',
    brandModel: 'Bosch WAJ2416SIN',
    purchaseDate: '2024-02-10',
    purchaseCost: 31500,
    warrantyExpiry: '2028-02-10',
    serialId: 'BSH-WM-9021',
    condition: 'Excellent',
    notes: 'Drum descaled monthly.',
    repairEstimate: 0
  },
  {
    id: 'ast-10',
    propertyId: 'prop-1',
    roomId: 'kitchen',
    subLocation: 'Overhead Cabinets',
    name: '24-Piece Ceramic Dinnerware & Wine Glass Set',
    brandModel: 'Clay Craft Studio',
    purchaseDate: '2024-06-15',
    purchaseCost: 4200,
    warrantyExpiry: 'N/A',
    serialId: 'CLC-CUT-0912',
    condition: 'Damaged',
    notes: '2 dessert spoons and 1 stemless wine glass chipped/missing after checkout.',
    repairEstimate: 850
  },
  {
    id: 'ast-11',
    propertyId: 'prop-2',
    roomId: 'kitchen',
    subLocation: 'Countertop & Appliances',
    name: 'DeLonghi Dedica Espresso Machine',
    brandModel: 'DeLonghi EC685.M',
    purchaseDate: '2024-10-05',
    purchaseCost: 21500,
    warrantyExpiry: '2026-10-05',
    serialId: 'DLG-ESP-2094',
    condition: 'Good',
    notes: 'Tamper and milk frothing pitcher kept in drawer.',
    repairEstimate: 0
  },
  // Bathrooms
  {
    id: 'ast-12',
    propertyId: 'prop-1',
    roomId: 'bathrooms',
    subLocation: 'Shower & Wet Zone',
    name: 'AO Smith 25L 5-Star Storage Water Heater (Master Bath)',
    brandModel: 'AO Smith HSE-VAS-X-025',
    purchaseDate: '2024-03-14',
    purchaseCost: 11800,
    warrantyExpiry: '2029-03-14',
    serialId: 'AOS-GYS-2201',
    condition: 'Excellent',
    notes: 'Temperature preset to 55°C.',
    repairEstimate: 0
  },
  {
    id: 'ast-13',
    propertyId: 'prop-2',
    roomId: 'bathrooms',
    subLocation: 'Vanity & Mirror Cabinet',
    name: 'Philips 1800W Ionic Hair Dryer (Wall-Mounted)',
    brandModel: 'Philips HP8232/00',
    purchaseDate: '2024-08-20',
    purchaseCost: 2490,
    warrantyExpiry: '2026-08-20',
    serialId: 'PHL-HDR-7712',
    condition: 'Good',
    notes: 'Stored in vanity drawer.',
    repairEstimate: 0
  },
  // Balcony & Outdoor
  {
    id: 'ast-14',
    propertyId: 'prop-1',
    roomId: 'balcony',
    subLocation: 'Utility Railing',
    name: 'Luminous Pure Sine Wave Inverter + 150Ah Battery',
    brandModel: 'Luminous Zelio+ 1100',
    purchaseDate: '2023-11-20',
    purchaseCost: 18500,
    warrantyExpiry: '2026-11-20',
    serialId: 'LUM-ZEL-3310',
    condition: 'Needs Repair',
    notes: 'Beeping low-distilled-water/overload alarm during power cut yesterday.',
    repairEstimate: 1200
  },
  {
    id: 'ast-15',
    propertyId: 'prop-2',
    roomId: 'balcony',
    subLocation: 'Pergola Seating',
    name: '2-Seater All-Weather Rattan Bistro Set',
    brandModel: 'HomeTown Patio',
    purchaseDate: '2024-05-19',
    purchaseCost: 9800,
    warrantyExpiry: '2026-05-19',
    serialId: 'HT-PAT-1190',
    condition: 'Good',
    notes: 'Outdoor cushions stored indoors when raining.',
    repairEstimate: 0
  }
];

const CONSUMABLE_CATEGORIES = [
  'Bathroom & Toiletries',
  'Kitchen & Pantry',
  'Linens & Bedding',
  'Cleaning Supplies',
  'Guest Welcome Kit',
  'Ambience & Scent',
  'Outdoor & Utility'
];

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

const formatINR = (amount: number) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(amount);
};

const getConsumableStatus = (item: ConsumableItem): 'Out of Stock' | 'Low Stock' | 'Healthy' => {
  if (item.currentQty === 0) return 'Out of Stock';
  if (item.currentQty <= item.reorderThreshold) return 'Low Stock';
  return 'Healthy';
};

const isWarrantyActive = (expiry: string) => {
  if (!expiry || expiry === 'N/A') return null;
  return new Date(expiry) >= new Date('2026-12-10');
};

const RoomIcon = ({ type, className = 'w-4 h-4' }: { type: string; className?: string }) => {
  switch (type) {
    case 'sofa':
      return <Sofa className={className} />;
    case 'bed-double':
      return <BedDouble className={className} />;
    case 'bed-single':
      return <BedSingle className={className} />;
    case 'utensils':
      return <UtensilsCrossed className={className} />;
    case 'bath':
      return <Bath className={className} />;
    case 'sun':
      return <Sun className={className} />;
    default:
      return <DoorOpen className={className} />;
  }
};

// ============================================================================
// MAIN APPLICATION COMPONENT
// ============================================================================

export default function App() {
  // Global Property & Navigation State
  const [selectedPropertyId, setSelectedPropertyId] = useState('prop-1'); // 'all' | 'prop-1' | 'prop-2'
  // activeView: 'overview' | 'reorder' | 'turnover' | 'room'
  const [activeView, setActiveView] = useState('room');
  const [activeRoomId, setActiveRoomId] = useState('master-bed');
  // activeSubSection: 'all' | 'assets' | 'consumables'
  const [activeSubSection, setActiveSubSection] = useState('all');
  // Spot / Furniture Sub-location Filtering & Grouping State
  const [selectedSpotFilter, setSelectedSpotFilter] = useState('ALL');
  const [groupBySpot, setGroupBySpot] = useState(true);
  const [collapsedSpots, setCollapsedSpots] = useState<Record<string, boolean>>({});

  // Expanded rooms in the left tree
  const [expandedRoomIds, setExpandedRoomIds] = useState(['master-bed', 'living', 'kitchen']);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Search State
  const [searchQuery, setSearchQuery] = useState('');

  // Core Inventory State
  const [rooms, setRooms] = useState(INITIAL_ROOMS);
  const [consumables, setConsumables] = useState(INITIAL_CONSUMABLES);
  const [assets, setAssets] = useState(INITIAL_ASSETS);

  // Modals & Drawers
  const [selectedAsset, setSelectedAsset] = useState<AssetItem | null>(null);
  const [addModalConfig, setAddModalConfig] = useState<AddModalConfig | null>(null); // { type: 'asset' | 'consumable', roomId, subLocation }
  const [showAddRoomModal, setShowAddRoomModal] = useState(false);
  const [copiedReorderList, setCopiedReorderList] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Turnover Inspection State
  const [turnoverPropertyId, setTurnoverPropertyId] = useState('prop-1');
  const [turnoverStep, setTurnoverStep] = useState(0);
  const [inspectionAssetChecks, setInspectionAssetChecks] = useState<Record<string, AssetCheck>>({});
  const [inspectionConsumableUsage, setInspectionConsumableUsage] = useState<Record<string, number>>({});
  const [turnoverCompleted, setTurnoverCompleted] = useState(false);

  // Reset spot filter whenever room changes
  useEffect(() => {
    setSelectedSpotFilter('ALL');
  }, [activeRoomId, selectedPropertyId]);

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  // Visible Rooms based on Selected Property
  const visibleRooms = useMemo(() => {
    return rooms.filter((room) =>
      selectedPropertyId === 'all' ? true : room.properties.includes(selectedPropertyId)
    );
  }, [rooms, selectedPropertyId]);

  // Property-scoped Inventory
  const propertyConsumables = useMemo(() => {
    return consumables.filter((item) =>
      selectedPropertyId === 'all' ? true : item.propertyId === selectedPropertyId
    );
  }, [consumables, selectedPropertyId]);

  const propertyAssets = useMemo(() => {
    return assets.filter((item) =>
      selectedPropertyId === 'all' ? true : item.propertyId === selectedPropertyId
    );
  }, [assets, selectedPropertyId]);

  // Room-level Stats Helper
  const roomStatsMap = useMemo(() => {
    const map: Record<string, RoomStats> = {};
    visibleRooms.forEach((room) => {
      const rAssets = propertyAssets.filter((a) => a.roomId === room.id);
      const rConsumables = propertyConsumables.filter((c) => c.roomId === room.id);
      const lowConsumables = rConsumables.filter((c) => getConsumableStatus(c) !== 'Healthy');
      const damagedAssets = rAssets.filter(
        (a) => a.condition === 'Needs Repair' || a.condition === 'Damaged'
      );
      const totalAssetValue = rAssets.reduce((sum, a) => sum + Number(a.purchaseCost || 0), 0);
      const totalItems = rAssets.length + rConsumables.length;
      const issueCount = lowConsumables.length + damagedAssets.length;
      const healthScore =
        totalItems === 0 ? 100 : Math.max(0, Math.round(((totalItems - issueCount) / totalItems) * 100));

      const uniqueSpots = new Set([
        ...rAssets.map((a) => a.subLocation || 'General Room Area'),
        ...rConsumables.map((c) => c.subLocation || 'General Room Area')
      ]);

      map[room.id] = {
        assetsCount: rAssets.length,
        consumablesCount: rConsumables.length,
        totalItems,
        spotsCount: uniqueSpots.size,
        lowConsumablesCount: lowConsumables.length,
        damagedAssetsCount: damagedAssets.length,
        hasCriticalAlert:
          damagedAssets.length > 0 || rConsumables.some((c) => c.currentQty === 0),
        hasWarningAlert: lowConsumables.length > 0,
        totalAssetValue,
        healthScore
      };
    });
    return map;
  }, [visibleRooms, propertyAssets, propertyConsumables]);

  // Global Portfolio KPIs
  const kpis = useMemo(() => {
    const totalAssetValue = propertyAssets.reduce((acc, item) => acc + Number(item.purchaseCost || 0), 0);
    const lowOrOutConsumables = propertyConsumables.filter(
      (item) => getConsumableStatus(item) !== 'Healthy'
    );
    const outOfStockCount = propertyConsumables.filter((item) => item.currentQty === 0).length;
    const maintenanceIssues = propertyAssets.filter(
      (item) => item.condition === 'Needs Repair' || item.condition === 'Damaged'
    );

    return {
      totalAssetValue,
      totalAssetsCount: propertyAssets.length,
      lowOrOutCount: lowOrOutConsumables.length,
      outOfStockCount,
      maintenanceIssuesCount: maintenanceIssues.length,
      lowOrOutConsumables,
      maintenanceIssues
    };
  }, [propertyAssets, propertyConsumables]);

  // Reorder List Items
  const reorderItems = useMemo(() => {
    return propertyConsumables
      .filter((item) => item.currentQty < item.parLevel)
      .map((item) => {
        const qtyNeeded = item.parLevel - item.currentQty;
        return {
          ...item,
          qtyNeeded,
          estimatedTotal: qtyNeeded * item.unitCost
        };
      });
  }, [propertyConsumables]);

  const reorderGrandTotal = useMemo(
    () => reorderItems.reduce((sum, item) => sum + item.estimatedTotal, 0),
    [reorderItems]
  );

  // Left Nav Tree Selection Handlers
  const handleSelectRoomSubsection = (roomId: string, subSection = 'all', spotName = 'ALL') => {
    setActiveView('room');
    setActiveRoomId(roomId);
    setActiveSubSection(subSection);
    setSelectedSpotFilter(spotName);
    if (!expandedRoomIds.includes(roomId)) {
      setExpandedRoomIds((prev) => [...prev, roomId]);
    }
    setMobileNavOpen(false);
  };

  const toggleRoomAccordion = (roomId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedRoomIds((prev) =>
      prev.includes(roomId) ? prev.filter((id) => id !== roomId) : [...prev, roomId]
    );
  };

  const toggleSpotCollapse = (spotKey: string) => {
    setCollapsedSpots((prev) => ({
      ...prev,
      [spotKey]: !prev[spotKey]
    }));
  };

  // Property Change Handler
  const handlePropertySwitch = (newPropId: string) => {
    setSelectedPropertyId(newPropId);
    if (newPropId !== 'all') {
      const validRooms = rooms.filter((r) => r.properties.includes(newPropId));
      if (activeView === 'room' && !validRooms.some((r) => r.id === activeRoomId)) {
        setActiveRoomId(validRooms[0]?.id || 'living');
      }
    }
  };

  // Consumable & Asset Mutations
  const handleAdjustConsumable = (id: string, delta: number) => {
    setConsumables((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, currentQty: Math.max(0, item.currentQty + delta) } : item
      )
    );
  };

  const handleRestockToPar = (id: string) => {
    const target = consumables.find((c) => c.id === id);
    if (!target) return;
    setConsumables((prev) =>
      prev.map((item) => (item.id === id ? { ...item, currentQty: item.parLevel } : item))
    );
    triggerToast(`Restocked "${target.name}" to Par (${target.parLevel} ${target.unit})`);
  };

  const handleUpdateAsset = (updatedAsset: AssetItem) => {
    setAssets((prev) => prev.map((a) => (a.id === updatedAsset.id ? updatedAsset : a)));
    setSelectedAsset(null);
    triggerToast(
      `Updated "${updatedAsset.name}" (${updatedAsset.condition} • ${updatedAsset.subLocation})`
    );
  };

  const handleAddNewItem = (type: 'consumable' | 'asset', payload: AddItemPayload) => {
    const cleanSubLocation = (payload.subLocation || '').trim() || 'General Room Area';
    if (type === 'consumable') {
      const newCon: ConsumableItem = {
        id: `con-${Date.now()}`,
        propertyId: payload.propertyId,
        roomId: payload.roomId,
        subLocation: cleanSubLocation,
        name: payload.name,
        category: payload.category || CONSUMABLE_CATEGORIES[0],
        currentQty: Number(payload.currentQty),
        parLevel: Number(payload.parLevel),
        reorderThreshold: Math.max(1, Math.floor(Number(payload.parLevel) * 0.4)),
        unit: payload.unit || 'pcs',
        unitCost: Number(payload.unitCost),
        supplier: payload.supplier || 'Blinkit / Local Vendor'
      };
      setConsumables((prev) => [newCon, ...prev]);
      triggerToast(`Added "${newCon.name}" to ${cleanSubLocation}`);
    } else {
      const newAst: AssetItem = {
        id: `ast-${Date.now()}`,
        propertyId: payload.propertyId,
        roomId: payload.roomId,
        subLocation: cleanSubLocation,
        name: payload.name,
        brandModel: payload.brandModel || 'Standard Model',
        purchaseDate: payload.purchaseDate || '2026-12-10',
        purchaseCost: Number(payload.purchaseCost),
        warrantyExpiry: payload.warrantyExpiry || 'N/A',
        serialId: payload.serialId || `TAG-${Math.floor(1000 + Math.random() * 9000)}`,
        condition: payload.condition || 'Excellent',
        notes: payload.notes || 'Added to room asset register.',
        repairEstimate: 0
      };
      setAssets((prev) => [newAst, ...prev]);
      triggerToast(`Registered "${newAst.name}" under ${cleanSubLocation}`);
    }
    setAddModalConfig(null);
  };

  const handleAddNewRoom = (roomName: string, iconKey: string, propScope: string) => {
    const slug = `${roomName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString().slice(-3)}`;
    const newRoom = {
      id: slug,
      name: roomName.trim(),
      icon: iconKey,
      properties: propScope === 'all' ? ['prop-1', 'prop-2'] : [propScope]
    };
    setRooms((prev) => [...prev, newRoom]);
    setShowAddRoomModal(false);
    handleSelectRoomSubsection(slug, 'all');
    triggerToast(`Created new room "${newRoom.name}"`);
  };

  const handleCopyReorderList = () => {
    const propName =
      selectedPropertyId === 'all'
        ? 'All Airbnb Properties'
        : PROPERTIES.find((p) => p.id === selectedPropertyId)?.name;

    const lines = [
      `🛒 *AIRBNB RESTOCK ORDER* — ${propName}`,
      `Date: 10 Dec 2026`,
      `----------------------------------------`,
      ...reorderItems.map((item, idx) => {
        const roomName = rooms.find((r) => r.id === item.roomId)?.name || 'Room';
        return `${idx + 1}. ${item.name} [${roomName} • ${item.subLocation}]\n   Need: *${item.qtyNeeded} ${item.unit}* (In stock: ${item.currentQty}/${item.parLevel}) • Est: ${formatINR(item.estimatedTotal)}`;
      }),
      `----------------------------------------`,
      `*Estimated Total:* ${formatINR(reorderGrandTotal)}`
    ];

    navigator.clipboard?.writeText(lines.join('\n'));
    setCopiedReorderList(true);
    triggerToast('Shopping list copied for WhatsApp / Blinkit!');
    setTimeout(() => setCopiedReorderList(false), 2500);
  };

  // Start Turnover Mode
  const startTurnoverMode = (propId: string) => {
    const targetProp = propId && propId !== 'all' ? propId : 'prop-1';
    setTurnoverPropertyId(targetProp);
    setTurnoverStep(0);
    setInspectionAssetChecks({});
    setInspectionConsumableUsage({});
    setTurnoverCompleted(false);
    setActiveView('turnover');
    setMobileNavOpen(false);
  };

  const handleCompleteTurnover = () => {
    setConsumables((prev) =>
      prev.map((item) => {
        if (item.propertyId !== turnoverPropertyId) return item;
        const used = inspectionConsumableUsage[item.id] || 0;
        if (used <= 0) return item;
        return { ...item, currentQty: Math.max(0, item.currentQty - used) };
      })
    );

    setAssets((prev) =>
      prev.map((asset) => {
        if (asset.propertyId !== turnoverPropertyId) return asset;
        const check = inspectionAssetChecks[asset.id];
        if (check && check.status === 'Flagged') {
          return {
            ...asset,
            condition: 'Needs Repair',
            notes: check.note
              ? `[Checkout Flag • ${asset.subLocation}] ${check.note}`
              : `[Checkout Flag • ${asset.subLocation}] Flagged during guest turnover inspection.`
          };
        }
        return asset;
      })
    );

    setTurnoverCompleted(true);
    triggerToast('Turnover inspection synced! Inventory & alerts updated.');
  };

  const getRoomName = (roomId: string) => rooms.find((r) => r.id === roomId)?.name || 'Room';
  const getPropertyBadgeName = (propId: string) =>
    PROPERTIES.find((p) => p.id === propId)?.shortName || 'Property';

  // Active Room Data (when activeView === 'room')
  const currentRoomObj = rooms.find((r) => r.id === activeRoomId) || visibleRooms[0];
  const currentRoomStats = roomStatsMap[currentRoomObj?.id] || {
    assetsCount: 0,
    consumablesCount: 0,
    totalItems: 0,
    spotsCount: 0,
    totalAssetValue: 0,
    healthScore: 100
  };

  // Base items in the active room (respecting subsection & search, before spot chip filter)
  const roomBaseAssets = useMemo(() => {
    if (!currentRoomObj) return [];
    if (activeSubSection === 'consumables') return [];
    return propertyAssets.filter((a) => {
      const matchesRoom = a.roomId === currentRoomObj.id;
      const matchesSearch =
        !searchQuery ||
        a.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        a.brandModel.toLowerCase().includes(searchQuery.toLowerCase()) ||
        a.serialId.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (a.subLocation || '').toLowerCase().includes(searchQuery.toLowerCase());
      return matchesRoom && matchesSearch;
    });
  }, [propertyAssets, currentRoomObj, activeSubSection, searchQuery]);

  const roomBaseConsumables = useMemo(() => {
    if (!currentRoomObj) return [];
    if (activeSubSection === 'assets') return [];
    return propertyConsumables.filter((c) => {
      const matchesRoom = c.roomId === currentRoomObj.id;
      const matchesSearch =
        !searchQuery ||
        c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (c.subLocation || '').toLowerCase().includes(searchQuery.toLowerCase());
      return matchesRoom && matchesSearch;
    });
  }, [propertyConsumables, currentRoomObj, activeSubSection, searchQuery]);

  // Unique Spot / Furniture Zones in the active room (for filter chips)
  const roomSpotChips = useMemo(() => {
    const counts: Record<string, number> = {};
    roomBaseAssets.forEach((a) => {
      const spot = a.subLocation || 'General Room Area';
      counts[spot] = (counts[spot] || 0) + 1;
    });
    roomBaseConsumables.forEach((c) => {
      const spot = c.subLocation || 'General Room Area';
      counts[spot] = (counts[spot] || 0) + 1;
    });
    return Object.entries(counts).map(([name, count]) => ({ name, count }));
  }, [roomBaseAssets, roomBaseConsumables]);

  // Final filtered assets & consumables after applying selectedSpotFilter
  const roomFilteredAssets = useMemo(() => {
    if (selectedSpotFilter === 'ALL') return roomBaseAssets;
    return roomBaseAssets.filter(
      (a) => (a.subLocation || 'General Room Area') === selectedSpotFilter
    );
  }, [roomBaseAssets, selectedSpotFilter]);

  const roomFilteredConsumables = useMemo(() => {
    if (selectedSpotFilter === 'ALL') return roomBaseConsumables;
    return roomBaseConsumables.filter(
      (c) => (c.subLocation || 'General Room Area') === selectedSpotFilter
    );
  }, [roomBaseConsumables, selectedSpotFilter]);

  // Spot-grouped structure for "Group by: Spot / Furniture" view
  const groupedSpotSections = useMemo(() => {
    const map: Record<string, SpotGroup> = {};
    roomFilteredAssets.forEach((a) => {
      const spot = a.subLocation || 'General Room Area';
      if (!map[spot]) map[spot] = { spotName: spot, assets: [], consumables: [] };
      map[spot].assets.push(a);
    });
    roomFilteredConsumables.forEach((c) => {
      const spot = c.subLocation || 'General Room Area';
      if (!map[spot]) map[spot] = { spotName: spot, assets: [], consumables: [] };
      map[spot].consumables.push(c);
    });

    return Object.values(map).map((group) => {
      const assetValue = group.assets.reduce((sum, a) => sum + Number(a.purchaseCost || 0), 0);
      const lowStockCount = group.consumables.filter(
        (c) => getConsumableStatus(c) !== 'Healthy'
      ).length;
      const issueAssetsCount = group.assets.filter(
        (a) => a.condition === 'Needs Repair' || a.condition === 'Damaged'
      ).length;
      return {
        ...group,
        totalItems: group.assets.length + group.consumables.length,
        assetValue,
        lowStockCount,
        issueAssetsCount
      };
    });
  }, [roomFilteredAssets, roomFilteredConsumables]);

  // ============================================================================
  // REUSABLE CARD RENDERERS FOR ASSETS & CONSUMABLES
  // ============================================================================
  const renderAssetCard = (asset: AssetItem, showSpotBadge = true) => {
    const warrantyOk = isWarrantyActive(asset.warrantyExpiry);
    const condStyle =
      ({
        Excellent: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        Good: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        'Needs Repair': 'bg-amber-50 text-amber-800 border-amber-200',
        Damaged: 'bg-rose-50 text-rose-700 border-rose-200'
      } as Record<string, string>)[asset.condition] || 'bg-slate-100 text-slate-700 border-slate-200';

    return (
      <div
        key={asset.id}
        onClick={() => setSelectedAsset(asset)}
        className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 hover:border-slate-400 transition-all cursor-pointer group flex flex-col justify-between shadow-2xs"
      >
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${condStyle}`}
              >
                {asset.condition}
              </span>
              {showSpotBadge && asset.subLocation && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200/80">
                  <MapPin className="w-3 h-3" />
                  {asset.subLocation}
                </span>
              )}
              {selectedPropertyId === 'all' && (
                <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 text-slate-600">
                  {getPropertyBadgeName(asset.propertyId)}
                </span>
              )}
            </div>
            <span className="text-[11px] font-mono text-slate-400">#{asset.serialId}</span>
          </div>

          <h3 className="font-bold text-slate-900 text-sm sm:text-base group-hover:text-[#FF385C] transition-colors">
            {asset.name}
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Brand/Model:{' '}
            <strong className="font-medium text-slate-700">{asset.brandModel}</strong> •
            Purchased: {asset.purchaseDate}
          </p>

          <p className="mt-3 text-xs text-slate-600 bg-slate-50 rounded-xl p-2.5 border border-slate-100 line-clamp-2">
            {asset.notes}
          </p>
        </div>

        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
          <div>
            <span className="text-slate-400">Value: </span>
            <strong className="text-slate-900">{formatINR(asset.purchaseCost)}</strong>
          </div>

          <div className="flex items-center gap-3">
            {warrantyOk !== null && (
              <span
                className={`hidden sm:flex items-center gap-1 font-medium ${warrantyOk ? 'text-emerald-600' : 'text-slate-400'
                  }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                {warrantyOk ? `Warranty: ${asset.warrantyExpiry}` : 'Expired'}
              </span>
            )}
            <span className="text-[#FF385C] font-semibold flex items-center gap-0.5">
              Inspect / Move <ChevronRight className="w-3.5 h-3.5" />
            </span>
          </div>
        </div>
      </div>
    );
  };

  const renderConsumableCard = (item: ConsumableItem, showSpotBadge = true) => {
    const status = getConsumableStatus(item);
    const pct = Math.min(100, Math.round((item.currentQty / item.parLevel) * 100));
    const statusConfig = {
      'Out of Stock': {
        badge: 'bg-rose-50 text-rose-700 border-rose-200',
        bar: 'bg-rose-500'
      },
      'Low Stock': {
        badge: 'bg-amber-50 text-amber-800 border-amber-200',
        bar: 'bg-amber-500'
      },
      Healthy: {
        badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        bar: 'bg-emerald-500'
      }
    }[status];

    return (
      <div
        key={item.id}
        className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-col justify-between hover:border-slate-300 transition-all shadow-2xs"
      >
        <div>
          <div className="flex flex-wrap items-center justify-between gap-1.5 mb-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${statusConfig.badge}`}
              >
                {status}
              </span>
              {showSpotBadge && item.subLocation && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200/80">
                  <MapPin className="w-3 h-3" />
                  {item.subLocation}
                </span>
              )}
            </div>
            {selectedPropertyId === 'all' && (
              <span className="text-[11px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                {getPropertyBadgeName(item.propertyId)}
              </span>
            )}
          </div>

          <h3 className="font-bold text-slate-900 text-sm sm:text-base leading-snug">
            {item.name}
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            {item.category} • {formatINR(item.unitCost)} / {item.unit}
          </p>

          {/* Par-Level Progress Bar */}
          <div className="mt-4">
            <div className="flex items-baseline justify-between text-xs mb-1.5">
              <span className="text-slate-600 font-medium">
                Stock: <strong className="text-slate-900 text-sm">{item.currentQty}</strong> /{' '}
                {item.parLevel} {item.unit}
              </span>
              <span className="text-slate-400">Min ≤ {item.reorderThreshold}</span>
            </div>
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${statusConfig.bar}`}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        </div>

        <div className="mt-4 pt-3.5 border-t border-slate-100 flex items-center justify-between gap-2">
          <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 p-0.5">
            <button
              type="button"
              aria-label="Decrease stock"
              onClick={() => handleAdjustConsumable(item.id, -1)}
              disabled={item.currentQty === 0}
              className="w-7 h-7 rounded-lg flex items-center justify-center font-bold text-slate-700 hover:bg-white disabled:opacity-40 cursor-pointer"
            >
              -
            </button>
            <span className="px-2 text-xs font-bold text-slate-900">
              {item.currentQty} {item.unit}
            </span>
            <button
              type="button"
              aria-label="Increase stock"
              onClick={() => handleAdjustConsumable(item.id, 1)}
              className="w-7 h-7 rounded-lg flex items-center justify-center font-bold text-slate-700 hover:bg-white cursor-pointer"
            >
              +
            </button>
          </div>

          {item.currentQty < item.parLevel ? (
            <button
              type="button"
              onClick={() => handleRestockToPar(item.id)}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              Restock ({item.parLevel})
            </button>
          ) : (
            <span className="text-xs font-semibold text-emerald-600 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> At Par
            </span>
          )}
        </div>
      </div>
    );
  };

  // ============================================================================
  // REUSABLE LEFT NAVIGATION SIDEBAR CONTENT (DESKTOP + MOBILE DRAWER)
  // ============================================================================
  const renderSidebarContent = () => (
    <div className="flex flex-col h-full bg-white">
      {/* Brand Logo */}
      <div className="h-16 flex items-center justify-between px-5 border-b border-slate-200 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#FF385C] flex items-center justify-center text-white shadow-sm shadow-[#FF385C]/30">
            <Layers className="w-4 h-4" />
          </div>
          <div>
            <span className="font-bold text-sm tracking-tight text-slate-900 block leading-none">
              HostVault
            </span>
            <span className="text-[10px] font-semibold text-slate-400 tracking-wider uppercase">
              Airbnb Inventory OS
            </span>
          </div>
        </div>
        <button
          onClick={() => setMobileNavOpen(false)}
          className="md:hidden p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Top Property Switcher inside Left Nav */}
      <div className="p-3.5 border-b border-slate-200 bg-slate-50/70 shrink-0">
        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5 px-1">
          Active Property
        </label>
        <div className="relative">
          <Building2 className="w-3.5 h-3.5 text-[#FF385C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <select
            aria-label="Property Switcher"
            value={selectedPropertyId}
            onChange={(e) => handlePropertySwitch(e.target.value)}
            className="w-full appearance-none bg-white border border-slate-200 hover:border-slate-300 rounded-xl pl-8 pr-8 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#FF385C]/25 focus:border-[#FF385C] shadow-2xs cursor-pointer truncate"
          >
            <option value="prop-1">3BHK Luxury Suite - Sector 39</option>
            <option value="prop-2">2BHK Modern Loft - Nikoo Homes</option>
            <option value="all">All Properties (2 Units)</option>
          </select>
          <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>
      </div>

      {/* Scrollable Navigation Body */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {/* GLOBAL OVERVIEW SECTION */}
        <div>
          <div className="px-2.5 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Global Overview
          </div>
          <div className="space-y-1">
            <button
              onClick={() => {
                setActiveView('overview');
                setMobileNavOpen(false);
              }}
              className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${activeView === 'overview'
                  ? 'bg-[#FF385C]/10 text-[#FF385C]'
                  : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
                }`}
            >
              <span className="flex items-center gap-2.5">
                <LayoutDashboard className="w-4 h-4 shrink-0" />
                Action Center
              </span>
              {kpis.lowOrOutCount + kpis.maintenanceIssuesCount > 0 && (
                <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-[#FF385C] text-white">
                  {kpis.lowOrOutCount + kpis.maintenanceIssuesCount}
                </span>
              )}
            </button>

            <button
              onClick={() => {
                setActiveView('reorder');
                setMobileNavOpen(false);
              }}
              className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${activeView === 'reorder'
                  ? 'bg-[#FF385C]/10 text-[#FF385C]'
                  : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
                }`}
            >
              <span className="flex items-center gap-2.5">
                <ShoppingBag className="w-4 h-4 shrink-0" />
                Reorder List
              </span>
              {reorderItems.length > 0 && (
                <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-amber-100 text-amber-800">
                  {reorderItems.length}
                </span>
              )}
            </button>

            <button
              onClick={() => startTurnoverMode(selectedPropertyId)}
              className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${activeView === 'turnover'
                  ? 'bg-[#FF385C]/10 text-[#FF385C]'
                  : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
                }`}
            >
              <span className="flex items-center gap-2.5">
                <ClipboardCheck className="w-4 h-4 shrink-0" />
                Turnover Check
              </span>
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
            </button>
          </div>
        </div>

        {/* ROOMS & SUBSECTIONS TREE */}
        <div>
          <div className="px-2.5 pb-2 flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Rooms & Subsections ({visibleRooms.length})
            </span>
            <button
              onClick={() => setShowAddRoomModal(true)}
              title="Add New Room"
              className="text-[11px] font-semibold text-[#FF385C] hover:text-[#E02849] flex items-center gap-0.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Room</span>
            </button>
          </div>

          <div className="space-y-1">
            {visibleRooms.map((room) => {
              const stats = roomStatsMap[room.id] || {
                totalItems: 0,
                assetsCount: 0,
                consumablesCount: 0,
                hasCriticalAlert: false,
                hasWarningAlert: false
              };
              const isExpanded = expandedRoomIds.includes(room.id);
              const isRoomActive = activeView === 'room' && activeRoomId === room.id;

              return (
                <div key={room.id} className="rounded-xl overflow-hidden">
                  {/* Parent Room Row */}
                  <div
                    onClick={() => handleSelectRoomSubsection(room.id, 'all')}
                    className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer select-none ${isRoomActive
                        ? 'bg-slate-900 text-white shadow-2xs'
                        : 'text-slate-700 hover:bg-slate-100/90'
                      }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <button
                        type="button"
                        aria-label={`Toggle ${room.name} subsections`}
                        onClick={(e) => toggleRoomAccordion(room.id, e)}
                        className={`p-0.5 rounded-md transition-colors ${isRoomActive
                            ? 'text-slate-300 hover:bg-slate-800 hover:text-white'
                            : 'text-slate-400 hover:bg-slate-200 hover:text-slate-700'
                          }`}
                      >
                        {isExpanded ? (
                          <ChevronDown className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5" />
                        )}
                      </button>

                      <RoomIcon
                        type={room.icon}
                        className={`w-3.5 h-3.5 shrink-0 ${isRoomActive ? 'text-[#FF385C]' : 'text-slate-500'
                          }`}
                      />
                      <span className="truncate">{room.name}</span>
                    </div>

                    {/* Alert Dot + Total Items Count Badge */}
                    <div className="flex items-center gap-1.5 shrink-0 ml-1">
                      {stats.hasCriticalAlert ? (
                        <span
                          title="Damage or Out-of-Stock Alert"
                          className="w-2 h-2 rounded-full bg-rose-500 ring-2 ring-rose-500/20"
                        />
                      ) : stats.hasWarningAlert ? (
                        <span
                          title="Low Consumable Stock"
                          className="w-2 h-2 rounded-full bg-amber-400 ring-2 ring-amber-400/20"
                        />
                      ) : null}

                      <span
                        className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold ${isRoomActive
                            ? 'bg-slate-800 text-slate-200'
                            : 'bg-slate-100 text-slate-600'
                          }`}
                      >
                        {stats.totalItems}
                      </span>
                    </div>
                  </div>

                  {/* Collapsible Room Subsections */}
                  {isExpanded && (
                    <div className="mt-1 ml-4 pl-2.5 border-l-2 border-slate-200/80 space-y-0.5 pb-1">
                      <button
                        type="button"
                        onClick={() => handleSelectRoomSubsection(room.id, 'all')}
                        className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${isRoomActive && activeSubSection === 'all'
                            ? 'bg-[#FF385C]/10 text-[#FF385C] font-semibold'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                          }`}
                      >
                        <span>All Items</span>
                        <span className="text-[10px] font-semibold opacity-75">
                          {stats.totalItems}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSelectRoomSubsection(room.id, 'assets')}
                        className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${isRoomActive && activeSubSection === 'assets'
                            ? 'bg-[#FF385C]/10 text-[#FF385C] font-semibold'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                          }`}
                      >
                        <span className="flex items-center gap-1.5">
                          <Armchair className="w-3 h-3 opacity-75" />
                          <span>Fixed Assets</span>
                        </span>
                        <span className="flex items-center gap-1">
                          {(stats.damagedAssetsCount ?? 0) > 0 && (
                            <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                          )}
                          <span className="text-[10px] font-semibold opacity-75">
                            {stats.assetsCount}
                          </span>
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSelectRoomSubsection(room.id, 'consumables')}
                        className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${isRoomActive && activeSubSection === 'consumables'
                            ? 'bg-[#FF385C]/10 text-[#FF385C] font-semibold'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                          }`}
                      >
                        <span className="flex items-center gap-1.5">
                          <Package className="w-3 h-3 opacity-75" />
                          <span>Consumables & Amenities</span>
                        </span>
                        <span className="flex items-center gap-1">
                          {(stats.lowConsumablesCount ?? 0) > 0 && (
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                          )}
                          <span className="text-[10px] font-semibold opacity-75">
                            {stats.consumablesCount}
                          </span>
                        </span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Add Room Footer Button */}
      <div className="p-3.5 border-t border-slate-200 shrink-0">
        <button
          onClick={() => setShowAddRoomModal(true)}
          className="w-full py-2 px-3 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-700 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
        >
          <FolderPlus className="w-3.5 h-3.5 text-[#FF385C]" />
          <span>Add Custom Room</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-slate-900 font-sans flex flex-col md:flex-row selection:bg-[#FF385C]/15 selection:text-[#FF385C]">
      {/* =====================================================================
          DESKTOP FIXED LEFT SIDEBAR
      ===================================================================== */}
      <aside className="hidden md:block md:w-72 md:fixed md:inset-y-0 border-r border-slate-200 z-30">
        {renderSidebarContent()}
      </aside>

      {/* =====================================================================
          MOBILE SLIDE-OVER NAVIGATION DRAWER
      ===================================================================== */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            onClick={() => setMobileNavOpen(false)}
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
          />
          <div className="relative w-72 max-w-[85vw] h-full z-10 shadow-2xl">
            {renderSidebarContent()}
          </div>
        </div>
      )}

      {/* =====================================================================
          MAIN WORKSPACE SHELL
      ===================================================================== */}
      <div className="flex-1 md:pl-72 flex flex-col min-h-screen">
        {/* TOP CONTEXTUAL BAR */}
        <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 sm:px-8 h-16 flex items-center justify-between gap-3">
          {/* Left: Mobile Drawer Trigger + Breadcrumb */}
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open Room Navigation"
              className="md:hidden p-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-1.5 text-xs sm:text-sm font-medium text-slate-500 truncate">
              <span className="hidden sm:inline text-slate-400">
                {selectedPropertyId === 'all'
                  ? 'All Properties'
                  : PROPERTIES.find((p) => p.id === selectedPropertyId)?.shortName}
              </span>
              <ChevronRight className="w-3.5 h-3.5 hidden sm:inline text-slate-300 shrink-0" />
              {activeView === 'overview' && (
                <span className="font-bold text-slate-900">Action Center</span>
              )}
              {activeView === 'reorder' && (
                <span className="font-bold text-slate-900">Smart Reorder List</span>
              )}
              {activeView === 'turnover' && (
                <span className="font-bold text-slate-900">Turnover Inspection</span>
              )}
              {activeView === 'room' && currentRoomObj && (
                <span className="flex items-center gap-1.5 truncate">
                  <span className="font-bold text-slate-900 truncate">{currentRoomObj.name}</span>
                  {selectedSpotFilter !== 'ALL' && (
                    <>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-indigo-50 text-indigo-700">
                        <MapPin className="w-3 h-3" />
                        {selectedSpotFilter}
                      </span>
                    </>
                  )}
                </span>
              )}
            </div>
          </div>

          {/* Right: Search + Quick Add */}
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="relative hidden sm:block w-52 lg:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search item, spot, wardrobe..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-1.5 text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#FF385C]/25 focus:border-[#FF385C]"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              onClick={() =>
                setAddModalConfig({
                  type: activeSubSection === 'assets' ? 'asset' : 'consumable',
                  roomId: activeView === 'room' ? activeRoomId : visibleRooms[0]?.id || 'living',
                  subLocation:
                    selectedSpotFilter !== 'ALL'
                      ? selectedSpotFilter
                      : (ROOM_SPOT_SUGGESTIONS[activeRoomId] || ROOM_SPOT_SUGGESTIONS.default)[0]
                })
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FF385C] hover:bg-[#E02849] text-white text-xs sm:text-sm font-semibold shadow-sm shadow-[#FF385C]/25 transition-all cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Add Item</span>
            </button>
          </div>
        </header>

        {/* TOAST FEEDBACK */}
        {toastMessage && (
          <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-xl border border-slate-700 flex items-center gap-2.5 text-xs sm:text-sm font-medium">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{toastMessage}</span>
          </div>
        )}

        {/* MAIN CONTENT BODY */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-6">
          {/* =================================================================
              VIEW A: ROOM & SPOT/FURNITURE WORKSPACE
          ================================================================= */}
          {activeView === 'room' && currentRoomObj && (
            <div className="space-y-6">
              {/* Room Header Card */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-2xs">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="flex items-start gap-3.5">
                    <div className="w-12 h-12 rounded-2xl bg-[#FF385C]/10 text-[#FF385C] flex items-center justify-center shrink-0">
                      <RoomIcon type={currentRoomObj.icon} className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700">
                          {selectedPropertyId === 'all'
                            ? 'All Properties'
                            : PROPERTIES.find((p) => p.id === selectedPropertyId)?.shortName}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${currentRoomStats.healthScore === 100
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : currentRoomStats.healthScore >= 75
                                ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                : 'bg-rose-50 text-rose-700 border border-rose-200'
                            }`}
                        >
                          Room Health: {currentRoomStats.healthScore}%
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200/70">
                          {currentRoomStats.spotsCount} Spots / Zones
                        </span>
                      </div>
                      <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                        {currentRoomObj.name}
                      </h1>
                      <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                        Insured Asset Value:{' '}
                        <strong className="text-slate-800">
                          {formatINR(currentRoomStats.totalAssetValue)}
                        </strong>{' '}
                        • {currentRoomStats.assetsCount} Fixed Assets &{' '}
                        {currentRoomStats.consumablesCount} Consumables
                      </p>
                    </div>
                  </div>

                  {/* Quick Room-Scoped Action Buttons */}
                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <button
                      onClick={() =>
                        setAddModalConfig({
                          type: 'asset',
                          roomId: currentRoomObj.id,
                          subLocation:
                            selectedSpotFilter !== 'ALL'
                              ? selectedSpotFilter
                              : (ROOM_SPOT_SUGGESTIONS[currentRoomObj.id] ||
                                ROOM_SPOT_SUGGESTIONS.default)[0]
                        })
                      }
                      className="px-3.5 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Armchair className="w-3.5 h-3.5 text-slate-600" />
                      <span>+ Add Asset</span>
                    </button>
                    <button
                      onClick={() =>
                        setAddModalConfig({
                          type: 'consumable',
                          roomId: currentRoomObj.id,
                          subLocation:
                            selectedSpotFilter !== 'ALL'
                              ? selectedSpotFilter
                              : (ROOM_SPOT_SUGGESTIONS[currentRoomObj.id] ||
                                ROOM_SPOT_SUGGESTIONS.default)[0]
                        })
                      }
                      className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Package className="w-3.5 h-3.5 text-[#FF385C]" />
                      <span>+ Add Consumable</span>
                    </button>
                  </div>
                </div>

                {/* Row 1: Synchronized Subsection Tabs + "Group by: Spot / Furniture" Toggle */}
                <div className="mt-5 pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2 overflow-x-auto">
                    {[
                      {
                        id: 'all',
                        label: 'All Items',
                        count: roomFilteredAssets.length + roomFilteredConsumables.length
                      },
                      {
                        id: 'assets',
                        label: 'Fixed Assets',
                        count: roomFilteredAssets.length
                      },
                      {
                        id: 'consumables',
                        label: 'Consumables & Amenities',
                        count: roomFilteredConsumables.length
                      }
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        onClick={() => setActiveSubSection(tab.id)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap flex items-center gap-2 transition-all cursor-pointer ${activeSubSection === tab.id
                            ? 'bg-[#FF385C] text-white shadow-xs'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                          }`}
                      >
                        <span>{tab.label}</span>
                        <span
                          className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold ${activeSubSection === tab.id
                              ? 'bg-white/20 text-white'
                              : 'bg-white text-slate-700'
                            }`}
                        >
                          {tab.count}
                        </span>
                      </button>
                    ))}
                  </div>

                  {/* Group by Spot / Furniture Switch */}
                  <button
                    type="button"
                    onClick={() => setGroupBySpot((prev) => !prev)}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer shrink-0 ${groupBySpot
                        ? 'bg-indigo-50 text-indigo-700 border-indigo-200 shadow-2xs'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                    <span>Group by: {groupBySpot ? 'Spot / Furniture' : 'Flat List'}</span>
                  </button>
                </div>

                {/* Row 2: Spot / Furniture Filter Chips Bar */}
                {roomSpotChips.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-slate-100 flex items-center gap-2 overflow-x-auto pb-1">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1 shrink-0 mr-1">
                      <MapPin className="w-3.5 h-3.5 text-indigo-500" />
                      Spots:
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedSpotFilter('ALL')}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${selectedSpotFilter === 'ALL'
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80'
                        }`}
                    >
                      All Spots ({roomBaseAssets.length + roomBaseConsumables.length})
                    </button>
                    {roomSpotChips.map((chip) => (
                      <button
                        key={chip.name}
                        type="button"
                        onClick={() => setSelectedSpotFilter(chip.name)}
                        className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap flex items-center gap-1.5 transition-all cursor-pointer ${selectedSpotFilter === chip.name
                            ? 'bg-indigo-600 text-white shadow-2xs'
                            : 'bg-indigo-50/70 text-indigo-800 border border-indigo-200/60 hover:bg-indigo-100/70'
                          }`}
                      >
                        <span>{chip.name}</span>
                        <span
                          className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${selectedSpotFilter === chip.name
                              ? 'bg-white/20 text-white'
                              : 'bg-white text-indigo-700'
                            }`}
                        >
                          {chip.count}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* =============================================================
                  MODE 1: GROUPED BY SPOT / FURNITURE ACCORDION CARDS
              ============================================================= */}
              {groupBySpot ? (
                groupedSpotSections.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center">
                    <p className="text-sm font-semibold text-slate-700">
                      No matching items found in {currentRoomObj.name}
                    </p>
                    <button
                      onClick={() =>
                        setAddModalConfig({
                          type: activeSubSection === 'assets' ? 'asset' : 'consumable',
                          roomId: currentRoomObj.id,
                          subLocation:
                            selectedSpotFilter !== 'ALL' ? selectedSpotFilter : 'Sliding Wardrobe'
                        })
                      }
                      className="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold text-[#FF385C] hover:underline cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add item to this room
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {groupedSpotSections.map((group) => {
                      const spotKey = `${currentRoomObj.id}::${group.spotName}`;
                      const isCollapsed = !!collapsedSpots[spotKey];

                      return (
                        <div
                          key={group.spotName}
                          className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs"
                        >
                          {/* Collapsible Spot Accordion Header */}
                          <div
                            onClick={() => toggleSpotCollapse(spotKey)}
                            className="px-5 py-4 bg-slate-50/90 hover:bg-slate-100/80 border-b border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer select-none transition-colors"
                          >
                            <div className="flex items-center gap-3">
                              <button
                                type="button"
                                aria-label={`Toggle ${group.spotName}`}
                                className="p-1 rounded-lg bg-white border border-slate-200 text-slate-600"
                              >
                                {isCollapsed ? (
                                  <ChevronRight className="w-4 h-4" />
                                ) : (
                                  <ChevronDown className="w-4 h-4" />
                                )}
                              </button>

                              <div className="w-9 h-9 rounded-xl bg-indigo-100/80 text-indigo-700 flex items-center justify-center shrink-0">
                                <MapPin className="w-4 h-4" />
                              </div>

                              <div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <h2 className="font-bold text-slate-900 text-base">
                                    {group.spotName}
                                  </h2>
                                  <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-slate-200/80 text-slate-700">
                                    {group.totalItems}{' '}
                                    {group.totalItems === 1 ? 'item' : 'items'}
                                  </span>
                                  {group.issueAssetsCount > 0 && (
                                    <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-100 text-rose-700">
                                      {group.issueAssetsCount} Needs Repair
                                    </span>
                                  )}
                                  {group.lowStockCount > 0 && (
                                    <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800">
                                      {group.lowStockCount} Low Stock
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs text-slate-500 mt-0.5">
                                  {group.assets.length} Fixed Assets ({formatINR(group.assetValue)}
                                  ) • {group.consumables.length} Consumables
                                </p>
                              </div>
                            </div>

                            {/* Quick Add directly into this Spot / Wardrobe */}
                            <div
                              onClick={(e) => e.stopPropagation()}
                              className="flex items-center gap-2 self-end sm:self-center"
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  setAddModalConfig({
                                    type: activeSubSection === 'assets' ? 'asset' : 'consumable',
                                    roomId: currentRoomObj.id,
                                    subLocation: group.spotName
                                  })
                                }
                                className="px-3 py-1.5 rounded-xl bg-white hover:bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span>Add to {group.spotName}</span>
                              </button>
                            </div>
                          </div>

                          {/* Collapsible Spot Body */}
                          {!isCollapsed && (
                            <div className="p-5 space-y-5 bg-white">
                              {group.assets.length > 0 && (
                                <div>
                                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
                                    <Armchair className="w-3.5 h-3.5" />
                                    <span>Fixed Assets in {group.spotName}</span>
                                  </h3>
                                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                                    {group.assets.map((asset) => renderAssetCard(asset, false))}
                                  </div>
                                </div>
                              )}

                              {group.consumables.length > 0 && (
                                <div>
                                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
                                    <Package className="w-3.5 h-3.5" />
                                    <span>Consumables & Amenities in {group.spotName}</span>
                                  </h3>
                                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                                    {group.consumables.map((con) =>
                                      renderConsumableCard(con, false)
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )
              ) : (
                /* =============================================================
                   MODE 2: FLAT LIST VIEW (WITH SPOT PILL BADGES ON EACH CARD)
                ============================================================= */
                <div className="space-y-6">
                  {(activeSubSection === 'all' || activeSubSection === 'assets') && (
                    <section className="space-y-3">
                      <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
                        <Armchair className="w-4 h-4 text-slate-700" />
                        <span>Fixed Assets ({roomFilteredAssets.length})</span>
                      </h2>
                      {roomFilteredAssets.length === 0 ? (
                        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-8 text-center text-xs text-slate-500">
                          No fixed assets match this filter.
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                          {roomFilteredAssets.map((asset) => renderAssetCard(asset, true))}
                        </div>
                      )}
                    </section>
                  )}

                  {(activeSubSection === 'all' || activeSubSection === 'consumables') && (
                    <section className="space-y-3">
                      <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
                        <Package className="w-4 h-4 text-slate-700" />
                        <span>Consumables & Amenities ({roomFilteredConsumables.length})</span>
                      </h2>
                      {roomFilteredConsumables.length === 0 ? (
                        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-8 text-center text-xs text-slate-500">
                          No consumables match this filter.
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                          {roomFilteredConsumables.map((item) =>
                            renderConsumableCard(item, true)
                          )}
                        </div>
                      )}
                    </section>
                  )}
                </div>
              )}
            </div>
          )}

          {/* =================================================================
              VIEW B: ACTION CENTER / GLOBAL OVERVIEW
          ================================================================= */}
          {activeView === 'overview' && (
            <div className="space-y-6">
              {/* Hero Welcome Banner */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                      <RefreshCw className="w-3 h-3" />
                      {selectedPropertyId === 'all'
                        ? '1 Turnover Pending Today'
                        : PROPERTIES.find((p) => p.id === selectedPropertyId)?.status}
                    </span>
                    <span className="text-xs text-slate-500">
                      Next Check-in: <strong className="text-slate-700">Today, 3:00 PM</strong>
                    </span>
                  </div>
                  <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                    Property Readiness & Room Health
                  </h1>
                  <p className="text-sm text-slate-500 mt-0.5">
                    Select any room from the left navigation tree or click a room card below to inspect items grouped by wardrobe, cabinet, or furniture spot.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <button
                    onClick={() => setActiveView('reorder')}
                    className="px-4 py-2.5 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs sm:text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <ShoppingBag className="w-4 h-4 text-slate-600" />
                    Reorder List ({reorderItems.length})
                  </button>
                  <button
                    onClick={() => startTurnoverMode(selectedPropertyId)}
                    className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold flex items-center gap-2 shadow-sm transition-all cursor-pointer"
                  >
                    <ClipboardCheck className="w-4 h-4 text-[#FF385C]" />
                    Start Turnover Check
                  </button>
                </div>
              </div>

              {/* 3 CORE PORTFOLIO KPI CARDS */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white rounded-2xl border border-slate-200 p-5">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Total Insured Asset Value
                    </span>
                    <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center">
                      <Armchair className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="text-2xl font-bold text-slate-900">
                    {formatINR(kpis.totalAssetValue)}
                  </div>
                  <p className="mt-1.5 text-xs text-slate-500">
                    Across {kpis.totalAssetsCount} registered fixed assets
                  </p>
                </div>

                <div
                  onClick={() => setActiveView('reorder')}
                  className="bg-white rounded-2xl border border-slate-200 p-5 hover:border-amber-300 transition-all cursor-pointer"
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Low / Out-of-Stock Consumables
                    </span>
                    <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                      <Package className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-bold text-slate-900">
                      {kpis.lowOrOutCount}
                    </span>
                    <span className="text-xs text-slate-500">items below threshold</span>
                  </div>
                  <p className="mt-1.5 text-xs font-semibold text-rose-600">
                    {kpis.outOfStockCount} completely out of stock
                  </p>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-5">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Open Damage / Repair Tickets
                    </span>
                    <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
                      <Wrench className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-bold text-slate-900">
                      {kpis.maintenanceIssuesCount}
                    </span>
                    <span className="text-xs text-slate-500">flagged assets</span>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-500">
                    Ready for AirCover documentation
                  </p>
                </div>
              </div>

              {/* ROOM-BY-ROOM HEALTH SUMMARY GRID */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-slate-900">
                    Room-by-Room Health Summary
                  </h2>
                  <button
                    onClick={() => setShowAddRoomModal(true)}
                    className="text-xs font-semibold text-[#FF385C] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Room
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {visibleRooms.map((room) => {
                    const stats = roomStatsMap[room.id] || {
                      assetsCount: 0,
                      consumablesCount: 0,
                      spotsCount: 0,
                      totalAssetValue: 0,
                      healthScore: 100
                    };

                    return (
                      <div
                        key={room.id}
                        onClick={() => handleSelectRoomSubsection(room.id, 'all')}
                        className="bg-white rounded-2xl border border-slate-200 p-4 hover:border-[#FF385C] hover:shadow-sm transition-all cursor-pointer group flex flex-col justify-between"
                      >
                        <div>
                          <div className="flex items-center justify-between mb-3">
                            <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 group-hover:bg-[#FF385C]/10 group-hover:text-[#FF385C] flex items-center justify-center transition-colors">
                              <RoomIcon type={room.icon} className="w-4 h-4" />
                            </div>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${stats.healthScore === 100
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : stats.healthScore >= 75
                                    ? 'bg-amber-50 text-amber-800'
                                    : 'bg-rose-50 text-rose-700'
                                }`}
                            >
                              {stats.healthScore}% Ready
                            </span>
                          </div>

                          <h3 className="font-bold text-slate-900 text-sm group-hover:text-[#FF385C] transition-colors">
                            {room.name}
                          </h3>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {stats.spotsCount} Spots •{' '}
                            <strong className="text-slate-700">
                              {formatINR(stats.totalAssetValue)}
                            </strong>
                          </p>
                        </div>

                        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-600">
                          <span>{stats.assetsCount} Assets</span>
                          <span>•</span>
                          <span>{stats.consumablesCount} Consumables</span>
                          <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#FF385C] group-hover:translate-x-0.5 transition-all" />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* URGENT RESTOCK & REPAIR QUEUES */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Urgent Consumables */}
                <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                  <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                      <h2 className="font-bold text-slate-900 text-sm sm:text-base">
                        Urgent Restock Queue
                      </h2>
                    </div>
                    <button
                      onClick={() => setActiveView('reorder')}
                      className="text-xs font-semibold text-[#FF385C] hover:underline cursor-pointer"
                    >
                      Open Reorder List
                    </button>
                  </div>

                  <div className="divide-y divide-slate-100">
                    {kpis.lowOrOutConsumables.length === 0 ? (
                      <div className="p-8 text-center text-xs text-slate-500">
                        All consumables are above reorder thresholds!
                      </div>
                    ) : (
                      kpis.lowOrOutConsumables.slice(0, 5).map((item) => {
                        const isOut = item.currentQty === 0;
                        return (
                          <div
                            key={item.id}
                            className="p-4 flex items-center justify-between gap-3 hover:bg-slate-50/70"
                          >
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5 mb-1">
                                <span
                                  className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${isOut
                                      ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                      : 'bg-amber-50 text-amber-800 border border-amber-200'
                                    }`}
                                >
                                  {isOut ? 'Out of Stock' : 'Low Stock'}
                                </span>
                                <button
                                  onClick={() =>
                                    handleSelectRoomSubsection(
                                      item.roomId,
                                      'consumables',
                                      item.subLocation || 'ALL'
                                    )
                                  }
                                  className="text-xs font-medium text-slate-600 hover:text-[#FF385C] hover:underline cursor-pointer"
                                >
                                  {getRoomName(item.roomId)}
                                </button>
                                {item.subLocation && (
                                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-indigo-50 text-indigo-700">
                                    <MapPin className="w-2.5 h-2.5" />
                                    {item.subLocation}
                                  </span>
                                )}
                              </div>
                              <p className="text-sm font-semibold text-slate-900 truncate">
                                {item.name}
                              </p>
                              <p className="text-xs text-slate-500">
                                Stock: <strong>{item.currentQty}</strong> / {item.parLevel}{' '}
                                {item.unit}
                              </p>
                            </div>

                            <button
                              onClick={() => handleRestockToPar(item.id)}
                              className="shrink-0 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-semibold cursor-pointer"
                            >
                              + Restock
                            </button>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* Urgent Repairs */}
                <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                  <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                      <h2 className="font-bold text-slate-900 text-sm sm:text-base">
                        Damage & Maintenance Queue
                      </h2>
                    </div>
                  </div>

                  <div className="divide-y divide-slate-100">
                    {kpis.maintenanceIssues.length === 0 ? (
                      <div className="p-8 text-center text-xs text-slate-500">
                        Zero open asset damage or repair tickets!
                      </div>
                    ) : (
                      kpis.maintenanceIssues.map((asset) => (
                        <div
                          key={asset.id}
                          className="p-4 flex items-center justify-between gap-3 hover:bg-slate-50/70"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5 mb-1">
                              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                                {asset.condition}
                              </span>
                              <button
                                onClick={() =>
                                  handleSelectRoomSubsection(
                                    asset.roomId,
                                    'assets',
                                    asset.subLocation || 'ALL'
                                  )
                                }
                                className="text-xs font-medium text-slate-600 hover:text-[#FF385C] hover:underline cursor-pointer"
                              >
                                {getRoomName(asset.roomId)}
                              </button>
                              {asset.subLocation && (
                                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-indigo-50 text-indigo-700">
                                  <MapPin className="w-2.5 h-2.5" />
                                  {asset.subLocation}
                                </span>
                              )}
                            </div>
                            <p className="text-sm font-semibold text-slate-900 truncate">
                              {asset.name}
                            </p>
                            <p className="text-xs text-slate-500 line-clamp-1">{asset.notes}</p>
                          </div>

                          <button
                            onClick={() => setSelectedAsset(asset)}
                            className="shrink-0 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 text-xs font-semibold cursor-pointer"
                          >
                            Resolve
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* =================================================================
              VIEW C: SMART REORDER LIST (DEDICATED GLOBAL VIEW)
          ================================================================= */}
          {activeView === 'reorder' && (
            <div className="max-w-4xl mx-auto space-y-5">
              <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs">
                <div>
                  <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
                    Smart Reorder List
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                    Auto-calculated quantities with exact room & wardrobe/cabinet placement tags.
                  </p>
                </div>

                {reorderItems.length > 0 && (
                  <button
                    onClick={handleCopyReorderList}
                    className="px-4 py-2.5 rounded-xl bg-[#FF385C] hover:bg-[#E02849] text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 shadow-sm cursor-pointer shrink-0"
                  >
                    {copiedReorderList ? (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Copied for WhatsApp / Blinkit!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        <span>Copy WhatsApp / Blinkit List</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              {reorderItems.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
                  <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-3" />
                  <h2 className="text-lg font-bold text-slate-900">All Rooms at 100% Par Level!</h2>
                  <p className="text-sm text-slate-500 mt-1">
                    No consumables need restocking right now.
                  </p>
                </div>
              ) : (
                <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
                  <div className="divide-y divide-slate-100">
                    {reorderItems.map((item) => (
                      <div
                        key={item.id}
                        className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70"
                      >
                        <div>
                          <div className="flex flex-wrap items-center gap-2 mb-1">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold ${item.currentQty === 0
                                  ? 'bg-rose-50 text-rose-700'
                                  : 'bg-amber-50 text-amber-800'
                                }`}
                            >
                              {item.currentQty === 0 ? 'OUT OF STOCK' : 'LOW STOCK'}
                            </span>
                            <button
                              onClick={() =>
                                handleSelectRoomSubsection(
                                  item.roomId,
                                  'consumables',
                                  item.subLocation || 'ALL'
                                )
                              }
                              className="text-xs font-semibold text-[#FF385C] hover:underline cursor-pointer"
                            >
                              {getRoomName(item.roomId)}
                            </button>
                            {item.subLocation && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-indigo-50 text-indigo-700">
                                <MapPin className="w-2.5 h-2.5" />
                                {item.subLocation}
                              </span>
                            )}
                            {selectedPropertyId === 'all' && (
                              <span className="text-xs text-slate-400">
                                • {getPropertyBadgeName(item.propertyId)}
                              </span>
                            )}
                          </div>
                          <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                            {item.name}
                          </h3>
                          <p className="text-xs text-slate-500 mt-0.5">
                            In Stock: <strong>{item.currentQty}</strong> / Par Target:{' '}
                            <strong>{item.parLevel}</strong> {item.unit} • Vendor: {item.supplier}
                          </p>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-4 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                          <div className="text-left sm:text-right">
                            <span className="inline-block px-2.5 py-1 rounded-lg bg-slate-900 text-white text-xs font-bold">
                              Order {item.qtyNeeded} {item.unit}
                            </span>
                            <p className="text-xs font-bold text-slate-700 mt-1">
                              Est: {formatINR(item.estimatedTotal)}
                            </p>
                          </div>

                          <button
                            onClick={() => handleRestockToPar(item.id)}
                            className="px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-semibold cursor-pointer"
                          >
                            Mark Restocked
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Estimated Total Order Cost ({reorderItems.length} items)
                    </span>
                    <span className="text-xl font-extrabold text-slate-900">
                      {formatINR(reorderGrandTotal)}
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* =================================================================
              VIEW D: SPOT-GROUPED TURNOVER INSPECTION WALKTHROUGH
          ================================================================= */}
          {activeView === 'turnover' && (
            <TurnoverInspectionView
              properties={PROPERTIES}
              rooms={rooms.filter((r) => r.properties.includes(turnoverPropertyId))}
              propertyId={turnoverPropertyId}
              setPropertyId={(id: string) => {
                setTurnoverPropertyId(id);
                setTurnoverStep(0);
                setTurnoverCompleted(false);
              }}
              assets={assets.filter((a) => a.propertyId === turnoverPropertyId)}
              consumables={consumables.filter((c) => c.propertyId === turnoverPropertyId)}
              step={turnoverStep}
              setStep={setTurnoverStep}
              assetChecks={inspectionAssetChecks}
              setAssetChecks={setInspectionAssetChecks}
              consumableUsage={inspectionConsumableUsage}
              setConsumableUsage={setInspectionConsumableUsage}
              completed={turnoverCompleted}
              onSubmit={handleCompleteTurnover}
              onExit={() => setActiveView('overview')}
            />
          )}
        </main>
      </div>

      {/* =====================================================================
          MODALS: ASSET INSPECT/MOVE, ADD ITEM, AND ADD CUSTOM ROOM
      ===================================================================== */}
      {selectedAsset && (
        <AssetDetailModal
          asset={selectedAsset}
          rooms={visibleRooms}
          onClose={() => setSelectedAsset(null)}
          onSave={handleUpdateAsset}
        />
      )}

      {addModalConfig && (
        <AddItemModal
          properties={PROPERTIES}
          rooms={rooms}
          defaultPropertyId={selectedPropertyId === 'all' ? 'prop-1' : selectedPropertyId}
          defaultType={addModalConfig.type}
          defaultRoomId={addModalConfig.roomId}
          defaultSubLocation={addModalConfig.subLocation}
          onClose={() => setAddModalConfig(null)}
          onAdd={handleAddNewItem}
        />
      )}

      {showAddRoomModal && (
        <AddRoomModal
          properties={PROPERTIES}
          defaultPropertyId={selectedPropertyId}
          onClose={() => setShowAddRoomModal(false)}
          onAdd={handleAddNewRoom}
        />
      )}
    </div>
  );
}

// ============================================================================
// SUB-COMPONENT: ASSET DETAIL, CONDITION & SPOT/WARDROBE MOVE MODAL
// ============================================================================

function AssetDetailModal({
  asset,
  rooms,
  onClose,
  onSave
}: {
  asset: AssetItem;
  rooms: RoomDef[];
  onClose: () => void;
  onSave: (updatedAsset: AssetItem) => void;
}) {
  const [condition, setCondition] = useState(asset.condition);
  const [roomId, setRoomId] = useState(asset.roomId);
  const [subLocation, setSubLocation] = useState(asset.subLocation || 'General Room Area');
  const [notes, setNotes] = useState(asset.notes);
  const [repairEstimate, setRepairEstimate] = useState(asset.repairEstimate || 0);

  const suggestedSpots = ROOM_SPOT_SUGGESTIONS[roomId] || ROOM_SPOT_SUGGESTIONS.default;

  const handleRoomChange = (newRoomId: string) => {
    setRoomId(newRoomId);
    const nextSpots = ROOM_SPOT_SUGGESTIONS[newRoomId] || ROOM_SPOT_SUGGESTIONS.default;
    setSubLocation(nextSpots[0]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...asset,
      condition,
      roomId,
      subLocation: subLocation.trim() || 'General Room Area',
      notes,
      repairEstimate: Number(repairEstimate)
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full overflow-hidden shadow-2xl"
      >
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-mono text-slate-400">#{asset.serialId}</span>
            <h3 className="font-bold text-slate-900 text-base">{asset.name}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4 max-h-[78vh] overflow-y-auto">
          <div className="grid grid-cols-3 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200/70 text-xs">
            <div>
              <span className="text-slate-400 block">Brand / Model</span>
              <strong className="text-slate-800">{asset.brandModel}</strong>
            </div>
            <div>
              <span className="text-slate-400 block">Replacement Value</span>
              <strong className="text-slate-800">{formatINR(asset.purchaseCost)}</strong>
            </div>
            <div>
              <span className="text-slate-400 block">Warranty Expiry</span>
              <strong className="text-slate-800">{asset.warrantyExpiry}</strong>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Condition Status
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {['Excellent', 'Good', 'Needs Repair', 'Damaged'].map((status) => (
                <button
                  type="button"
                  key={status}
                  onClick={() => setCondition(status)}
                  className={`py-2 px-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${condition === status
                      ? status === 'Excellent' || status === 'Good'
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : status === 'Needs Repair'
                          ? 'bg-amber-500 text-white border-amber-500'
                          : 'bg-rose-600 text-white border-rose-600'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>

          {/* Room & Spot / Furniture Placement */}
          <div className="p-4 rounded-xl bg-indigo-50/50 border border-indigo-200/70 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Assigned Room
                </label>
                <select
                  value={roomId}
                  onChange={(e) => handleRoomChange(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm text-slate-800"
                >
                  {rooms.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-indigo-900 mb-1">
                  Spot / Furniture Zone
                </label>
                <input
                  type="text"
                  value={subLocation}
                  onChange={(e) => setSubLocation(e.target.value)}
                  placeholder="e.g., Sliding Wardrobe"
                  className="w-full rounded-xl border border-indigo-300 bg-white px-3 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-indigo-600"
                />
              </div>
            </div>

            <div>
              <span className="block text-[10px] font-bold uppercase tracking-wider text-indigo-700/80 mb-1.5">
                Quick Spot Chips:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {suggestedSpots.map((spot) => (
                  <button
                    type="button"
                    key={spot}
                    onClick={() => setSubLocation(spot)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${subLocation === spot
                        ? 'bg-indigo-600 text-white'
                        : 'bg-white text-indigo-800 border border-indigo-200 hover:bg-indigo-100'
                      }`}
                  >
                    {spot}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Inspection & Damage Log (AirCover Claim Ready)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-3 text-sm text-slate-800 focus:outline-none focus:border-[#FF385C]"
            />
          </div>

          {(condition === 'Needs Repair' || condition === 'Damaged') && (
            <div>
              <label className="block text-xs font-semibold text-rose-700 mb-1.5">
                Estimated Repair / Replacement Cost (₹ INR)
              </label>
              <input
                type="number"
                min="0"
                value={repairEstimate}
                onChange={(e) => setRepairEstimate(Number(e.target.value))}
                className="w-full rounded-xl border border-rose-300 bg-rose-50/40 px-3 py-2 text-sm text-slate-900"
              />
            </div>
          )}
        </div>

        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-[#FF385C] hover:bg-[#E02849] text-white text-xs font-semibold shadow-sm cursor-pointer"
          >
            Save Asset Changes
          </button>
        </div>
      </form>
    </div>
  );
}

// ============================================================================
// SUB-COMPONENT: ADD NEW ITEM MODAL (WITH SPOT / FURNITURE ZONE CHIPS)
// ============================================================================

function AddItemModal({
  properties,
  rooms,
  defaultPropertyId,
  defaultType,
  defaultRoomId,
  defaultSubLocation,
  onClose,
  onAdd
}: {
  properties: Property[];
  rooms: RoomDef[];
  defaultPropertyId: string;
  defaultType?: 'asset' | 'consumable';
  defaultRoomId?: string;
  defaultSubLocation?: string;
  onClose: () => void;
  onAdd: (type: 'consumable' | 'asset', payload: AddItemPayload) => void;
}) {
  const [itemType, setItemType] = useState<'consumable' | 'asset'>(defaultType || 'consumable');
  const [propertyId, setPropertyId] = useState(defaultPropertyId);
  const [roomId, setRoomId] = useState(defaultRoomId || 'master-bed');
  const [subLocation, setSubLocation] = useState(
    defaultSubLocation ||
    (ROOM_SPOT_SUGGESTIONS[defaultRoomId || 'master-bed'] || ROOM_SPOT_SUGGESTIONS.default)[0]
  );
  const [name, setName] = useState('');

  // Consumable Fields
  const [category, setCategory] = useState(CONSUMABLE_CATEGORIES[0]);
  const [currentQty, setCurrentQty] = useState(4);
  const [parLevel, setParLevel] = useState(8);
  const [unit, setUnit] = useState('pcs');
  const [unitCost, setUnitCost] = useState(250);

  // Asset Fields
  const [brandModel, setBrandModel] = useState('');
  const [purchaseDate, setPurchaseDate] = useState('2026-12-10');
  const [purchaseCost, setPurchaseCost] = useState(15000);
  const [warrantyExpiry, setWarrantyExpiry] = useState('2028-12-10');
  const [condition, setCondition] = useState('Excellent');
  const [notes, setNotes] = useState('');

  const availableRooms = rooms.filter((r) => r.properties.includes(propertyId));
  const suggestedSpots = ROOM_SPOT_SUGGESTIONS[roomId] || ROOM_SPOT_SUGGESTIONS.default;

  const handleRoomChange = (nextRoomId: string) => {
    setRoomId(nextRoomId);
    const nextSpots = ROOM_SPOT_SUGGESTIONS[nextRoomId] || ROOM_SPOT_SUGGESTIONS.default;
    setSubLocation(nextSpots[0]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (itemType === 'consumable') {
      onAdd('consumable', {
        propertyId,
        roomId,
        subLocation,
        name,
        category,
        currentQty,
        parLevel,
        unit,
        unitCost
      });
    } else {
      onAdd('asset', {
        propertyId,
        roomId,
        subLocation,
        name,
        brandModel,
        purchaseDate,
        purchaseCost,
        warrantyExpiry,
        condition,
        notes
      });
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full overflow-hidden shadow-2xl"
      >
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="font-bold text-slate-900 text-base">Add Item to Room & Spot</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4 max-h-[78vh] overflow-y-auto">
          <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setItemType('asset')}
              className={`py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${itemType === 'asset'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-800'
                }`}
            >
              Fixed Asset
            </button>
            <button
              type="button"
              onClick={() => setItemType('consumable')}
              className={`py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${itemType === 'consumable'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-800'
                }`}
            >
              Consumable & Amenity
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Property</label>
              <select
                value={propertyId}
                onChange={(e) => setPropertyId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm text-slate-800"
              >
                {properties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.shortName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Target Room</label>
              <select
                value={roomId}
                onChange={(e) => handleRoomChange(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm text-slate-800"
              >
                {availableRooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Spot / Furniture Zone Selector + Chips */}
          <div className="p-3.5 rounded-xl bg-indigo-50/60 border border-indigo-200/70 space-y-2">
            <label className="block text-xs font-semibold text-indigo-950">
              Spot / Furniture Zone (e.g., Wardrobe, TV Unit, Cabinet)
            </label>
            <input
              type="text"
              required
              value={subLocation}
              onChange={(e) => setSubLocation(e.target.value)}
              placeholder="Type custom spot or pick a chip below..."
              className="w-full rounded-xl border border-indigo-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-indigo-600"
            />
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {suggestedSpots.map((spot) => (
                <button
                  type="button"
                  key={spot}
                  onClick={() => setSubLocation(spot)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${subLocation === spot
                      ? 'bg-indigo-600 text-white'
                      : 'bg-white text-indigo-800 border border-indigo-200 hover:bg-indigo-100'
                    }`}
                >
                  {spot}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Item Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={
                itemType === 'consumable'
                  ? 'e.g., Extra Microfiber Duvet Cover'
                  : 'e.g., Dyson V8 Cordless Vacuum'
              }
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:outline-none focus:border-[#FF385C]"
            />
          </div>

          {itemType === 'consumable' ? (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-800"
                >
                  {CONSUMABLE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Current Qty
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={currentQty}
                    onChange={(e) => setCurrentQty(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Par Target
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={parLevel}
                    onChange={(e) => setParLevel(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Unit</label>
                  <input
                    type="text"
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Unit Cost (₹ INR)
                </label>
                <input
                  type="number"
                  min="0"
                  value={unitCost}
                  onChange={(e) => setUnitCost(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Brand & Model
                  </label>
                  <input
                    type="text"
                    value={brandModel}
                    onChange={(e) => setBrandModel(e.target.value)}
                    placeholder="e.g., Dyson V8 Absolute"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Replacement Value (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={purchaseCost}
                    onChange={(e) => setPurchaseCost(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Warranty Expiry
                  </label>
                  <input
                    type="date"
                    value={warrantyExpiry}
                    onChange={(e) => setWarrantyExpiry(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Condition</label>
                  <select
                    value={condition}
                    onChange={(e) => setCondition(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="Excellent">Excellent</option>
                    <option value="Good">Good</option>
                    <option value="Needs Repair">Needs Repair</option>
                    <option value="Damaged">Damaged</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Notes</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Shelf placement, serial tag, or condition note"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </>
          )}
        </div>

        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-[#FF385C] hover:bg-[#E02849] text-white text-xs font-semibold shadow-sm cursor-pointer"
          >
            Save to {subLocation || 'Room'}
          </button>
        </div>
      </form>
    </div>
  );
}

// ============================================================================
// SUB-COMPONENT: ADD CUSTOM ROOM MODAL
// ============================================================================

function AddRoomModal({
  properties,
  defaultPropertyId,
  onClose,
  onAdd
}: {
  properties: Property[];
  defaultPropertyId: string;
  onClose: () => void;
  onAdd: (roomName: string, iconKey: string, propScope: string) => void;
}) {
  const [roomName, setRoomName] = useState('');
  const [iconKey, setIconKey] = useState('door');
  const [propScope, setPropScope] = useState(defaultPropertyId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomName.trim()) return;
    onAdd(roomName, iconKey, propScope);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-slate-200 max-w-md w-full overflow-hidden shadow-2xl"
      >
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="font-bold text-slate-900 text-base">Add New Room to Navigation</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Room Name</label>
            <input
              type="text"
              required
              value={roomName}
              onChange={(e) => setRoomName(e.target.value)}
              placeholder="e.g., Study / Home Office or Powder Room"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:outline-none focus:border-[#FF385C]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Assign to Property
            </label>
            <select
              value={propScope}
              onChange={(e) => setPropScope(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-800"
            >
              <option value="all">All Properties</option>
              {properties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.shortName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Room Icon</label>
            <div className="grid grid-cols-6 gap-2">
              {['door', 'sofa', 'bed-double', 'utensils', 'bath', 'sun'].map((ic) => (
                <button
                  type="button"
                  key={ic}
                  onClick={() => setIconKey(ic)}
                  className={`p-2.5 rounded-xl border flex items-center justify-center cursor-pointer ${iconKey === ic
                      ? 'border-[#FF385C] bg-[#FF385C]/10 text-[#FF385C]'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                >
                  <RoomIcon type={ic} className="w-4 h-4" />
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-[#FF385C] hover:bg-[#E02849] text-white text-xs font-semibold cursor-pointer"
          >
            Create Room
          </button>
        </div>
      </form>
    </div>
  );
}

// ============================================================================
// SUB-COMPONENT: SPOT-GROUPED TURNOVER INSPECTION WALKTHROUGH
// ============================================================================

function TurnoverInspectionView({
  properties,
  rooms,
  propertyId,
  setPropertyId,
  assets,
  consumables,
  step,
  setStep,
  assetChecks,
  setAssetChecks,
  consumableUsage,
  setConsumableUsage,
  completed,
  onSubmit,
  onExit
}: {
  properties: Property[];
  rooms: RoomDef[];
  propertyId: string;
  setPropertyId: (id: string) => void;
  assets: AssetItem[];
  consumables: ConsumableItem[];
  step: number;
  setStep: React.Dispatch<React.SetStateAction<number>>;
  assetChecks: Record<string, AssetCheck>;
  setAssetChecks: React.Dispatch<React.SetStateAction<Record<string, AssetCheck>>>;
  consumableUsage: Record<string, number>;
  setConsumableUsage: React.Dispatch<React.SetStateAction<Record<string, number>>>;
  completed: boolean;
  onSubmit: () => void;
  onExit: () => void;
}) {
  const currentRoom = rooms[step] || rooms[0];
  const roomAssets = assets.filter((a) => a.roomId === currentRoom?.id);
  const roomConsumables = consumables.filter((c) => c.roomId === currentRoom?.id);
  const currentProp = properties.find((p) => p.id === propertyId);

  // Group current room's assets & consumables by subLocation (Spot / Furniture Zone)
  const spotGroups = useMemo(() => {
    const map: Record<string, SpotGroup> = {};
    roomAssets.forEach((a) => {
      const spot = a.subLocation || 'General Room Area';
      if (!map[spot]) map[spot] = { spotName: spot, assets: [], consumables: [] };
      map[spot].assets.push(a);
    });
    roomConsumables.forEach((c) => {
      const spot = c.subLocation || 'General Room Area';
      if (!map[spot]) map[spot] = { spotName: spot, assets: [], consumables: [] };
      map[spot].consumables.push(c);
    });
    return Object.values(map);
  }, [roomAssets, roomConsumables]);

  const toggleAssetStatus = (assetId: string, status: string) => {
    setAssetChecks((prev) => ({
      ...prev,
      [assetId]: { status, note: prev[assetId]?.note || '' }
    }));
  };

  const updateAssetNote = (assetId: string, note: string) => {
    setAssetChecks((prev) => ({
      ...prev,
      [assetId]: { status: 'Flagged', note }
    }));
  };

  const adjustUsedConsumable = (conId: string, delta: number, maxAvailable: number) => {
    setConsumableUsage((prev) => {
      const current = prev[conId] || 0;
      const next = Math.max(0, Math.min(maxAvailable, current + delta));
      return { ...prev, [conId]: next };
    });
  };

  if (completed) {
    const flaggedCount = Object.values(assetChecks).filter((c) => c.status === 'Flagged').length;
    const totalUsedItems = Object.values(consumableUsage).reduce((a, b) => a + b, 0);

    return (
      <div className="max-w-xl mx-auto bg-white rounded-2xl border border-slate-200 p-8 text-center shadow-xs">
        <div className="w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-4">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-slate-900">Checkout Inspection Completed!</h2>
        <p className="text-sm text-slate-500 mt-1.5">
          All room & wardrobe/spot checks for <strong>{currentProp?.name}</strong> have been synced to your live inventory.
        </p>

        <div className="grid grid-cols-2 gap-3 my-6 text-left">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <span className="text-xs text-slate-500 block">Consumables Deducted</span>
            <strong className="text-lg font-bold text-slate-900">{totalUsedItems} units</strong>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <span className="text-xs text-slate-500 block">New Asset Flags</span>
            <strong
              className={`text-lg font-bold ${flaggedCount > 0 ? 'text-rose-600' : 'text-emerald-600'
                }`}
            >
              {flaggedCount} {flaggedCount === 1 ? 'issue' : 'issues'}
            </strong>
          </div>
        </div>

        <button
          onClick={onExit}
          className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold cursor-pointer"
        >
          Return to Action Center
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#FF385C]">
            Spot-by-Spot Housekeeping Walkthrough
          </span>
          <h1 className="text-lg sm:text-xl font-bold text-slate-900 mt-0.5">
            Turnover Inspection Mode
          </h1>
          <p className="text-xs text-slate-500">
            Last Guest: {currentProp?.lastGuest} • Check each wardrobe, cabinet, and furniture spot in one pass.
          </p>
        </div>

        <select
          value={propertyId}
          onChange={(e) => setPropertyId(e.target.value)}
          className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800"
        >
          {properties.map((p) => (
            <option key={p.id} value={p.id}>
              {p.shortName}
            </option>
          ))}
        </select>
      </div>

      {/* Room Stepper */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {rooms.map((r, idx) => (
          <button
            key={r.id}
            onClick={() => setStep(idx)}
            className={`px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${step === idx
                ? 'bg-[#FF385C] text-white shadow-xs'
                : idx < step
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-white text-slate-600 border border-slate-200'
              }`}
          >
            {idx + 1}. {r.name}
          </button>
        ))}
      </div>

      {/* Room Checklist Card Grouped by Spot / Furniture Zone */}
      {currentRoom && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
          <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <h2 className="font-bold text-slate-900 text-base">
              Room {step + 1} of {rooms.length}: {currentRoom.name}
            </h2>
            <span className="text-xs text-slate-500">
              {spotGroups.length} Spots • {roomAssets.length} Assets • {roomConsumables.length}{' '}
              Consumables
            </span>
          </div>

          <div className="p-5 space-y-6">
            {spotGroups.length === 0 ? (
              <p className="text-xs text-slate-500 italic">No inventory items in this room.</p>
            ) : (
              spotGroups.map((spotGroup) => (
                <div
                  key={spotGroup.spotName}
                  className="rounded-2xl border border-indigo-200/70 bg-indigo-50/20 overflow-hidden"
                >
                  {/* Spot Heading */}
                  <div className="px-4 py-2.5 bg-indigo-50/80 border-b border-indigo-200/60 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-indigo-600" />
                      <h3 className="text-xs sm:text-sm font-bold text-indigo-950">
                        {spotGroup.spotName}
                      </h3>
                    </div>
                    <span className="text-[11px] font-semibold text-indigo-700">
                      {spotGroup.assets.length + spotGroup.consumables.length} items to verify
                    </span>
                  </div>

                  <div className="p-4 space-y-3 bg-white">
                    {/* Fixed Assets inside this Spot */}
                    {spotGroup.assets.map((asset) => {
                      const check = assetChecks[asset.id] || { status: 'Intact', note: '' };
                      const isFlagged = check.status === 'Flagged';

                      return (
                        <div
                          key={asset.id}
                          className={`p-3.5 rounded-xl border ${isFlagged ? 'bg-rose-50/40 border-rose-200' : 'bg-white border-slate-200'
                            }`}
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div>
                              <div className="flex items-center gap-1.5 mb-0.5">
                                <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-600">
                                  ASSET
                                </span>
                                <span className="text-xs text-slate-500">{asset.brandModel}</span>
                              </div>
                              <p className="text-sm font-bold text-slate-900">{asset.name}</p>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => toggleAssetStatus(asset.id, 'Intact')}
                                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 border cursor-pointer ${!isFlagged
                                    ? 'bg-emerald-600 text-white border-emerald-600'
                                    : 'bg-white text-slate-600 border-slate-200'
                                  }`}
                              >
                                <Check className="w-3.5 h-3.5" />
                                Intact
                              </button>
                              <button
                                type="button"
                                onClick={() => toggleAssetStatus(asset.id, 'Flagged')}
                                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 border cursor-pointer ${isFlagged
                                    ? 'bg-rose-600 text-white border-rose-600'
                                    : 'bg-white text-slate-600 border-slate-200 hover:bg-rose-50'
                                  }`}
                              >
                                <AlertTriangle className="w-3.5 h-3.5" />
                                Flag Issue
                              </button>
                            </div>
                          </div>

                          {isFlagged && (
                            <div className="mt-3">
                              <input
                                type="text"
                                value={check.note}
                                onChange={(e) => updateAssetNote(asset.id, e.target.value)}
                                placeholder="Describe damage or missing item for AirCover report..."
                                className="w-full rounded-lg border border-rose-300 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-rose-500"
                              />
                            </div>
                          )}
                        </div>
                      );
                    })}

                    {/* Consumables inside this Spot */}
                    {spotGroup.consumables.map((con) => {
                      const usedQty = consumableUsage[con.id] || 0;
                      return (
                        <div
                          key={con.id}
                          className="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between gap-3 bg-slate-50/40"
                        >
                          <div>
                            <div className="flex items-center gap-1.5 mb-0.5">
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200/70">
                                CONSUMABLE
                              </span>
                              <span className="text-xs text-slate-500">
                                In stock: <strong>{con.currentQty} {con.unit}</strong>
                              </span>
                            </div>
                            <p className="text-sm font-semibold text-slate-900">{con.name}</p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-xs text-slate-500 hidden sm:inline">Used:</span>
                            <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white p-0.5">
                              <button
                                type="button"
                                onClick={() => adjustUsedConsumable(con.id, -1, con.currentQty)}
                                disabled={usedQty === 0}
                                className="w-8 h-8 rounded-lg font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                              >
                                -
                              </button>
                              <span className="px-3 text-xs font-bold text-slate-900">{usedQty}</span>
                              <button
                                type="button"
                                onClick={() => adjustUsedConsumable(con.id, 1, con.currentQty)}
                                disabled={usedQty >= con.currentQty}
                                className="w-8 h-8 rounded-lg font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                              >
                                +
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="px-5 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              disabled={step === 0}
              className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 disabled:opacity-40 cursor-pointer"
            >
              Previous Room
            </button>

            {step < rooms.length - 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => s + 1)}
                className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <span>Next: {rooms[step + 1]?.name}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onSubmit}
                className="px-5 py-2.5 rounded-xl bg-[#FF385C] hover:bg-[#E02849] text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Complete Inspection & Sync</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}