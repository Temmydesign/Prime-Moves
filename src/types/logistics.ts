import type { Timestamp } from 'firebase/firestore';

export type ServiceType = 'same-day' | 'express' | 'corporate' | 'ecommerce' | 'bulk';

export type PackageType =
  | 'documents'
  | 'parcel'
  | 'fashion'
  | 'food'
  | 'electronics'
  | 'bulk-cartons';

export type ConfirmationChannel = 'whatsapp' | 'email' | 'both';

export type BookingStatus =
  | 'pending'
  | 'confirmed'
  | 'assigned'
  | 'in-transit'
  | 'delivered'
  | 'cancelled';

export type CustomerSegment =
  | 'online-vendor'
  | 'fashion'
  | 'ecommerce'
  | 'restaurant'
  | 'corporate'
  | 'individual';

export interface BookingRecord {
  id: string;
  bookingRef: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  pickupAddress: string;
  dropoffAddress: string;
  pickupZone: string;
  dropoffZone: string;
  serviceType: ServiceType;
  packageType: PackageType;
  packageDescription: string;
  preferredDate: string;
  distanceKm: number;
  durationMins: number;
  estimatedPriceNgn: number;
  confirmationChannel: ConfirmationChannel;
  status: BookingStatus;
  riderNote: string;
  createdByUid: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface PricingPackage {
  id: string;
  name: string;
  slug: string;
  category: 'standard' | 'bundle' | 'corporate';
  basePriceNgn: number;
  pricePerKmNgn: number;
  deliveryWindow: string;
  summary: string;
  targetAudience: string;
  isFeatured: boolean;
  isActive: boolean;
  sortOrder: number;
  updatedAt?: Timestamp | null;
}

export interface PromotionOffer {
  id: string;
  title: string;
  subtitle: string;
  priceNgn: number;
  deliveriesIncluded: number;
  savingsLabel: string;
  ctaLabel: string;
  whatsappMessage: string;
  isActive: boolean;
  isHeroFeatured: boolean;
  updatedAt?: Timestamp | null;
}

export interface SiteContent {
  heroHeadline: string;
  heroSubheadline: string;
  aboutIntro: string;
  missionStatement: string;
  visionStatement: string;
  whatsappNumber: string;
  phoneDisplay: string;
  contactEmail: string;
  officeAddress: string;
  instagramHandle: string;
  twitterHandle: string;
  facebookHandle: string;
  updatedAt?: Timestamp | null;
}

export interface CustomerRecord {
  id: string;
  fullName: string;
  phone: string;
  email: string;
  businessName: string;
  segment: CustomerSegment;
  defaultPickupAddress: string;
  activeBundleCredits: number;
  notes: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface LagosZone {
  id: string;
  name: string;
  axis: 'Mainland' | 'Island';
}

export const LAGOS_ZONES: LagosZone[] = [
  { id: 'ikeja', name: 'Ikeja / Allen / GRA', axis: 'Mainland' },
  { id: 'yaba', name: 'Yaba / Ebute Metta', axis: 'Mainland' },
  { id: 'surulere', name: 'Surulere / Bode Thomas', axis: 'Mainland' },
  { id: 'maryland', name: 'Maryland / Anthony / Gbagada', axis: 'Mainland' },
  { id: 'magodo', name: 'Magodo / Ojodu / Omole', axis: 'Mainland' },
  { id: 'ogba', name: 'Ogba / Agege / Iju', axis: 'Mainland' },
  { id: 'festac', name: 'Festac / Amuwo / Mile 2', axis: 'Mainland' },
  { id: 'apapa', name: 'Apapa / Isolo / Oshodi', axis: 'Mainland' },
  { id: 'ikorodu', name: 'Ikorodu / Ketu / Mile 12', axis: 'Mainland' },
  { id: 'vi', name: 'Victoria Island / Oniru', axis: 'Island' },
  { id: 'ikoyi', name: 'Ikoyi / Banana Island', axis: 'Island' },
  { id: 'lekki1', name: 'Lekki Phase 1 / Admiralty', axis: 'Island' },
  { id: 'chevron', name: 'Chevron / Ikota / VGC', axis: 'Island' },
  { id: 'ajah', name: 'Ajah / Sangotedo', axis: 'Island' },
];

export const DEFAULT_SITE_CONTENT: SiteContent = {
  heroHeadline: 'Fast, dependable deliveries across every corner of Lagos.',
  heroSubheadline:
    'Primemoves Swift Delivery Limited moves parcels, fashion orders, meals, and corporate cargo across Lagos Mainland and Island with instant online pricing and real-time dispatch coordination.',
  aboutIntro:
    'Founded in Lagos to solve the daily delivery headaches faced by Nigerian businesses and individuals, Primemoves Swift Delivery Limited combines vetted dispatch riders, disciplined route planning, and modern online booking to make every drop predictable.',
  missionStatement:
    'To deliver packages across Lagos with unmatched speed, transparent pricing, and courteous care so vendors and organisations can keep every promise made to their customers.',
  visionStatement:
    'To become Nigeria’s most trusted technology-driven logistics partner, setting the standard for reliable urban delivery and business fulfillment.',
  whatsappNumber: '2348095550192',
  phoneDisplay: '+234 809 555 0192',
  contactEmail: 'dispatch@primemovesdelivery.com',
  officeAddress: '14 Allen Avenue, Ikeja, Lagos, Nigeria',
  instagramHandle: '@primemovesdelivery',
  twitterHandle: '@primemovesng',
  facebookHandle: 'PrimeMovesSwiftDelivery',
};

export const DEFAULT_PRICING_PACKAGES: PricingPackage[] = [
  {
    id: 'same-day',
    name: 'Same-Day Delivery',
    slug: 'same-day',
    category: 'standard',
    basePriceNgn: 3000,
    pricePerKmNgn: 160,
    deliveryWindow: '4–6 hours across Lagos',
    summary:
      'Scheduled pickup and doorstep drop-off within the same business day for parcels, online orders, and personal errands.',
    targetAudience: 'For individuals & daily vendors',
    isFeatured: false,
    isActive: true,
    sortOrder: 1,
  },
  {
    id: 'express',
    name: 'Express Delivery',
    slug: 'express',
    category: 'standard',
    basePriceNgn: 4500,
    pricePerKmNgn: 220,
    deliveryWindow: 'Under 2 hours point-to-point',
    summary:
      'Dedicated direct rider dispatched immediately for urgent contracts, hot meals, electronics, and time-sensitive packages.',
    targetAudience: 'For urgent & food deliveries',
    isFeatured: true,
    isActive: true,
    sortOrder: 2,
  },
  {
    id: 'ecommerce',
    name: 'E-Commerce Fulfillment',
    slug: 'ecommerce',
    category: 'standard',
    basePriceNgn: 2800,
    pricePerKmNgn: 145,
    deliveryWindow: 'Same-day batch dispatch',
    summary:
      'Reliable order pickups for fashion houses, Instagram vendors, and online stores with WhatsApp confirmation to your buyers.',
    targetAudience: 'For fashion & online stores',
    isFeatured: false,
    isActive: true,
    sortOrder: 3,
  },
  {
    id: 'corporate',
    name: 'Business & Corporate',
    slug: 'corporate',
    category: 'corporate',
    basePriceNgn: 5000,
    pricePerKmNgn: 180,
    deliveryWindow: 'Priority SLA & monthly invoicing',
    summary:
      'Structured office-to-office document runs, client gifting, and recurring multi-branch logistics backed by an account manager.',
    targetAudience: 'For offices & enterprises',
    isFeatured: false,
    isActive: true,
    sortOrder: 4,
  },
  {
    id: 'bulk',
    name: 'Bulk & Van Deliveries',
    slug: 'bulk',
    category: 'corporate',
    basePriceNgn: 9500,
    pricePerKmNgn: 320,
    deliveryWindow: 'Coordinated van & multi-drop',
    summary:
      'High-volume carton transport, wholesale restocking, and event distribution using covered PrimeMoves delivery vans.',
    targetAudience: 'For wholesalers & bulk orders',
    isFeatured: false,
    isActive: true,
    sortOrder: 5,
  },
];

export const DEFAULT_PROMOTIONS: PromotionOffer[] = [
  {
    id: 'promo-10-deliveries',
    title: '₦70,000 for 10 Deliveries',
    subtitle:
      'Lock in ₦7,000 flat per delivery across Lagos Mainland and Island. Built for fashion brands, e-commerce sellers, and growing food vendors.',
    priceNgn: 70000,
    deliveriesIncluded: 10,
    savingsLabel: 'Save up to ₦25,000',
    ctaLabel: 'Subscribe to 10-Delivery Bundle',
    whatsappMessage:
      'Hello PrimeMoves Swift Delivery, I would like to subscribe to the ₦70,000 for 10 Deliveries promotional business package.',
    isActive: true,
    isHeroFeatured: true,
  },
  {
    id: 'promo-monthly-merchant',
    title: '₦195,000 for 30 Deliveries',
    subtitle:
      'Priority morning pickups, dedicated dispatch coordinator, and doorstep proof-of-delivery for high-volume Lagos online stores.',
    priceNgn: 195000,
    deliveriesIncluded: 30,
    savingsLabel: '₦6,500 per drop',
    ctaLabel: 'Request Merchant Plan',
    whatsappMessage:
      'Hello PrimeMoves Swift Delivery, I would like details on the ₦195,000 for 30 Deliveries Merchant Plan for my business.',
    isActive: true,
    isHeroFeatured: false,
  },
];

export const PACKAGE_TYPE_OPTIONS: {
  id: PackageType;
  label: string;
  detail: string;
  surchargeNgn: number;
}[] = [
  { id: 'documents', label: 'Documents & Envelopes', detail: 'Contracts, letters, legal files', surchargeNgn: 0 },
  { id: 'parcel', label: 'Standard Parcel', detail: 'Small to medium boxed items (up to 5kg)', surchargeNgn: 300 },
  { id: 'fashion', label: 'Fashion & Apparel', detail: 'Clothing bags, shoes, accessories', surchargeNgn: 400 },
  { id: 'food', label: 'Food & Perishables', detail: 'Thermal-box priority meal delivery', surchargeNgn: 700 },
  { id: 'electronics', label: 'Electronics & Fragile', detail: 'Careful cushioned transit handling', surchargeNgn: 1200 },
  { id: 'bulk-cartons', label: 'Bulk Cartons / Van Cargo', detail: 'Multiple cartons or heavy items', surchargeNgn: 4500 },
];

export const SERVICE_TYPE_LABELS: Record<ServiceType, string> = {
  'same-day': 'Same-Day Delivery',
  express: 'Express Delivery',
  corporate: 'Business & Corporate',
  ecommerce: 'E-Commerce Delivery',
  bulk: 'Bulk Delivery',
};

export const BOOKING_STATUS_META: Record<
  BookingStatus,
  { label: string; colorClass: string; dotClass: string }
> = {
  pending: {
    label: 'Pending Review',
    colorClass: 'text-amber-800 bg-amber-50 border-amber-200',
    dotClass: 'bg-amber-500',
  },
  confirmed: {
    label: 'Confirmed',
    colorClass: 'text-blue-800 bg-blue-50 border-blue-200',
    dotClass: 'bg-blue-600',
  },
  assigned: {
    label: 'Rider Assigned',
    colorClass: 'text-indigo-800 bg-indigo-50 border-indigo-200',
    dotClass: 'bg-indigo-600',
  },
  'in-transit': {
    label: 'In Transit',
    colorClass: 'text-orange-800 bg-orange-50 border-orange-200',
    dotClass: 'bg-[#F95B00]',
  },
  delivered: {
    label: 'Delivered',
    colorClass: 'text-emerald-800 bg-emerald-50 border-emerald-200',
    dotClass: 'bg-emerald-600',
  },
  cancelled: {
    label: 'Cancelled',
    colorClass: 'text-slate-600 bg-slate-100 border-slate-200',
    dotClass: 'bg-slate-400',
  },
};

export const OWNER_ADMIN_EMAIL = 'temmypes@gmail.com';
