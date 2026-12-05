import React, { useEffect, useMemo, useState } from 'react';
import {
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
} from 'firebase/firestore';
import {
  ArrowLeft,
  Check,
  ClipboardList,
  Edit3,
  FileText,
  Loader2,
  LogOut,
  MessageCircle,
  Plus,
  Search,
  Shield,
  Tag,
  Trash2,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  deleteBookingAsAdmin,
  deleteCustomerAsAdmin,
  deletePromotionAsAdmin,
  fetchMyBookings,
  initializeCatalogDefaultsAsAdmin,
  saveCustomerAsAdmin,
  savePricingPackageAsAdmin,
  savePromotionAsAdmin,
  saveSiteContentAsAdmin,
  updateBookingAsAdmin,
} from '../lib/dataService';
import { buildWhatsAppUrl, formatNaira } from '../lib/pricing';
import {
  BOOKING_STATUS_META,
  OWNER_ADMIN_EMAIL,
  PACKAGE_TYPE_OPTIONS,
  SERVICE_TYPE_LABELS,
  type BookingRecord,
  type BookingStatus,
  type CustomerRecord,
  type CustomerSegment,
  type PricingPackage,
  type PromotionOffer,
  type SiteContent,
} from '../types/logistics';

type AdminTab = 'orders' | 'customers' | 'pricing' | 'promotions' | 'content';

interface AdminDashboardProps {
  user: User | null;
  authReady: boolean;
  packages: PricingPackage[];
  promotions: PromotionOffer[];
  siteContent: SiteContent;
  onCatalogUpdated: () => Promise<void>;
  onBackToSite: () => void;
}

const STATUS_OPTIONS: BookingStatus[] = [
  'pending',
  'confirmed',
  'assigned',
  'in-transit',
  'delivered',
  'cancelled',
];

const SEGMENT_LABELS: Record<CustomerSegment, string> = {
  'online-vendor': 'Online Vendor',
  fashion: 'Fashion & Clothing',
  ecommerce: 'E-Commerce',
  restaurant: 'Restaurant & Food',
  corporate: 'Corporate Office',
  individual: 'Individual',
};

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  user,
  authReady,
  packages,
  promotions,
  siteContent,
  onCatalogUpdated,
  onBackToSite,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('orders');
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingRole, setCheckingRole] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  // Live Admin Data
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [bookingsLoading, setBookingsLoading] = useState(false);
  const [customers, setCustomers] = useState<CustomerRecord[]>([]);
  const [customersLoading, setCustomersLoading] = useState(false);
  const [myBookings, setMyBookings] = useState<BookingRecord[]>([]);

  // Order filters & detail modal
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | BookingStatus>('all');
  const [selectedOrder, setSelectedOrder] = useState<BookingRecord | null>(null);
  const [editStatus, setEditStatus] = useState<BookingStatus>('pending');
  const [editRiderNote, setEditRiderNote] = useState('');
  const [editPrice, setEditPrice] = useState<number>(3000);
  const [editDate, setEditDate] = useState('');
  const [savingOrder, setSavingOrder] = useState(false);

  // Customer form
  const [showCustomerForm, setShowCustomerForm] = useState(false);
  const [editingCustomerId, setEditingCustomerId] = useState<string | undefined>(undefined);
  const [custName, setCustName] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [custEmail, setCustEmail] = useState('');
  const [custBusiness, setCustBusiness] = useState('');
  const [custSegment, setCustSegment] = useState<CustomerSegment>('online-vendor');
  const [custAddress, setCustAddress] = useState('');
  const [custCredits, setCustCredits] = useState(0);
  const [custNotes, setCustNotes] = useState('');
  const [savingCustomer, setSavingCustomer] = useState(false);

  // Pricing editor
  const [editingPkg, setEditingPkg] = useState<PricingPackage | null>(null);
  const [savingPkg, setSavingPkg] = useState(false);

  // Promotions editor
  const [editingPromo, setEditingPromo] = useState<PromotionOffer | null>(null);
  const [savingPromo, setSavingPromo] = useState(false);

  // Site Content editor
  const [contentDraft, setContentDraft] = useState<SiteContent>(siteContent);
  const [savingContent, setSavingContent] = useState(false);

  // Toast feedback
  const [toast, setToast] = useState<string | null>(null);
  const [syncingDefaults, setSyncingDefaults] = useState(false);

  useEffect(() => {
    setContentDraft(siteContent);
  }, [siteContent]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3200);
  };

  // Verify admin role cleanly
  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setIsAdmin(false);
      setCheckingRole(false);
      return;
    }

    let active = true;
    const verifyRole = async () => {
      setCheckingRole(true);
      if (user.emailVerified && user.email?.toLowerCase() === OWNER_ADMIN_EMAIL) {
        if (active) {
          setIsAdmin(true);
          setCheckingRole(false);
        }
        return;
      }

      try {
        const adminDoc = await getDoc(doc(db, 'admins', user.uid));
        if (active) {
          setIsAdmin(Boolean(user.emailVerified && adminDoc.exists()));
          setCheckingRole(false);
        }
      } catch {
        if (active) {
          setIsAdmin(false);
          setCheckingRole(false);
        }
      }
    };

    void verifyRole();
    return () => {
      active = false;
    };
  }, [authReady, user]);

  // Live bookings & customers listeners for verified Admins
  useEffect(() => {
    if (!authReady || !user || !isAdmin) return;

    setBookingsLoading(true);
    const bookingsQuery = query(
      collection(db, 'bookings'),
      orderBy('createdAt', 'desc'),
      limit(100)
    );
    const unsubBookings = onSnapshot(
      bookingsQuery,
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<BookingRecord, 'id'>),
        }));
        setBookings(list);
        setBookingsLoading(false);
      },
      (error) => {
        setBookingsLoading(false);
        handleFirestoreError(error, OperationType.LIST, 'bookings');
      }
    );

    setCustomersLoading(true);
    const customersQuery = query(
      collection(db, 'customers'),
      orderBy('updatedAt', 'desc'),
      limit(100)
    );
    const unsubCustomers = onSnapshot(
      customersQuery,
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<CustomerRecord, 'id'>),
        }));
        setCustomers(list);
        setCustomersLoading(false);
      },
      (error) => {
        setCustomersLoading(false);
        handleFirestoreError(error, OperationType.LIST, 'customers');
      }
    );

    return () => {
      unsubBookings();
      unsubCustomers();
    };
  }, [authReady, user, isAdmin]);

  // Load personal orders for signed-in non-admin customers
  useEffect(() => {
    if (!authReady || !user || isAdmin || checkingRole) return;
    fetchMyBookings(user.uid)
      .then(setMyBookings)
      .catch((err) => console.warn('Could not fetch personal orders:', err));
  }, [authReady, user, isAdmin, checkingRole]);

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Sign-in was cancelled or blocked. Please try again.'
      );
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setBookings([]);
    setCustomers([]);
    setSelectedOrder(null);
  };

  const filteredBookings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return bookings.filter((b) => {
      if (statusFilter !== 'all' && b.status !== statusFilter) return false;
      if (!q) return true;
      return (
        b.bookingRef.toLowerCase().includes(q) ||
        b.customerName.toLowerCase().includes(q) ||
        b.customerPhone.toLowerCase().includes(q) ||
        b.pickupAddress.toLowerCase().includes(q) ||
        b.dropoffAddress.toLowerCase().includes(q)
      );
    });
  }, [bookings, searchQuery, statusFilter]);

  const stats = useMemo(() => {
    const total = bookings.length;
    const pending = bookings.filter((b) => b.status === 'pending').length;
    const active = bookings.filter((b) =>
      ['confirmed', 'assigned', 'in-transit'].includes(b.status)
    ).length;
    const revenue = bookings
      .filter((b) => b.status !== 'cancelled')
      .reduce((acc, b) => acc + (b.estimatedPriceNgn || 0), 0);
    return { total, pending, active, revenue };
  }, [bookings]);

  const openOrderEditor = (order: BookingRecord) => {
    setSelectedOrder(order);
    setEditStatus(order.status);
    setEditRiderNote(order.riderNote || '');
    setEditPrice(order.estimatedPriceNgn);
    setEditDate(order.preferredDate);
  };

  const handleSaveOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;
    setSavingOrder(true);
    try {
      await updateBookingAsAdmin(selectedOrder.id, {
        status: editStatus,
        riderNote: editRiderNote,
        estimatedPriceNgn: editPrice,
        preferredDate: editDate,
      });
      showToast(`Order ${selectedOrder.bookingRef} updated.`);
      setSelectedOrder(null);
    } finally {
      setSavingOrder(false);
    }
  };

  const handleDeleteOrder = async (order: BookingRecord) => {
    await deleteBookingAsAdmin(order.id);
    if (selectedOrder?.id === order.id) setSelectedOrder(null);
    showToast(`Order ${order.bookingRef} removed.`);
  };

  const openNewCustomerModal = (prefillFromOrder?: BookingRecord) => {
    setEditingCustomerId(undefined);
    setCustName(prefillFromOrder?.customerName || '');
    setCustPhone(prefillFromOrder?.customerPhone || '');
    setCustEmail(prefillFromOrder?.customerEmail || '');
    setCustBusiness('');
    setCustSegment('online-vendor');
    setCustAddress(prefillFromOrder?.pickupAddress || '');
    setCustCredits(0);
    setCustNotes(
      prefillFromOrder ? `Added from booking ${prefillFromOrder.bookingRef}` : ''
    );
    setShowCustomerForm(true);
  };

  const openEditCustomerModal = (c: CustomerRecord) => {
    setEditingCustomerId(c.id);
    setCustName(c.fullName);
    setCustPhone(c.phone);
    setCustEmail(c.email);
    setCustBusiness(c.businessName);
    setCustSegment(c.segment);
    setCustAddress(c.defaultPickupAddress);
    setCustCredits(c.activeBundleCredits);
    setCustNotes(c.notes);
    setShowCustomerForm(true);
  };

  const handleSaveCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingCustomer(true);
    try {
      await saveCustomerAsAdmin({
        id: editingCustomerId,
        fullName: custName,
        phone: custPhone,
        email: custEmail,
        businessName: custBusiness,
        segment: custSegment,
        defaultPickupAddress: custAddress,
        activeBundleCredits: Number(custCredits) || 0,
        notes: custNotes,
      });
      setShowCustomerForm(false);
      showToast(editingCustomerId ? 'Customer record updated.' : 'Customer added to directory.');
    } finally {
      setSavingCustomer(false);
    }
  };

  const handleSavePricing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPkg) return;
    setSavingPkg(true);
    try {
      await savePricingPackageAsAdmin(editingPkg);
      await onCatalogUpdated();
      setEditingPkg(null);
      showToast(`Pricing for ${editingPkg.name} published live.`);
    } finally {
      setSavingPkg(false);
    }
  };

  const handleSavePromo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPromo) return;
    setSavingPromo(true);
    try {
      await savePromotionAsAdmin(editingPromo);
      await onCatalogUpdated();
      setEditingPromo(null);
      showToast(`Promotion "${editingPromo.title}" published live.`);
    } finally {
      setSavingPromo(false);
    }
  };

  const handleSaveSiteContent = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingContent(true);
    try {
      await saveSiteContentAsAdmin(contentDraft);
      await onCatalogUpdated();
      showToast('Website content & contact details updated live.');
    } finally {
      setSavingContent(false);
    }
  };

  const handleSyncCatalogDefaults = async () => {
    setSyncingDefaults(true);
    try {
      await initializeCatalogDefaultsAsAdmin();
      await onCatalogUpdated();
      showToast('Default PrimeMoves pricing, promotions, and content synced to Firestore.');
    } finally {
      setSyncingDefaults(false);
    }
  };

  // Loading auth state
  if (!authReady || checkingRole) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center bg-slate-50">
        <div className="flex items-center gap-3 text-sm text-slate-600">
          <Loader2 className="w-5 h-5 animate-spin text-[#0B225B]" />
          <span>Verifying session...</span>
        </div>
      </div>
    );
  }

  // Unauthenticated sign-in gate
  if (!user) {
    return (
      <div className="min-h-[80vh] bg-slate-50 flex items-center justify-center px-4 py-16">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-8">
          <div className="flex items-center justify-between mb-6">
            <img
              src="/assets/aistudio/image_ae558240.png"
              alt="PrimeMoves Logo"
              referrerPolicy="no-referrer"
              className="h-11 w-auto object-contain"
            />
            <button
              type="button"
              onClick={onBackToSite}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#0B225B] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Website
            </button>
          </div>

          <h1 className="text-2xl font-extrabold text-[#0B225B]">
            PrimeMoves Operations Portal
          </h1>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Sign in with your authorized Google account to manage incoming Lagos delivery
            bookings, customer records, service pricing, promotions, and website content.
          </p>

          {authError && (
            <div
              role="alert"
              className="mt-4 p-3 text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg"
            >
              {authError}
            </div>
          )}

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={signingIn}
            className="mt-6 w-full inline-flex items-center justify-center gap-2.5 px-5 py-3 text-sm font-semibold text-white bg-[#0B225B] hover:bg-[#07173E] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
          >
            {signingIn ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Shield className="w-4 h-4 text-[#FF8C42]" />
            )}
            Sign in with Google
          </button>
        </div>
      </div>
    );
  }

  // Signed-in Customer (non-admin) view: Personal booking history
  if (!isAdmin) {
    return (
      <div className="min-h-[80vh] bg-slate-50 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-slate-500">
                Signed in as {user.email}
              </p>
              <h1 className="text-2xl font-bold text-[#0B225B] mt-1">
                My Delivery Bookings
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                Full admin operations are restricted to authorized PrimeMoves dispatch
                administrators. Below are deliveries submitted while signed into your account.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onBackToSite}
                className="px-4 py-2 text-sm font-semibold text-[#0B225B] bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer whitespace-nowrap"
              >
                Back to Website
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                className="px-4 py-2 text-sm font-semibold text-slate-700 hover:text-red-700 cursor-pointer whitespace-nowrap"
              >
                Sign Out
              </button>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            {myBookings.length === 0 ? (
              <div className="p-10 text-center">
                <p className="text-sm font-semibold text-slate-800">
                  No bookings tied to this account yet
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Submit a new Lagos delivery order while signed in to track its status here.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-200">
                {myBookings.map((b) => {
                  const meta = BOOKING_STATUS_META[b.status];
                  return (
                    <div
                      key={b.id}
                      className="p-5 flex flex-wrap items-center justify-between gap-4 text-sm"
                    >
                      <div>
                        <p className="font-mono font-semibold text-[#0B225B] tabular-nums">
                          {b.bookingRef} · {SERVICE_TYPE_LABELS[b.serviceType]}
                        </p>
                        <p className="text-xs text-slate-600 mt-1">
                          {b.pickupAddress} → {b.dropoffAddress}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-mono font-bold text-[#0B225B] tabular-nums">
                          {formatNaira(b.estimatedPriceNgn)}
                        </p>
                        <span className="text-xs font-medium text-slate-600">
                          {meta.label}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Full Admin Operations Workspace
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Sidebar Navigation (240px–260px) */}
      <aside className="lg:w-64 bg-[#0B225B] text-white shrink-0 flex flex-col justify-between">
        <div className="p-5">
          <div className="flex items-center justify-between pb-5 border-b border-white/15">
            <button
              type="button"
              onClick={onBackToSite}
              className="flex items-center gap-2 text-sm font-bold text-white hover:text-[#FF8C42] transition-colors cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4" />
              Public Website
            </button>
          </div>

          <div className="mt-5 mb-2 text-xs text-white/60">Dispatch Workspace</div>

          <nav className="space-y-1">
            {(
              [
                { id: 'orders', label: 'Delivery Orders', Icon: ClipboardList, count: bookings.length },
                { id: 'customers', label: 'Customers CRM', Icon: Users, count: customers.length },
                { id: 'pricing', label: 'Service Pricing', Icon: Wallet, count: packages.length },
                { id: 'promotions', label: 'Promotions', Icon: Tag, count: promotions.length },
                { id: 'content', label: 'Website Content', Icon: FileText },
              ] as {
                id: AdminTab;
                label: string;
                Icon: React.FC<{ className?: string }>;
                count?: number;
              }[]
            ).map(({ id, label, Icon, count }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#F95B00] text-white'
                      : 'text-white/80 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Icon className="w-4 h-4 shrink-0" />
                    {label}
                  </span>
                  {typeof count === 'number' && (
                    <span className="font-mono text-xs tabular-nums opacity-85">
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-5 border-t border-white/15 space-y-3">
          <div className="text-xs text-white/75 truncate">
            <p className="font-semibold text-white truncate">
              {user.displayName || 'Admin'}
            </p>
            <p className="truncate">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-white/90 bg-white/10 hover:bg-white/15 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0">
        {/* Contextual Top Bar */}
        <header className="bg-white border-b border-slate-200 px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs text-slate-500">
              PrimeMoves Admin /{' '}
              <span className="text-[#0B225B] font-medium capitalize">{activeTab}</span>
            </p>
            <h1 className="text-xl font-bold text-[#0B225B]">
              {activeTab === 'orders' && 'Incoming Delivery Orders'}
              {activeTab === 'customers' && 'Customer Directory & Bundle Credits'}
              {activeTab === 'pricing' && 'Service Rates & Pricing Packages'}
              {activeTab === 'promotions' && 'Promotional Offers & Bundles'}
              {activeTab === 'content' && 'Website Copy & Contact Details'}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            {toast && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg">
                <Check className="w-3.5 h-3.5" />
                {toast}
              </span>
            )}
            <button
              type="button"
              onClick={handleSyncCatalogDefaults}
              disabled={syncingDefaults}
              className="px-3.5 py-2 text-xs font-semibold text-[#0B225B] bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {syncingDefaults ? 'Syncing...' : 'Seed / Sync Catalog'}
            </button>
          </div>
        </header>

        <div className="p-6 max-w-7xl mx-auto space-y-6">
          {/* TAB 1: ORDERS */}
          {activeTab === 'orders' && (
            <>
              {/* KPI Strip */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <p className="text-xs text-slate-500">Total Bookings</p>
                  <p className="text-2xl font-extrabold font-mono tabular-nums text-[#0B225B] mt-1">
                    {stats.total}
                  </p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <p className="text-xs text-slate-500">Pending Review</p>
                  <p className="text-2xl font-extrabold font-mono tabular-nums text-amber-700 mt-1">
                    {stats.pending}
                  </p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <p className="text-xs text-slate-500">Active Dispatch</p>
                  <p className="text-2xl font-extrabold font-mono tabular-nums text-[#F95B00] mt-1">
                    {stats.active}
                  </p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <p className="text-xs text-slate-500">Pipeline Value</p>
                  <p className="text-2xl font-extrabold font-mono tabular-nums text-emerald-700 mt-1">
                    {formatNaira(stats.revenue)}
                  </p>
                </div>
              </div>

              {/* Search & Status Filter */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search reference, customer, phone, or Lagos address..."
                    className="w-full pl-10 pr-4 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#0B225B]"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
                  {(['all', ...STATUS_OPTIONS] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusFilter(st)}
                      className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                        statusFilter === st
                          ? 'bg-white text-[#0B225B] shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {st === 'all' ? 'All' : BOOKING_STATUS_META[st].label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Orders Table */}
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                {bookingsLoading ? (
                  <div className="p-10 text-center text-sm text-slate-500">
                    Loading live Lagos delivery orders...
                  </div>
                ) : filteredBookings.length === 0 ? (
                  <div className="p-12 text-center">
                    <p className="text-sm font-semibold text-slate-800">
                      No matching delivery orders found
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      New customer bookings submitted on the website appear here automatically
                      in real time.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                          <th className="py-3 px-4 whitespace-nowrap">Reference</th>
                          <th className="py-3 px-4">Customer</th>
                          <th className="py-3 px-4">Pickup &amp; Drop-off</th>
                          <th className="py-3 px-4 whitespace-nowrap">Service / Package</th>
                          <th className="py-3 px-4 text-right whitespace-nowrap">Estimate</th>
                          <th className="py-3 px-4 whitespace-nowrap">Status</th>
                          <th className="py-3 px-4 text-right whitespace-nowrap">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {filteredBookings.map((order) => {
                          const meta = BOOKING_STATUS_META[order.status];
                          return (
                            <tr
                              key={order.id}
                              className="hover:bg-slate-50/80 transition-colors align-top"
                            >
                              <td className="py-3.5 px-4 whitespace-nowrap">
                                <p className="font-mono font-semibold text-[#0B225B] tabular-nums">
                                  {order.bookingRef}
                                </p>
                                <p className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                                  {order.preferredDate}
                                </p>
                              </td>
                              <td className="py-3.5 px-4">
                                <p className="font-semibold text-slate-900">
                                  {order.customerName}
                                </p>
                                <p className="text-xs text-slate-600 font-mono tabular-nums">
                                  {order.customerPhone}
                                </p>
                                {order.customerEmail && (
                                  <p className="text-xs text-slate-500 truncate max-w-[180px]">
                                    {order.customerEmail}
                                  </p>
                                )}
                              </td>
                              <td className="py-3.5 px-4 max-w-xs">
                                <p className="text-xs text-slate-800">
                                  <span className="font-semibold text-[#0B225B]">From:</span>{' '}
                                  {order.pickupAddress}
                                </p>
                                <p className="text-xs text-slate-800 mt-1">
                                  <span className="font-semibold text-[#F95B00]">To:</span>{' '}
                                  {order.dropoffAddress}
                                </p>
                                <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
                                  {order.pickupZone} → {order.dropoffZone} ({order.distanceKm} km)
                                </p>
                              </td>
                              <td className="py-3.5 px-4 whitespace-nowrap">
                                <p className="text-xs font-semibold text-slate-800">
                                  {SERVICE_TYPE_LABELS[order.serviceType]}
                                </p>
                                <p className="text-xs text-slate-500 mt-0.5">
                                  {PACKAGE_TYPE_OPTIONS.find((p) => p.id === order.packageType)
                                    ?.label || order.packageType}
                                </p>
                              </td>
                              <td className="py-3.5 px-4 text-right font-mono font-bold text-[#0B225B] tabular-nums whitespace-nowrap">
                                {formatNaira(order.estimatedPriceNgn)}
                              </td>
                              <td className="py-3.5 px-4 whitespace-nowrap">
                                <span
                                  className={`inline-block px-2.5 py-1 text-xs font-semibold border rounded-md ${meta.colorClass}`}
                                >
                                  {meta.label}
                                </span>
                              </td>
                              <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => openOrderEditor(order)}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#0B225B] bg-white border border-slate-300 hover:border-[#0B225B] rounded-md cursor-pointer"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                  Manage
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Order Detail / Dispatch Editor Modal */}
              {selectedOrder && (
                <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
                  <div className="bg-white border border-slate-200 rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5">
                    <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
                      <div>
                        <p className="text-xs font-mono font-semibold text-[#F95B00]">
                          {selectedOrder.bookingRef}
                        </p>
                        <h2 className="text-lg font-bold text-[#0B225B]">
                          Manage Delivery Dispatch
                        </h2>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedOrder(null)}
                        className="p-1.5 text-slate-500 hover:text-slate-900 cursor-pointer"
                        aria-label="Close modal"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>

                    <div className="text-xs bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
                      <p>
                        <span className="font-semibold text-slate-700">Customer:</span>{' '}
                        {selectedOrder.customerName} ({selectedOrder.customerPhone})
                      </p>
                      <p>
                        <span className="font-semibold text-slate-700">Pickup:</span>{' '}
                        {selectedOrder.pickupAddress} ({selectedOrder.pickupZone})
                      </p>
                      <p>
                        <span className="font-semibold text-slate-700">Drop-off:</span>{' '}
                        {selectedOrder.dropoffAddress} ({selectedOrder.dropoffZone})
                      </p>
                      <p>
                        <span className="font-semibold text-slate-700">Package:</span>{' '}
                        {selectedOrder.packageDescription}
                      </p>
                    </div>

                    <form onSubmit={handleSaveOrder} className="space-y-4">
                      <div className="grid sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Booking Status
                          </label>
                          <select
                            value={editStatus}
                            onChange={(e) => setEditStatus(e.target.value as BookingStatus)}
                            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                          >
                            {STATUS_OPTIONS.map((st) => (
                              <option key={st} value={st}>
                                {BOOKING_STATUS_META[st].label}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Final Fare (₦ NGN)
                          </label>
                          <input
                            type="number"
                            min={500}
                            max={10000000}
                            value={editPrice}
                            onChange={(e) => setEditPrice(Number(e.target.value))}
                            className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Scheduled Date
                        </label>
                        <input
                          type="date"
                          value={editDate}
                          onChange={(e) => setEditDate(e.target.value)}
                          className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Rider / Dispatch Note
                        </label>
                        <textarea
                          rows={2}
                          maxLength={300}
                          value={editRiderNote}
                          onChange={(e) => setEditRiderNote(e.target.value)}
                          placeholder="e.g. Rider Emeka (0809...) dispatched at 10:15 AM"
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                        />
                      </div>

                      <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <a
                            href={buildWhatsAppUrl(
                              selectedOrder.customerPhone,
                              `Hello ${selectedOrder.customerName}, update on your PrimeMoves delivery ${selectedOrder.bookingRef}: Status is now "${BOOKING_STATUS_META[editStatus].label}". ${editRiderNote}`
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-lg whitespace-nowrap"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            WhatsApp Customer
                          </a>
                          <button
                            type="button"
                            onClick={() => {
                              const ord = selectedOrder;
                              setSelectedOrder(null);
                              setActiveTab('customers');
                              openNewCustomerModal(ord);
                            }}
                            className="px-3 py-2 text-xs font-semibold text-[#0B225B] bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer whitespace-nowrap"
                          >
                            Save to CRM
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteOrder(selectedOrder)}
                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                            title="Delete order"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        <button
                          type="submit"
                          disabled={savingOrder}
                          className="px-5 py-2 text-sm font-semibold text-white bg-[#F95B00] hover:bg-[#DF4F00] rounded-lg cursor-pointer whitespace-nowrap"
                        >
                          {savingOrder ? 'Saving...' : 'Save Changes'}
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}
            </>
          )}

          {/* TAB 2: CUSTOMERS CRM */}
          {activeTab === 'customers' && (
            <>
              <div className="flex items-center justify-between gap-4">
                <p className="text-sm text-slate-600">
                  Track recurring Lagos online vendors, corporate accounts, and prepaid
                  10-delivery bundle credits.
                </p>
                <button
                  type="button"
                  onClick={() => openNewCustomerModal()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#F95B00] hover:bg-[#DF4F00] rounded-lg cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  Add Customer
                </button>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                {customersLoading ? (
                  <div className="p-10 text-center text-sm text-slate-500">
                    Loading customer directory...
                  </div>
                ) : customers.length === 0 ? (
                  <div className="p-12 text-center">
                    <p className="text-sm font-semibold text-slate-800">
                      No saved customers yet
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      Add your recurring vendors, fashion brands, and bundle subscribers here.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                          <th className="py-3 px-4">Name / Business</th>
                          <th className="py-3 px-4">Contact</th>
                          <th className="py-3 px-4">Segment</th>
                          <th className="py-3 px-4 text-right">Bundle Credits</th>
                          <th className="py-3 px-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {customers.map((c) => (
                          <tr key={c.id} className="hover:bg-slate-50/70">
                            <td className="py-3.5 px-4">
                              <p className="font-semibold text-[#0B225B]">{c.fullName}</p>
                              {c.businessName && (
                                <p className="text-xs text-slate-500">{c.businessName}</p>
                              )}
                            </td>
                            <td className="py-3.5 px-4">
                              <p className="font-mono text-xs tabular-nums text-slate-800">
                                {c.phone}
                              </p>
                              {c.email && (
                                <p className="text-xs text-slate-500">{c.email}</p>
                              )}
                            </td>
                            <td className="py-3.5 px-4 text-xs text-slate-700">
                              {SEGMENT_LABELS[c.segment]}
                            </td>
                            <td className="py-3.5 px-4 text-right font-mono font-bold tabular-nums text-[#0B225B]">
                              {c.activeBundleCredits} drops
                            </td>
                            <td className="py-3.5 px-4 text-right whitespace-nowrap space-x-2">
                              <button
                                type="button"
                                onClick={() => openEditCustomerModal(c)}
                                className="px-2.5 py-1 text-xs font-semibold text-[#0B225B] border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => void deleteCustomerAsAdmin(c.id)}
                                className="px-2.5 py-1 text-xs font-semibold text-red-700 border border-red-200 rounded-md hover:bg-red-50 cursor-pointer"
                              >
                                Delete
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {showCustomerForm && (
                <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
                  <form
                    onSubmit={handleSaveCustomer}
                    className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto"
                  >
                    <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                      <h2 className="text-lg font-bold text-[#0B225B]">
                        {editingCustomerId ? 'Edit Customer' : 'Add Customer'}
                      </h2>
                      <button
                        type="button"
                        onClick={() => setShowCustomerForm(false)}
                        className="p-1 text-slate-500 cursor-pointer"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Full Name *
                        </label>
                        <input
                          required
                          maxLength={100}
                          value={custName}
                          onChange={(e) => setCustName(e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Phone / WhatsApp *
                        </label>
                        <input
                          required
                          maxLength={25}
                          value={custPhone}
                          onChange={(e) => setCustPhone(e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                        />
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Business Name
                        </label>
                        <input
                          maxLength={120}
                          value={custBusiness}
                          onChange={(e) => setCustBusiness(e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Email
                        </label>
                        <input
                          type="email"
                          maxLength={120}
                          value={custEmail}
                          onChange={(e) => setCustEmail(e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                        />
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Customer Segment
                        </label>
                        <select
                          value={custSegment}
                          onChange={(e) => setCustSegment(e.target.value as CustomerSegment)}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                        >
                          {Object.entries(SEGMENT_LABELS).map(([k, v]) => (
                            <option key={k} value={k}>
                              {v}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Remaining Bundle Credits
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={500}
                          value={custCredits}
                          onChange={(e) => setCustCredits(Number(e.target.value))}
                          className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Default Lagos Pickup Address
                      </label>
                      <input
                        maxLength={250}
                        value={custAddress}
                        onChange={(e) => setCustAddress(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Notes
                      </label>
                      <textarea
                        rows={2}
                        maxLength={400}
                        value={custNotes}
                        onChange={(e) => setCustNotes(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>

                    <div className="pt-2 flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setShowCustomerForm(false)}
                        className="px-4 py-2 text-sm text-slate-600 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={savingCustomer}
                        className="px-5 py-2 text-sm font-semibold text-white bg-[#F95B00] hover:bg-[#DF4F00] rounded-lg cursor-pointer"
                      >
                        {savingCustomer ? 'Saving...' : 'Save Customer'}
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </>
          )}

          {/* TAB 3: PRICING PACKAGES */}
          {activeTab === 'pricing' && (
            <div className="space-y-4">
              <p className="text-sm text-slate-600">
                Updating any rate immediately updates both the public Pricing section and the
                live online booking calculator.
              </p>

              <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
                {packages.map((pkg) => (
                  <div
                    key={pkg.id}
                    className="p-5 flex flex-wrap items-center justify-between gap-4"
                  >
                    <div>
                      <p className="text-xs text-slate-500">{pkg.targetAudience}</p>
                      <h3 className="text-base font-bold text-[#0B225B]">{pkg.name}</h3>
                      <p className="text-xs text-slate-600 mt-0.5">{pkg.deliveryWindow}</p>
                    </div>
                    <div className="flex items-center gap-6">
                      <div className="text-right font-mono tabular-nums">
                        <p className="text-base font-bold text-[#0B225B]">
                          {formatNaira(pkg.basePriceNgn)} base
                        </p>
                        <p className="text-xs text-slate-500">
                          + {formatNaira(pkg.pricePerKmNgn)} / km
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setEditingPkg({ ...pkg })}
                        className="px-3.5 py-2 text-xs font-semibold text-[#0B225B] border border-slate-300 hover:border-[#0B225B] rounded-lg cursor-pointer"
                      >
                        Edit Rate
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {editingPkg && (
                <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
                  <form
                    onSubmit={handleSavePricing}
                    className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-6 space-y-4"
                  >
                    <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                      <h2 className="text-lg font-bold text-[#0B225B]">
                        Edit {editingPkg.name}
                      </h2>
                      <button
                        type="button"
                        onClick={() => setEditingPkg(null)}
                        className="p-1 text-slate-500 cursor-pointer"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Base Fare (₦)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={editingPkg.basePriceNgn}
                          onChange={(e) =>
                            setEditingPkg({
                              ...editingPkg,
                              basePriceNgn: Number(e.target.value),
                            })
                          }
                          className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Rate per km (₦)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={editingPkg.pricePerKmNgn}
                          onChange={(e) =>
                            setEditingPkg({
                              ...editingPkg,
                              pricePerKmNgn: Number(e.target.value),
                            })
                          }
                          className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Delivery Window
                      </label>
                      <input
                        maxLength={80}
                        value={editingPkg.deliveryWindow}
                        onChange={(e) =>
                          setEditingPkg({ ...editingPkg, deliveryWindow: e.target.value })
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Summary
                      </label>
                      <textarea
                        rows={2}
                        maxLength={240}
                        value={editingPkg.summary}
                        onChange={(e) =>
                          setEditingPkg({ ...editingPkg, summary: e.target.value })
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>

                    <div className="pt-2 flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingPkg(null)}
                        className="px-4 py-2 text-sm text-slate-600 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={savingPkg}
                        className="px-5 py-2 text-sm font-semibold text-white bg-[#F95B00] hover:bg-[#DF4F00] rounded-lg cursor-pointer"
                      >
                        {savingPkg ? 'Publishing...' : 'Publish Rate'}
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: PROMOTIONS */}
          {activeTab === 'promotions' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <p className="text-sm text-slate-600">
                  Manage promotional offers including the flagship ₦70,000 for 10 Deliveries
                  homepage bundle.
                </p>
                <button
                  type="button"
                  onClick={() =>
                    setEditingPromo({
                      id: `promo-${Date.now()}`,
                      title: 'New Lagos Bundle Offer',
                      subtitle: 'Prepaid multi-drop package for growing Lagos vendors.',
                      priceNgn: 70000,
                      deliveriesIncluded: 10,
                      savingsLabel: 'Best Value',
                      ctaLabel: 'Subscribe via WhatsApp',
                      whatsappMessage:
                        'Hello PrimeMoves Swift Delivery, I want to subscribe to your promotional delivery bundle.',
                      isActive: true,
                      isHeroFeatured: false,
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#F95B00] hover:bg-[#DF4F00] rounded-lg cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  New Promotion
                </button>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                {promotions.map((promo) => (
                  <div
                    key={promo.id}
                    className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                        <span>{promo.isHeroFeatured ? 'Featured on Homepage' : 'Standard Promo'}</span>
                        <span>{promo.deliveriesIncluded} deliveries</span>
                      </div>
                      <h3 className="text-lg font-bold text-[#0B225B]">{promo.title}</h3>
                      <p className="text-xs text-slate-600 mt-1">{promo.subtitle}</p>
                      <p className="font-mono font-bold text-lg text-[#F95B00] tabular-nums mt-3">
                        {formatNaira(promo.priceNgn)}
                      </p>
                    </div>
                    <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingPromo({ ...promo })}
                        className="px-3 py-1.5 text-xs font-semibold text-[#0B225B] border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer"
                      >
                        Edit Offer
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await deletePromotionAsAdmin(promo.id);
                          await onCatalogUpdated();
                          showToast('Promotion removed.');
                        }}
                        className="px-3 py-1.5 text-xs font-semibold text-red-700 border border-red-200 rounded-md hover:bg-red-50 cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {editingPromo && (
                <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
                  <form
                    onSubmit={handleSavePromo}
                    className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto"
                  >
                    <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                      <h2 className="text-lg font-bold text-[#0B225B]">
                        Configure Promotion
                      </h2>
                      <button
                        type="button"
                        onClick={() => setEditingPromo(null)}
                        className="p-1 text-slate-500 cursor-pointer"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Title
                      </label>
                      <input
                        required
                        maxLength={100}
                        value={editingPromo.title}
                        onChange={(e) =>
                          setEditingPromo({ ...editingPromo, title: e.target.value })
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>

                    <div className="grid sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Price (₦ NGN)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={editingPromo.priceNgn}
                          onChange={(e) =>
                            setEditingPromo({
                              ...editingPromo,
                              priceNgn: Number(e.target.value),
                            })
                          }
                          className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Deliveries Included
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={editingPromo.deliveriesIncluded}
                          onChange={(e) =>
                            setEditingPromo({
                              ...editingPromo,
                              deliveriesIncluded: Number(e.target.value),
                            })
                          }
                          className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Description
                      </label>
                      <textarea
                        rows={2}
                        maxLength={220}
                        value={editingPromo.subtitle}
                        onChange={(e) =>
                          setEditingPromo({ ...editingPromo, subtitle: e.target.value })
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>

                    <div className="grid sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Savings Highlight
                        </label>
                        <input
                          maxLength={80}
                          value={editingPromo.savingsLabel}
                          onChange={(e) =>
                            setEditingPromo({
                              ...editingPromo,
                              savingsLabel: e.target.value,
                            })
                          }
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Button Label
                        </label>
                        <input
                          maxLength={60}
                          value={editingPromo.ctaLabel}
                          onChange={(e) =>
                            setEditingPromo({ ...editingPromo, ctaLabel: e.target.value })
                          }
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                        />
                      </div>
                    </div>

                    <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editingPromo.isHeroFeatured}
                        onChange={(e) =>
                          setEditingPromo({
                            ...editingPromo,
                            isHeroFeatured: e.target.checked,
                          })
                        }
                      />
                      Highlight prominently in Homepage Hero
                    </label>

                    <div className="pt-2 flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingPromo(null)}
                        className="px-4 py-2 text-sm text-slate-600 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={savingPromo}
                        className="px-5 py-2 text-sm font-semibold text-white bg-[#F95B00] hover:bg-[#DF4F00] rounded-lg cursor-pointer"
                      >
                        {savingPromo ? 'Publishing...' : 'Publish Offer'}
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          )}

          {/* TAB 5: WEBSITE CONTENT */}
          {activeTab === 'content' && (
            <form
              onSubmit={handleSaveSiteContent}
              className="bg-white border border-slate-200 rounded-xl p-6 space-y-5 max-w-3xl"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Hero Headline
                </label>
                <input
                  required
                  maxLength={140}
                  value={contentDraft.heroHeadline}
                  onChange={(e) =>
                    setContentDraft({ ...contentDraft, heroHeadline: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Hero Subheadline
                </label>
                <textarea
                  rows={2}
                  required
                  maxLength={320}
                  value={contentDraft.heroSubheadline}
                  onChange={(e) =>
                    setContentDraft({ ...contentDraft, heroSubheadline: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  About Us Introduction
                </label>
                <textarea
                  rows={3}
                  required
                  maxLength={600}
                  value={contentDraft.aboutIntro}
                  onChange={(e) =>
                    setContentDraft({ ...contentDraft, aboutIntro: e.target.value })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Mission Statement
                  </label>
                  <textarea
                    rows={3}
                    required
                    maxLength={400}
                    value={contentDraft.missionStatement}
                    onChange={(e) =>
                      setContentDraft({
                        ...contentDraft,
                        missionStatement: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Vision Statement
                  </label>
                  <textarea
                    rows={3}
                    required
                    maxLength={400}
                    value={contentDraft.visionStatement}
                    onChange={(e) =>
                      setContentDraft({
                        ...contentDraft,
                        visionStatement: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    WhatsApp Number (international digits, e.g. 234809...)
                  </label>
                  <input
                    required
                    maxLength={25}
                    value={contentDraft.whatsappNumber}
                    onChange={(e) =>
                      setContentDraft({ ...contentDraft, whatsappNumber: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Display Phone Number
                  </label>
                  <input
                    required
                    maxLength={30}
                    value={contentDraft.phoneDisplay}
                    onChange={(e) =>
                      setContentDraft({ ...contentDraft, phoneDisplay: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Official Contact Email
                  </label>
                  <input
                    type="email"
                    required
                    maxLength={120}
                    value={contentDraft.contactEmail}
                    onChange={(e) =>
                      setContentDraft({ ...contentDraft, contactEmail: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Lagos Office Address
                  </label>
                  <input
                    required
                    maxLength={200}
                    value={contentDraft.officeAddress}
                    onChange={(e) =>
                      setContentDraft({ ...contentDraft, officeAddress: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={savingContent}
                  className="px-6 py-2.5 text-sm font-semibold text-white bg-[#F95B00] hover:bg-[#DF4F00] rounded-lg cursor-pointer"
                >
                  {savingContent ? 'Saving Changes...' : 'Save Website Content'}
                </button>
              </div>
            </form>
          )}
        </div>
      </main>
    </div>
  );
};
