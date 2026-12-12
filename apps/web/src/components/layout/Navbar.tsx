import React, { useState } from 'react';
import { useAuthStore } from '../../store/authStore';
import { Avatar } from '../ui/Avatar';
import { Bell, Search, Video, LogOut, ShieldAlert, Building2 } from 'lucide-react';
import { useNavigate, Link } from 'react-router-dom';
import { api } from '../../lib/axios';

export const Navbar: React.FC = () => {
  const { user, currentOrg, organizations, setCurrentOrg, logout } = useAuthStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<{
    meetings: any[];
    tasks: any[];
  } | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const navigate = useNavigate();

  const handleSearch = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const q = e.target.value;
    setSearchQuery(q);
    if (q.length >= 2) {
      setIsSearching(true);
      try {
        const res: any = await api.get(`/search?q=${encodeURIComponent(q)}`);
        setSearchResults(res.data);
      } catch {
        // ignore
      } finally {
        setIsSearching(false);
      }
    } else {
      setSearchResults(null);
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-slate-950/80 backdrop-blur-md border-b border-slate-800/80 px-6 py-3 flex items-center justify-between">
      {/* Brand & Organization Switcher */}
      <div className="flex items-center gap-6">
        <Link to="/dashboard" className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-brand-600 via-indigo-600 to-purple-500 flex items-center justify-center shadow-lg shadow-brand-500/20">
            <Video className="w-5 h-5 text-white" />
          </div>
          <span className="font-extrabold text-xl tracking-tight bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
            IntellMeet
          </span>
        </Link>

        {organizations.length > 0 && (
          <div className="relative flex items-center bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-300 gap-2">
            <Building2 className="w-4 h-4 text-brand-400" />
            <select
              className="bg-transparent text-slate-200 font-medium focus:outline-none cursor-pointer pr-2"
              value={currentOrg?._id || ''}
              onChange={(e) => {
                const found = organizations.find((o) => o._id === e.target.value);
                if (found) setCurrentOrg(found);
              }}
            >
              {organizations.map((org) => (
                <option key={org._id} value={org._id} className="bg-slate-900 text-slate-100">
                  {org.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Global Search Bar */}
      <div className="relative w-80 hidden md:block">
        <div className="relative flex items-center">
          <Search className="w-4 h-4 absolute left-3 text-slate-400" />
          <input
            type="text"
            placeholder="Search meetings, tasks, people..."
            value={searchQuery}
            onChange={handleSearch}
            className="w-full bg-slate-900/90 border border-slate-800 rounded-xl pl-9 pr-4 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>

        {/* Dropdown Results */}
        {searchQuery.length >= 2 && searchResults && (
          <div className="absolute top-full left-0 right-0 mt-2 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl p-3 z-50 max-h-80 overflow-y-auto space-y-3">
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Meetings</p>
              {searchResults.meetings.length === 0 ? (
                <p className="text-xs text-slate-500 italic">No meetings found</p>
              ) : (
                searchResults.meetings.map((m: any) => (
                  <div
                    key={m._id}
                    onClick={() => {
                      setSearchQuery('');
                      navigate(`/meetings/${m._id}`);
                    }}
                    className="p-2 hover:bg-slate-800 rounded-lg cursor-pointer text-xs font-medium text-slate-200"
                  >
                    {m.title}
                  </div>
                ))
              )}
            </div>

            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Tasks</p>
              {searchResults.tasks.length === 0 ? (
                <p className="text-xs text-slate-500 italic">No tasks found</p>
              ) : (
                searchResults.tasks.map((t: any) => (
                  <div
                    key={t._id}
                    onClick={() => {
                      setSearchQuery('');
                      navigate('/tasks');
                    }}
                    className="p-2 hover:bg-slate-800 rounded-lg cursor-pointer text-xs font-medium text-slate-200"
                  >
                    {t.title}
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* User & Actions */}
      <div className="flex items-center gap-4">
        <Link
          to="/notifications"
          className="relative p-2 text-slate-400 hover:text-slate-100 hover:bg-slate-900 rounded-lg transition-colors"
        >
          <Bell className="w-5 h-5" />
          <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-brand-500 animate-pulse"></span>
        </Link>

        {user?.role === 'SUPER_ADMIN' && (
          <Link
            to="/admin"
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20 text-xs font-semibold hover:bg-amber-500/20"
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>Admin</span>
          </Link>
        )}

        <div className="flex items-center gap-3 pl-3 border-l border-slate-800">
          <Link to="/profile" className="flex items-center gap-2 hover:opacity-80">
            <Avatar name={user?.name || 'User'} url={user?.avatarUrl} size="sm" />
            <div className="hidden sm:block text-left">
              <p className="text-xs font-semibold text-slate-100">{user?.name}</p>
              <p className="text-[10px] text-slate-400">{user?.role}</p>
            </div>
          </Link>

          <button
            onClick={() => logout()}
            className="p-2 text-slate-400 hover:text-rose-400 hover:bg-slate-900 rounded-lg transition-colors"
            title="Logout"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
