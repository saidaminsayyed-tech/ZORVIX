import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  Radar,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import {
  BookOpen,
  Award,
  FolderKanban,
  Clock,
  Flame,
  Sparkles,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';

export const DashboardPage: React.FC = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/analytics/my-progress')
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 animate-pulse">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="glass-card h-28 bg-slate-200/50 dark:bg-slate-800/50" />
        ))}
      </div>
    );
  }

  const summary = data?.summary || {};
  const profile = data?.profile || {};
  const levelKeys: Record<string, string> = {
    Beginner: 'ui.levels.beginner',
    Elementary: 'ui.levels.elementary',
    Intermediate: 'ui.levels.intermediate',
    Advanced: 'ui.levels.advanced',
  };
  const activeSubject = data?.activePath?.subject;
  const currentPathLabel =
    activeSubject === 'English'
      ? t('lessons.learnEnglish')
      : activeSubject === 'Mathematics'
        ? t('lessons.learnMathematics')
        : activeSubject || profile.selectedCareer || t('ui.dashboard.notSelected');

  const statCards = [
    { label: t('dashboard.completedLessons'), value: summary.completedLessons ?? 0, icon: BookOpen, color: 'text-violet-500' },
    { label: t('dashboard.avgScore'), value: `${summary.avgTestScore ?? 0}%`, icon: Award, color: 'text-blue-500' },
    { label: t('dashboard.projects'), value: summary.projectsCount ?? 0, icon: FolderKanban, color: 'text-emerald-500' },
    { label: t('dashboard.learningHours'), value: `${summary.learningHours ?? 0}h`, icon: Clock, color: 'text-amber-500' },
  ];

  return (
    <div className="space-y-6">
      <div className="glass-card p-6 bg-gradient-to-r from-[#7C3AED]/10 via-[#2563EB]/10 to-transparent flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">
            {t('dashboard.welcome')}, {user?.fullName}!
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            {t('dashboard.currentPath')}:{' '}
            <span className="font-semibold text-[#7C3AED] dark:text-[#8B5CF6]">
              {currentPathLabel}
            </span>{' '}
            • {t('dashboard.level')}:{' '}
            <span className="font-semibold">
              {profile.knowledgeLevel
                ? t(levelKeys[profile.knowledgeLevel] || profile.knowledgeLevel)
                : t('ui.levels.beginner')}
            </span> •{' '}
            <span className="font-semibold">{profile.xpPoints || 0} XP</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/lessons" className="gradient-btn text-sm inline-flex items-center gap-1.5">
            {t('dashboard.startLearning')} <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            to="/discover"
            className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5"
          >
            <Sparkles className="w-4 h-4 text-[#7C3AED]" /> {t('nav.discover')}
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((s, idx) => (
          <div key={idx} className="glass-card p-5 flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">{s.label}</p>
              <p className="text-2xl font-bold mt-1">{s.value}</p>
            </div>
            <div className={`p-3 rounded-xl bg-slate-100 dark:bg-slate-800 ${s.color}`}>
              <s.icon className="w-5 h-5" />
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="glass-card p-5 lg:col-span-2">
          <h2 className="font-semibold mb-4">{t('dashboard.skillRadar')}</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={data?.skillRadar || []}>
                <PolarGrid stroke="#334155" strokeOpacity={0.3} />
                <PolarAngleAxis dataKey="category" tick={{ fontSize: 11, fill: '#94A3B8' }} />
                <Radar
                  name="Skills"
                  dataKey="score"
                  stroke="#8B5CF6"
                  fill="#8B5CF6"
                  fillOpacity={0.4}
                />
                <Tooltip />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card p-5 flex flex-col justify-between">
          <div>
            <h2 className="font-semibold mb-3 flex items-center gap-2">
              <Flame className="w-4 h-4 text-amber-500" /> {t('dashboard.dailyChallenges')}
            </h2>
            <div className="space-y-3">
              {(data?.dailyChallenges || []).map((c: any) => (
                <Link
                  key={c._id}
                  to="/challenges"
                  className="block p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-[#7C3AED]/40 transition-colors"
                >
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">{c.title}</span>
                    <span className="text-xs font-bold text-[#7C3AED] dark:text-[#8B5CF6]">+{c.xpReward} XP</span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-1">{c.category}</p>
                </Link>
              ))}
            </div>
          </div>
          <Link to="/challenges" className="mt-4 text-xs font-semibold text-[#7C3AED] dark:text-[#8B5CF6] hover:underline">
            {t('nav.challenges')} →
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-card p-5">
          <h2 className="font-semibold mb-3">{t('dashboard.recentTests')}</h2>
          {data?.recentAttempts?.length ? (
            <div className="space-y-2.5">
              {data.recentAttempts.map((a: any) => (
                <div key={a._id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-[#0B1020]/50">
                  <div>
                    <p className="text-sm font-medium">
                      {a.correctCount}/{a.totalQuestions} {t('ui.dashboard.correct')}
                    </p>
                    <p className="text-xs text-slate-500">{a.recommendation}</p>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                      a.tier === 'good'
                        ? 'bg-emerald-500/15 text-emerald-500'
                        : a.tier === 'average'
                          ? 'bg-amber-500/15 text-amber-500'
                          : 'bg-rose-500/15 text-rose-500'
                    }`}
                  >
                    {a.scorePercent}%
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500">{t('ui.dashboard.noTests')}</p>
          )}
        </div>

        <div className="glass-card p-5">
          <h2 className="font-semibold mb-3">{t('dashboard.weeklyGoals')}</h2>
          {data?.weeklyGoals?.length ? (
            <div className="space-y-2.5">
              {data.weeklyGoals.map((g: any) => (
                <div key={g._id} className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-50 dark:bg-[#0B1020]/50">
                  <CheckCircle2 className={`w-4 h-4 ${g.isCompleted ? 'text-emerald-500' : 'text-slate-400'}`} />
                  <span className={`text-sm ${g.isCompleted ? 'line-through text-slate-400' : ''}`}>{g.title}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-sm text-slate-500">
              {t('ui.dashboard.noRoadmapTasks')}{' '}
              <Link to="/roadmap" className="text-[#7C3AED] font-medium hover:underline">
                {t('ui.dashboard.generateRoadmap')}
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
