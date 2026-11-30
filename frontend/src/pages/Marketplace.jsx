import {
  AlertCircle,
  ArrowUpDown,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  PackageSearch,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import FilterSidebar from '../components/FilterSidebar';
import HeroBanner from '../components/HeroBanner';
import ItemCard from '../components/ItemCard';
import ItemDetailsModal from '../components/ItemDetailsModal';
import RequestModal from '../components/RequestModal';
import {
  CATEGORIES,
  DEPARTMENTS,
  LISTING_TYPES,
  SORT_OPTIONS,
} from '../constants/marketplace';
import { useAuth } from '../context/AuthContext';
import { getItems } from '../services/itemService';

const QUICK_TABS = ['All', ...LISTING_TYPES];

function SkeletonCard() {
  return (
    <div className="overflow-hidden rounded-xl border border-[#E8E0D5] bg-white animate-pulse">
      <div className="aspect-4/3 w-full bg-[#EFE9DF]" />
      <div className="p-4 space-y-3">
        <div className="flex justify-between gap-3">
          <div className="h-4 w-2/3 rounded bg-[#EFE9DF]" />
          <div className="h-4 w-14 rounded bg-[#EFE9DF]" />
        </div>
        <div className="space-y-1.5">
          <div className="h-3 w-full rounded bg-[#F8F6F1]" />
          <div className="h-3 w-4/5 rounded bg-[#F8F6F1]" />
        </div>
        <div className="flex gap-1.5">
          <div className="h-5 w-12 rounded bg-[#F8F6F1]" />
          <div className="h-5 w-16 rounded bg-[#F8F6F1]" />
          <div className="h-5 w-14 rounded bg-[#F8F6F1]" />
        </div>
        <div className="flex items-center justify-between border-t border-[#E8E0D5] pt-3">
          <div className="flex items-center gap-2">
            <div className="h-6 w-6 rounded-full bg-[#EFE9DF]" />
            <div className="h-3 w-20 rounded bg-[#EFE9DF]" />
          </div>
          <div className="h-3 w-14 rounded bg-[#F8F6F1]" />
        </div>
      </div>
    </div>
  );
}

export default function Marketplace() {
  const { user, token } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const catalogueRef = useRef(null);

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [department, setDepartment] = useState('All');
  const [semester, setSemester] = useState('All');
  const [listingType, setListingType] = useState('All');
  const [availability, setAvailability] = useState('All');
  const [urgentOnly, setUrgentOnly] = useState(false);
  const [sortBy, setSortBy] = useState('newest');
  const [page, setPage] = useState(1);
  const [reloadCount, setReloadCount] = useState(0);

  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [requestingItem, setRequestingItem] = useState(null);

  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 0,
    totalItems: 0,
    limit: 20,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successBanner, setSuccessBanner] = useState(
    () => location.state?.createdMessage || ''
  );

  useEffect(() => {
    if (location.state?.createdMessage) {
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location.pathname, location.state, navigate]);

  useEffect(() => {
    if (!location.search) return;
    const params = new URLSearchParams(location.search);
    const urlCategory = params.get('category');
    const urlDepartment = params.get('department');
    const urlSearch = params.get('search');

    if (urlCategory) setCategory(urlCategory);
    if (urlDepartment) setDepartment(urlDepartment);
    if (urlSearch !== null) {
      setSearchInput(urlSearch);
      setDebouncedSearch(urlSearch.trim());
    }
    setPage(1);
    navigate('/marketplace', { replace: true });
  }, [location.search, navigate]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    const controller = new AbortController();

    const fetchMarketplaceItems = async () => {
      setLoading(true);
      setError('');

      try {
        const data = await getItems(
          {
            search: debouncedSearch,
            department,
            category,
            semester,
            listingType,
            urgentOnly,
            page,
            limit: 20,
          },
          controller.signal
        );

        setItems(data.items || []);
        setPagination(
          data.pagination || {
            currentPage: page,
            totalPages: 0,
            totalItems: 0,
            limit: 20,
          }
        );
      } catch (fetchError) {
        if (fetchError.name === 'AbortError') return;
        setError(fetchError.message || 'Unable to load marketplace items.');
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchMarketplaceItems();

    return () => controller.abort();
  }, [debouncedSearch, department, category, semester, listingType, urgentOnly, page, reloadCount]);

  const displayedItems = useMemo(() => {
    let list = items;

    if (availability === 'Available') {
      list = list.filter((item) => (item.status || 'Available') === 'Available');
    } else if (availability === 'Unavailable') {
      list = list.filter((item) => (item.status || 'Available') !== 'Available');
    }

    if (sortBy === 'price_asc') {
      return [...list].sort((a, b) => (Number(a.price) || 0) - (Number(b.price) || 0));
    }
    if (sortBy === 'price_desc') {
      return [...list].sort((a, b) => (Number(b.price) || 0) - (Number(a.price) || 0));
    }
    return list;
  }, [items, availability, sortBy]);

  const handleToggleSidebarFilter = (key, value) => {
    if (key === 'category') {
      setCategory((prev) => (prev === value ? 'All' : value));
    } else if (key === 'department') {
      setDepartment((prev) => (prev === value ? 'All' : value));
    } else if (key === 'semester') {
      setSemester((prev) => (prev === value ? 'All' : value));
    } else if (key === 'listingType') {
      setListingType((prev) => (prev === value ? 'All' : value));
    } else if (key === 'availability') {
      setAvailability((prev) => (prev === value ? 'All' : value));
    }
    setPage(1);
  };

  const handleSelectChange = (setter) => (event) => {
    setter(event.target.value);
    setPage(1);
  };

  const activeFilterCount = [
    Boolean(searchInput.trim()),
    category !== 'All',
    department !== 'All',
    semester !== 'All',
    listingType !== 'All',
    availability !== 'All',
    urgentOnly,
  ].filter(Boolean).length;

  const hasActiveFilters = activeFilterCount > 0;

  const handleClearFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setCategory('All');
    setDepartment('All');
    setSemester('All');
    setListingType('All');
    setAvailability('All');
    setUrgentOnly(false);
    setSortBy('newest');
    setPage(1);
  };

  const handleBrowseGearClick = () => {
    catalogueRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-6">
      {/* Illustrated Warm Beige GearSwap Hero */}
      <HeroBanner onBrowseClick={handleBrowseGearClick} />

      {/* Two-Column Marketplace Section */}
      <div
        id="marketplace-catalogue"
        ref={catalogueRef}
        className="flex items-start gap-6 scroll-mt-20"
      >
        {/* Left Filter Sidebar + Mobile Drawer */}
        <FilterSidebar
          filters={{ category, department, semester, listingType, availability }}
          onToggleFilter={handleToggleSidebarFilter}
          onClearAll={handleClearFilters}
          hasActiveFilters={hasActiveFilters}
          mobileOpen={mobileFiltersOpen}
          onCloseMobile={() => setMobileFiltersOpen(false)}
        />

        {/* Main Marketplace Column */}
        <div className="min-w-0 flex-1 space-y-5">
          {/* Compact Section Header */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-editorial text-xl font-bold text-[#29236F] sm:text-2xl">
                Campus Catalogue
              </h2>
              <p className="text-sm text-[#555184]">
                Browse available textbooks, scientific calculators, and lab equipment across departments.
              </p>
            </div>
          </div>

          {successBanner && (
            <div
              role="status"
              className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
            >
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#10A982]" />
                <span>{successBanner}</span>
              </div>
              <button
                type="button"
                onClick={() => setSuccessBanner('')}
                className="text-xs font-semibold text-[#10A982] hover:underline cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Search & Filter Toolbar */}
          <section className="rounded-2xl border border-stone-200/80 bg-white/90 p-4 shadow-sm backdrop-blur-md space-y-3.5">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-12">
              <div className="sm:col-span-2 xl:col-span-4">
                <label htmlFor="marketplace-search" className="sr-only">
                  Search items
                </label>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#555184]" />
                  <input
                    id="marketplace-search"
                    type="text"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder="Search for items..."
                    className="w-full rounded-lg border border-[#E8E0D5] bg-[#F8F6F1] py-2 pl-9 pr-3 text-sm text-[#29236F] placeholder:text-[#555184]/70 focus:border-[#D58218] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#D58218]/20"
                  />
                </div>
              </div>

              <div className="xl:col-span-2">
                <select
                  id="filter-listing-type"
                  aria-label="Filter by Listing Type"
                  value={listingType}
                  onChange={handleSelectChange(setListingType)}
                  className="w-full rounded-lg border border-[#E8E0D5] bg-white px-2.5 py-2 text-sm text-[#29236F] focus:border-[#D58218] focus:outline-none"
                >
                  <option value="All">All Types</option>
                  {LISTING_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>

              <div className="xl:col-span-2">
                <select
                  id="filter-category"
                  aria-label="Filter by Category"
                  value={category}
                  onChange={handleSelectChange(setCategory)}
                  className="w-full rounded-lg border border-[#E8E0D5] bg-white px-2.5 py-2 text-sm text-[#29236F] focus:border-[#D58218] focus:outline-none"
                >
                  <option value="All">All Categories</option>
                  {CATEGORIES.map((cat) => (
                    <option key={cat.value} value={cat.value}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="xl:col-span-2">
                <select
                  id="filter-department"
                  aria-label="Filter by Department"
                  value={department}
                  onChange={handleSelectChange(setDepartment)}
                  className="w-full rounded-lg border border-[#E8E0D5] bg-white px-2.5 py-2 text-sm text-[#29236F] focus:border-[#D58218] focus:outline-none"
                >
                  <option value="All">All Departments</option>
                  {DEPARTMENTS.map((dept) => (
                    <option key={dept.value} value={dept.value}>
                      {dept.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="xl:col-span-2">
                <div className="relative">
                  <ArrowUpDown className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#555184]" />
                  <select
                    id="sort-by"
                    aria-label="Sort listings"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="w-full rounded-lg border border-[#E8E0D5] bg-white py-2 pl-8 pr-2.5 text-sm text-[#29236F] focus:border-[#D58218] focus:outline-none"
                  >
                    {SORT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Quick Filter Tabs + Mobile Filters + Count */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E8E0D5] pt-3">
              <div
                className="flex flex-wrap items-center gap-1.5"
                role="tablist"
                aria-label="Quick listing type filter"
              >
                {QUICK_TABS.map((tab) => {
                  const active = listingType === tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => {
                        setListingType(tab);
                        setPage(1);
                      }}
                      className={`rounded-full px-3.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#29236F] text-white'
                          : 'border border-[#E8E0D5] bg-[#F8F6F1] text-[#555184] hover:border-[#29236F]/40 hover:text-[#29236F]'
                      }`}
                    >
                      {tab}
                    </button>
                  );
                })}

                <button
                  type="button"
                  aria-pressed={urgentOnly}
                  onClick={() => {
                    setUrgentOnly((prev) => !prev);
                    setPage(1);
                  }}
                  className={`inline-flex items-center justify-center rounded-full px-3.5 py-1 text-xs font-semibold transition-all duration-200 border cursor-pointer ${
                    urgentOnly
                      ? 'bg-[#1E1B4B] border-[#1E1B4B] text-white shadow-xs'
                      : 'bg-[#F7F5F0] border-[#E5E2DC] text-[#1E1B4B] hover:bg-[#EFECE4]'
                  }`}
                >
                  Exam Ready
                </button>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E8E0D5] bg-white px-3 py-1.5 text-xs font-semibold text-[#29236F] hover:bg-[#F8F6F1] lg:hidden cursor-pointer"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5 text-[#D58218]" />
                  <span>Filters</span>
                  {activeFilterCount > 0 && (
                    <span className="rounded-full bg-[#D58218] px-1.5 py-0.2 text-[10px] text-white">
                      {activeFilterCount}
                    </span>
                  )}
                </button>

                <span className="text-xs text-[#555184]">
                  {loading
                    ? 'Loading...'
                    : `${displayedItems.length} of ${pagination.totalItems} item${
                        pagination.totalItems === 1 ? '' : 's'
                      }`}
                </span>

                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={handleClearFilters}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#E8E0D5] bg-[#F8F6F1] px-2.5 py-1.5 text-xs font-semibold text-[#29236F] hover:border-[#D58218] hover:text-[#D58218] transition-colors cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Clear Filters</span>
                  </button>
                )}
              </div>
            </div>
          </section>

          {/* Product Catalogue Grid */}
          {loading ? (
            <section
              aria-label="Loading marketplace listings"
              className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3"
            >
              {Array.from({ length: 6 }).map((_, idx) => (
                <SkeletonCard key={idx} />
              ))}
            </section>
          ) : error ? (
            <div
              role="alert"
              className="flex flex-col items-center justify-center gap-3 rounded-xl border border-rose-200 bg-rose-50 p-8 text-center"
            >
              <AlertCircle className="h-8 w-8 text-rose-600" />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-rose-900">
                  Could not load marketplace items
                </p>
                <p className="text-xs text-rose-700">{error}</p>
              </div>
              <button
                type="button"
                onClick={() => setReloadCount((prev) => prev + 1)}
                className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 cursor-pointer"
              >
                Try Again
              </button>
            </div>
          ) : displayedItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-[#E8E0D5] bg-white p-12 text-center">
              <PackageSearch className="h-10 w-10 text-[#555184]" />
              <div className="space-y-1">
                <h3 className="font-editorial text-lg font-bold text-[#29236F]">
                  No items match your search
                </h3>
                <p className="text-sm text-[#555184]">
                  {hasActiveFilters
                    ? 'Try clearing or adjusting your active filters to explore available listings.'
                    : 'No gear or books have been posted yet. Be the first to share an item!'}
                </p>
              </div>
              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="mt-1 inline-flex items-center gap-1.5 rounded-lg border border-[#E8E0D5] bg-white px-4 py-2 text-sm font-semibold text-[#29236F] hover:border-[#D58218] hover:text-[#D58218] cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Clear Filters</span>
                </button>
              ) : (
                <Link
                  to="/post-item"
                  className="mt-1 inline-flex items-center gap-1.5 rounded-lg bg-[#D58218] px-4 py-2 text-sm font-semibold text-white hover:bg-[#B86E10]"
                >
                  <Plus className="h-4 w-4" />
                  <span>List items</span>
                </Link>
              )}
            </div>
          ) : (
            <>
              <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {displayedItems.map((item) => (
                  <ItemCard
                    key={item._id}
                    item={item}
                    currentUserId={user?._id}
                    showRequestButton
                    onSelect={setSelectedItem}
                    onRequest={setRequestingItem}
                  />
                ))}
              </section>

              {pagination.totalPages > 1 && (
                <nav
                  aria-label="Marketplace pagination"
                  className="flex items-center justify-center gap-3 pt-2"
                >
                  <button
                    type="button"
                    disabled={pagination.currentPage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#E8E0D5] bg-white px-3.5 py-2 text-sm font-medium text-[#29236F] hover:border-[#D58218] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    <span>Previous</span>
                  </button>

                  <span className="text-sm font-medium text-[#555184]">
                    Page <strong className="text-[#29236F]">{pagination.currentPage}</strong> of{' '}
                    <strong className="text-[#29236F]">{pagination.totalPages}</strong>
                  </span>

                  <button
                    type="button"
                    disabled={pagination.currentPage >= pagination.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#E8E0D5] bg-white px-3.5 py-2 text-sm font-medium text-[#29236F] hover:border-[#D58218] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                  >
                    <span>Next</span>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </nav>
              )}
            </>
          )}
        </div>
      </div>

      {/* Product Details Modal */}
      <ItemDetailsModal
        item={selectedItem}
        currentUserId={user?._id}
        onClose={() => setSelectedItem(null)}
        onRequest={setRequestingItem}
      />

      {/* Request Item Modal */}
      <RequestModal
        key={requestingItem?._id || 'request-modal'}
        item={requestingItem}
        token={token}
        onClose={() => setRequestingItem(null)}
        onSuccess={(requestedItemId, confirmationMessage) => {
          setRequestingItem(null);
          setItems((prev) => prev.filter((item) => item._id !== requestedItemId));
          setSuccessBanner(confirmationMessage);
          setReloadCount((prev) => prev + 1);
          window.dispatchEvent(new Event('gearswap:requests-updated'));
        }}
      />
    </main>
  );
}
