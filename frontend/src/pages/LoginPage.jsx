import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, Mail, KeyRound, Upload, Lock, User, LogOut } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function LoginPage({ showToast }) {
  const navigate = useNavigate();
  const { user, loginWithPassword, loginWithOtp, registerWithOtp, logout } = useAuth();

  const [tab, setTab] = useState('login'); // 'login' | 'register' | 'fresher'
  const [loginMethod, setLoginMethod] = useState('password'); // 'password' | 'otp'

  // Login / Register shared fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [department, setDepartment] = useState('CSE');
  const [gradYear, setGradYear] = useState('2027');
  const [otpSent, setOtpSent] = useState(false);
  const [otpMessage, setOtpMessage] = useState('');
  const [otpInput, setOtpInput] = useState('');

  // Fresher upload
  const [fresherFile, setFresherFile] = useState(null);
  const [fresherDone, setFresherDone] = useState(false);

  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const resetMessages = () => {
    setError('');
    setOtpMessage('');
  };

  const handleSendOtp = async (e) => {
    e?.preventDefault();
    resetMessages();
    setBusy(true);
    try {
      const res = await api.post('/auth/send-otp', { email });
      setOtpSent(true);
      setOtpMessage(res.data.message);
    } catch (err) {
      setError(err.response?.data?.error || 'Use a valid college email (@oist.ac.in or @college.ac.in).');
    } finally {
      setBusy(false);
    }
  };

  const handlePasswordLogin = async (e) => {
    e.preventDefault();
    resetMessages();
    setBusy(true);
    try {
      const loggedIn = await loginWithPassword(email, password);
      showToast?.(`Welcome back, ${loggedIn.name}!`);
      navigate(loggedIn.role === 'ADMIN' ? '/admin' : '/');
    } catch (err) {
      setError(err.response?.data?.error || 'Invalid email or password.');
    } finally {
      setBusy(false);
    }
  };

  const handleOtpLogin = async (e) => {
    e.preventDefault();
    resetMessages();
    setBusy(true);
    try {
      const loggedIn = await loginWithOtp(email, otpInput);
      showToast?.(`Welcome back, ${loggedIn.name}!`);
      navigate(loggedIn.role === 'ADMIN' ? '/admin' : '/');
    } catch (err) {
      setError(err.response?.data?.error || 'Invalid or expired OTP.');
    } finally {
      setBusy(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    resetMessages();
    if (!otpSent) {
      await handleSendOtp();
      return;
    }
    setBusy(true);
    try {
      const created = await registerWithOtp({
        name,
        email,
        password,
        department,
        gradYear: Number(gradYear) || 2027,
        otp: otpInput,
      });
      showToast?.(`Account created! Welcome, ${created.name}.`);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleFresherSubmit = async (e) => {
    e.preventDefault();
    resetMessages();
    if (!fresherFile) {
      setError('Please upload your admission letter or college ID photo/PDF.');
      return;
    }
    setBusy(true);
    try {
      const formData = new FormData();
      formData.append('name', name);
      formData.append('email', email);
      formData.append('password', password);
      formData.append('department', department);
      formData.append('gradYear', gradYear);
      formData.append('document', fresherFile);

      await api.post('/auth/fresher-request', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setFresherDone(true);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not submit admission request.');
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = () => {
    logout();
    setOtpSent(false);
    setOtpInput('');
    resetMessages();
    showToast?.('Logged out.');
  };

  return (
    <div className="mx-auto max-w-md space-y-5">
      {user && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#D4E6E9] bg-white p-4 shadow-xs">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#135D66]">
              Signed In
            </p>
            <p className="truncate text-sm font-bold text-[#0D3B49]">{user.name}</p>
            <p className="truncate text-xs text-slate-500">
              {user.email} • {user.role}
            </p>
          </div>
          <button
            onClick={handleLogout}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
          >
            <LogOut className="h-3.5 w-3.5" /> Logout
          </button>
        </div>
      )}

      <div className="rounded-2xl border border-[#D4E6E9] bg-white p-6 shadow-sm">
        <div className="mb-5 text-center">
          <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-xl bg-[#EBF4F5] text-[#135D66]">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h1 className="font-display text-2xl font-bold text-[#0D3B49]">CampusSwap</h1>
          <p className="text-sm text-slate-500">Verified students & campus staff only</p>
        </div>

        {/* Auth Tabs */}
        <div className="mb-5 grid grid-cols-3 gap-1 rounded-xl bg-[#F4F8F9] p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => { setTab('login'); resetMessages(); setOtpSent(false); }}
            className={`rounded-lg py-2 transition ${tab === 'login' ? 'bg-white text-[#0D3B49] shadow-xs' : 'text-slate-500'}`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => { setTab('register'); resetMessages(); setOtpSent(false); }}
            className={`rounded-lg py-2 transition ${tab === 'register' ? 'bg-white text-[#0D3B49] shadow-xs' : 'text-slate-500'}`}
          >
            Sign Up
          </button>
          <button
            type="button"
            onClick={() => { setTab('fresher'); resetMessages(); setFresherDone(false); }}
            className={`rounded-lg py-2 transition ${tab === 'fresher' ? 'bg-white text-[#0D3B49] shadow-xs' : 'text-slate-500'}`}
          >
            Fresher ID
          </button>
        </div>

        {/* SIGN IN TAB */}
        {tab === 'login' && (
          <div className="space-y-4">
            <div className="flex justify-center gap-4 text-xs font-medium">
              <button
                type="button"
                onClick={() => { setLoginMethod('password'); resetMessages(); }}
                className={loginMethod === 'password' ? 'text-[#135D66] underline underline-offset-4' : 'text-slate-400'}
              >
                Email & Password
              </button>
              <button
                type="button"
                onClick={() => { setLoginMethod('otp'); resetMessages(); setOtpSent(false); }}
                className={loginMethod === 'otp' ? 'text-[#135D66] underline underline-offset-4' : 'text-slate-400'}
              >
                6-Digit Email OTP
              </button>
            </div>

            {loginMethod === 'password' ? (
              <form onSubmit={handlePasswordLogin} className="space-y-3.5">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#135D66]">College Email</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@oist.ac.in"
                      className="w-full rounded-xl border border-[#CFE0E3] bg-[#F8FBFC] py-2 pl-9 pr-3 text-sm focus:border-[#135D66] focus:outline-none"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#135D66]">Password</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full rounded-xl border border-[#CFE0E3] bg-[#F8FBFC] py-2 pl-9 pr-3 text-sm focus:border-[#135D66] focus:outline-none"
                      required
                    />
                  </div>
                </div>

                {error && <p className="text-xs font-medium text-rose-600">{error}</p>}

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full rounded-xl bg-[#135D66] py-2.5 text-sm font-semibold text-white hover:bg-[#0D3B49] disabled:opacity-50"
                >
                  {busy ? 'Signing in...' : 'Sign In'}
                </button>
              </form>
            ) : (
              <form onSubmit={otpSent ? handleOtpLogin : handleSendOtp} className="space-y-3.5">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#135D66]">College Email</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@oist.ac.in"
                      className="w-full rounded-xl border border-[#CFE0E3] bg-[#F8FBFC] py-2 pl-9 pr-3 text-sm focus:border-[#135D66] focus:outline-none"
                      required
                    />
                  </div>
                </div>

                {otpSent && (
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#135D66]">6-Digit OTP</label>
                    <div className="relative">
                      <KeyRound className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                      <input
                        type="text"
                        maxLength={6}
                        value={otpInput}
                        onChange={(e) => setOtpInput(e.target.value)}
                        placeholder="Enter 6-digit code"
                        className="w-full rounded-xl border border-[#CFE0E3] bg-[#F8FBFC] py-2 pl-9 pr-3 text-sm tracking-widest focus:border-[#135D66] focus:outline-none"
                        required
                      />
                    </div>
                  </div>
                )}

                {otpMessage && <p className="rounded-lg bg-[#EBF4F5] p-2.5 text-xs text-[#0D3B49]">{otpMessage}</p>}
                {error && <p className="text-xs font-medium text-rose-600">{error}</p>}

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full rounded-xl bg-[#135D66] py-2.5 text-sm font-semibold text-white hover:bg-[#0D3B49] disabled:opacity-50"
                >
                  {otpSent ? 'Verify & Sign In' : 'Send 6-Digit OTP'}
                </button>
              </form>
            )}
          </div>
        )}

        {/* SIGN UP TAB */}
        {tab === 'register' && (
          <form onSubmit={handleRegister} className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#135D66]">Full Name</label>
              <div className="relative">
                <User className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your full name"
                  className="w-full rounded-xl border border-[#CFE0E3] bg-[#F8FBFC] py-2 pl-9 pr-3 text-sm focus:border-[#135D66] focus:outline-none"
                  required
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#135D66]">College Email</label>
              <div className="relative">
                <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@oist.ac.in"
                  className="w-full rounded-xl border border-[#CFE0E3] bg-[#F8FBFC] py-2 pl-9 pr-3 text-sm focus:border-[#135D66] focus:outline-none"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#135D66]">Department</label>
                <select
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full rounded-xl border border-[#CFE0E3] bg-[#F8FBFC] px-2.5 py-2 text-sm"
                >
                  <option value="CSE">CSE</option>
                  <option value="IT">IT</option>
                  <option value="ECE">ECE</option>
                  <option value="ME">ME</option>
                  <option value="CE">CE</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#135D66]">Grad Year</label>
                <input
                  type="number"
                  min="2024"
                  max="2032"
                  value={gradYear}
                  onChange={(e) => setGradYear(e.target.value)}
                  className="w-full rounded-xl border border-[#CFE0E3] bg-[#F8FBFC] px-2.5 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#135D66]">Create Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full rounded-xl border border-[#CFE0E3] bg-[#F8FBFC] py-2 pl-9 pr-3 text-sm focus:border-[#135D66] focus:outline-none"
                  required
                />
              </div>
            </div>

            {otpSent && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#135D66]">6-Digit Verification OTP</label>
                <div className="relative">
                  <KeyRound className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    maxLength={6}
                    value={otpInput}
                    onChange={(e) => setOtpInput(e.target.value)}
                    placeholder="Enter 6-digit OTP"
                    className="w-full rounded-xl border border-[#CFE0E3] bg-[#F8FBFC] py-2 pl-9 pr-3 text-sm tracking-widest focus:border-[#135D66] focus:outline-none"
                    required
                  />
                </div>
              </div>
            )}

            {otpMessage && <p className="rounded-lg bg-[#EBF4F5] p-2.5 text-xs text-[#0D3B49]">{otpMessage}</p>}
            {error && <p className="text-xs font-medium text-rose-600">{error}</p>}

            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-xl bg-[#135D66] py-2.5 text-sm font-semibold text-white hover:bg-[#0D3B49] disabled:opacity-50"
            >
              {otpSent ? 'Verify OTP & Create Account' : 'Send Verification OTP'}
            </button>
          </form>
        )}

        {/* FRESHER ADMISSION UPLOAD TAB */}
        {tab === 'fresher' && (
          fresherDone ? (
            <div className="space-y-4 text-center">
              <div className="rounded-xl bg-[#EBF4F5] p-4 text-sm text-[#0D3B49]">
                <p className="font-semibold">Admission Letter Uploaded</p>
                <p className="mt-1 text-xs text-slate-600">
                  Once Campus Admin verifies your document, you can sign in with your email and password.
                </p>
              </div>
              <button
                onClick={() => { setTab('login'); setFresherDone(false); }}
                className="w-full rounded-xl bg-[#135D66] py-2.5 text-sm font-semibold text-white hover:bg-[#0D3B49]"
              >
                Go to Sign In
              </button>
            </div>
          ) : (
            <form onSubmit={handleFresherSubmit} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#135D66]">Full Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Ankush Dhakad"
                  className="w-full rounded-xl border border-[#CFE0E3] bg-[#F8FBFC] px-3 py-2 text-sm focus:border-[#135D66] focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#135D66]">Personal Email (used to sign in)</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-[#CFE0E3] bg-[#F8FBFC] px-3 py-2 text-sm focus:border-[#135D66] focus:outline-none"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#135D66]">Department</label>
                  <select
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full rounded-xl border border-[#CFE0E3] bg-[#F8FBFC] px-2.5 py-2 text-sm"
                  >
                    <option value="CSE">CSE</option>
                    <option value="IT">IT</option>
                    <option value="ECE">ECE</option>
                    <option value="ME">ME</option>
                    <option value="CE">CE</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#135D66]">Create Password</label>
                  <input
                    type="password"
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min 6 chars"
                    className="w-full rounded-xl border border-[#CFE0E3] bg-[#F8FBFC] px-2.5 py-2 text-sm"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#135D66]">
                  Admission Letter / Fee Receipt (PDF or Image)
                </label>
                <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-[#8DB5BC] bg-[#F8FBFC] px-3 py-2.5 text-xs text-slate-600 hover:bg-[#EBF4F5]">
                  <Upload className="h-4 w-4 text-[#135D66]" />
                  <span className="truncate">{fresherFile ? fresherFile.name : 'Choose admission letter file...'}</span>
                  <input
                    type="file"
                    accept=".pdf,image/*"
                    className="hidden"
                    onChange={(e) => setFresherFile(e.target.files?.[0] || null)}
                  />
                </label>
              </div>

              {error && <p className="text-xs font-medium text-rose-600">{error}</p>}

              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-xl bg-[#E08E26] py-2.5 text-sm font-semibold text-white hover:bg-[#C97B1A] disabled:opacity-50"
              >
                {busy ? 'Uploading...' : 'Submit for Admin Approval'}
              </button>
            </form>
          )
        )}
      </div>
    </div>
  );
}
