import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Sparkles } from 'lucide-react';
import api, { resolveMediaUrl } from '../api/client';
import { CATEGORIES, SEMESTERS, BRANCHES, HOSTEL_ZONES } from '../data/mockData';

export default function BrowsePage() {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [backendError, setBackendError] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [semesterFilter, setSemesterFilter] = useState('All');
  const [branchFilter, setBranchFilter] = useState('All branches');
  const [zoneFilter, setZoneFilter] = useState('All zones');
  const [freeOnly, setFreeOnly] = useState(false);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      setLoading(true);
      api
        .get('/listings', {
          params: {
            q: searchQuery || undefined,
            category: categoryFilter !== 'All' ? categoryFilter : undefined,
            semester: semesterFilter !== 'All' ? semesterFilter : undefined,
            branch: branchFilter !== 'All branches' ? branchFilter : undefined,
            hostelZone: zoneFilter !== 'All zones' ? zoneFilter : undefined,
            freeOnly: freeOnly ? true : undefined,
          },
        })
        .then((res) => {
          if (active) {
            setListings(res.data);
            setBackendError('');
          }
        })
        .catch(() => {
          if (active) {
            setBackendError('Unable to reach Spring Boot API on port 8080. Start the backend server first.');
          }
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 150);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [searchQuery, categoryFilter, semesterFilter, branchFilter, zoneFilter, freeOnly]);

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-[#0D3B49] p-6 text-white shadow-md">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold tracking-wider text-[#F5A623] uppercase">
              <Sparkles className="h-3 w-3" /> Verified Students Only • Safe Campus Handoff
            </span>
            <h1 className="mt-2 font-display text-2xl font-bold sm:text-3xl">
              Books, Gear & Hostel Essentials
            </h1>
            <p className="mt-1 text-sm text-teal-100/90">
              Buy, lend, or give away items inside campus. Smart search understands student slang — try{' '}
              <button
                onClick={() => setSearchQuery('calci')}
                className="underline decoration-[#F5A623] underline-offset-2 hover:text-[#F5A623]"
              >
                &ldquo;calci&rdquo;
              </button>{' '}
              or{' '}
              <button
                onClick={() => setSearchQuery('ed')}
                className="underline decoration-[#F5A623] underline-offset-2 hover:text-[#F5A623]"
              >
                &ldquo;ed&rdquo;
              </button>
              .
            </p>
          </div>

          <div className="w-full md:w-80">
            <div className="relative">
              <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder='Search "calci", "M1", "coat"...'
                className="w-full rounded-xl bg-white py-2.5 pl-10 pr-3 text-sm text-[#0D3B49] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#F5A623]"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D4E6E9] bg-white p-3.5 shadow-xs">
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                categoryFilter === cat
                  ? 'bg-[#135D66] text-white'
                  : 'bg-[#F4F8F9] text-[#0D3B49] hover:bg-[#EBF4F5]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={semesterFilter}
            onChange={(e) => setSemesterFilter(e.target.value)}
            className="rounded-xl border border-[#CFE0E3] bg-[#F8FBFC] px-2.5 py-1.5 text-xs font-medium text-[#0D3B49]"
          >
            {SEMESTERS.map((s) => (
              <option key={s} value={s}>{s === 'All' ? 'All Semesters' : s}</option>
            ))}
          </select>

          <select
            value={branchFilter}
            onChange={(e) => setBranchFilter(e.target.value)}
            className="rounded-xl border border-[#CFE0E3] bg-[#F8FBFC] px-2.5 py-1.5 text-xs font-medium text-[#0D3B49]"
          >
            {BRANCHES.map((b) => (
              <option key={b} value={b}>{b}</option>
            ))}
          </select>

          <select
            value={zoneFilter}
            onChange={(e) => setZoneFilter(e.target.value)}
            className="rounded-xl border border-[#CFE0E3] bg-[#F8FBFC] px-2.5 py-1.5 text-xs font-medium text-[#0D3B49]"
          >
            {HOSTEL_ZONES.map((z) => (
              <option key={z} value={z}>{z}</option>
            ))}
          </select>

          <label className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#CFE0E3] bg-[#F8FBFC] px-2.5 py-1.5 text-xs font-medium text-[#0D3B49]">
            <input
              type="checkbox"
              checked={freeOnly}
              onChange={(e) => setFreeOnly(e.target.checked)}
              className="accent-[#135D66]"
            />
            Free only
          </label>
        </div>
      </section>

      {backendError && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          {backendError}
        </div>
      )}

      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-64 animate-pulse rounded-2xl bg-white border border-[#D4E6E9]" />
          ))}
        </div>
      ) : listings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#8DB5BC] bg-white p-10 text-center">
          <p className="font-display text-lg font-semibold text-[#0D3B49]">No matching items found</p>
          <p className="mt-1 text-sm text-slate-500">
            Try clearing filters or post what you need on the{' '}
            <Link to="/requests" className="font-semibold text-[#135D66] underline">
              Looking For
            </Link>{' '}
            board!
          </p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {listings.map((item) => (
            <Link
              key={item.id}
              to={`/items/${item.id}`}
              className="group overflow-hidden rounded-2xl border border-[#D4E6E9] bg-white shadow-xs transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="relative h-44 bg-[#EBF4F5] overflow-hidden">
                <img
                  src={resolveMediaUrl(item.imageUrl)}
                  alt={item.title}
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                />
                <span
                  className={`absolute left-3 top-3 rounded-full px-2.5 py-0.5 text-[11px] font-bold tracking-wide shadow-xs ${
                    item.status === 'AVAILABLE'
                      ? 'bg-emerald-600 text-white'
                      : item.status === 'RESERVED'
                      ? 'bg-[#E08E26] text-white'
                      : 'bg-slate-700 text-white'
                  }`}
                >
                  {item.status}
                </span>
                <span className="absolute right-3 top-3 rounded-full bg-white/95 px-2.5 py-0.5 text-xs font-bold text-[#E08E26] shadow-xs">
                  {item.isFree || Number(item.price) === 0 ? 'Free' : `₹${item.price}`}
                </span>
              </div>

              <div className="p-4">
                <h3 className="line-clamp-1 font-semibold text-[#0D3B49] group-hover:text-[#135D66]">
                  {item.title}
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  {item.semester} • {item.branch} • {item.hostelZone}
                </p>
                <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs">
                  <span className="font-medium text-[#135D66]">{item.conditionTag}</span>
                  <span className="text-slate-400">{item.sellerName}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
