import React from 'react';
import {
  ArrowRight,
  Clock,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Truck,
  Zap,
  Building2,
  ShoppingBag,
  Layers,
} from 'lucide-react';
import type {
  PricingPackage,
  PromotionOffer,
  ServiceType,
  SiteContent,
} from '../types/logistics';
import { buildWhatsAppUrl, formatNaira } from '../lib/pricing';

interface MarketingProps {
  siteContent: SiteContent;
  packages: PricingPackage[];
  promotions: PromotionOffer[];
  onBookService: (service: ServiceType) => void;
}

const SERVICES_DETAIL: {
  number: string;
  slug: ServiceType;
  title: string;
  turnaround: string;
  description: string;
  idealFor: string;
  spanClass: string;
  Icon: React.FC<{ className?: string }>;
}[] = [
  {
    number: '01.',
    slug: 'same-day',
    title: 'Same-Day Delivery',
    turnaround: '4–6 hour Lagos window',
    description:
      'Dependable doorstep pickup and delivery across Lagos Mainland and Island within the same business day, backed by clear dispatch check-ins.',
    idealFor: 'Individuals, personal parcels & daily store orders',
    spanClass: 'md:col-span-2',
    Icon: Clock,
  },
  {
    number: '02.',
    slug: 'express',
    title: 'Express Delivery',
    turnaround: 'Under 2 hours direct',
    description:
      'A dedicated point-to-point rider heads straight from pickup to recipient with zero batching stops—built for hot food and urgent contracts.',
    idealFor: 'Restaurants, legal documents & urgent requests',
    spanClass: 'md:col-span-1',
    Icon: Zap,
  },
  {
    number: '03.',
    slug: 'ecommerce',
    title: 'E-Commerce Deliveries',
    turnaround: 'Daily vendor pickups',
    description:
      'Consistent fulfillment for Instagram sellers, fashion houses, and beauty stores. We handle buyer calls courteously so your brand shines at the doorstep.',
    idealFor: 'Fashion labels, online shops & social vendors',
    spanClass: 'md:col-span-1',
    Icon: ShoppingBag,
  },
  {
    number: '04.',
    slug: 'corporate',
    title: 'Business & Corporate Deliveries',
    turnaround: 'Priority SLA & monthly billing',
    description:
      'Structured inter-office mailruns, bank submissions, client hampers, and executive deliveries across Victoria Island, Ikoyi, Ikeja, and Marina.',
    idealFor: 'Law firms, agencies, banks & SMEs',
    spanClass: 'md:col-span-1',
    Icon: Building2,
  },
  {
    number: '05.',
    slug: 'bulk',
    title: 'Bulk Deliveries',
    turnaround: 'Covered van & multi-drop dispatch',
    description:
      'High-volume carton haulage, wholesale stock replenishment, and coordinated multi-stop drops across Lagos with dedicated loading care.',
    idealFor: 'Wholesalers, caterers & corporate events',
    spanClass: 'md:col-span-1',
    Icon: Layers,
  },
];

const TESTIMONIALS = [
  {
    quote:
      'Before switching to PrimeMoves, late riders were costing us repeat Instagram buyers. Since moving onto the 10-delivery business bundle, our Lekki and Ikeja fashion drops arrive the same afternoon with zero damaged boxes.',
    author: 'Toluwanimi Adeyemi',
    role: 'Founder',
    company: 'Zuri & Loom Apparel, Lekki Phase 1',
  },
  {
    quote:
      'Our Victoria Island kitchen needs riders who respect meal temperature and delivery times. PrimeMoves express dispatch gets lunch platters across Ikoyi and Oniru well within our 90-minute promise.',
    author: 'Chinedu Okafor',
    role: 'Operations Lead',
    company: 'Saffron Pot Kitchen, Victoria Island',
  },
  {
    quote:
      'Booking inter-office contract runs from Ikeja GRA to Marina used to take endless phone calls. Now our admin team books online in under two minutes and gets instant WhatsApp confirmation.',
    author: 'Funmilayo Balogun',
    role: 'Office Manager',
    company: 'Crestline Advisory Partners, Ikeja',
  },
];

export const HeroSection: React.FC<MarketingProps> = ({
  siteContent,
  promotions,
  onBookService,
}) => {
  const flagshipPromo =
    promotions.find((p) => p.isHeroFeatured) || promotions[0];

  const generalWhatsApp = buildWhatsAppUrl(
    siteContent.whatsappNumber,
    'Hello PrimeMoves Swift Delivery, I would like to request a delivery in Lagos.'
  );

  return (
    <section className="bg-white pt-10 pb-16 lg:pt-14 lg:pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          {/* Left: Brand Proposition */}
          <div className="lg:col-span-7 flex flex-col justify-center">
            <div className="flex items-center gap-3 mb-6">
              <img
                src="/assets/aistudio/image_ae558240.png"
                alt="Primemoves Swift Delivery Limited official logo"
                referrerPolicy="no-referrer"
                className="h-14 sm:h-16 w-auto object-contain"
              />
            </div>

            <p className="text-sm font-semibold text-[#F95B00] mb-3">
              Lagos Mainland &amp; Island Logistics · Primemoves Swift Delivery Limited
            </p>

            <h1 className="text-4xl sm:text-5xl lg:text-[3.35rem] font-extrabold tracking-tight text-[#0B225B] leading-[1.1]">
              {siteContent.heroHeadline}
            </h1>

            <p className="mt-5 text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
              {siteContent.heroSubheadline}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={() => onBookService('same-day')}
                className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold text-white bg-[#F95B00] hover:bg-[#DF4F00] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                Book a Delivery
                <ArrowRight className="w-4 h-4" />
              </button>

              <a
                href={generalWhatsApp}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3.5 text-sm font-semibold text-[#0B225B] bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4 text-[#16A34A]" />
                WhatsApp Dispatch
              </a>
            </div>

            <div className="mt-8 pt-6 border-t border-slate-200 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs sm:text-sm text-slate-500">
              <span>Online Vendors</span>
              <span aria-hidden="true">·</span>
              <span>Fashion &amp; Apparel</span>
              <span aria-hidden="true">·</span>
              <span>E-Commerce</span>
              <span aria-hidden="true">·</span>
              <span>Restaurants &amp; Food</span>
              <span aria-hidden="true">·</span>
              <span>Corporate Offices</span>
            </div>
          </div>

          {/* Right: Prominent Flagship Business Promotion Card (PRD Section 7) */}
          <div className="lg:col-span-5 flex">
            {flagshipPromo && (
              <div className="w-full bg-[#0B225B] text-white rounded-2xl p-7 sm:p-9 flex flex-col justify-between relative overflow-hidden">
                <div>
                  <div className="flex items-center justify-between gap-4 text-xs font-medium text-white/75 pb-5 border-b border-white/15">
                    <span>Special Business Promotion</span>
                    <span className="text-[#FF8C42] font-semibold">
                      {flagshipPromo.savingsLabel}
                    </span>
                  </div>

                  <div className="mt-6">
                    <p className="text-4xl sm:text-5xl font-extrabold font-mono tabular-nums tracking-tight text-white">
                      {formatNaira(flagshipPromo.priceNgn)}
                    </p>
                    <p className="text-xl sm:text-2xl font-bold text-[#FF8C42] mt-1">
                      for {flagshipPromo.deliveriesIncluded} Deliveries
                    </p>
                  </div>

                  <p className="mt-4 text-sm text-white/80 leading-relaxed">
                    {flagshipPromo.subtitle}
                  </p>

                  <dl className="mt-6 pt-5 border-t border-white/15 grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <dt className="text-xs text-white/60">Effective rate</dt>
                      <dd className="font-mono font-semibold text-white tabular-nums mt-0.5">
                        {formatNaira(
                          Math.round(
                            flagshipPromo.priceNgn /
                              Math.max(1, flagshipPromo.deliveriesIncluded)
                          )
                        )}{' '}
                        / drop
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-white/60">Coverage</dt>
                      <dd className="font-semibold text-white mt-0.5">
                        Mainland &amp; Island
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="mt-8 space-y-2.5">
                  <a
                    href={buildWhatsAppUrl(
                      siteContent.whatsappNumber,
                      flagshipPromo.whatsappMessage
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 text-sm font-semibold text-white bg-[#F95B00] hover:bg-[#DF4F00] rounded-lg transition-colors whitespace-nowrap"
                  >
                    <MessageCircle className="w-4 h-4" />
                    {flagshipPromo.ctaLabel}
                  </a>
                  <button
                    type="button"
                    onClick={() => onBookService('ecommerce')}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-medium text-white/85 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Or calculate a single delivery estimate below
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Full-Width 4-Column Operational Proof Strip below Hero Split */}
        <div className="mt-12 pt-8 border-t border-slate-200 grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
          <div>
            <p className="text-2xl sm:text-3xl font-extrabold font-mono tabular-nums text-[#0B225B]">
              4–6 hrs
            </p>
            <p className="text-sm text-slate-600 mt-1">
              Same-day Lagos Mainland &amp; Island completion window
            </p>
          </div>
          <div>
            <p className="text-2xl sm:text-3xl font-extrabold font-mono tabular-nums text-[#0B225B]">
              &lt; 2 hrs
            </p>
            <p className="text-sm text-slate-600 mt-1">
              Express point-to-point dispatch for urgent &amp; food drops
            </p>
          </div>
          <div>
            <p className="text-2xl sm:text-3xl font-extrabold font-mono tabular-nums text-[#F95B00]">
              ₦7,000
            </p>
            <p className="text-sm text-slate-600 mt-1">
              Flat rate per drop on our 10-delivery business package
            </p>
          </div>
          <div>
            <p className="text-2xl sm:text-3xl font-extrabold font-mono tabular-nums text-[#0B225B]">
              14 Zones
            </p>
            <p className="text-sm text-slate-600 mt-1">
              Daily dispatch coverage from Ikeja to Lekki, VI &amp; Ajah
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};

export const ServicesSection: React.FC<MarketingProps> = ({ onBookService }) => {
  return (
    <section id="services" className="py-20 lg:py-24 bg-white scroll-mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-[#F95B00] mb-2">
              Our Logistics Services
            </p>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0B225B]">
              Built for Lagos speed, tailored to every shipment size
            </h2>
          </div>
          <p className="text-sm text-slate-600 max-w-sm leading-relaxed">
            From single urgent envelopes to scheduled e-commerce batches and covered van
            haulage, choose the dispatch model that fits your schedule.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {SERVICES_DETAIL.map((item) => {
            const Icon = item.Icon;
            return (
              <div
                key={item.slug}
                className={`${item.spanClass} bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 flex flex-col justify-between hover:border-[#0B225B]/35 transition-colors`}
              >
                <div>
                  <div className="flex items-center justify-between gap-4 mb-5">
                    <span className="text-xs font-mono font-semibold text-slate-500">
                      {item.number} {item.turnaround}
                    </span>
                    <Icon className="w-5 h-5 text-[#F95B00] shrink-0" />
                  </div>

                  <h3 className="text-xl font-bold text-[#0B225B]">{item.title}</h3>
                  <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
                    {item.description}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                  <span className="text-xs text-slate-500 truncate">
                    {item.idealFor}
                  </span>
                  <button
                    type="button"
                    onClick={() => onBookService(item.slug)}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0B225B] hover:text-[#F95B00] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Book now
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export const PricingPromotionsSection: React.FC<MarketingProps> = ({
  siteContent,
  packages,
  promotions,
  onBookService,
}) => {
  return (
    <section
      id="pricing"
      className="py-20 lg:py-24 bg-white border-b border-slate-200 scroll-mt-16"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-12">
          <p className="text-sm font-semibold text-[#F95B00] mb-2">
            Pricing &amp; Promotional Packages
          </p>
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0B225B]">
            Transparent Naira rates and business bundles that save you more
          </h2>
          <p className="mt-3 text-base text-slate-600 leading-relaxed">
            No hidden charges. Choose pay-as-you-go rates for occasional sends or subscribe
            to a prepaid bundle for high-frequency Lagos drops.
          </p>
        </div>

        {/* Promotional Bundles Row */}
        {promotions.length > 0 && (
          <div className="grid md:grid-cols-2 gap-6 mb-12">
            {promotions.map((promo) => (
              <div
                key={promo.id}
                className={`rounded-2xl p-6 sm:p-8 flex flex-col justify-between border ${
                  promo.isHeroFeatured
                    ? 'bg-[#0B225B] text-white border-[#0B225B]'
                    : 'bg-slate-50 text-slate-900 border-slate-200'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-3 text-xs font-medium mb-4">
                    <span
                      className={
                        promo.isHeroFeatured ? 'text-[#FF8C42]' : 'text-[#F95B00]'
                      }
                    >
                      Prepaid Delivery Bundle · {promo.deliveriesIncluded} Deliveries
                    </span>
                    {promo.savingsLabel && (
                      <span
                        className={
                          promo.isHeroFeatured ? 'text-white/80' : 'text-slate-600'
                        }
                      >
                        {promo.savingsLabel}
                      </span>
                    )}
                  </div>

                  <h3
                    className={`text-2xl sm:text-3xl font-extrabold tracking-tight ${
                      promo.isHeroFeatured ? 'text-white' : 'text-[#0B225B]'
                    }`}
                  >
                    {promo.title}
                  </h3>
                  <p
                    className={`mt-2.5 text-sm leading-relaxed ${
                      promo.isHeroFeatured ? 'text-white/80' : 'text-slate-600'
                    }`}
                  >
                    {promo.subtitle}
                  </p>
                </div>

                <div className="mt-7 pt-5 border-t border-current/15 flex flex-wrap items-center justify-between gap-4">
                  <div className="font-mono tabular-nums">
                    <span className="text-2xl font-bold">
                      {formatNaira(promo.priceNgn)}
                    </span>
                    <span
                      className={`text-xs ml-2 ${
                        promo.isHeroFeatured ? 'text-white/70' : 'text-slate-500'
                      }`}
                    >
                      (
                      {formatNaira(
                        Math.round(promo.priceNgn / Math.max(1, promo.deliveriesIncluded))
                      )}
                      /delivery)
                    </span>
                  </div>

                  <a
                    href={buildWhatsAppUrl(
                      siteContent.whatsappNumber,
                      promo.whatsappMessage
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
                      promo.isHeroFeatured
                        ? 'bg-[#F95B00] hover:bg-[#DF4F00] text-white'
                        : 'bg-[#0B225B] hover:bg-[#07173E] text-white'
                    }`}
                  >
                    <MessageCircle className="w-4 h-4" />
                    {promo.ctaLabel}
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Standard Rate Table / Cards */}
        <div className="border border-slate-200 rounded-2xl overflow-hidden bg-white">
          <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-bold text-[#0B225B]">
              Pay-As-You-Go Lagos Delivery Rates
            </h3>
            <span className="text-xs text-slate-500">
              Mainland–Island bridge transit adds ₦1,000 flat
            </span>
          </div>

          <div className="divide-y divide-slate-200">
            {packages.map((pkg) => (
              <div
                key={pkg.id}
                className="px-6 py-5 grid md:grid-cols-12 gap-4 items-center hover:bg-slate-50/70 transition-colors"
              >
                <div className="md:col-span-4">
                  <p className="text-xs text-slate-500 mb-0.5">{pkg.targetAudience}</p>
                  <h4 className="text-base font-bold text-[#0B225B]">{pkg.name}</h4>
                  <p className="text-xs text-slate-600 mt-1">{pkg.deliveryWindow}</p>
                </div>

                <div className="md:col-span-4 text-sm text-slate-600 leading-relaxed">
                  {pkg.summary}
                </div>

                <div className="md:col-span-2 md:text-right font-mono tabular-nums">
                  <p className="text-lg font-bold text-[#0B225B]">
                    {formatNaira(pkg.basePriceNgn)}
                  </p>
                  <p className="text-xs text-slate-500">
                    + {formatNaira(pkg.pricePerKmNgn)}/km after 3km
                  </p>
                </div>

                <div className="md:col-span-2 md:text-right">
                  <button
                    type="button"
                    onClick={() =>
                      onBookService(
                        (['same-day', 'express', 'corporate', 'ecommerce', 'bulk'].includes(
                          pkg.slug
                        )
                          ? pkg.slug
                          : 'same-day') as ServiceType
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#0B225B] bg-white border border-slate-300 hover:border-[#0B225B] hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Estimate &amp; Book
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Custom Corporate Strip */}
        <div className="mt-6 p-6 bg-slate-50 border border-slate-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h4 className="text-base font-bold text-[#0B225B]">
              Need a custom business or monthly retainer package?
            </h4>
            <p className="text-sm text-slate-600 mt-1">
              We build dedicated daily rider schedules and monthly invoicing plans for
              e-commerce brands, pharmacies, restaurants, and corporate offices in Lagos.
            </p>
          </div>
          <a
            href={buildWhatsAppUrl(
              siteContent.whatsappNumber,
              'Hello PrimeMoves Swift Delivery, I would like a custom corporate delivery quote for my business in Lagos.'
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0B225B] hover:bg-[#07173E] rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            Request Custom Quote
          </a>
        </div>
      </div>
    </section>
  );
};

export const AboutAndTestimonialsSection: React.FC<{
  siteContent: SiteContent;
}> = ({ siteContent }) => {
  return (
    <section id="about" className="py-20 lg:py-24 bg-white scroll-mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5">
            <p className="text-sm font-semibold text-[#F95B00] mb-2">
              About Primemoves Swift Delivery Limited
            </p>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0B225B]">
              Your trusted delivery partner across Lagos
            </h2>
            <p className="mt-4 text-base text-slate-600 leading-relaxed">
              {siteContent.aboutIntro}
            </p>

            <div className="mt-8 space-y-5">
              <div className="p-5 bg-slate-50 border border-slate-200 rounded-xl">
                <h3 className="text-sm font-bold text-[#0B225B] mb-1.5">
                  Our Mission
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {siteContent.missionStatement}
                </p>
              </div>
              <div className="p-5 bg-slate-50 border border-slate-200 rounded-xl">
                <h3 className="text-sm font-bold text-[#0B225B] mb-1.5">
                  Our Vision
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {siteContent.visionStatement}
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-8">
            <div className="grid sm:grid-cols-3 gap-5">
              <div className="p-5 border border-slate-200 rounded-xl">
                <ShieldCheck className="w-5 h-5 text-[#F95B00] mb-3" />
                <h3 className="text-sm font-bold text-[#0B225B]">Vetted Riders</h3>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                  Verified Lagos dispatch professionals trained in safe package handling
                  and polite customer handoffs.
                </p>
              </div>
              <div className="p-5 border border-slate-200 rounded-xl">
                <Truck className="w-5 h-5 text-[#F95B00] mb-3" />
                <h3 className="text-sm font-bold text-[#0B225B]">Bikes &amp; Vans</h3>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                  Agile dispatch bikes for fast traffic navigation plus covered vans for
                  delicate bulk cartons.
                </p>
              </div>
              <div className="p-5 border border-slate-200 rounded-xl">
                <Clock className="w-5 h-5 text-[#F95B00] mb-3" />
                <h3 className="text-sm font-bold text-[#0B225B]">Clear Updates</h3>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                  Direct WhatsApp and phone dispatch updates from pickup through doorstep
                  confirmation.
                </p>
              </div>
            </div>

            {/* Attributable Customer Testimonials adjacent to reliability claims */}
            <div className="pt-4 border-t border-slate-200">
              <h3 className="text-lg font-bold text-[#0B225B] mb-5">
                Trusted by Lagos vendors, kitchens, and offices
              </h3>
              <div className="space-y-4">
                {TESTIMONIALS.map((t) => (
                  <blockquote
                    key={t.author}
                    className="p-6 bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    <p className="text-sm text-slate-700 leading-relaxed">
                      “{t.quote}”
                    </p>
                    <footer className="mt-3 text-xs text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="font-semibold text-[#0B225B]">{t.author}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {t.role}, {t.company}
                      </span>
                    </footer>
                  </blockquote>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export const ContactSection: React.FC<{ siteContent: SiteContent }> = ({
  siteContent,
}) => {
  const whatsappHref = buildWhatsAppUrl(
    siteContent.whatsappNumber,
    'Hello PrimeMoves Swift Delivery, I have a delivery enquiry.'
  );

  return (
    <section
      id="contact"
      className="py-20 bg-slate-50 border-t border-slate-200 scroll-mt-16"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5">
            <p className="text-sm font-semibold text-[#F95B00] mb-2">Contact Us</p>
            <h2 className="text-3xl font-extrabold tracking-tight text-[#0B225B]">
              Speak directly with our Lagos dispatch desk
            </h2>
            <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
              Operating Monday to Saturday, 8:00 AM – 7:00 PM WAT. Message us on WhatsApp
              for instant package quotes, bundle subscriptions, or rider coordination.
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#16A34A] hover:bg-[#15803D] rounded-lg transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4" />
                Chat on WhatsApp
              </a>
              <a
                href={`tel:${siteContent.phoneDisplay.replace(/\s+/g, '')}`}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#0B225B] bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap"
              >
                <Phone className="w-4 h-4" />
                Call Dispatch
              </a>
            </div>
          </div>

          <div className="lg:col-span-7 grid sm:grid-cols-2 gap-5">
            <div className="p-6 bg-white border border-slate-200 rounded-xl">
              <Phone className="w-5 h-5 text-[#F95B00] mb-3" />
              <h3 className="text-sm font-bold text-[#0B225B]">Phone &amp; WhatsApp</h3>
              <p className="text-sm text-slate-700 font-mono tabular-nums mt-1.5">
                {siteContent.phoneDisplay}
              </p>
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block mt-2 text-xs font-semibold text-[#F95B00] hover:underline"
              >
                Open WhatsApp Chat →
              </a>
            </div>

            <div className="p-6 bg-white border border-slate-200 rounded-xl">
              <Mail className="w-5 h-5 text-[#F95B00] mb-3" />
              <h3 className="text-sm font-bold text-[#0B225B]">Email Support</h3>
              <p className="text-sm text-slate-700 mt-1.5 break-all">
                {siteContent.contactEmail}
              </p>
              <a
                href={`mailto:${siteContent.contactEmail}`}
                className="inline-block mt-2 text-xs font-semibold text-[#F95B00] hover:underline"
              >
                Send an Email →
              </a>
            </div>

            <div className="p-6 bg-white border border-slate-200 rounded-xl">
              <MapPin className="w-5 h-5 text-[#F95B00] mb-3" />
              <h3 className="text-sm font-bold text-[#0B225B]">Lagos Operations Hub</h3>
              <p className="text-sm text-slate-700 mt-1.5 leading-relaxed">
                {siteContent.officeAddress}
              </p>
            </div>

            <div className="p-6 bg-white border border-slate-200 rounded-xl">
              <MessageCircle className="w-5 h-5 text-[#F95B00] mb-3" />
              <h3 className="text-sm font-bold text-[#0B225B]">Social Channels</h3>
              <dl className="mt-2 space-y-1 text-xs text-slate-600">
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Instagram</dt>
                  <dd className="font-medium text-slate-800">
                    {siteContent.instagramHandle}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">X / Twitter</dt>
                  <dd className="font-medium text-slate-800">
                    {siteContent.twitterHandle}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Facebook</dt>
                  <dd className="font-medium text-slate-800">
                    {siteContent.facebookHandle}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
