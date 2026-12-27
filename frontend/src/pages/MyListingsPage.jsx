import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Package, Clock, Pencil, Trash2, CheckCircle2, RotateCcw } from 'lucide-react';
import api, { resolveMediaUrl } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { formatTimeRemaining } from '../utils/search';

export default function MyListingsPage({ showToast }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [posted, setPosted] = useState([]);
  const [reserved, setReserved] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadMine = () => {
    if (!user) return;
    setLoading(true);
    api
      .get('/listings/mine')
      .then((res) => {
        setPosted(res.data.posted || []);
        setReserved(res.data.reserved || []);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadMine();
  }, [user?.id]);

  if (!user) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-[#D4E6E9] bg-white p-8 text-center shadow-xs">
        <Package className="mx-auto h-9 w-9 text-[#135D66]" />
        <h1 className="mt-3 font-display text-xl font-bold text-[#0D3B49]">Sign in to manage your items</h1>
        <Link
          to="/login"
          className="mt-4 inline-block rounded-xl bg-[#135D66] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0D3B49]"
        >
          Go to Login
        </Link>
      </div>
    );
  }

  const handleMarkSold = async (id) => {
    const res = await api.post(`/listings/${id}/sold`);
    setPosted((prev) => prev.map((l) => (l.id === id ? res.data : l)));
    showToast('Listing marked as SOLD.');
  };

  const handleDelete = async (id) => {
    await api.delete(`/listings/${id}`);
    setPosted((prev) => prev.filter((l) => l.id !== id));
    showToast('Listing deleted.');
  };

  const handleCancelReservation = async (id) => {
    await api.post(`/listings/${id}/release`);
    setReserved((prev) => prev.filter((l) => l.id !== id));
    setPosted((prev) => prev.map((l) => (l.id === id ? { ...l, status: 'AVAILABLE', reservedAt: null } : l)));
    showToast('Reservation cancelled — item is AVAILABLE again.');
  };

  return (
    <div className="space-y-8">
      {/* Items Reserved by Me */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Clock className="h-5 w-5 text-[#E08E26]" />
          <h1 className="font-display text-xl font-bold text-[#0D3B49]">
            Items You Reserved ({reserved.length})
          </h1>
        </div>

        {loading ? (
          <div className="h-24 animate-pulse rounded-2xl bg-white border border-[#D4E6E9]" />
        ) : reserved.length === 0 ? (
          <p className="rounded-2xl border border-[#D4E6E9] bg-white p-5 text-sm text-slate-500">
            You have no active 48-hour reservations.
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {reserved.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-4 rounded-2xl border border-amber-200 bg-white p-4 shadow-xs"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={resolveMediaUrl(item.imageUrl)}
                    alt={item.title}
                    className="h-16 w-16 shrink-0 rounded-xl object-cover bg-[#EBF4F5]"
                  />
                  <div className="min-w-0">
                    <Link to={`/items/${item.id}`} className="block truncate font-semibold text-[#0D3B49] hover:text-[#135D66]">
                      {item.title}
                    </Link>
                    <p className="text-xs font-medium text-[#C2781A]">
                      {formatTimeRemaining(item.reservedAt)} • {item.sellerName}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => handleCancelReservation(item.id)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-[#C2781A] hover:bg-amber-100"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Cancel Hold
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* My Posted Listings */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Package className="h-5 w-5 text-[#135D66]" />
            <h2 className="font-display text-xl font-bold text-[#0D3B49]">
              My Posted Listings ({posted.length})
            </h2>
          </div>
          <Link
            to="/post"
            className="rounded-xl bg-[#135D66] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0D3B49]"
          >
            + Post New Item
          </Link>
        </div>

        {loading ? (
          <div className="h-28 animate-pulse rounded-2xl bg-white border border-[#D4E6E9]" />
        ) : posted.length === 0 ? (
          <p className="rounded-2xl border border-[#D4E6E9] bg-white p-5 text-sm text-slate-500">
            You haven&apos;t posted any items yet.
          </p>
        ) : (
          <div className="space-y-3">
            {posted.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#D4E6E9] bg-white p-4 shadow-xs"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={resolveMediaUrl(item.imageUrl)}
                    alt={item.title}
                    className="h-16 w-16 shrink-0 rounded-xl object-cover bg-[#EBF4F5]"
                  />
                  <div className="min-w-0">
                    <Link to={`/items/${item.id}`} className="block truncate font-semibold text-[#0D3B49] hover:text-[#135D66]">
                      {item.title}
                    </Link>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {item.isFree ? 'Free' : `₹${item.price}`} •{' '}
                      <span className="font-semibold text-[#135D66]">{item.status}</span> • {item.semester}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => navigate(`/post?edit=${item.id}`)}
                    className="inline-flex items-center gap-1 rounded-xl border border-[#CFE0E3] bg-[#F8FBFC] px-3 py-1.5 text-xs font-semibold text-[#0D3B49] hover:bg-[#EBF4F5]"
                  >
                    <Pencil className="h-3.5 w-3.5" /> Edit
                  </button>
                  {item.status !== 'SOLD' && (
                    <button
                      onClick={() => handleMarkSold(item.id)}
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Mark Sold
                    </button>
                  )}
                  <button
                    onClick={() => handleDelete(item.id)}
                    className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
