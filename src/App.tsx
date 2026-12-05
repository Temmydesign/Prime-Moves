import React, { useCallback, useEffect, useState } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { Menu, X } from 'lucide-react';
import { auth } from './lib/firebase';
import { fetchPublicCatalog } from './lib/dataService';
import {
  DEFAULT_PRICING_PACKAGES,
  DEFAULT_PROMOTIONS,
  DEFAULT_SITE_CONTENT,
  type PricingPackage,
  type PromotionOffer,
  type ServiceType,
  type SiteContent,
} from './types/logistics';
import {
  AboutAndTestimonialsSection,
  ContactSection,
  HeroSection,
  PricingPromotionsSection,
  ServicesSection,
} from './components/MarketingSections';
import { BookingSection } from './components/BookingSection';
import { AdminDashboard } from './components/AdminDashboard';

const GOOGLE_MAPS_API_KEY =
  (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) || '';

export default function App() {
  const [view, setView] = useState<'public' | 'admin'>('public');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedService, setSelectedService] = useState<ServiceType>('same-day');
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [packages, setPackages] = useState<PricingPackage[]>(DEFAULT_PRICING_PACKAGES);
  const [promotions, setPromotions] = useState<PromotionOffer[]>(DEFAULT_PROMOTIONS);
  const [siteContent, setSiteContent] = useState<SiteContent>(DEFAULT_SITE_CONTENT);

  const refreshCatalog = useCallback(async () => {
    const data = await fetchPublicCatalog();
    setPackages(data.packages);
    setPromotions(data.promotions);
    setSiteContent(data.siteContent);
  }, []);

  useEffect(() => {
    void refreshCatalog();
  }, [refreshCatalog]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    const onQuotaExceeded = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => {
      window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
    };
  }, []);

  const scrollToSection = (sectionId: string) => {
    setMobileMenuOpen(false);
    if (view !== 'public') {
      setView('public');
      window.setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleBookService = (service: ServiceType) => {
    setSelectedService(service);
    scrollToSection('book');
  };

  const hasMapsKey = GOOGLE_MAPS_API_KEY.trim().length > 0;

  const content = (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      {/* Required Google Maps Platform Demo Quota Notice (Case A) */}
      {mapsQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      {view === 'admin' ? (
        <AdminDashboard
          user={user}
          authReady={authReady}
          packages={packages}
          promotions={promotions}
          siteContent={siteContent}
          onCatalogUpdated={refreshCatalog}
          onBackToSite={() => setView('public')}
        />
      ) : (
        <>
          {/* Strict 3-Zone Top Bar Contract */}
          <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
              {/* Zone 1: Single-line Brand Wordmark */}
              <a
                href="#top"
                onClick={(e) => {
                  e.preventDefault();
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="font-display text-xl font-extrabold tracking-tight text-[#0B225B] whitespace-nowrap shrink-0"
              >
                Prime<span className="text-[#F95B00]">Moves</span>
              </a>

              {/* Zone 2: 5 concise single-line navigation links */}
              <nav
                aria-label="Primary Navigation"
                className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
              >
                <a
                  href="#services"
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToSection('services');
                  }}
                  className="hover:text-[#0B225B] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
                >
                  Services
                </a>
                <a
                  href="#pricing"
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToSection('pricing');
                  }}
                  className="hover:text-[#0B225B] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
                >
                  Pricing
                </a>
                <a
                  href="#about"
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToSection('about');
                  }}
                  className="hover:text-[#0B225B] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
                >
                  About
                </a>
                <a
                  href="#contact"
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToSection('contact');
                  }}
                  className="hover:text-[#0B225B] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
                >
                  Contact
                </a>
                <button
                  type="button"
                  onClick={() => setView('admin')}
                  className="hover:text-[#0B225B] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Admin
                </button>
              </nav>

              {/* Zone 3: 1 Primary CTA Button + Mobile Drawer Toggle */}
              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => handleBookService('same-day')}
                  className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#F95B00] hover:bg-[#DF4F00] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Book a Delivery
                </button>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen((v) => !v)}
                  className="md:hidden p-2 text-slate-700 hover:text-[#0B225B] cursor-pointer"
                  aria-label="Toggle navigation menu"
                >
                  {mobileMenuOpen ? (
                    <X className="w-5 h-5" />
                  ) : (
                    <Menu className="w-5 h-5" />
                  )}
                </button>
              </div>
            </div>

            {/* Mobile Dropdown Navigation */}
            {mobileMenuOpen && (
              <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-1">
                {[
                  { label: 'Services', id: 'services' },
                  { label: 'Pricing & Promotions', id: 'pricing' },
                  { label: 'Book a Delivery', id: 'book' },
                  { label: 'About Us', id: 'about' },
                  { label: 'Contact Us', id: 'contact' },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => scrollToSection(item.id)}
                    className="block w-full text-left px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 rounded-lg"
                  >
                    {item.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setView('admin');
                  }}
                  className="block w-full text-left px-3 py-2.5 text-sm font-semibold text-[#0B225B] hover:bg-slate-50 rounded-lg"
                >
                  Admin Dashboard
                </button>
              </div>
            )}
          </header>

          {/* Main Public Page Flow */}
          <main id="top" className="flex-1">
            <HeroSection
              siteContent={siteContent}
              packages={packages}
              promotions={promotions}
              onBookService={handleBookService}
            />

            <ServicesSection
              siteContent={siteContent}
              packages={packages}
              promotions={promotions}
              onBookService={handleBookService}
            />

            <BookingSection
              packages={packages}
              siteContent={siteContent}
              selectedService={selectedService}
              onSelectService={setSelectedService}
              hasMapsKey={hasMapsKey}
              prefillEmail={user?.email || ''}
              prefillName={user?.displayName || ''}
            />

            <PricingPromotionsSection
              siteContent={siteContent}
              packages={packages}
              promotions={promotions}
              onBookService={handleBookService}
            />

            <AboutAndTestimonialsSection siteContent={siteContent} />

            <ContactSection siteContent={siteContent} />
          </main>

          {/* Quiet Professional Footer */}
          <footer className="bg-[#07173E] text-white/80 py-12 border-t border-white/10">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="grid md:grid-cols-12 gap-8 pb-8 border-b border-white/10">
                <div className="md:col-span-5 space-y-3">
                  <div className="inline-block bg-white rounded-lg px-3 py-2">
                    <img
                      src="/assets/aistudio/image_ae558240.png"
                      alt="Primemoves Swift Delivery Limited"
                      referrerPolicy="no-referrer"
                      className="h-9 w-auto object-contain"
                    />
                  </div>
                  <p className="text-xs text-white/70 leading-relaxed max-w-sm">
                    Primemoves Swift Delivery Limited — Your Trusted Delivery Partner in
                    Lagos, Nigeria. Same-day, express, e-commerce, and corporate logistics.
                  </p>
                </div>

                <div className="md:col-span-4 space-y-2 text-xs">
                  <p className="font-semibold text-white">Quick Links</p>
                  <div className="flex flex-wrap gap-x-4 gap-y-2">
                    <button
                      type="button"
                      onClick={() => scrollToSection('services')}
                      className="hover:text-white cursor-pointer"
                    >
                      Services
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollToSection('pricing')}
                      className="hover:text-white cursor-pointer"
                    >
                      Pricing
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollToSection('book')}
                      className="hover:text-white cursor-pointer"
                    >
                      Book Delivery
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollToSection('about')}
                      className="hover:text-white cursor-pointer"
                    >
                      About
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollToSection('contact')}
                      className="hover:text-white cursor-pointer"
                    >
                      Contact
                    </button>
                    <button
                      type="button"
                      onClick={() => setView('admin')}
                      className="text-[#FF8C42] hover:underline cursor-pointer"
                    >
                      Admin Portal
                    </button>
                  </div>
                </div>

                <div className="md:col-span-3 space-y-1.5 text-xs">
                  <p className="font-semibold text-white">Dispatch Desk</p>
                  <p className="font-mono tabular-nums">{siteContent.phoneDisplay}</p>
                  <p className="break-all">{siteContent.contactEmail}</p>
                  <p className="text-white/60">{siteContent.officeAddress}</p>
                </div>
              </div>

              <div className="pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[11px] text-white/55">
                <p>
                  © {new Date().getFullYear()} Primemoves Swift Delivery Limited. All
                  rights reserved.
                </p>
                <p>
                  Mapping &amp; route estimation powered by Google Maps Platform (subject to{' '}
                  <a
                    href="https://maps.google.com/help/terms_maps/?utm_campaign=gmp_mcp_codeassist_v1_aistudio"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline hover:text-white"
                  >
                    Google Maps Terms
                  </a>
                  ).
                </p>
              </div>
            </div>
          </footer>
        </>
      )}
    </div>
  );

  if (!hasMapsKey) {
    return content;
  }

  return (
    <APIProvider
      apiKey={GOOGLE_MAPS_API_KEY}
      language="en"
      region="NG"
      libraries={['places', 'routes', 'marker']}
    >
      {content}
    </APIProvider>
  );
}
