import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  BookOpen,
  ClipboardCheck,
  Bot,
  MessageSquare,
  Mic,
  Flame,
  FolderKanban,
  Orbit,
  TrendingUp,
  Settings,
  Shield,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { ThemeToggle } from '../components/ThemeToggle';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { resolveMediaUrl } from '../services/api';

export const DashboardLayout: React.FC<{ isAdmin?: boolean }> = ({ isAdmin = false }) => {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const studentNav = [
    { to: '/dashboard', label: t('nav.dashboard'), icon: LayoutDashboard },
    { to: '/lessons', label: t('nav.lessons'), icon: BookOpen },
    { to: '/tests', label: t('nav.tests'), icon: ClipboardCheck },
    { to: '/mentor', label: t('nav.mentor'), icon: Bot },
    { to: '/chat', label: t('nav.chat'), icon: MessageSquare },
    { to: '/voice-interview', label: t('nav.voiceInterview'), icon: Mic },
    { to: '/challenges', label: t('nav.challenges'), icon: Flame },
    { to: '/projects', label: t('nav.projects'), icon: FolderKanban },
    { to: '/skill-universe', label: t('nav.skillUniverse'), icon: Orbit },
    { to: '/progress', label: t('nav.progress'), icon: TrendingUp },
    { to: '/settings', label: t('nav.settings'), icon: Settings },
  ];

  const adminNav = [
    { to: '/admin', label: t('admin.overview'), icon: LayoutDashboard, end: true },
    { to: '/admin/users', label: t('admin.users'), icon: Shield },
    { to: '/admin/content', label: t('admin.categories'), icon: BookOpen },
    { to: '/admin/logs', label: t('admin.logs'), icon: ClipboardCheck },
  ];

  const navItems = isAdmin ? adminNav : studentNav;

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full py-5 px-3">
      <Link to={isAdmin ? '/admin' : '/dashboard'} className="flex items-center gap-2.5 px-3 mb-6">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#7C3AED] to-[#2563EB] flex items-center justify-center text-white font-bold shadow-md">
          Z
        </div>
        <div>
          <span className="font-bold text-lg tracking-tight">ZORVIX</span>
          {isAdmin && (
            <span className="ml-2 text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-500">
              {t('ui.admin.adminBadge')}
            </span>
          )}
        </div>
      </Link>

      <nav className="flex-1 overflow-y-auto space-y-1 pr-1">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={'end' in item ? (item as any).end : false}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                isActive
                  ? 'bg-gradient-to-r from-[#7C3AED]/15 to-[#2563EB]/15 text-[#7C3AED] dark:text-[#8B5CF6] border border-[#7C3AED]/20'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60'
              }`
            }
          >
            <item.icon className="w-4 h-4 shrink-0" />
            <span className="truncate">{item.label}</span>
          </NavLink>
        ))}

        {!isAdmin && user?.role === 'ADMIN' && (
          <NavLink
            to="/admin"
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-rose-500 hover:bg-rose-500/10"
          >
            <Shield className="w-4 h-4" />
            <span>{t('nav.adminPanel')}</span>
          </NavLink>
        )}
      </nav>

      <div className="pt-4 mt-4 border-t border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-3 px-3 mb-3">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#7C3AED] to-[#3B82F6] text-white flex items-center justify-center font-semibold text-sm overflow-hidden">
            {user?.avatarUrl ? (
              <img src={resolveMediaUrl(user.avatarUrl)} alt={user.fullName} className="w-full h-full object-cover" />
            ) : (
              user?.fullName?.charAt(0).toUpperCase() || 'U'
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold truncate">{user?.fullName}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{user?.email}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-rose-500 hover:bg-rose-500/10 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span>{t('nav.logout')}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] dark:bg-[#0B1020] text-[#0F172A] dark:text-[#F8FAFC]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#141B2D] sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 lg:hidden bg-black/50 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          >
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: 'spring', damping: 25 }}
              className="w-72 h-full bg-white dark:bg-[#141B2D]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-end p-2">
                <button onClick={() => setMobileOpen(false)} className="p-2">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <SidebarContent />
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 px-4 lg:px-8 border-b border-slate-200 dark:border-slate-800/80 bg-white/80 dark:bg-[#141B2D]/80 backdrop-blur-md flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-slate-200 dark:border-slate-700"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-sm font-medium text-slate-500 dark:text-slate-400 hidden sm:inline">
              {t('app.tagline')}
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <LanguageSwitcher />
            <ThemeToggle />
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-8 max-w-7xl w-full mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
          >
            <Outlet />
          </motion.div>
        </main>
      </div>
    </div>
  );
};
