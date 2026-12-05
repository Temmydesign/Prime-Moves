import {
  DEFAULT_PRICING_PACKAGES,
  LAGOS_ZONES,
  PACKAGE_TYPE_OPTIONS,
  SERVICE_TYPE_LABELS,
  type BookingRecord,
  type PackageType,
  type PricingPackage,
  type ServiceType,
} from '../types/logistics';

export function formatNaira(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  return `₦${safe.toLocaleString('en-NG')}`;
}

export interface PriceEstimateInput {
  serviceType: ServiceType;
  packageType: PackageType;
  pickupZoneId: string;
  dropoffZoneId: string;
  routeDistanceKm?: number | null;
  packages: PricingPackage[];
}

export interface PriceEstimateBreakdown {
  baseFareNgn: number;
  distanceChargeNgn: number;
  packageSurchargeNgn: number;
  interAxisBridgeFeeNgn: number;
  totalNgn: number;
  estimatedKm: number;
  isRouteMeasured: boolean;
  deliveryWindow: string;
}

export function calculateDeliveryEstimate(input: PriceEstimateInput): PriceEstimateBreakdown {
  const activePackages = input.packages.length > 0 ? input.packages : DEFAULT_PRICING_PACKAGES;
  const matchedPackage =
    activePackages.find((pkg) => pkg.slug === input.serviceType) ||
    DEFAULT_PRICING_PACKAGES.find((pkg) => pkg.slug === input.serviceType) ||
    DEFAULT_PRICING_PACKAGES[0];

  const pickupZone = LAGOS_ZONES.find((z) => z.id === input.pickupZoneId) || LAGOS_ZONES[0];
  const dropoffZone = LAGOS_ZONES.find((z) => z.id === input.dropoffZoneId) || LAGOS_ZONES[10];

  const isInterAxis = pickupZone.axis !== dropoffZone.axis;
  const isSameZone = pickupZone.id === dropoffZone.id;

  const isRouteMeasured =
    typeof input.routeDistanceKm === 'number' &&
    Number.isFinite(input.routeDistanceKm) &&
    input.routeDistanceKm > 0;

  // When Google Maps Routes API provides exact distance, use it; otherwise derive a fair Lagos zone estimate
  const estimatedKm = isRouteMeasured
    ? Number(input.routeDistanceKm!.toFixed(1))
    : isSameZone
      ? 5.5
      : isInterAxis
        ? 22
        : 12.5;

  const baseFareNgn = matchedPackage.basePriceNgn;
  const billableKm = Math.max(0, estimatedKm - 3);
  const distanceChargeNgn = Math.round((billableKm * matchedPackage.pricePerKmNgn) / 100) * 100;
  const packageOption =
    PACKAGE_TYPE_OPTIONS.find((p) => p.id === input.packageType) || PACKAGE_TYPE_OPTIONS[0];
  const packageSurchargeNgn = packageOption.surchargeNgn;
  const interAxisBridgeFeeNgn = isInterAxis ? 1000 : 0;

  const rawTotal = baseFareNgn + distanceChargeNgn + packageSurchargeNgn + interAxisBridgeFeeNgn;
  const totalNgn = Math.max(1500, Math.round(rawTotal / 100) * 100);

  return {
    baseFareNgn,
    distanceChargeNgn,
    packageSurchargeNgn,
    interAxisBridgeFeeNgn,
    totalNgn,
    estimatedKm,
    isRouteMeasured,
    deliveryWindow: matchedPackage.deliveryWindow,
  };
}

export function generateBookingRef(): string {
  const year = new Date().getFullYear();
  const rand = Math.floor(1000 + Math.random() * 9000);
  const suffix = String.fromCharCode(65 + Math.floor(Math.random() * 26));
  return `PM-${year}-${rand}${suffix}`;
}

export function buildWhatsAppUrl(rawPhone: string, message: string): string {
  const digits = rawPhone.replace(/\D/g, '') || '2348095550192';
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function buildBookingWhatsAppMessage(booking: {
  bookingRef: string;
  customerName: string;
  customerPhone: string;
  pickupAddress: string;
  dropoffAddress: string;
  serviceType: ServiceType;
  packageType: PackageType;
  packageDescription: string;
  preferredDate: string;
  estimatedPriceNgn: number;
}): string {
  const packageLabel =
    PACKAGE_TYPE_OPTIONS.find((p) => p.id === booking.packageType)?.label || booking.packageType;

  return [
    `Hello PrimeMoves Swift Delivery,`,
    `I just submitted an online delivery booking.`,
    ``,
    `Booking Ref: ${booking.bookingRef}`,
    `Customer: ${booking.customerName} (${booking.customerPhone})`,
    `Service: ${SERVICE_TYPE_LABELS[booking.serviceType]}`,
    `Package: ${packageLabel} — ${booking.packageDescription}`,
    `Pickup: ${booking.pickupAddress}`,
    `Drop-off: ${booking.dropoffAddress}`,
    `Preferred Date: ${booking.preferredDate}`,
    `Estimated Fare: ${formatNaira(booking.estimatedPriceNgn)}`,
    ``,
    `Please confirm rider dispatch.`,
  ].join('\n');
}

export function buildBookingMailtoUrl(
  recipientEmail: string,
  booking: Pick<
    BookingRecord,
    | 'bookingRef'
    | 'customerName'
    | 'customerPhone'
    | 'pickupAddress'
    | 'dropoffAddress'
    | 'serviceType'
    | 'packageType'
    | 'packageDescription'
    | 'preferredDate'
    | 'estimatedPriceNgn'
  >
): string {
  const subject = `PrimeMoves Booking Confirmation – ${booking.bookingRef}`;
  const body = buildBookingWhatsAppMessage(booking);
  return `mailto:${encodeURIComponent(recipientEmail)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
