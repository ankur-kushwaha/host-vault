import { Db } from 'mongodb';
import type { AppSettings, AssetItem, ConsumableItem, InventoryData, Property, RoomDef, SpotFolderMeta } from './types';

export const DEFAULT_SETTINGS: AppSettings = {
  id: 'app-settings',
  workspaceName: 'HostVault',
  workspaceSubtitle: 'Airbnb Inventory OS',
  managerName: 'Host Operations',
  currency: 'INR',
  defaultReorderPercent: 40,
  defaultSupplier: 'Blinkit / Local Vendor',
  autoFlagTurnoverDamage: true,
  includeSpotInReorderExport: true
};

export const DEFAULT_PROPERTIES: Property[] = [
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

export const DEFAULT_ROOMS: RoomDef[] = [
  { id: 'living', name: 'Living & Dining Room', icon: 'sofa', properties: ['prop-1', 'prop-2'] },
  { id: 'master-bed', name: 'Master Bedroom', icon: 'bed-double', properties: ['prop-1', 'prop-2'] },
  { id: 'guest-bed-1', name: 'Guest Bedroom 1', icon: 'bed-single', properties: ['prop-1', 'prop-2'] },
  { id: 'guest-bed-2', name: 'Guest Bedroom 2', icon: 'bed-single', properties: ['prop-1'] },
  { id: 'kitchen', name: 'Kitchen & Utility', icon: 'utensils', properties: ['prop-1', 'prop-2'] },
  { id: 'bathrooms', name: 'Bathrooms', icon: 'bath', properties: ['prop-1', 'prop-2'] },
  { id: 'balcony', name: 'Balcony & Outdoor', icon: 'sun', properties: ['prop-1', 'prop-2'] }
];

export const DEFAULT_CONSUMABLES: ConsumableItem[] = [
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

export const DEFAULT_ASSETS: AssetItem[] = [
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

let seedPromise: Promise<void> | null = null;

export async function ensureSeeded(db: Db): Promise<void> {
  if (!seedPromise) {
    seedPromise = (async () => {
      const propertiesCol = db.collection<Property>('properties');
      const roomsCol = db.collection<RoomDef>('rooms');
      const consumablesCol = db.collection<ConsumableItem>('consumables');
      const assetsCol = db.collection<AssetItem>('assets');
      const spotsCol = db.collection<SpotFolderMeta>('spots');
      const settingsCol = db.collection<AppSettings>('settings');

      await Promise.all([
        propertiesCol.createIndex({ id: 1 }, { unique: true }),
        roomsCol.createIndex({ id: 1 }, { unique: true }),
        consumablesCol.createIndex({ id: 1 }, { unique: true }),
        assetsCol.createIndex({ id: 1 }, { unique: true }),
        spotsCol.createIndex({ id: 1 }, { unique: true }),
        settingsCol.createIndex({ id: 1 }, { unique: true }),
      ]);

      const [propCount, roomCount, conCount, astCount, settingsCount] = await Promise.all([
        propertiesCol.estimatedDocumentCount(),
        roomsCol.estimatedDocumentCount(),
        consumablesCol.estimatedDocumentCount(),
        assetsCol.estimatedDocumentCount(),
        settingsCol.estimatedDocumentCount(),
      ]);

      if (propCount === 0) await propertiesCol.insertMany(DEFAULT_PROPERTIES);
      if (roomCount === 0) await roomsCol.insertMany(DEFAULT_ROOMS);
      if (conCount === 0) await consumablesCol.insertMany(DEFAULT_CONSUMABLES);
      if (astCount === 0) await assetsCol.insertMany(DEFAULT_ASSETS);
      if (settingsCount === 0) await settingsCol.insertOne({ ...DEFAULT_SETTINGS });
    })().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }

  return seedPromise;
}

export async function resetDatabaseToDefaults(db: Db): Promise<InventoryData> {
  await Promise.all([
    db.collection('properties').deleteMany({}),
    db.collection('rooms').deleteMany({}),
    db.collection('consumables').deleteMany({}),
    db.collection('assets').deleteMany({}),
    db.collection('spots').deleteMany({}),
    db.collection('settings').deleteMany({}),
    db.collection('schema_migrations').deleteMany({ id: 'inventory-room-placements-v1' }),
  ]);
  seedPromise = null;
  return getInventoryFromDb(db);
}

export async function getInventoryFromDb(db: Db): Promise<InventoryData> {
  await ensureSeeded(db);

  const migrations = db.collection('schema_migrations');
  const migrationId = 'inventory-room-placements-v1';
  if (!(await migrations.findOne({ id: migrationId }))) {
    const consumablesCol = db.collection<ConsumableItem & { _id?: unknown }>('consumables');
    const assetsCol = db.collection<AssetItem & { _id?: unknown }>('assets');
    const [legacyConsumables, legacyAssets] = await Promise.all([
      consumablesCol.find({ placements: { $exists: false } }).toArray(),
      assetsCol.find({ placements: { $exists: false } }).toArray()
    ]);
    await Promise.all([
      ...legacyConsumables.map((item) => consumablesCol.updateOne({ id: item.id }, { $set: { placements: [{ roomId: item.roomId, subLocation: item.subLocation || 'General Room Area', currentQty: Math.max(0, Number(item.currentQty) || 0) }] } })),
      ...legacyAssets.map((item) => assetsCol.updateOne({ id: item.id }, { $set: { placements: [{ roomId: item.roomId, subLocation: item.subLocation || 'General Room Area', condition: item.condition || 'Good', quantity: 1 }] } }))
    ]);
    await Promise.all([
      consumablesCol.updateMany({}, { $unset: { roomId: '', subLocation: '', currentQty: '', activePlacementRoomId: '' } }),
      assetsCol.updateMany({}, { $unset: { roomId: '', subLocation: '', condition: '', activePlacementRoomId: '' } })
    ]);
    await migrations.insertOne({ id: migrationId, completedAt: new Date().toISOString() }).catch(() => undefined);
  }

  const [properties, rooms, consumables, assets, spots, settingsDoc] = await Promise.all([
    db.collection<Property>('properties').find({}, { projection: { _id: 0 } }).toArray(),
    db.collection<RoomDef>('rooms').find({}, { projection: { _id: 0 } }).toArray(),
    db.collection<ConsumableItem>('consumables').find({}, { projection: { _id: 0, createdAt: 0 } }).sort({ createdAt: -1, _id: 1 }).toArray(),
    db.collection<AssetItem>('assets').find({}, { projection: { _id: 0, createdAt: 0 } }).sort({ createdAt: -1, _id: 1 }).toArray(),
    db.collection<SpotFolderMeta>('spots').find({}, { projection: { _id: 0 } }).toArray(),
    db.collection<AppSettings>('settings').findOne({ id: 'app-settings' }, { projection: { _id: 0 } }),
  ]);

  const consumableViews = consumables.map((item) => {
    const firstPlacement = item.placements?.[0];
    return { ...item, roomId: firstPlacement?.roomId || '', subLocation: firstPlacement?.subLocation ?? '', currentQty: item.placements?.reduce((sum, placement) => sum + Math.max(0, Number(placement.currentQty) || 0), 0) || 0 };
  });
  const assetViews = assets.map((item) => {
    const firstPlacement = item.placements?.[0];
    return { ...item, roomId: firstPlacement?.roomId || '', subLocation: firstPlacement?.subLocation ?? '', condition: firstPlacement?.condition || 'Good' };
  });
  return {
    properties,
    rooms,
    consumables: consumableViews,
    assets: assetViews,
    spots,
    settings: settingsDoc ?? { ...DEFAULT_SETTINGS },
  };
}
