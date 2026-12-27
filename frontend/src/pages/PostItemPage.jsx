import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import imageCompression from 'browser-image-compression';
import { Upload, Tag, X } from 'lucide-react';
import api, { resolveMediaUrl } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { CATEGORIES, SEMESTERS, BRANCHES, HOSTEL_ZONES } from '../data/mockData';

export default function PostItemPage({ showToast }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const editId = searchParams.get('edit');
  const { user } = useAuth();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Textbooks');
  const [semester, setSemester] = useState('Sem 1');
  const [branch, setBranch] = useState('All branches');
  const [courseCode, setCourseCode] = useState('');
  const [hostelZone, setHostelZone] = useState('Hostel C');
  const [conditionTag, setConditionTag] = useState('Good');
  const [mode, setMode] = useState('Sell');
  const [price, setPrice] = useState('200');
  const [isNegotiable, setIsNegotiable] = useState(true);
  const [imageUrls, setImageUrls] = useState([]);
  const [uploadStatus, setUploadStatus] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!editId) return;
    api.get(`/listings/${editId}`).then((res) => {
      const l = res.data;
      setTitle(l.title || '');
      setDescription(l.description || '');
      setCategory(l.category || 'Textbooks');
      setSemester(l.semester || 'Sem 1');
      setBranch(l.branch || 'All branches');
      setCourseCode(l.courseCode || '');
      setHostelZone(l.hostelZone || 'Hostel C');
      setConditionTag(l.conditionTag || 'Good');
      setMode(l.mode || 'Sell');
      setPrice(String(l.price ?? 0));
      setIsNegotiable(Boolean(l.isNegotiable));
      setImageUrls(l.imageUrls?.length ? l.imageUrls : l.imageUrl ? [l.imageUrl] : []);
    });
  }, [editId]);

  if (!user) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-[#D4E6E9] bg-white p-8 text-center shadow-xs">
        <Tag className="mx-auto h-9 w-9 text-[#135D66]" />
        <h1 className="mt-3 font-display text-xl font-bold text-[#0D3B49]">Sign in to post an item</h1>
        <p className="mt-1 text-sm text-slate-500">Only verified students can list items on CampusSwap.</p>
        <Link
          to="/login"
          className="mt-4 inline-block rounded-xl bg-[#135D66] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0D3B49]"
        >
          Go to Login
        </Link>
      </div>
    );
  }

  const isGiveaway = mode === 'Giveaway';

  // Compress photos with browser-image-compression before uploading to /api/uploads (Slide 4)
  const handlePhotoChange = async (e) => {
    const files = Array.from(e.target.files || []).slice(0, 4 - imageUrls.length);
    if (files.length === 0) return;
    setUploadStatus('Compressing & uploading...');
    try {
      const uploaded = [];
      for (const file of files) {
        const compressed = await imageCompression(file, {
          maxSizeMB: 0.4,
          maxWidthOrHeight: 1024,
          useWebWorker: true,
        });
        const formData = new FormData();
        formData.append('file', compressed, file.name);
        const res = await api.post('/uploads', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        uploaded.push(res.data.url);
      }
      setImageUrls((prev) => [...prev, ...uploaded].slice(0, 4));
      setUploadStatus(`${uploaded.length} photo(s) uploaded`);
    } catch {
      setUploadStatus('Upload failed — try again');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSubmitting(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        price: isGiveaway ? 0 : Number(price) || 0,
        isFree: isGiveaway || Number(price) === 0,
        isNegotiable: isGiveaway ? false : isNegotiable,
        mode,
        category,
        semester,
        branch,
        courseCode,
        hostelZone,
        conditionTag,
        imageUrls,
      };
      if (editId) {
        const res = await api.put(`/listings/${editId}`, payload);
        showToast('Listing updated!');
        navigate(`/items/${res.data.id}`);
      } else {
        const res = await api.post('/listings', payload);
        showToast('Listing published!');
        navigate(`/items/${res.data.id}`);
      }
    } catch (err) {
      showToast(err.response?.data?.error || 'Could not save listing.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl rounded-2xl border border-[#D4E6E9] bg-white p-6 shadow-sm">
      <div className="mb-4 flex items-center gap-2">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EBF4F5] text-[#135D66]">
          <Tag className="h-5 w-5" />
        </div>
        <div>
          <h1 className="font-display text-xl font-bold text-[#0D3B49]">
            {editId ? 'Edit Listing' : 'Post an Item'}
          </h1>
          <p className="text-xs text-slate-500">
            Up to 4 photos (auto-compressed) • Auto-expires in 30 days
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#135D66]">Item Title *</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Casio fx-991EX or Engineering Maths 1"
            className="w-full rounded-xl border border-[#CFE0E3] bg-[#F8FBFC] px-3 py-2 text-sm focus:border-[#135D66] focus:outline-none"
            required
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#135D66]">Listing Mode</label>
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value)}
              className="w-full rounded-xl border border-[#CFE0E3] bg-[#F8FBFC] px-3 py-2 text-sm"
            >
              <option value="Sell">Sell</option>
              <option value="Lend / Sell">Lend</option>
              <option value="Giveaway">Giveaway (Free)</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#135D66]">Price (₹)</label>
            <input
              type="number"
              min="0"
              disabled={isGiveaway}
              value={isGiveaway ? '0' : price}
              onChange={(e) => setPrice(e.target.value)}
              className="w-full rounded-xl border border-[#CFE0E3] bg-[#F8FBFC] px-3 py-2 text-sm disabled:opacity-50"
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#135D66]">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-xl border border-[#CFE0E3] bg-[#F8FBFC] px-2.5 py-2 text-sm"
            >
              {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#135D66]">Semester</label>
            <select
              value={semester}
              onChange={(e) => setSemester(e.target.value)}
              className="w-full rounded-xl border border-[#CFE0E3] bg-[#F8FBFC] px-2.5 py-2 text-sm"
            >
              {SEMESTERS.filter((s) => s !== 'All').map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#135D66]">Condition</label>
            <select
              value={conditionTag}
              onChange={(e) => setConditionTag(e.target.value)}
              className="w-full rounded-xl border border-[#CFE0E3] bg-[#F8FBFC] px-2.5 py-2 text-sm"
            >
              <option value="New">New</option>
              <option value="Like New">Like New</option>
              <option value="Good">Good</option>
              <option value="Fair">Fair</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#135D66]">Branch</label>
            <select
              value={branch}
              onChange={(e) => setBranch(e.target.value)}
              className="w-full rounded-xl border border-[#CFE0E3] bg-[#F8FBFC] px-2.5 py-2 text-sm"
            >
              {BRANCHES.map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#135D66]">Hostel Zone</label>
            <select
              value={hostelZone}
              onChange={(e) => setHostelZone(e.target.value)}
              className="w-full rounded-xl border border-[#CFE0E3] bg-[#F8FBFC] px-2.5 py-2 text-sm"
            >
              {HOSTEL_ZONES.filter((z) => z !== 'All zones').map((z) => (
                <option key={z} value={z}>{z}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#135D66]">Course Code</label>
            <input
              type="text"
              value={courseCode}
              onChange={(e) => setCourseCode(e.target.value)}
              placeholder="CS-301"
              className="w-full rounded-xl border border-[#CFE0E3] bg-[#F8FBFC] px-2.5 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-[#135D66]">Description</label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Mention notes inside, edition, or pickup details..."
            className="w-full rounded-xl border border-[#CFE0E3] bg-[#F8FBFC] px-3 py-2 text-sm focus:border-[#135D66] focus:outline-none"
          />
        </div>

        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-[#8DB5BC] bg-[#F8FBFC] px-3 py-2 text-xs font-medium text-[#135D66] hover:bg-[#EBF4F5]">
              <Upload className="h-4 w-4" />
              <span>{uploadStatus || `Upload Photos (${imageUrls.length}/4)`}</span>
              <input
                type="file"
                accept="image/*"
                multiple
                disabled={imageUrls.length >= 4}
                className="hidden"
                onChange={handlePhotoChange}
              />
            </label>

            {!isGiveaway && (
              <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
                <input
                  type="checkbox"
                  checked={isNegotiable}
                  onChange={(e) => setIsNegotiable(e.target.checked)}
                  className="h-4 w-4 accent-[#135D66]"
                />
                Price Negotiable
              </label>
            )}
          </div>

          {imageUrls.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {imageUrls.map((url, idx) => (
                <div key={url + idx} className="relative h-16 w-16 overflow-hidden rounded-xl border border-[#D4E6E9]">
                  <img src={resolveMediaUrl(url)} alt="" className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setImageUrls((prev) => prev.filter((_, i) => i !== idx))}
                    className="absolute right-0.5 top-0.5 rounded-full bg-black/60 p-0.5 text-white hover:bg-black"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-xl bg-[#135D66] py-2.5 text-sm font-semibold text-white transition hover:bg-[#0D3B49] disabled:opacity-50"
        >
          {submitting ? 'Saving...' : editId ? 'Save Changes' : 'Publish Listing'}
        </button>
      </form>
    </div>
  );
}
