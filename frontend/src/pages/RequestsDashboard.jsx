import {
  AlertCircle,
  CheckCircle2,
  Inbox,
  Loader2,
  Send,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import RequestCard from '../components/RequestCard';
import { useAuth } from '../context/AuthContext';
import {
  getIncomingRequests,
  getOutgoingRequests,
  markRequestReturned,
  respondToRequest,
  submitTrustReport,
} from '../services/requestService';

function RequestSkeleton() {
  return (
    <div className="rounded-2xl border border-stone-200/80 bg-white/90 shadow-sm backdrop-blur-md p-5 animate-pulse">
      <div className="flex gap-4">
        <div className="h-20 w-24 rounded-lg bg-[#EFE9DF]" />
        <div className="flex-1 space-y-2.5">
          <div className="h-4 w-32 rounded bg-[#EFE9DF]" />
          <div className="h-4 w-1/2 rounded bg-[#EFE9DF]" />
          <div className="h-3 w-40 rounded bg-[#F8F6F1]" />
        </div>
      </div>
    </div>
  );
}

export default function RequestsDashboard() {
  const { token } = useAuth();

  const [activeTab, setActiveTab] = useState('incoming');
  const [incoming, setIncoming] = useState([]);
  const [outgoing, setOutgoing] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [busyActionId, setBusyActionId] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null);

  const loadAllRequests = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [incData, outData] = await Promise.all([
        getIncomingRequests(token),
        getOutgoingRequests(token),
      ]);
      setIncoming(incData.requests || []);
      setOutgoing(outData.requests || []);
      window.dispatchEvent(new Event('gearswap:requests-updated'));
    } catch (fetchError) {
      setError(fetchError.message || 'Unable to load requests.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadAllRequests();
  }, [loadAllRequests]);

  const handleApprove = async (requestId) => {
    if (busyActionId) return;
    setBusyActionId(requestId);
    setError('');
    setSuccessMessage('');

    try {
      const data = await respondToRequest(requestId, 'Approved', token);
      setSuccessMessage(
        data.message || 'Request approved. WhatsApp contact is now available.'
      );
      await loadAllRequests();
    } catch (apiError) {
      setError(apiError.message || 'Failed to approve request.');
    } finally {
      setBusyActionId(null);
    }
  };

  const handleConfirmedAction = async () => {
    if (!confirmAction || busyActionId) return;
    const { type, request } = confirmAction;
    setBusyActionId(request._id);
    setError('');
    setSuccessMessage('');

    try {
      const data =
        type === 'reject'
          ? await respondToRequest(request._id, 'Rejected', token)
          : await markRequestReturned(request._id, token);

      setConfirmAction(null);
      setSuccessMessage(
        data.message ||
          (type === 'reject'
            ? 'Request rejected. The item is available again.'
            : 'Return confirmed. The item is back in the marketplace.')
      );
      await loadAllRequests();
    } catch (apiError) {
      setConfirmAction(null);
      setError(apiError.message || 'Could not complete action.');
    } finally {
      setBusyActionId(null);
    }
  };

  const handleReportSubmit = async (reportPayload) => {
    setError('');
    setSuccessMessage('');
    const data = await submitTrustReport(reportPayload, token);
    setSuccessMessage(
      data.message || 'Report submitted. Thank you for helping keep GearSwap trustworthy.'
    );
    await loadAllRequests();
  };

  const pendingIncomingCount = incoming.filter((r) => r.status === 'Pending').length;
  const currentList = activeTab === 'incoming' ? incoming : outgoing;

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 space-y-6">
      <div className="rounded-2xl border border-stone-200/80 bg-white/90 px-5 py-4 shadow-sm backdrop-blur-md">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#10A982]">
          Exchange Workflow
        </span>
        <h1 className="font-editorial mt-0.5 text-2xl font-bold tracking-tight text-[#29236F]">
          Requests Dashboard
        </h1>
        <p className="mt-0.5 text-sm text-[#555184]">
          Approve student requests, coordinate handovers via WhatsApp, and track returns.
        </p>

        <div
          className="mt-4 flex flex-wrap gap-2 border-t border-[#E8E0D5] pt-4"
          role="tablist"
          aria-label="Request views"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'incoming'}
            onClick={() => setActiveTab('incoming')}
            className={`inline-flex items-center justify-center gap-2.5 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 border shadow-xs cursor-pointer ${
              activeTab === 'incoming'
                ? 'bg-[#1E1B4B] text-white border-[#1E1B4B] shadow-sm'
                : 'bg-[#F4ECE1] text-[#1E1B4B] border-[#E2D4C0] hover:bg-[#EAE0D1]'
            }`}
          >
            <Inbox className="h-4 w-4" />
            <span>Incoming Requests</span>
            {pendingIncomingCount > 0 && (
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                  activeTab === 'incoming'
                    ? 'bg-white/20 text-white'
                    : 'bg-[#1E1B4B]/10 text-[#1E1B4B]'
                }`}
              >
                {pendingIncomingCount}
              </span>
            )}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'outgoing'}
            onClick={() => setActiveTab('outgoing')}
            className={`inline-flex items-center justify-center gap-2.5 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 border shadow-xs cursor-pointer ${
              activeTab === 'outgoing'
                ? 'bg-[#1E1B4B] text-white border-[#1E1B4B] shadow-sm'
                : 'bg-[#F4ECE1] text-[#1E1B4B] border-[#E2D4C0] hover:bg-[#EAE0D1]'
            }`}
          >
            <Send className="h-4 w-4" />
            <span>My Requests</span>
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                activeTab === 'outgoing'
                  ? 'bg-white/20 text-white'
                  : 'bg-[#1E1B4B]/10 text-[#1E1B4B]'
              }`}
            >
              {outgoing.length}
            </span>
          </button>
        </div>
      </div>

      <div>
        <h2 className="font-editorial text-lg font-bold text-[#29236F]">
          {activeTab === 'incoming' ? 'Incoming Requests' : 'My Requests'}
        </h2>
        <p className="text-sm text-[#555184]">
          {activeTab === 'incoming'
            ? 'Manage requests from students interested in your items.'
            : 'Track the items you have requested from other students.'}
        </p>
      </div>

      {successMessage && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#10A982]" />
            <span>{successMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccessMessage('')}
            className="text-xs font-semibold text-[#10A982] hover:underline cursor-pointer"
          >
            Dismiss
          </button>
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
          <button
            type="button"
            onClick={loadAllRequests}
            className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <RequestSkeleton key={idx} />
          ))}
        </div>
      ) : currentList.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-stone-200/80 bg-white/90 p-12 text-center shadow-sm backdrop-blur-md">
          {activeTab === 'incoming' ? (
            <Inbox className="h-10 w-10 text-[#555184]" />
          ) : (
            <Send className="h-10 w-10 text-[#555184]" />
          )}
          <div className="space-y-1">
            <h3 className="font-editorial text-lg font-bold text-[#29236F]">
              {activeTab === 'incoming'
                ? 'No incoming requests yet'
                : 'You have not requested any items yet'}
            </h3>
            <p className="text-sm text-[#555184]">
              {activeTab === 'incoming'
                ? 'When fellow students request your gear or books, they will appear here.'
                : 'Browse the marketplace and send a request for items you need.'}
            </p>
          </div>
          <Link
            to={activeTab === 'incoming' ? '/my-listings' : '/marketplace'}
            className="mt-1 inline-flex items-center gap-1.5 rounded-lg bg-[#D58218] px-4 py-2 text-sm font-semibold text-white hover:bg-[#B86E10]"
          >
            {activeTab === 'incoming' ? 'View My Listings' : 'Browse Marketplace'}
          </Link>
        </div>
      ) : (
        <section className="space-y-3">
          {currentList.map((request) => (
            <RequestCard
              key={request._id}
              request={request}
              variant={activeTab}
              busyActionId={busyActionId}
              onApprove={handleApprove}
              onReject={(reqObj) => setConfirmAction({ type: 'reject', request: reqObj })}
              onMarkReturned={(reqObj) =>
                setConfirmAction({ type: 'return', request: reqObj })
              }
              onReport={handleReportSubmit}
            />
          ))}
        </section>
      )}

      {confirmAction && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-action-title"
        >
          <div
            className="fixed inset-0 bg-stone-950/40 backdrop-blur-sm"
            onClick={() => {
              if (!busyActionId) setConfirmAction(null);
            }}
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl border border-white/60 bg-white/90 p-6 shadow-2xl backdrop-blur-xl space-y-4">
            <h3
              id="confirm-action-title"
              className="font-editorial text-lg font-bold text-[#29236F]"
            >
              {confirmAction.type === 'reject'
                ? 'Reject Request?'
                : 'Confirm Item Return?'}
            </h3>
            <p className="text-sm text-[#555184]">
              {confirmAction.type === 'reject'
                ? `Rejecting this request for "${confirmAction.request.itemId?.title || 'this item'}" will mark the request Rejected and restore the item to the public marketplace.`
                : `Confirming physical return of "${confirmAction.request.itemId?.title || 'this item'}" will mark this exchange as Returned and make the item Available again.`}
            </p>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={Boolean(busyActionId)}
                onClick={() => setConfirmAction(null)}
                className="rounded-lg border border-[#E8E0D5] bg-white px-4 py-2 text-sm font-semibold text-[#555184] hover:bg-[#F8F6F1] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={Boolean(busyActionId)}
                onClick={handleConfirmedAction}
                className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold text-white cursor-pointer disabled:opacity-60 ${
                  confirmAction.type === 'reject'
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : 'bg-[#D58218] hover:bg-[#B86E10]'
                }`}
              >
                {busyActionId && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>
                  {confirmAction.type === 'reject'
                    ? 'Confirm Reject'
                    : 'Confirm Returned'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
