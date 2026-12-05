import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Loader2,
  Mail,
  MessageCircle,
  Package,
  Calendar,
  ArrowRight,
  RotateCcw,
} from 'lucide-react';
import {
  LAGOS_ZONES,
  PACKAGE_TYPE_OPTIONS,
  SERVICE_TYPE_LABELS,
  type BookingRecord,
  type ConfirmationChannel,
  type PackageType,
  type PricingPackage,
  type ServiceType,
  type SiteContent,
} from '../types/logistics';
import {
  buildBookingMailtoUrl,
  buildBookingWhatsAppMessage,
  buildWhatsAppUrl,
  calculateDeliveryEstimate,
  formatNaira,
  generateBookingRef,
} from '../lib/pricing';
import { createDeliveryBooking } from '../lib/dataService';
import { LagosAddressInput, type SelectedLocation } from './LagosAddressInput';
import { LagosRouteMap, type ComputedRouteSummary } from './LagosRouteMap';

interface BookingSectionProps {
  packages: PricingPackage[];
  siteContent: SiteContent;
  selectedService: ServiceType;
  onSelectService: (service: ServiceType) => void;
  hasMapsKey: boolean;
  prefillEmail?: string;
  prefillName?: string;
}

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const BookingSection: React.FC<BookingSectionProps> = ({
  packages,
  siteContent,
  selectedService,
  onSelectService,
  hasMapsKey,
  prefillEmail = '',
  prefillName = '',
}) => {
  const [customerName, setCustomerName] = useState(prefillName);
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState(prefillEmail);
  const [pickupAddress, setPickupAddress] = useState('');
  const [dropoffAddress, setDropoffAddress] = useState('');
  const [pickupZoneId, setPickupZoneId] = useState('ikeja');
  const [dropoffZoneId, setDropoffZoneId] = useState('vi');
  const [pickupLocation, setPickupLocation] = useState<SelectedLocation | null>(null);
  const [dropoffLocation, setDropoffLocation] = useState<SelectedLocation | null>(null);
  const [routeSummary, setRouteSummary] = useState<ComputedRouteSummary | null>(null);
  const [packageType, setPackageType] = useState<PackageType>('parcel');
  const [packageDescription, setPackageDescription] = useState('');
  const [preferredDate, setPreferredDate] = useState(getTodayIso());
  const [confirmationChannel, setConfirmationChannel] =
    useState<ConfirmationChannel>('whatsapp');

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<BookingRecord | null>(null);

  const estimate = useMemo(
    () =>
      calculateDeliveryEstimate({
        serviceType: selectedService,
        packageType,
        pickupZoneId,
        dropoffZoneId,
        routeDistanceKm: routeSummary?.distanceKm ?? null,
        packages,
      }),
    [selectedService, packageType, pickupZoneId, dropoffZoneId, routeSummary, packages]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (customerName.trim().length < 2) {
      setFormError('Please enter your full name.');
      return;
    }
    if (customerPhone.replace(/\D/g, '').length < 8) {
      setFormError('Please enter a valid Nigerian phone or WhatsApp number.');
      return;
    }
    if (
      (confirmationChannel === 'email' || confirmationChannel === 'both') &&
      !customerEmail.includes('@')
    ) {
      setFormError('Please enter a valid email address for email confirmation.');
      return;
    }
    if (pickupAddress.trim().length < 5 || dropoffAddress.trim().length < 5) {
      setFormError('Please enter complete pickup and drop-off street addresses in Lagos.');
      return;
    }
    if (packageDescription.trim().length < 3) {
      setFormError('Please briefly describe your package so we assign the right rider or van.');
      return;
    }

    const pickupZoneName =
      LAGOS_ZONES.find((z) => z.id === pickupZoneId)?.name || 'Lagos Mainland';
    const dropoffZoneName =
      LAGOS_ZONES.find((z) => z.id === dropoffZoneId)?.name || 'Lagos Island';

    setSubmitting(true);
    try {
      const bookingRef = generateBookingRef();
      const created = await createDeliveryBooking({
        bookingRef,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerEmail: customerEmail.trim(),
        pickupAddress: pickupAddress.trim(),
        dropoffAddress: dropoffAddress.trim(),
        pickupZone: pickupZoneName,
        dropoffZone: dropoffZoneName,
        serviceType: selectedService,
        packageType,
        packageDescription: packageDescription.trim(),
        preferredDate,
        distanceKm: estimate.estimatedKm,
        durationMins: routeSummary?.durationMins ?? Math.round(estimate.estimatedKm * 3.2),
        estimatedPriceNgn: estimate.totalNgn,
        confirmationChannel,
      });
      setConfirmedBooking(created);
    } catch (err) {
      console.error('Booking submission failed:', err);
      setFormError(
        'We could not save your booking right now. Please check your details and try again, or send via WhatsApp below.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setConfirmedBooking(null);
    setPickupAddress('');
    setDropoffAddress('');
    setPickupLocation(null);
    setDropoffLocation(null);
    setRouteSummary(null);
    setPackageDescription('');
    setFormError(null);
  };

  return (
    <section
      id="book"
      className="py-20 lg:py-24 bg-slate-50 border-y border-slate-200 scroll-mt-16"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-12">
          <p className="text-sm font-semibold text-[#F95B00] mb-2">
            Online Delivery Booking
          </p>
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0B225B]">
            Book a Lagos delivery and get an instant price estimate
          </h2>
          <p className="mt-3 text-base text-slate-600 leading-relaxed">
            Enter your pickup and drop-off addresses, choose your package type, and confirm
            your order online. Your request reaches our dispatch desk immediately.
          </p>
        </div>

        {confirmedBooking ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-10 max-w-3xl">
            <div className="flex items-start gap-4 pb-6 border-b border-slate-200">
              <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-6 h-6 text-emerald-700" />
              </div>
              <div>
                <p className="text-sm font-medium text-emerald-700">
                  Booking Received · Reference{' '}
                  <span className="font-mono font-semibold tabular-nums">
                    {confirmedBooking.bookingRef}
                  </span>
                </p>
                <h3 className="text-2xl font-bold text-[#0B225B] mt-1">
                  Your delivery order is queued for dispatch
                </h3>
                <p className="text-sm text-slate-600 mt-1.5">
                  Send your instant confirmation message via WhatsApp or email below so our
                  Lagos dispatcher can assign a rider immediately.
                </p>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-6 py-6 border-b border-slate-200 text-sm">
              <div>
                <p className="text-xs font-medium text-slate-500 mb-1">Customer</p>
                <p className="font-semibold text-slate-900">
                  {confirmedBooking.customerName}
                </p>
                <p className="text-slate-600 tabular-nums">
                  {confirmedBooking.customerPhone}
                </p>
                {confirmedBooking.customerEmail && (
                  <p className="text-slate-600">{confirmedBooking.customerEmail}</p>
                )}
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500 mb-1">
                  Service &amp; Estimated Fare
                </p>
                <p className="font-semibold text-slate-900">
                  {SERVICE_TYPE_LABELS[confirmedBooking.serviceType]}
                </p>
                <p className="text-lg font-bold text-[#0B225B] font-mono tabular-nums mt-0.5">
                  {formatNaira(confirmedBooking.estimatedPriceNgn)}
                </p>
                <p className="text-xs text-slate-500 tabular-nums">
                  {confirmedBooking.distanceKm} km · Scheduled {confirmedBooking.preferredDate}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500 mb-1">Pickup Address</p>
                <p className="text-slate-800">{confirmedBooking.pickupAddress}</p>
                <p className="text-xs text-slate-500 mt-0.5">{confirmedBooking.pickupZone}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500 mb-1">Drop-off Address</p>
                <p className="text-slate-800">{confirmedBooking.dropoffAddress}</p>
                <p className="text-xs text-slate-500 mt-0.5">{confirmedBooking.dropoffZone}</p>
              </div>
            </div>

            <div className="pt-6 flex flex-wrap items-center gap-3">
              <a
                href={buildWhatsAppUrl(
                  siteContent.whatsappNumber,
                  buildBookingWhatsAppMessage(confirmedBooking)
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#16A34A] hover:bg-[#15803D] rounded-lg transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4" />
                Confirm on WhatsApp Now
              </a>

              <a
                href={buildBookingMailtoUrl(
                  confirmedBooking.customerEmail || siteContent.contactEmail,
                  confirmedBooking
                )}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#0B225B] bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
              >
                <Mail className="w-4 h-4" />
                Send Email Confirmation
              </a>

              <button
                type="button"
                onClick={resetForm}
                className="inline-flex items-center gap-2 px-4 py-3 text-sm font-medium text-slate-600 hover:text-[#0B225B] transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4" />
                Book Another Delivery
              </button>
            </div>
          </div>
        ) : (
          <div className="grid lg:grid-cols-12 gap-8 items-start">
            {/* Left Column: Booking Form */}
            <form
              onSubmit={handleSubmit}
              className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6"
            >
              {/* Step 1: Service Type */}
              <div>
                <label className="block text-sm font-semibold text-[#0B225B] mb-2.5">
                  1. Select Delivery Service
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {(
                    [
                      'same-day',
                      'express',
                      'ecommerce',
                      'corporate',
                      'bulk',
                    ] as ServiceType[]
                  ).map((svc) => {
                    const active = selectedService === svc;
                    return (
                      <button
                        key={svc}
                        type="button"
                        onClick={() => onSelectService(svc)}
                        className={`px-3 py-2.5 text-xs sm:text-sm font-medium rounded-lg border text-left transition-colors whitespace-nowrap truncate ${
                          active
                            ? 'bg-[#0B225B] text-white border-[#0B225B]'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        {SERVICE_TYPE_LABELS[svc]}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 2: Pickup & Drop-off */}
              <div className="pt-4 border-t border-slate-100 space-y-4">
                <p className="text-sm font-semibold text-[#0B225B]">
                  2. Pickup &amp; Drop-off Locations (Lagos)
                </p>

                <div className="grid sm:grid-cols-12 gap-4">
                  <div className="sm:col-span-7">
                    <LagosAddressInput
                      id="pickup-address"
                      label="Pickup Street Address"
                      placeholder="e.g. 14 Allen Avenue, Ikeja, Lagos"
                      value={pickupAddress}
                      onChange={setPickupAddress}
                      onSelectLocation={setPickupLocation}
                      hasMapsKey={hasMapsKey}
                      accentColor="navy"
                    />
                  </div>
                  <div className="sm:col-span-5">
                    <label
                      htmlFor="pickup-zone"
                      className="block text-sm font-medium text-slate-800 mb-1.5"
                    >
                      Pickup Zone
                    </label>
                    <select
                      id="pickup-zone"
                      value={pickupZoneId}
                      onChange={(e) => setPickupZoneId(e.target.value)}
                      className="w-full px-3 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B225B]/20 focus:border-[#0B225B]"
                    >
                      {LAGOS_ZONES.map((z) => (
                        <option key={z.id} value={z.id}>
                          {z.name} ({z.axis})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid sm:grid-cols-12 gap-4">
                  <div className="sm:col-span-7">
                    <LagosAddressInput
                      id="dropoff-address"
                      label="Drop-off Street Address"
                      placeholder="e.g. Admiralty Way, Lekki Phase 1, Lagos"
                      value={dropoffAddress}
                      onChange={setDropoffAddress}
                      onSelectLocation={setDropoffLocation}
                      hasMapsKey={hasMapsKey}
                      accentColor="orange"
                    />
                  </div>
                  <div className="sm:col-span-5">
                    <label
                      htmlFor="dropoff-zone"
                      className="block text-sm font-medium text-slate-800 mb-1.5"
                    >
                      Drop-off Zone
                    </label>
                    <select
                      id="dropoff-zone"
                      value={dropoffZoneId}
                      onChange={(e) => setDropoffZoneId(e.target.value)}
                      className="w-full px-3 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B225B]/20 focus:border-[#0B225B]"
                    >
                      {LAGOS_ZONES.map((z) => (
                        <option key={z.id} value={z.id}>
                          {z.name} ({z.axis})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Step 3: Package Type & Details */}
              <div className="pt-4 border-t border-slate-100 space-y-4">
                <p className="text-sm font-semibold text-[#0B225B]">
                  3. Package Information &amp; Schedule
                </p>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="package-type"
                      className="block text-sm font-medium text-slate-800 mb-1.5"
                    >
                      Package Type
                    </label>
                    <div className="relative">
                      <Package className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <select
                        id="package-type"
                        value={packageType}
                        onChange={(e) => setPackageType(e.target.value as PackageType)}
                        className="w-full pl-10 pr-3 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B225B]/20 focus:border-[#0B225B]"
                      >
                        {PACKAGE_TYPE_OPTIONS.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                            {opt.surchargeNgn > 0
                              ? ` (+${formatNaira(opt.surchargeNgn)})`
                              : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="preferred-date"
                      className="block text-sm font-medium text-slate-800 mb-1.5"
                    >
                      Preferred Delivery Date
                    </label>
                    <div className="relative">
                      <Calendar className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="preferred-date"
                        type="date"
                        min={getTodayIso()}
                        value={preferredDate}
                        onChange={(e) => setPreferredDate(e.target.value)}
                        required
                        className="w-full pl-10 pr-3 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B225B]/20 focus:border-[#0B225B] tabular-nums"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="package-description"
                    className="block text-sm font-medium text-slate-800 mb-1.5"
                  >
                    Package Description &amp; Handling Instructions
                  </label>
                  <textarea
                    id="package-description"
                    rows={2}
                    required
                    maxLength={400}
                    value={packageDescription}
                    onChange={(e) => setPackageDescription(e.target.value)}
                    placeholder="e.g. 2 boxed dresses for customer pickup, fragile glass bottle, call recipient at gate..."
                    className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B225B]/20 focus:border-[#0B225B]"
                  />
                </div>
              </div>

              {/* Step 4: Contact & Confirmation Channel */}
              <div className="pt-4 border-t border-slate-100 space-y-4">
                <p className="text-sm font-semibold text-[#0B225B]">
                  4. Your Contact Details
                </p>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="customer-name"
                      className="block text-sm font-medium text-slate-800 mb-1.5"
                    >
                      Full Name / Business Name
                    </label>
                    <input
                      id="customer-name"
                      type="text"
                      required
                      maxLength={100}
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="e.g. Adebayo Okafor or Zuri Styles"
                      className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B225B]/20 focus:border-[#0B225B]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="customer-phone"
                      className="block text-sm font-medium text-slate-800 mb-1.5"
                    >
                      Phone / WhatsApp Number
                    </label>
                    <input
                      id="customer-phone"
                      type="tel"
                      required
                      maxLength={25}
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="e.g. 0803 123 4567"
                      className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B225B]/20 focus:border-[#0B225B] tabular-nums"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="customer-email"
                      className="block text-sm font-medium text-slate-800 mb-1.5"
                    >
                      Email Address{' '}
                      <span className="text-slate-400 font-normal">(optional for WhatsApp)</span>
                    </label>
                    <input
                      id="customer-email"
                      type="email"
                      maxLength={120}
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      placeholder="orders@yourbrand.com"
                      className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B225B]/20 focus:border-[#0B225B]"
                    />
                  </div>
                  <div>
                    <span className="block text-sm font-medium text-slate-800 mb-1.5">
                      Confirmation Preference
                    </span>
                    <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
                      {(
                        [
                          { id: 'whatsapp', label: 'WhatsApp' },
                          { id: 'email', label: 'Email' },
                          { id: 'both', label: 'Both' },
                        ] as { id: ConfirmationChannel; label: string }[]
                      ).map((ch) => (
                        <button
                          key={ch.id}
                          type="button"
                          onClick={() => setConfirmationChannel(ch.id)}
                          className={`py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                            confirmationChannel === ch.id
                              ? 'bg-white text-[#0B225B] shadow-sm'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {ch.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {formError && (
                <div
                  role="alert"
                  className="p-3.5 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg"
                >
                  {formError}
                </div>
              )}

              <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <p className="text-xs text-slate-500 leading-relaxed">
                  No upfront payment required to submit. Pay on pickup, transfer, or deduct
                  from your 10-delivery bundle.
                </p>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#F95B00] hover:bg-[#DF4F00] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Submitting Order...
                    </>
                  ) : (
                    <>
                      Submit Delivery Order
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </form>

            {/* Right Column: Live Price Estimate Card + Interactive Google Map */}
            <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-20">
              <div className="bg-[#0B225B] text-white rounded-2xl p-6 sm:p-7">
                <div className="flex items-baseline justify-between gap-4 pb-5 border-b border-white/15">
                  <div>
                    <p className="text-xs font-medium text-white/70">
                      Estimated Delivery Fare
                    </p>
                    <p className="text-3xl sm:text-4xl font-extrabold font-mono tabular-nums tracking-tight mt-1">
                      {formatNaira(estimate.totalNgn)}
                    </p>
                  </div>
                  <div className="text-right text-xs text-white/75 tabular-nums">
                    <p>{estimate.estimatedKm} km</p>
                    <p className="text-white/60 mt-0.5">
                      {estimate.isRouteMeasured ? 'Google Maps route' : 'Zone estimate'}
                    </p>
                  </div>
                </div>

                <dl className="py-4 space-y-2.5 text-sm border-b border-white/15">
                  <div className="flex justify-between gap-4">
                    <dt className="text-white/75">
                      {SERVICE_TYPE_LABELS[selectedService]} base
                    </dt>
                    <dd className="font-mono tabular-nums font-medium">
                      {formatNaira(estimate.baseFareNgn)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-white/75">
                      Distance charge ({estimate.estimatedKm} km)
                    </dt>
                    <dd className="font-mono tabular-nums font-medium">
                      {formatNaira(estimate.distanceChargeNgn)}
                    </dd>
                  </div>
                  {estimate.packageSurchargeNgn > 0 && (
                    <div className="flex justify-between gap-4">
                      <dt className="text-white/75">Package handling</dt>
                      <dd className="font-mono tabular-nums font-medium">
                        {formatNaira(estimate.packageSurchargeNgn)}
                      </dd>
                    </div>
                  )}
                  {estimate.interAxisBridgeFeeNgn > 0 && (
                    <div className="flex justify-between gap-4">
                      <dt className="text-white/75">Mainland–Island bridge transit</dt>
                      <dd className="font-mono tabular-nums font-medium">
                        {formatNaira(estimate.interAxisBridgeFeeNgn)}
                      </dd>
                    </div>
                  )}
                </dl>

                <div className="pt-4 flex items-center justify-between text-xs text-white/80">
                  <span>Expected turnaround</span>
                  <span className="font-semibold text-white">
                    {estimate.deliveryWindow}
                  </span>
                </div>
              </div>

              <LagosRouteMap
                pickup={pickupLocation}
                dropoff={dropoffLocation}
                routeSummary={routeSummary}
                onRouteComputed={setRouteSummary}
                hasMapsKey={hasMapsKey}
              />
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
