import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  DEFAULT_PRICING_PACKAGES,
  DEFAULT_PROMOTIONS,
  DEFAULT_SITE_CONTENT,
  type BookingRecord,
  type BookingStatus,
  type ConfirmationChannel,
  type CustomerRecord,
  type CustomerSegment,
  type PackageType,
  type PricingPackage,
  type PromotionOffer,
  type ServiceType,
  type SiteContent,
} from '../types/logistics';
import { auth, db, handleFirestoreError, OperationType } from './firebase';

function clampString(val: string, maxLen: number): string {
  return val.trim().slice(0, maxLen);
}

function clampNumber(val: number, minVal: number, maxVal: number): number {
  if (!Number.isFinite(val)) return minVal;
  return Math.min(maxVal, Math.max(minVal, val));
}

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 64);
  return cleaned.length > 0 ? cleaned : `id-${Date.now()}`;
}

export async function fetchPublicCatalog(): Promise<{
  packages: PricingPackage[];
  promotions: PromotionOffer[];
  siteContent: SiteContent;
}> {
  let packages = DEFAULT_PRICING_PACKAGES;
  let promotions = DEFAULT_PROMOTIONS;
  let siteContent = DEFAULT_SITE_CONTENT;

  try {
    const pkgQ = query(
      collection(db, 'pricingPackages'),
      where('isActive', '==', true),
      limit(20)
    );
    const pkgSnap = await getDocs(pkgQ);
    if (!pkgSnap.empty) {
      packages = pkgSnap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<PricingPackage, 'id'>) }))
        .sort((a, b) => a.sortOrder - b.sortOrder);
    }
  } catch (err) {
    console.warn('Using default pricing catalog:', err);
  }

  try {
    const promoQ = query(
      collection(db, 'promotions'),
      where('isActive', '==', true),
      limit(10)
    );
    const promoSnap = await getDocs(promoQ);
    if (!promoSnap.empty) {
      promotions = promoSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<PromotionOffer, 'id'>),
      }));
    }
  } catch (err) {
    console.warn('Using default promotions:', err);
  }

  try {
    const contentSnap = await getDoc(doc(db, 'siteContent', 'main'));
    if (contentSnap.exists()) {
      siteContent = {
        ...DEFAULT_SITE_CONTENT,
        ...(contentSnap.data() as Partial<SiteContent>),
      };
    }
  } catch (err) {
    console.warn('Using default site content:', err);
  }

  return { packages, promotions, siteContent };
}

export interface CreateBookingInput {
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
}

export async function createDeliveryBooking(
  input: CreateBookingInput
): Promise<BookingRecord> {
  const bookingId = sanitizeId(`bk-${Date.now()}-${Math.floor(Math.random() * 9999)}`);
  const path = `bookings/${bookingId}`;
  const currentUser = auth.currentUser;
  const createdByUid =
    currentUser && currentUser.emailVerified ? currentUser.uid : '';

  const payload = {
    bookingRef: clampString(input.bookingRef.toUpperCase().replace(/[^A-Z0-9-]/g, ''), 32),
    customerName: clampString(input.customerName, 100),
    customerPhone: clampString(input.customerPhone, 25),
    customerEmail: clampString(input.customerEmail, 120),
    pickupAddress: clampString(input.pickupAddress, 250),
    dropoffAddress: clampString(input.dropoffAddress, 250),
    pickupZone: clampString(input.pickupZone, 80),
    dropoffZone: clampString(input.dropoffZone, 80),
    serviceType: input.serviceType,
    packageType: input.packageType,
    packageDescription: clampString(input.packageDescription, 400),
    preferredDate: clampString(input.preferredDate, 30),
    distanceKm: clampNumber(Number(input.distanceKm.toFixed(2)), 0, 250),
    durationMins: clampNumber(Math.round(input.durationMins), 0, 600),
    estimatedPriceNgn: clampNumber(Math.round(input.estimatedPriceNgn), 500, 10000000),
    confirmationChannel: input.confirmationChannel,
    status: 'pending' as BookingStatus,
    riderNote: '',
    createdByUid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'bookings', bookingId), payload);
    return {
      id: bookingId,
      ...payload,
      createdAt: null,
      updatedAt: null,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateBookingAsAdmin(
  bookingId: string,
  updates: {
    status: BookingStatus;
    riderNote: string;
    estimatedPriceNgn: number;
    preferredDate: string;
  }
): Promise<void> {
  const path = `bookings/${bookingId}`;
  try {
    await updateDoc(doc(db, 'bookings', bookingId), {
      status: updates.status,
      riderNote: clampString(updates.riderNote, 300),
      estimatedPriceNgn: clampNumber(Math.round(updates.estimatedPriceNgn), 500, 10000000),
      preferredDate: clampString(updates.preferredDate, 30),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteBookingAsAdmin(bookingId: string): Promise<void> {
  const path = `bookings/${bookingId}`;
  try {
    await deleteDoc(doc(db, 'bookings', bookingId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function savePricingPackageAsAdmin(pkg: PricingPackage): Promise<void> {
  const id = sanitizeId(pkg.id || pkg.slug);
  const path = `pricingPackages/${id}`;
  const payload = {
    name: clampString(pkg.name, 80),
    slug: clampString(pkg.slug.toLowerCase().replace(/[^a-z0-9-]/g, '-'), 40),
    category: pkg.category,
    basePriceNgn: clampNumber(Math.round(pkg.basePriceNgn), 0, 10000000),
    pricePerKmNgn: clampNumber(Math.round(pkg.pricePerKmNgn), 0, 50000),
    deliveryWindow: clampString(pkg.deliveryWindow, 80),
    summary: clampString(pkg.summary, 240),
    targetAudience: clampString(pkg.targetAudience, 100),
    isFeatured: Boolean(pkg.isFeatured),
    isActive: Boolean(pkg.isActive),
    sortOrder: clampNumber(Math.round(pkg.sortOrder), 0, 100),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'pricingPackages', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function savePromotionAsAdmin(promo: PromotionOffer): Promise<void> {
  const id = sanitizeId(promo.id || `promo-${Date.now()}`);
  const path = `promotions/${id}`;
  const payload = {
    title: clampString(promo.title, 100),
    subtitle: clampString(promo.subtitle, 220),
    priceNgn: clampNumber(Math.round(promo.priceNgn), 0, 10000000),
    deliveriesIncluded: clampNumber(Math.round(promo.deliveriesIncluded), 1, 500),
    savingsLabel: clampString(promo.savingsLabel, 80),
    ctaLabel: clampString(promo.ctaLabel, 60),
    whatsappMessage: clampString(promo.whatsappMessage, 300),
    isActive: Boolean(promo.isActive),
    isHeroFeatured: Boolean(promo.isHeroFeatured),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'promotions', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deletePromotionAsAdmin(promoId: string): Promise<void> {
  const path = `promotions/${promoId}`;
  try {
    await deleteDoc(doc(db, 'promotions', promoId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveSiteContentAsAdmin(content: SiteContent): Promise<void> {
  const path = 'siteContent/main';
  const payload = {
    heroHeadline: clampString(content.heroHeadline, 140),
    heroSubheadline: clampString(content.heroSubheadline, 320),
    aboutIntro: clampString(content.aboutIntro, 600),
    missionStatement: clampString(content.missionStatement, 400),
    visionStatement: clampString(content.visionStatement, 400),
    whatsappNumber: clampString(content.whatsappNumber, 25),
    phoneDisplay: clampString(content.phoneDisplay, 30),
    contactEmail: clampString(content.contactEmail, 120),
    officeAddress: clampString(content.officeAddress, 200),
    instagramHandle: clampString(content.instagramHandle, 80),
    twitterHandle: clampString(content.twitterHandle, 80),
    facebookHandle: clampString(content.facebookHandle, 80),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'siteContent', 'main'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveCustomerAsAdmin(
  customer: Omit<CustomerRecord, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
): Promise<void> {
  const isNew = !customer.id;
  const id = sanitizeId(customer.id || `cust-${Date.now()}-${Math.floor(Math.random() * 999)}`);
  const path = `customers/${id}`;

  const baseFields = {
    fullName: clampString(customer.fullName, 100),
    phone: clampString(customer.phone, 25),
    email: clampString(customer.email, 120),
    businessName: clampString(customer.businessName, 120),
    segment: customer.segment as CustomerSegment,
    defaultPickupAddress: clampString(customer.defaultPickupAddress, 250),
    activeBundleCredits: clampNumber(Math.round(customer.activeBundleCredits), 0, 500),
    notes: clampString(customer.notes, 400),
    updatedAt: serverTimestamp(),
  };

  try {
    if (isNew) {
      await setDoc(doc(db, 'customers', id), {
        ...baseFields,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'customers', id), baseFields);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteCustomerAsAdmin(customerId: string): Promise<void> {
  const path = `customers/${customerId}`;
  try {
    await deleteDoc(doc(db, 'customers', customerId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function initializeCatalogDefaultsAsAdmin(): Promise<void> {
  const batch = writeBatch(db);
  for (const pkg of DEFAULT_PRICING_PACKAGES) {
    const { id, ...rest } = pkg;
    batch.set(doc(db, 'pricingPackages', id), {
      ...rest,
      updatedAt: serverTimestamp(),
    });
  }
  for (const promo of DEFAULT_PROMOTIONS) {
    const { id, ...rest } = promo;
    batch.set(doc(db, 'promotions', id), {
      ...rest,
      updatedAt: serverTimestamp(),
    });
  }
  batch.set(doc(db, 'siteContent', 'main'), {
    ...DEFAULT_SITE_CONTENT,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'catalog-batch-init');
  }
}

export async function fetchMyBookings(uid: string): Promise<BookingRecord[]> {
  const path = 'bookings';
  try {
    const q = query(
      collection(db, 'bookings'),
      where('createdByUid', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<BookingRecord, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
