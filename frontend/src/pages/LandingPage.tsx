import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { Sparkles, Compass, BookOpen, Mic, FolderKanban, ArrowRight } from 'lucide-react';
import { ThemeToggle } from '../components/ThemeToggle';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { useAuth } from '../contexts/AuthContext';

export const LandingPage: React.FC = () => {
  const { t } = useTranslation();
  const { user } = useAuth();

  const features = [
    { icon: Compass, title: t('nav.careers'), desc: t('careers.subtitle') },
    { icon: BookOpen, title: t('nav.lessons'), desc: t('lessons.title') },
    { icon: Mic, title: t('nav.voiceInterview'), desc: t('voice.title') },
    { icon: FolderKanban, title: t('nav.projects'), desc: t('projects.title') },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1020] text-[#0F172A] dark:text-[#F8FAFC]">
      <header className="max-w-7xl mx-auto px-6 py-5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#7C3AED] to-[#2563EB] flex items-center justify-center text-white font-bold text-lg shadow-lg">
            Z
          </div>
          <span className="font-bold text-xl tracking-tight">ZORVIX</span>
        </div>
        <div className="flex items-center gap-3">
          <LanguageSwitcher />
          <ThemeToggle />
          {user ? (
            <Link to={user.role === 'ADMIN' ? '/admin' : '/dashboard'} className="gradient-btn text-sm">
              {t('nav.dashboard')}
            </Link>
          ) : (
            <Link to="/login" className="gradient-btn text-sm">
              {t('auth.loginBtn')}
            </Link>
          )}
        </div>
      </header>

      <section className="max-w-7xl mx-auto px-6 py-16 lg:py-24 text-center">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold bg-[#7C3AED]/10 text-[#7C3AED] dark:text-[#8B5CF6] border border-[#7C3AED]/20 mb-6">
            <Sparkles className="w-3.5 h-3.5" /> {t('ui.landing.badge')}
          </span>
          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight max-w-4xl mx-auto leading-tight">
            {t('app.tagline')}
          </h1>
          <p className="mt-6 text-lg text-slate-600 dark:text-slate-300 max-w-2xl mx-auto">
            {t('ui.landing.description')}
          </p>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <Link to="/register" className="gradient-btn px-7 py-3.5 text-base inline-flex items-center gap-2">
              {t('dashboard.startLearning')} <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/login"
              className="px-7 py-3.5 rounded-xl border border-slate-300 dark:border-slate-700 font-medium hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {t('auth.loginBtn')}
            </Link>
          </div>
        </motion.div>

        <div className="mt-20 grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-5 text-left">
          {features.map((f, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.07 }}
              className="glass-card p-5 hover:border-[#7C3AED]/40"
            >
              <div className="w-10 h-10 rounded-xl bg-[#7C3AED]/10 text-[#7C3AED] dark:text-[#8B5CF6] flex items-center justify-center mb-4">
                <f.icon className="w-5 h-5" />
              </div>
              <h3 className="font-semibold mb-1.5">{f.title}</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>
    </div>
  );
};
