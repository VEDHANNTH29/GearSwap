import {
  AlertTriangle,
  ArrowLeft,
  ChevronDown,
  ListChecks,
  Loader2,
  LogIn,
  LogOut,
  Menu,
  Package,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { CATEGORIES, DEPARTMENTS } from '../constants/marketplace';
import { useAuth } from '../context/AuthContext';
import { getIncomingRequests } from '../services/requestService';
import BrandLogo from './BrandLogo';
import CollegeVerifiedBadge from './CollegeVerifiedBadge';

export default function Navbar() {
  const { user, token, isAuthenticated, logout, deleteAccount } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [openMenu, setOpenMenu] = useState(null); // 'categories' | 'departments' | 'account' | null
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [quickSearch, setQuickSearch] = useState('');
  const [pendingCount, setPendingCount] = useState(0);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const navRef = useRef(null);
  const searchInputRef = useRef(null);

  useEffect(() => {
    if (!isAuthenticated || !token) {
      return undefined;
    }

    let isMounted = true;

    const refreshPendingCount = async () => {
      try {
        const data = await getIncomingRequests(token);
        if (!isMounted) return;
        const count = (data.requests || []).filter((r) => r.status === 'Pending').length;
        setPendingCount(count);
      } catch {
        if (isMounted) setPendingCount(0);
      }
    };

    refreshPendingCount();
    window.addEventListener('gearswap:requests-updated', refreshPendingCount);

    return () => {
      isMounted = false;
      window.removeEventListener('gearswap:requests-updated', refreshPendingCount);
    };
  }, [isAuthenticated, token, location.pathname]);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (navRef.current && !navRef.current.contains(event.target)) {
        setOpenMenu(null);
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  useEffect(() => {
    if (searchOpen) {
      searchInputRef.current?.focus();
    }
  }, [searchOpen]);

  const handleLogout = () => {
    setOpenMenu(null);
    setMobileMenuOpen(false);
    setPendingCount(0);
    logout();
    navigate('/login', { replace: true });
  };

  const openDeleteAccountModal = () => {
    setOpenMenu(null);
    setMobileMenuOpen(false);
    setDeleteError('');
    setDeleteModalOpen(true);
  };

  const handleConfirmDeleteAccount = async () => {
    if (isDeletingAccount) return;
    setIsDeletingAccount(true);
    setDeleteError('');
    try {
      await deleteAccount();
      setDeleteModalOpen(false);
      setPendingCount(0);
      navigate('/login', { replace: true });
    } catch (apiError) {
      setDeleteError(apiError.message || 'Unable to delete account. Please try again.');
    } finally {
      setIsDeletingAccount(false);
    }
  };

  const navigateWithFilter = (key, value) => {
    setOpenMenu(null);
    setMobileMenuOpen(false);
    const params = new URLSearchParams(
      location.pathname === '/marketplace' ? location.search : ''
    );
    params.set(key, value);
    navigate(`/marketplace?${params.toString()}`);
  };

  const handleQuickSearchSubmit = (event) => {
    event.preventDefault();
    const params = new URLSearchParams(
      location.pathname === '/marketplace' ? location.search : ''
    );
    if (quickSearch.trim()) {
      params.set('search', quickSearch.trim());
    } else {
      params.delete('search');
    }
    const qs = params.toString();
    navigate(qs ? `/marketplace?${qs}` : '/marketplace');
    setSearchOpen(false);
    setMobileMenuOpen(false);
  };

  const desktopNavLinkClass = (isActive, displayClass = 'inline-flex') =>
    `${displayClass} items-center rounded-full border px-3.5 py-1.5 text-xs text-[#1E1B4B] whitespace-nowrap transition lg:px-4 lg:text-[13px] xl:text-sm ${
      isActive
        ? 'border-[#DFCCB0] bg-[#EFE2CE] font-semibold shadow-2xs'
        : 'border-[#EAE0D0] bg-[#FAF4EB] font-medium hover:bg-[#F3E9D8]'
    }`;

  const isCategoryFilterActive =
    location.pathname === '/marketplace' &&
    new URLSearchParams(location.search).has('category');

  const isDepartmentFilterActive =
    location.pathname === '/marketplace' &&
    new URLSearchParams(location.search).has('department');

  const userInitial = user?.name?.trim()?.charAt(0)?.toUpperCase() || 'S';
  const isLoginPage = location.pathname === '/login';

  return (
    <>
    <header
      ref={navRef}
      className={`sticky top-0 z-40 m-0 border-t-0 ${
        isLoginPage
          ? 'border-b border-[#3E2723]/10 bg-[#FBF3E6] shadow-[0_1px_3px_rgba(62,39,35,0.05)]'
          : 'border-b border-stone-200/70 bg-white/80 shadow-[0_1px_3px_rgba(41,35,111,0.04)] backdrop-blur-md'
      }`}
    >
      <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-2 px-3 sm:px-4 lg:gap-3 lg:px-6">
        {/* LEFT – BRANDING */}
        <Link
          to="/"
          onClick={() => {
            setOpenMenu(null);
            setMobileMenuOpen(false);
          }}
          className="flex shrink-0 flex-col justify-center"
          aria-label="GearSwap Home"
        >
          <BrandLogo className="h-7 w-auto lg:h-8" />
          <span className="mt-0.5 inline-flex items-center gap-1 text-[9px] font-medium tracking-tight text-[#555184] lg:gap-1.5 lg:text-[10px]">
            <span
              className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#10A982]"
              aria-hidden="true"
            />
            <span className="whitespace-nowrap">Campus Gear &amp; Book Exchange</span>
          </span>
        </Link>

        {/* CENTER – NAVIGATION (Desktop & Tablet) */}
        {!isLoginPage && (
          <nav
            className="hidden items-center gap-1.5 md:flex lg:gap-4 xl:gap-5"
            aria-label="Main navigation"
          >
          <NavLink
            to="/"
            end
            className={({ isActive }) => desktopNavLinkClass(isActive)}
          >
            Home
          </NavLink>

          <NavLink
            to="/marketplace"
            className={({ isActive }) => desktopNavLinkClass(isActive)}
          >
            Marketplace
          </NavLink>

          {/* Categories Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() =>
                setOpenMenu((prev) => (prev === 'categories' ? null : 'categories'))
              }
              aria-expanded={openMenu === 'categories'}
              className={`relative inline-flex items-center gap-1 rounded-full border px-3.5 py-1.5 text-xs text-[#1E1B4B] whitespace-nowrap transition cursor-pointer lg:px-4 lg:text-[13px] xl:text-sm ${
                openMenu === 'categories' || isCategoryFilterActive
                  ? 'border-[#DFCCB0] bg-[#EFE2CE] font-semibold shadow-2xs'
                  : 'border-[#EAE0D0] bg-[#FAF4EB] font-medium hover:bg-[#F3E9D8]'
              }`}
            >
              <span>Categories</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-150 ${
                  openMenu === 'categories' ? 'rotate-180 text-[#1E1B4B]' : ''
                }`}
              />
            </button>

            {openMenu === 'categories' && (
              <div className="absolute left-0 top-11 z-50 w-52 rounded-2xl border border-white/60 bg-white/90 p-1.5 shadow-xl backdrop-blur-xl">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat.value}
                    type="button"
                    onClick={() => navigateWithFilter('category', cat.value)}
                    className="flex w-full items-center rounded-lg px-3 py-2 text-left text-sm font-medium text-[#29236F] hover:bg-[#F8F6F1] hover:text-[#4338CA] transition-colors cursor-pointer"
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Departments Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() =>
                setOpenMenu((prev) => (prev === 'departments' ? null : 'departments'))
              }
              aria-expanded={openMenu === 'departments'}
              className={`relative inline-flex items-center gap-1 rounded-full border px-3.5 py-1.5 text-xs text-[#1E1B4B] whitespace-nowrap transition cursor-pointer lg:px-4 lg:text-[13px] xl:text-sm ${
                openMenu === 'departments' || isDepartmentFilterActive
                  ? 'border-[#DFCCB0] bg-[#EFE2CE] font-semibold shadow-2xs'
                  : 'border-[#EAE0D0] bg-[#FAF4EB] font-medium hover:bg-[#F3E9D8]'
              }`}
            >
              <span>Departments</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-150 ${
                  openMenu === 'departments' ? 'rotate-180 text-[#1E1B4B]' : ''
                }`}
              />
            </button>

            {openMenu === 'departments' && (
              <div className="absolute left-0 top-11 z-50 w-60 rounded-2xl border border-white/60 bg-white/90 p-1.5 shadow-xl backdrop-blur-xl">
                {DEPARTMENTS.map((dept) => (
                  <button
                    key={dept.value}
                    type="button"
                    onClick={() => navigateWithFilter('department', dept.value)}
                    className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm font-medium text-[#29236F] hover:bg-[#F8F6F1] hover:text-[#4338CA] transition-colors cursor-pointer"
                  >
                    <span>{dept.label}</span>
                    <span className="text-xs font-semibold text-[#555184]">
                      {dept.shortLabel}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {isAuthenticated && (
            <>
              <NavLink
                to="/my-listings"
                className={({ isActive }) =>
                  desktopNavLinkClass(isActive, 'hidden lg:inline-flex')
                }
              >
                My Listings
              </NavLink>

              <NavLink
                to="/requests"
                className={({ isActive }) =>
                  desktopNavLinkClass(isActive, 'hidden lg:inline-flex')
                }
              >
                <span className="inline-flex items-center gap-1.5">
                  <span>Requests</span>
                  {pendingCount > 0 && (
                    <span className="rounded-full bg-emerald-100 px-1.5 py-0.5 text-[11px] font-bold leading-none text-[#10A982]">
                      {pendingCount}
                    </span>
                  )}
                </span>
              </NavLink>
            </>
          )}
          </nav>
        )}

        {/* RIGHT – ACTIONS */}
        <div className="flex shrink-0 items-center gap-2">
          {isLoginPage ? (
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#1E1B5E]/15 bg-[#F1CE9B]/45 px-4 py-1.5 text-sm font-medium text-[#1E1B5E] transition hover:bg-[#F1CE9B]/80 whitespace-nowrap"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Home</span>
            </Link>
          ) : (
            <>
              {isAuthenticated && user ? (
            <>
              <div className="relative hidden md:block">
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    setSearchOpen((prev) => !prev);
                  }}
                  aria-expanded={searchOpen}
                  aria-label="Search marketplace"
                  className={`inline-flex h-9 w-9 items-center justify-center rounded-full border text-[#1E1B4B] transition cursor-pointer ${
                    searchOpen
                      ? 'border-[#DFCCB0] bg-[#EFE2CE] shadow-2xs'
                      : 'border-[#EAE0D0] bg-[#FAF4EB] hover:bg-[#F3E9D8]'
                  }`}
                >
                  {searchOpen ? <X className="h-4 w-4" /> : <Search className="h-4 w-4" />}
                </button>

                {searchOpen && (
                  <form
                    onSubmit={handleQuickSearchSubmit}
                    className="absolute right-0 top-11 z-50 flex w-72 items-center gap-1.5 rounded-2xl border border-white/60 bg-white/90 p-2 shadow-xl backdrop-blur-xl"
                  >
                    <div className="relative flex-1">
                      <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#555184]" />
                      <input
                        ref={searchInputRef}
                        type="text"
                        value={quickSearch}
                        onChange={(e) => setQuickSearch(e.target.value)}
                        placeholder="Search gear..."
                        className="h-9 w-full rounded-lg border border-[#E6DDD0] bg-[#F8F6F1] pl-8 pr-2.5 text-sm text-[#29236F] placeholder:text-[#555184]/70 focus:border-[#4338CA] focus:bg-white focus:outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      className="h-9 rounded-lg bg-[#D58218] px-3 text-xs font-semibold text-white hover:bg-[#B86E10] transition-colors cursor-pointer"
                    >
                      Go
                    </button>
                  </form>
                )}
              </div>

              <Link
                to="/post-item"
                className="hidden items-center gap-1 rounded-lg border border-[#29236F]/20 bg-[#D58218] px-2.5 py-1.5 text-[11px] font-semibold text-white shadow-2xs hover:bg-[#B86E10] transition-colors md:inline-flex lg:gap-1.5 lg:px-3.5 lg:py-2 lg:text-sm whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5 shrink-0 lg:h-4 lg:w-4" />
                <span>Post Your Gear</span>
              </Link>

              {/* User Profile Dropdown */}
              <div className="relative hidden md:block">
                <button
                  type="button"
                  onClick={() =>
                    setOpenMenu((prev) => (prev === 'account' ? null : 'account'))
                  }
                  aria-expanded={openMenu === 'account'}
                  aria-label="User profile menu"
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[#1E1B4B] transition cursor-pointer lg:gap-2 lg:px-3.5 lg:py-1.5 ${
                    openMenu === 'account'
                      ? 'border-[#DFCCB0] bg-[#EFE2CE] shadow-2xs'
                      : 'border-[#EAE0D0] bg-[#FAF4EB] hover:bg-[#F3E9D8]'
                  }`}
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#1E1B4B] text-xs font-bold text-white">
                    {userInitial}
                  </span>
                  <span className="hidden max-w-20 truncate text-xs font-medium text-[#1E1B4B] lg:inline">
                    {user.name}
                  </span>
                  <span className="hidden rounded-full border border-emerald-200/80 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-[#10A982] xl:inline">
                    {user.department || 'New'}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 text-[#1E1B4B]" />
                </button>

                {openMenu === 'account' && (
                  <div className="absolute right-0 top-11 z-50 w-56 rounded-2xl border border-[#EADAC4] bg-[#FAF3E8] p-1.5 shadow-xl">
                    <div className="border-b border-[#EADAC4] px-3 py-2">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-xs font-semibold text-[#1E1B4B]">
                          {user.name}
                        </p>
                        {user.department && (
                          <span className="rounded bg-[#F3E6D3] px-1.5 py-0.5 text-[10px] font-semibold text-[#10A982]">
                            {user.department}
                          </span>
                        )}
                      </div>
                      <p className="truncate text-[11px] text-[#1E1B4B]/75">
                        {user.email}
                      </p>
                      {user.isCollegeVerified && (
                        <CollegeVerifiedBadge className="mt-1.5" />
                      )}
                    </div>
                    <Link
                      to="/post-item"
                      onClick={() => setOpenMenu(null)}
                      className="mt-1 flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-[#1E1B4B] hover:bg-[#F3E6D3] transition-colors"
                    >
                      <Plus className="h-4 w-4 text-[#D58218]" />
                      <span>Post Your Gear</span>
                    </Link>
                    <Link
                      to="/my-listings"
                      onClick={() => setOpenMenu(null)}
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-[#1E1B4B] hover:bg-[#F3E6D3] transition-colors"
                    >
                      <Package className="h-4 w-4 text-[#555184]" />
                      <span>My Listings</span>
                    </Link>
                    <Link
                      to="/requests"
                      onClick={() => setOpenMenu(null)}
                      className="flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium text-[#1E1B4B] hover:bg-[#F3E6D3] transition-colors"
                    >
                      <span className="inline-flex items-center gap-2">
                        <ListChecks className="h-4 w-4 text-[#555184]" />
                        <span>Requests</span>
                      </span>
                      {pendingCount > 0 && (
                        <span className="rounded-full bg-[#F3E6D3] px-1.5 py-0.5 text-[11px] font-bold text-[#10A982]">
                          {pendingCount}
                        </span>
                      )}
                    </Link>
                    <div className="my-1 border-t border-[#EADAC4]" />
                    <button
                      type="button"
                      onClick={openDeleteAccountModal}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold text-[#DC2626] hover:bg-rose-50 transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                      <span>Delete Account</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium text-[#1E1B4B] hover:bg-[#F3E6D3] transition-colors cursor-pointer"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>Logout</span>
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <Link
              to="/login"
              className="hidden items-center gap-1.5 rounded-full border border-[#EAE0D0] bg-[#FAF4EB] px-4 py-1.5 text-sm font-medium text-[#1E1B4B] transition hover:bg-[#F3E9D8] md:inline-flex whitespace-nowrap"
            >
              <LogIn className="h-4 w-4" />
              <span>Login / Sign Up</span>
            </Link>
          )}

              {/* Mobile Hamburger Button */}
              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#EAE0D0] bg-[#FAF4EB] text-[#1E1B4B] hover:bg-[#F3E9D8] md:hidden cursor-pointer"
              >
                {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {!isLoginPage && mobileMenuOpen && (
        <div className="border-t border-stone-200/70 bg-white/85 backdrop-blur-lg px-4 py-4 md:hidden space-y-4">
          {isAuthenticated && user ? (
            <>
              <div className="flex items-center justify-between rounded-xl border border-[#E6DDD0] bg-white p-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#29236F] text-sm font-bold text-white">
                    {userInitial}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-[#29236F]">{user.name}</p>
                    <p className="text-xs text-[#555184]">{user.email}</p>
                    {user.isCollegeVerified && (
                      <CollegeVerifiedBadge className="mt-1" />
                    )}
                  </div>
                </div>
                {user.department && (
                  <span className="rounded-md border border-emerald-200/80 bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-[#10A982]">
                    {user.department}
                  </span>
                )}
              </div>

              <form onSubmit={handleQuickSearchSubmit} className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#555184]" />
                  <input
                    type="text"
                    value={quickSearch}
                    onChange={(e) => setQuickSearch(e.target.value)}
                    placeholder="Search items..."
                    className="w-full rounded-lg border border-[#E6DDD0] bg-white py-2 pl-9 pr-3 text-sm text-[#29236F] focus:border-[#4338CA] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-lg bg-[#D58218] px-3.5 py-2 text-sm font-semibold text-white hover:bg-[#B86E10] cursor-pointer"
                >
                  Go
                </button>
              </form>

              <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
                <Link
                  to="/"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-[#29236F] hover:bg-white"
                >
                  Home
                </Link>
                <Link
                  to="/marketplace"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-[#29236F] hover:bg-white"
                >
                  Marketplace
                </Link>
                <Link
                  to="/post-item"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-semibold text-[#D58218] hover:bg-white"
                >
                  + Post Your Gear
                </Link>
                <Link
                  to="/my-listings"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-[#29236F] hover:bg-white"
                >
                  My Listings
                </Link>
                <Link
                  to="/requests"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium text-[#29236F] hover:bg-white"
                >
                  <span>Requests</span>
                  {pendingCount > 0 && (
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-bold text-[#10A982]">
                      {pendingCount}
                    </span>
                  )}
                </Link>
              </nav>

              <div className="border-t border-[#E6DDD0] pt-3">
                <p className="mb-2 px-1 text-[11px] font-semibold uppercase tracking-wider text-[#555184]">
                  Browse Categories
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat.value}
                      type="button"
                      onClick={() => navigateWithFilter('category', cat.value)}
                      className="rounded-lg border border-[#E6DDD0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#29236F] hover:border-[#4338CA]/40 hover:text-[#4338CA] cursor-pointer"
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={openDeleteAccountModal}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-700 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                  <span>Delete Account</span>
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#E6DDD0] bg-white px-3 py-2 text-sm font-semibold text-[#29236F] cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Logout</span>
                </button>
              </div>
            </>
          ) : (
            <>
              <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
                <Link
                  to="/"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-[#29236F] hover:bg-white"
                >
                  Home
                </Link>
                <Link
                  to="/marketplace"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-[#29236F] hover:bg-white"
                >
                  Marketplace
                </Link>
              </nav>

              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#D58218] px-3 py-2.5 text-sm font-semibold text-white hover:bg-[#B86E10]"
              >
                <LogIn className="h-4 w-4" />
                <span>Login / Sign Up</span>
              </Link>
            </>
          )}
        </div>
      )}
    </header>

    {deleteModalOpen &&
      createPortal(
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-account-title"
          onClick={() => {
            if (!isDeletingAccount) setDeleteModalOpen(false);
          }}
        >
          <div
            onClick={(event) => event.stopPropagation()}
            className="relative w-full max-w-md rounded-2xl border border-[#EADAC4] bg-[#FAF3E8] p-6 sm:p-7 shadow-2xl space-y-5"
          >
            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-[#DC2626] border border-rose-200/70">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h2
                  id="delete-account-title"
                  className="font-editorial text-lg font-bold text-[#1E1B4B]"
                >
                  Permanently Delete Account?
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-[#1E1B4B]/80">
                  This action cannot be undone. All your profile data, listed gear items,
                  and exchange requests will be permanently erased from GearSwap.
                </p>
              </div>
            </div>

            {deleteError && (
              <p
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800"
              >
                {deleteError}
              </p>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                disabled={isDeletingAccount}
                onClick={() => setDeleteModalOpen(false)}
                className="rounded-lg border border-[#EADAC4] bg-[#F3E6D3] px-4 py-2 text-sm font-semibold text-[#1E1B4B] hover:bg-[#EADAC4]/70 disabled:opacity-50 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeletingAccount}
                onClick={handleConfirmDeleteAccount}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#DC2626] px-4 py-2 text-sm font-semibold text-white shadow-2xs hover:bg-red-700 disabled:opacity-60 transition-colors cursor-pointer"
              >
                {isDeletingAccount && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{isDeletingAccount ? 'Deleting...' : 'Delete Permanently'}</span>
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
