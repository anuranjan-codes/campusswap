import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert, UserCheck, Ban, Check, RefreshCw, FileText, Users } from 'lucide-react';
import api, { resolveMediaUrl } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function AdminPage({ showToast }) {
  const { user } = useAuth();
  const [pendingUsers, setPendingUsers] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [reports, setReports] = useState([]);
  const [forbidden, setForbidden] = useState(false);

  const loadAdminData = () => {
    if (!user || user.role !== 'ADMIN') {
      setForbidden(true);
      return;
    }
    Promise.all([
      api.get('/admin/pending-users'),
      api.get('/admin/reports'),
      api.get('/admin/users'),
    ])
      .then(([uRes, rRes, allRes]) => {
        setPendingUsers(uRes.data);
        setReports(rRes.data);
        setAllUsers(allRes.data);
        setForbidden(false);
      })
      .catch(() => setForbidden(true));
  };

  useEffect(() => {
    loadAdminData();
  }, [user?.role]);

  if (forbidden || user?.role !== 'ADMIN') {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-[#D4E6E9] bg-white p-8 text-center shadow-xs">
        <ShieldAlert className="mx-auto h-10 w-10 text-[#E08E26]" />
        <h1 className="mt-3 font-display text-xl font-bold text-[#0D3B49]">Admin Access Required</h1>
        <p className="mt-1 text-sm text-slate-500">
          Please sign in with an administrator account to access CampusSwap moderation tools.
        </p>
        <Link
          to="/login"
          className="mt-4 inline-block rounded-xl bg-[#135D66] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0D3B49]"
        >
          Go to Login
        </Link>
      </div>
    );
  }

  const handleApprove = async (id) => {
    const res = await api.post(`/admin/users/${id}/approve`);
    setPendingUsers((prev) => prev.filter((u) => u.id !== id));
    setAllUsers((prev) => prev.map((u) => (u.id === id ? res.data : u)));
    showToast('Fresher account verified!');
  };

  const handleSuspendUser = async (id) => {
    const res = await api.post(`/admin/users/${id}/suspend`);
    setPendingUsers((prev) => prev.filter((u) => u.id !== id));
    setAllUsers((prev) => prev.map((u) => (u.id === id ? res.data : u)));
    showToast('User account suspended.');
  };

  const handleDismiss = async (reportId) => {
    await api.post(`/admin/reports/${reportId}/dismiss`);
    setReports((prev) => prev.filter((r) => r.id !== reportId));
    showToast('Report dismissed.');
  };

  const handleRemoveListing = async (reportId) => {
    await api.post(`/admin/reports/${reportId}/remove-listing`);
    setReports((prev) => prev.filter((r) => r.id !== reportId));
    showToast('Flagged listing removed from database.');
  };

  const handleRunCleanup = async () => {
    const res = await api.post('/admin/cleanup/run');
    showToast(`Cleanup job ran: ${res.data.released} released, ${res.data.expired} expired.`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D4E6E9] bg-white p-4 shadow-xs">
        <div>
          <h1 className="font-display text-xl font-bold text-[#0D3B49]">Campus Admin Console</h1>
          <p className="text-xs text-slate-500">
            Verify fresher admission documents, moderate reported listings, and manage student accounts.
          </p>
        </div>
        <button
          onClick={handleRunCleanup}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#EBF4F5] px-3.5 py-2 text-xs font-semibold text-[#135D66] hover:bg-[#D4E6E9]"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Run 48-hr / 30-day Cleanup Job
        </button>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Fresher Approvals */}
        <div className="rounded-2xl border border-[#D4E6E9] bg-white p-5 shadow-xs">
          <div className="mb-4 flex items-center gap-2">
            <UserCheck className="h-5 w-5 text-[#135D66]" />
            <h2 className="font-display text-lg font-bold text-[#0D3B49]">
              Fresher Approvals ({pendingUsers.length})
            </h2>
          </div>

          {pendingUsers.length === 0 ? (
            <p className="rounded-xl bg-[#F4F8F9] p-4 text-center text-xs text-slate-500">
              All fresher accounts are reviewed.
            </p>
          ) : (
            <div className="space-y-3">
              {pendingUsers.map((u) => (
                <div
                  key={u.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E3EFF1] bg-[#F8FBFC] p-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#0D3B49]">{u.name}</p>
                    <p className="text-xs text-slate-500">
                      {u.email} • {u.department}
                    </p>
                    {u.admissionNote && u.admissionNote.startsWith('/uploads/') ? (
                      <a
                        href={resolveMediaUrl(u.admissionNote)}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[#135D66] underline"
                      >
                        <FileText className="h-3.5 w-3.5" /> View Uploaded Document
                      </a>
                    ) : (
                      <p className="mt-0.5 text-[11px] text-slate-400">{u.admissionNote}</p>
                    )}
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      onClick={() => handleApprove(u.id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      <Check className="h-3.5 w-3.5" /> Approve
                    </button>
                    <button
                      onClick={() => handleSuspendUser(u.id)}
                      className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Reported Listings */}
        <div className="rounded-2xl border border-[#D4E6E9] bg-white p-5 shadow-xs">
          <div className="mb-4 flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-[#E08E26]" />
            <h2 className="font-display text-lg font-bold text-[#0D3B49]">
              Reported Listings ({reports.length})
            </h2>
          </div>

          {reports.length === 0 ? (
            <p className="rounded-xl bg-[#F4F8F9] p-4 text-center text-xs text-slate-500">
              No open reports. Campus feed is clean!
            </p>
          ) : (
            <div className="space-y-3">
              {reports.map((rep) => (
                <div key={rep.id} className="rounded-xl border border-amber-200 bg-amber-50/50 p-3">
                  <Link
                    to={`/items/${rep.listingId}`}
                    className="text-sm font-semibold text-[#0D3B49] hover:text-[#135D66] hover:underline"
                  >
                    {rep.listingTitle}
                  </Link>
                  <p className="mt-0.5 text-xs text-slate-600">
                    Reason: <span className="font-medium">{rep.reason}</span> (by {rep.reporterName})
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    <button
                      onClick={() => handleRemoveListing(rep.id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-1 text-xs font-semibold text-white hover:bg-rose-700"
                    >
                      <Ban className="h-3.5 w-3.5" /> Remove Listing
                    </button>
                    <button
                      onClick={() => handleSuspendUser(rep.sellerId)}
                      className="rounded-lg border border-rose-200 bg-white px-3 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                    >
                      Suspend Seller
                    </button>
                    <button
                      onClick={() => handleDismiss(rep.id)}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Campus User Directory */}
      <div className="rounded-2xl border border-[#D4E6E9] bg-white p-5 shadow-xs">
        <div className="mb-4 flex items-center gap-2">
          <Users className="h-5 w-5 text-[#135D66]" />
          <h2 className="font-display text-lg font-bold text-[#0D3B49]">
            Registered Users ({allUsers.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E3EFF1] text-slate-500">
                <th className="py-2 pr-3">Name</th>
                <th className="py-2 pr-3">Email</th>
                <th className="py-2 pr-3">Dept</th>
                <th className="py-2 pr-3">Role</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {allUsers.map((u) => (
                <tr key={u.id} className="border-b border-slate-100">
                  <td className="py-2.5 pr-3 font-semibold text-[#0D3B49]">{u.name}</td>
                  <td className="py-2.5 pr-3 text-slate-600">{u.email}</td>
                  <td className="py-2.5 pr-3 text-slate-600">{u.department}</td>
                  <td className="py-2.5 pr-3 font-medium">{u.role}</td>
                  <td className="py-2.5 pr-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        u.verifiedStatus === 'VERIFIED'
                          ? 'bg-emerald-50 text-emerald-700'
                          : u.verifiedStatus === 'PENDING'
                          ? 'bg-amber-50 text-[#C2781A]'
                          : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      {u.verifiedStatus}
                    </span>
                  </td>
                  <td className="py-2.5 text-right">
                    {u.role !== 'ADMIN' && u.verifiedStatus !== 'SUSPENDED' && (
                      <button
                        onClick={() => handleSuspendUser(u.id)}
                        className="text-xs font-semibold text-rose-600 hover:underline"
                      >
                        Suspend
                      </button>
                    )}
                    {u.verifiedStatus !== 'VERIFIED' && (
                      <button
                        onClick={() => handleApprove(u.id)}
                        className="ml-3 text-xs font-semibold text-emerald-700 hover:underline"
                      >
                        Verify
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
