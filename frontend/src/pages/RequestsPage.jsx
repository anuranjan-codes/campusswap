import React, { useEffect, useState } from 'react';
import { Megaphone, Plus, CheckCircle2, Trash2 } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { CATEGORIES, SEMESTERS } from '../data/mockData';

export default function RequestsPage({ showToast }) {
  const { user } = useAuth();
  const [requests, setRequests] = useState([]);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Textbooks');
  const [semester, setSemester] = useState('Sem 1');
  const [maxBudget, setMaxBudget] = useState('300');

  useEffect(() => {
    api.get('/requests').then((res) => setRequests(res.data)).catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    try {
      const res = await api.post('/requests', {
        title: title.trim(),
        category,
        semester,
        maxBudget: Number(maxBudget) || 0,
      });
      setRequests((prev) => [res.data, ...prev]);
      setTitle('');
      showToast('Request posted to Looking For board!');
    } catch {
      showToast('Please sign in to post a request.');
    }
  };

  const handleFulfill = async (id) => {
    try {
      const res = await api.post(`/requests/${id}/fulfill`);
      setRequests((prev) => prev.map((r) => (r.id === id ? res.data : r)));
      showToast('Marked as fulfilled!');
    } catch {
      showToast('Please sign in first.');
    }
  };

  const handleDelete = async (id) => {
    await api.delete(`/requests/${id}`);
    setRequests((prev) => prev.filter((r) => r.id !== id));
    showToast('Request deleted.');
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#D4E6E9] bg-white p-5 shadow-xs">
        <div className="mb-3 flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-[#E08E26]">
            <Megaphone className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-display text-xl font-bold text-[#0D3B49]">
              &ldquo;Looking For&rdquo; Request Board
            </h1>
            <p className="text-xs text-slate-500">
              Post what you need — seniors with spare items can respond before anyone lists it.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="grid gap-3 sm:grid-cols-12">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="What do you need? (e.g. Sem 2 Engineering Graphics Drafter)"
            className="sm:col-span-5 rounded-xl border border-[#CFE0E3] bg-[#F8FBFC] px-3 py-2 text-sm focus:border-[#135D66] focus:outline-none"
            required
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="sm:col-span-2 rounded-xl border border-[#CFE0E3] bg-[#F8FBFC] px-2.5 py-2 text-sm"
          >
            {CATEGORIES.filter((c) => c !== 'All').map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <select
            value={semester}
            onChange={(e) => setSemester(e.target.value)}
            className="sm:col-span-2 rounded-xl border border-[#CFE0E3] bg-[#F8FBFC] px-2.5 py-2 text-sm"
          >
            {SEMESTERS.filter((s) => s !== 'All').map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <input
            type="number"
            min="0"
            value={maxBudget}
            onChange={(e) => setMaxBudget(e.target.value)}
            placeholder="Max ₹"
            className="sm:col-span-1 rounded-xl border border-[#CFE0E3] bg-[#F8FBFC] px-2.5 py-2 text-sm"
          />
          <button
            type="submit"
            className="sm:col-span-2 inline-flex items-center justify-center gap-1 rounded-xl bg-[#135D66] px-3 py-2 text-sm font-semibold text-white hover:bg-[#0D3B49]"
          >
            <Plus className="h-4 w-4" /> Post Need
          </button>
        </form>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {requests.map((req) => (
          <div
            key={req.id}
            className="flex flex-col justify-between rounded-2xl border border-[#D4E6E9] bg-white p-4 shadow-xs"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-[#EBF4F5] px-2.5 py-0.5 text-xs font-semibold text-[#135D66]">
                  {req.category} • {req.semester}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    req.status === 'OPEN'
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {req.status}
                </span>
              </div>
              <h3 className="mt-2.5 font-semibold text-[#0D3B49]">{req.title}</h3>
              <p className="mt-1 text-xs text-slate-500">Requested by {req.requesterName}</p>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
              <span className="text-sm font-bold text-[#E08E26]">Max Budget: ₹{req.maxBudget}</span>
              <div className="flex items-center gap-2">
                {req.status === 'OPEN' && (
                  <button
                    onClick={() => handleFulfill(req.id)}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#EBF4F5] px-3 py-1.5 text-xs font-semibold text-[#135D66] hover:bg-[#D4E6E9]"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> I Have This
                  </button>
                )}
                {user && (user.id === req.requesterId || user.role === 'ADMIN') && (
                  <button
                    onClick={() => handleDelete(req.id)}
                    className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
                    title="Delete request"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
