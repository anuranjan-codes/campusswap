import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  ShieldCheck,
  Clock,
  MessageSquare,
  CheckCircle2,
  Flag,
  RotateCcw,
  MapPin,
  Pencil,
  Trash2,
  IndianRupee,
} from 'lucide-react';
import api, { resolveMediaUrl } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { formatTimeRemaining, daysUntilExpiry } from '../utils/search';

export default function ItemDetailPage({ showToast }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [listing, setListing] = useState(null);
  const [activePhoto, setActivePhoto] = useState(0);
  const [loading, setLoading] = useState(true);
  const [reportMode, setReportMode] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [offerMode, setOfferMode] = useState(false);
  const [offerPrice, setOfferPrice] = useState('');

  useEffect(() => {
    api
      .get(`/listings/${id}`)
      .then((res) => {
        setListing(res.data);
        setOfferPrice(res.data.price ? String(res.data.price) : '');
      })
      .catch(() => setListing(null))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return <div className="h-80 animate-pulse rounded-2xl bg-white border border-[#D4E6E9]" />;
  }

  if (!listing) {
    return (
      <div className="rounded-2xl bg-white p-8 text-center border border-[#D4E6E9]">
        <p className="font-display text-lg font-bold">Listing not found</p>
        <Link to="/" className="mt-3 inline-block text-sm font-semibold text-[#135D66] underline">
          ← Back to Marketplace
        </Link>
      </div>
    );
  }

  const photos = listing.imageUrls?.length ? listing.imageUrls : [listing.imageUrl];
  const isSeller = user && listing.sellerId === user.id;
  const isReserver = user && listing.reservedBy === user.id;
  const isAvailable = listing.status === 'AVAILABLE';
  const isReserved = listing.status === 'RESERVED';
  const isSold = listing.status === 'SOLD';

  const requireLogin = () => {
    if (!user) {
      showToast('Please sign in first.');
      navigate('/login');
      return false;
    }
    return true;
  };

  const handleReserve = async () => {
    if (!requireLogin()) return;
    try {
      const res = await api.post(`/listings/${listing.id}/reserve`);
      setListing(res.data);
      showToast('Reserved for 48 hours! Arrange meetup in private chat.');
    } catch (err) {
      showToast(err.response?.data?.error || 'Could not reserve item.');
    }
  };

  const handleCancelReservation = async () => {
    if (!requireLogin()) return;
    try {
      const res = await api.post(`/listings/${listing.id}/release`);
      setListing(res.data);
      showToast('Reservation cancelled — item is AVAILABLE again.');
    } catch (err) {
      showToast(err.response?.data?.error || 'Unable to cancel reservation.');
    }
  };

  const handleSold = async () => {
    if (!requireLogin()) return;
    const res = await api.post(`/listings/${listing.id}/sold`);
    setListing(res.data);
    showToast('Item marked as SOLD.');
  };

  const handleDelete = async () => {
    if (!requireLogin()) return;
    await api.delete(`/listings/${listing.id}`);
    showToast('Listing deleted.');
    navigate('/my-listings');
  };

  const handleChat = async (initialMessage) => {
    if (!requireLogin()) return;
    const res = await api.post(`/chats/open/${listing.id}`, initialMessage ? { initialMessage } : {});
    navigate(`/chat?thread=${res.data.id}`);
  };

  const handleSendOffer = async (e) => {
    e.preventDefault();
    if (!offerPrice) return;
    await handleChat(`Offer: Can you do ₹${offerPrice} for "${listing.title}"?`);
  };

  const handleReport = async (e) => {
    e.preventDefault();
    if (!requireLogin() || !reportReason.trim()) return;
    await api.post(`/listings/${listing.id}/report`, { reason: reportReason.trim() });
    setReportReason('');
    setReportMode(false);
    showToast('Report submitted to Campus Admin.');
  };

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#135D66] hover:text-[#0D3B49]"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Browse
      </Link>

      <div className="overflow-hidden rounded-2xl border border-[#D4E6E9] bg-white shadow-sm grid md:grid-cols-2">
        <div className="flex flex-col bg-[#EBF4F5]">
          <div className="relative h-72 flex-1">
            <img src={resolveMediaUrl(photos[activePhoto])} alt={listing.title} className="h-full w-full object-cover" />
            <span
              className={`absolute left-3 top-3 rounded-full px-3 py-1 text-xs font-bold tracking-wide shadow-sm ${
                isAvailable
                  ? 'bg-emerald-600 text-white'
                  : isReserved
                  ? 'bg-[#E08E26] text-white'
                  : 'bg-slate-700 text-white'
              }`}
            >
              {listing.status}
            </span>
          </div>
          {photos.length > 1 && (
            <div className="flex gap-2 bg-white p-2.5 border-t border-[#D4E6E9]">
              {photos.map((url, idx) => (
                <button
                  key={url + idx}
                  onClick={() => setActivePhoto(idx)}
                  className={`h-14 w-14 overflow-hidden rounded-lg border-2 ${
                    activePhoto === idx ? 'border-[#135D66]' : 'border-transparent opacity-70'
                  }`}
                >
                  <img src={resolveMediaUrl(url)} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-col justify-between p-6">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#0D3B49] leading-snug">
              {listing.title}
            </h1>

            <div className="mt-2 flex items-center gap-2">
              <span className="text-2xl font-bold text-[#E08E26]">
                {listing.isFree || Number(listing.price) === 0 ? 'Free' : `₹${listing.price}`}
              </span>
              {listing.isNegotiable && !listing.isFree && (
                <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-[#C2781A]">
                  • Negotiable
                </span>
              )}
              <span className="rounded-full bg-[#EBF4F5] px-2.5 py-0.5 text-xs font-medium text-[#135D66]">
                {listing.mode}
              </span>
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {[listing.semester, listing.branch, listing.courseCode, listing.conditionTag]
                .filter(Boolean)
                .map((tag) => (
                  <span
                    key={tag}
                    className="rounded-lg bg-[#EBF4F5] px-2.5 py-1 text-xs font-medium text-[#0D3B49]"
                  >
                    {tag}
                  </span>
                ))}
            </div>

            <p className="mt-3 text-sm leading-relaxed text-slate-600">{listing.description}</p>

            <div className="mt-4 space-y-1.5 rounded-xl bg-[#F4F8F9] p-3 text-xs text-slate-600">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-semibold text-[#0D3B49]">
                  <ShieldCheck className="h-4 w-4 text-[#135D66]" />
                  {listing.sellerName}
                </span>
                <span className="text-[11px] text-slate-500">Phone hidden (Private chat)</span>
              </div>
              <div className="flex items-center justify-between text-slate-500">
                <span className="flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" /> {listing.hostelZone}
                </span>
                <span>Expires in {daysUntilExpiry(listing.createdAt)} days</span>
              </div>
            </div>

            {isReserved && (
              <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                <div className="flex items-center justify-between font-semibold">
                  <span className="flex items-center gap-1.5">
                    <Clock className="h-4 w-4 text-[#E08E26]" />
                    48-hr Safe Handoff Hold
                  </span>
                  <span>{formatTimeRemaining(listing.reservedAt)}</span>
                </div>
                <p className="mt-1 text-[11px] text-amber-800">
                  Item automatically returns to AVAILABLE if handoff is not completed within 48 hours.
                </p>
                {(isReserver || isSeller) && (
                  <button
                    onClick={handleCancelReservation}
                    className="mt-2 inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-[11px] font-semibold text-[#C2781A] shadow-xs hover:bg-amber-100"
                  >
                    <RotateCcw className="h-3 w-3" /> Cancel Reservation
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="mt-5 space-y-2.5">
            {!isSold && !isSeller && (
              <>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    disabled={!isAvailable}
                    onClick={handleReserve}
                    className="rounded-xl bg-[#135D66] py-2.5 text-sm font-semibold text-white transition hover:bg-[#0D3B49] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isAvailable ? 'Reserve (48 hrs)' : 'Reserved'}
                  </button>
                  <button
                    onClick={() => handleChat()}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-[#135D66] bg-white py-2.5 text-sm font-semibold text-[#135D66] transition hover:bg-[#EBF4F5]"
                  >
                    <MessageSquare className="h-4 w-4" /> Chat with Seller
                  </button>
                </div>

                {!listing.isFree && listing.isNegotiable && !offerMode && (
                  <button
                    onClick={() => setOfferMode(true)}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 py-2 text-xs font-semibold text-[#C2781A] hover:bg-amber-100"
                  >
                    <IndianRupee className="h-3.5 w-3.5" /> Make an Offer
                  </button>
                )}

                {offerMode && (
                  <form onSubmit={handleSendOffer} className="flex gap-2">
                    <input
                      type="number"
                      min="1"
                      value={offerPrice}
                      onChange={(e) => setOfferPrice(e.target.value)}
                      placeholder="Your offer ₹"
                      className="flex-1 rounded-xl border border-amber-300 px-3 py-1.5 text-xs focus:outline-none"
                      required
                    />
                    <button
                      type="submit"
                      className="rounded-xl bg-[#E08E26] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#C97B1A]"
                    >
                      Send Offer
                    </button>
                  </form>
                )}
              </>
            )}

            {isSeller && (
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => navigate(`/post?edit=${listing.id}`)}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#CFE0E3] bg-[#F8FBFC] py-2.5 text-xs font-semibold text-[#0D3B49] hover:bg-[#EBF4F5]"
                >
                  <Pencil className="h-3.5 w-3.5" /> Edit
                </button>
                {!isSold && (
                  <button
                    onClick={handleSold}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Mark Sold
                  </button>
                )}
                <button
                  onClick={handleDelete}
                  className="flex items-center justify-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </button>
              </div>
            )}

            {!isSeller && !reportMode && (
              <button
                onClick={() => setReportMode(true)}
                className="flex w-full items-center justify-center gap-1 py-1 text-xs font-medium text-slate-400 hover:text-rose-600"
              >
                <Flag className="h-3.5 w-3.5" /> Report suspicious or spam post
              </button>
            )}

            {reportMode && (
              <form onSubmit={handleReport} className="flex gap-2">
                <input
                  type="text"
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  placeholder="Reason (e.g. pirated PDF, spam)..."
                  className="flex-1 rounded-xl border border-rose-200 px-3 py-1.5 text-xs focus:outline-none"
                  required
                />
                <button
                  type="submit"
                  className="rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                >
                  Report
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
