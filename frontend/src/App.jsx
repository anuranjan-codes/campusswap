import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, NavLink, Link, useNavigate } from 'react-router-dom';
import { Plus, MessageSquare, ShieldCheck, LogIn, LogOut, User } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import BrowsePage from './pages/BrowsePage';
import LoginPage from './pages/LoginPage';
import ItemDetailPage from './pages/ItemDetailPage';
import PostItemPage from './pages/PostItemPage';
import RequestsPage from './pages/RequestsPage';
import ChatPage from './pages/ChatPage';
import AdminPage from './pages/AdminPage';
import MyListingsPage from './pages/MyListingsPage';

function AppShell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [toast, setToast] = useState('');

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3200);
  };

  const handleLogout = () => {
    logout();
    showToast('Logged out.');
    navigate('/login');
  };

  const navClass = ({ isActive }) =>
    `rounded-lg px-3.5 py-1.5 text-sm font-medium transition ${
      isActive ? 'bg-white text-[#0D3B49] shadow-xs' : 'text-slate-600 hover:text-[#0D3B49]'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F8F9]">
      <header className="sticky top-0 z-40 border-b border-[#D4E6E9] bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-6">
            <Link to="/" className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0D3B49] text-[#F5A623]">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <span className="font-display text-xl font-bold text-[#0D3B49]">CampusSwap</span>
                <span className="hidden sm:block text-[10px] font-medium uppercase tracking-wider text-[#135D66]">
                  OIST Verified Marketplace
                </span>
              </div>
            </Link>

            <nav className="hidden md:flex items-center gap-1 rounded-xl bg-[#F4F8F9] p-1">
              <NavLink to="/" end className={navClass}>Browse</NavLink>
              <NavLink to="/requests" className={navClass}>Looking For</NavLink>
              {user && <NavLink to="/my-listings" className={navClass}>My Items</NavLink>}
              {user?.role === 'ADMIN' && <NavLink to="/admin" className={navClass}>Admin</NavLink>}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/chat"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#CFE0E3] bg-white px-3 py-2 text-sm font-medium text-[#0D3B49] hover:bg-[#EBF4F5]"
            >
              <MessageSquare className="h-4 w-4 text-[#135D66]" />
              <span className="hidden sm:inline">Chats</span>
            </Link>

            <Link
              to="/post"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#135D66] px-3.5 py-2 text-sm font-semibold text-white hover:bg-[#0D3B49]"
            >
              <Plus className="h-4 w-4" />
              <span>Post Item</span>
            </Link>

            {user ? (
              <div className="flex items-center gap-1.5">
                <Link
                  to="/my-listings"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#EBF4F5] px-3 py-2 text-xs font-semibold text-[#0D3B49] hover:bg-[#D4E6E9]"
                >
                  <User className="h-3.5 w-3.5 text-[#135D66]" />
                  <span className="hidden sm:inline max-w-[110px] truncate">{user.name}</span>
                </Link>
                <button
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                  title="Logout"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Logout</span>
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#EBF4F5] px-3 py-2 text-xs font-semibold text-[#0D3B49] hover:bg-[#D4E6E9]"
              >
                <LogIn className="h-3.5 w-3.5" /> Login
              </Link>
            )}
          </div>
        </div>

        <div className="flex border-t border-[#E3EFF1] bg-[#F8FBFC] px-4 py-1.5 md:hidden">
          <NavLink to="/" end className={({ isActive }) => `flex-1 text-center rounded-lg py-1.5 text-xs font-semibold ${isActive ? 'bg-white text-[#0D3B49]' : 'text-slate-500'}`}>Browse</NavLink>
          <NavLink to="/requests" className={({ isActive }) => `flex-1 text-center rounded-lg py-1.5 text-xs font-semibold ${isActive ? 'bg-white text-[#0D3B49]' : 'text-slate-500'}`}>Looking For</NavLink>
          {user && <NavLink to="/my-listings" className={({ isActive }) => `flex-1 text-center rounded-lg py-1.5 text-xs font-semibold ${isActive ? 'bg-white text-[#0D3B49]' : 'text-slate-500'}`}>My Items</NavLink>}
          {user?.role === 'ADMIN' && <NavLink to="/admin" className={({ isActive }) => `flex-1 text-center rounded-lg py-1.5 text-xs font-semibold ${isActive ? 'bg-white text-[#0D3B49]' : 'text-slate-500'}`}>Admin</NavLink>}
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
        <Routes>
          <Route path="/" element={<BrowsePage />} />
          <Route path="/login" element={<LoginPage showToast={showToast} />} />
          <Route path="/items/:id" element={<ItemDetailPage showToast={showToast} />} />
          <Route path="/post" element={<PostItemPage showToast={showToast} />} />
          <Route path="/my-listings" element={<MyListingsPage showToast={showToast} />} />
          <Route path="/requests" element={<RequestsPage showToast={showToast} />} />
          <Route path="/chat" element={<ChatPage showToast={showToast} />} />
          <Route path="/admin" element={<AdminPage showToast={showToast} />} />
        </Routes>
      </main>

      <footer className="border-t border-[#D4E6E9] bg-white py-4 text-xs text-slate-500">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4">
          <p>
            <strong className="text-[#0D3B49]">CampusSwap</strong> • Verified Campus Marketplace
          </p>
          <p>Oriental Institute of Science and Technology • Guided by Prof. Adil Hashmi</p>
        </div>
      </footer>

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl bg-[#0D3B49] px-4 py-2.5 text-sm font-medium text-white shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppShell />
      </AuthProvider>
    </BrowserRouter>
  );
}
