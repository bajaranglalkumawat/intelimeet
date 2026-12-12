import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Video,
  Calendar,
  CheckSquare,
  Bell,
  Users,
  BarChart3,
  Folder,
  User,
  Settings,
  ShieldAlert,
} from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { clsx } from 'clsx';

export const Sidebar: React.FC = () => {
  const { user } = useAuthStore();

  const links = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/meetings', label: 'Meetings', icon: Video },
    { to: '/calendar', label: 'Calendar', icon: Calendar },
    { to: '/tasks', label: 'Tasks & AI Actions', icon: CheckSquare },
    { to: '/team', label: 'Team Workspace', icon: Users },
    { to: '/analytics', label: 'Analytics', icon: BarChart3 },
    { to: '/files', label: 'Files', icon: Folder },
    { to: '/notifications', label: 'Notifications', icon: Bell },
    { to: '/profile', label: 'Profile', icon: User },
    { to: '/settings', label: 'Settings', icon: Settings },
  ];

  if (user?.role === 'SUPER_ADMIN') {
    links.push({ to: '/admin', label: 'Admin Panel', icon: ShieldAlert });
  }

  return (
    <aside className="w-64 bg-slate-950 border-r border-slate-800/80 shrink-0 flex flex-col justify-between py-6 px-4 hidden md:flex">
      <div className="space-y-6">
        <div className="px-3">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Main Menu</p>
        </div>

        <nav className="space-y-1">
          {links.map((link) => {
            const Icon = link.icon;
            return (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  clsx(
                    'flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all',
                    isActive
                      ? 'bg-brand-600/15 text-brand-400 border border-brand-500/30 shadow-sm'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900',
                  )
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{link.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="p-3 bg-slate-900/60 border border-slate-800/80 rounded-xl space-y-2">
        <p className="text-xs font-bold text-slate-200">AI Intelligence Ready</p>
        <p className="text-[11px] text-slate-400 leading-relaxed">
          OpenAI GPT-4o-mini active for automated transcription & summaries.
        </p>
      </div>
    </aside>
  );
};
