import {
  AlertCircle,
  CheckCircle2,
  Package,
  Plus,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ItemCard from '../components/ItemCard';
import ItemDetailsModal from '../components/ItemDetailsModal';
import { useAuth } from '../context/AuthContext';
import { deleteItem, getMyItems } from '../services/itemService';

function ListingSkeletonCard() {
  return (
    <div className="overflow-hidden rounded-2xl border border-stone-200/80 bg-white/90 shadow-sm backdrop-blur-md animate-pulse">
      <div className="aspect-4/3 w-full bg-[#EFE9DF]" />
      <div className="p-4 space-y-3">
        <div className="flex justify-between gap-3">
          <div className="h-4 w-2/3 rounded bg-[#EFE9DF]" />
          <div className="h-4 w-14 rounded bg-[#EFE9DF]" />
        </div>
        <div className="h-3 w-full rounded bg-[#F8F6F1]" />
        <div className="h-8 w-full rounded bg-[#F8F6F1]" />
      </div>
    </div>
  );
}

export default function MyListings() {
  const { user, token } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMessage, setActionMessage] = useState('');
  const [deletingId, setDeletingId] = useState(null);
  const [reloadCount, setReloadCount] = useState(0);
  const [selectedItem, setSelectedItem] = useState(null);

  useEffect(() => {
    let isMounted = true;

    const fetchMyItems = async () => {
      setLoading(true);
      setError('');
      try {
        const data = await getMyItems(token);
        if (!isMounted) return;
        setItems(data.items || []);
      } catch (fetchError) {
        if (!isMounted) return;
        setError(fetchError.message || 'Unable to load your listings.');
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchMyItems();

    return () => {
      isMounted = false;
    };
  }, [token, reloadCount]);

  const handleDelete = async (itemId) => {
    if (deletingId) return;

    setDeletingId(itemId);
    setError('');
    setActionMessage('');

    try {
      await deleteItem(itemId, token);
      setItems((prev) => prev.filter((item) => item._id !== itemId));
      if (selectedItem?._id === itemId) {
        setSelectedItem(null);
      }
      setActionMessage('Listing deleted successfully.');
    } catch (deleteError) {
      setError(deleteError.message || 'Failed to delete listing.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-stone-200/80 bg-white/90 px-5 py-4 shadow-sm backdrop-blur-md">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#10A982]">
            Student Inventory
          </span>
          <h1 className="font-editorial mt-0.5 text-2xl font-bold tracking-tight text-[#29236F]">
            My Listings
          </h1>
          <p className="mt-0.5 text-sm text-[#555184]">
            View and manage all gear and books you have posted ({items.length} total).
          </p>
        </div>

        <Link
          to="/post-item"
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#D58218] px-4 py-2.5 text-sm font-semibold text-white shadow-2xs hover:bg-[#B86E10] transition-colors"
        >
          <Plus className="h-4 w-4" />
          <span>Post New Item</span>
        </Link>
      </div>

      {actionMessage && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#10A982]" />
          <span>{actionMessage}</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
          {!loading && items.length === 0 && (
            <button
              type="button"
              onClick={() => setReloadCount((prev) => prev + 1)}
              className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 cursor-pointer"
            >
              Retry
            </button>
          )}
        </div>
      )}

      {loading ? (
        <section
          aria-label="Loading your listings"
          className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
        >
          {Array.from({ length: 3 }).map((_, idx) => (
            <ListingSkeletonCard key={idx} />
          ))}
        </section>
      ) : items.length === 0 && !error ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-stone-200/80 bg-white/90 p-12 text-center shadow-sm backdrop-blur-md">
          <Package className="h-10 w-10 text-[#555184]" />
          <div className="space-y-1">
            <h2 className="font-editorial text-lg font-bold text-[#29236F]">
              You haven&apos;t posted any items yet
            </h2>
            <p className="text-sm text-[#555184]">
              Post a textbook, calculator, or lab kit to help out fellow students.
            </p>
          </div>
          <Link
            to="/post-item"
            className="mt-1 inline-flex items-center gap-1.5 rounded-lg bg-[#D58218] px-4 py-2 text-sm font-semibold text-white hover:bg-[#B86E10]"
          >
            <Plus className="h-4 w-4" />
            <span>Post New Item</span>
          </Link>
        </div>
      ) : (
        <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <ItemCard
              key={item._id}
              item={item}
              currentUserId={user?._id}
              onSelect={setSelectedItem}
              onDelete={handleDelete}
              isDeleting={deletingId === item._id}
            />
          ))}
        </section>
      )}

      <ItemDetailsModal
        item={selectedItem}
        currentUserId={user?._id}
        onClose={() => setSelectedItem(null)}
      />
    </main>
  );
}
