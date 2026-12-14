import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Users, BookOpen, FolderKanban, Flame, Cpu, ShieldCheck, Search } from 'lucide-react';
import { api } from '../../services/api';
import { useNotification } from '../../contexts/NotificationContext';

export const AdminOverviewPage: React.FC = () => {
  const { t } = useTranslation();
  const [stats, setStats] = useState<any>(null);

  useEffect(() => {
    api.get('/admin/overview').then((res) => setStats(res.data));
  }, []);

  const cards = [
    { label: t('ui.admin.totalUsers'), value: stats?.totalUsers ?? 0, icon: Users },
    { label: t('ui.admin.activeUsers'), value: stats?.activeUsers ?? 0, icon: ShieldCheck },
    { label: t('ui.admin.totalLessons'), value: stats?.totalLessons ?? 0, icon: BookOpen },
    { label: t('ui.admin.completedLessons'), value: stats?.completedLessons ?? 0, icon: BookOpen },
    { label: t('ui.admin.totalProjects'), value: stats?.totalProjects ?? 0, icon: FolderKanban },
    { label: t('ui.admin.completedTests'), value: stats?.completedTests ?? 0, icon: Flame },
    { label: t('ui.admin.dailyRegistrations'), value: stats?.dailyRegistrations ?? 0, icon: Users },
    { label: t('ui.admin.apiCalls'), value: stats?.aiUsage?.totalCalls ?? 0, icon: Cpu },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{t('admin.title')}</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c, i) => (
          <div key={i} className="glass-card p-5 flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-500">{c.label}</p>
              <p className="text-2xl font-bold mt-1">{c.value}</p>
            </div>
            <c.icon className="w-6 h-6 text-[#7C3AED]" />
          </div>
        ))}
      </div>
      <div className="glass-card p-5 text-sm">
        <h2 className="font-semibold mb-2">{t('ui.admin.usageSummary')}</h2>
        <p className="text-slate-500">
          {t('ui.admin.tokensUsed')}: <strong>{stats?.aiUsage?.totalTokens ?? 0}</strong> | {t('ui.admin.sttCalls')}:{' '}
          <strong>{stats?.aiUsage?.sttCalls ?? 0}</strong> | {t('ui.admin.ttsCalls')}:{' '}
          <strong>{stats?.aiUsage?.ttsCalls ?? 0}</strong> | {t('ui.admin.mode')}:{' '}
          <strong>{stats?.aiUsage?.isMock ? t('ui.admin.developmentMock') : t('ui.admin.liveOpenAi')}</strong>
        </p>
      </div>
    </div>
  );
};

export const AdminUsersPage: React.FC = () => {
  const { t } = useTranslation();
  const { notify } = useNotification();
  const [users, setUsers] = useState<any[]>([]);
  const [search, setSearch] = useState('');

  const load = async () => {
    const res = await api.get('/admin/users', { params: search ? { search } : {} });
    setUsers(res.data.items || []);
  };

  useEffect(() => {
    load();
  }, [search]);

  const toggleSuspend = async (id: string, currentSuspended: boolean) => {
    await api.patch(`/admin/users/${id}/status`, { isSuspended: !currentSuspended });
    notify(
      !currentSuspended ? t('ui.admin.userSuspended') : t('ui.admin.userActivated'),
      'success',
    );
    load();
  };

  const deleteUser = async (id: string, email: string) => {
    if (!window.confirm(t('ui.admin.accountDeleteConfirm', { email }))) return;
    await api.delete(`/admin/users/${id}`);
    notify(t('ui.admin.accountDeleted'), 'success');
    load();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{t('admin.users')}</h1>
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('app.search')}
            className="input-field pl-9"
          />
        </div>
      </div>

      <div className="glass-card overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-500">
            <tr>
              <th className="p-4">{t('ui.admin.name')}</th>
              <th className="p-4">{t('ui.admin.email')}</th>
              <th className="p-4">{t('ui.admin.role')}</th>
              <th className="p-4">{t('ui.admin.status')}</th>
              <th className="p-4 text-right">{t('ui.admin.action')}</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u._id} className="border-b border-slate-100 dark:border-slate-800/60">
                <td className="p-4 font-medium">{u.fullName}</td>
                <td className="p-4 text-slate-500">{u.email}</td>
                <td className="p-4">
                  {u.role === 'ADMIN'
                    ? t('ui.admin.roleValues.admin')
                    : u.role === 'STUDENT'
                      ? t('ui.admin.roleValues.student')
                      : u.role}
                </td>
                <td className="p-4">
                  <span className={`px-2 py-0.5 rounded text-xs font-semibold ${u.isSuspended ? 'bg-rose-500/15 text-rose-500' : 'bg-emerald-500/15 text-emerald-500'}`}>
                    {u.isSuspended ? t('ui.admin.suspended') : t('ui.admin.active')}
                  </span>
                </td>
                <td className="p-4 text-right">
                  {u.role !== 'ADMIN' && (
                    <div className="flex justify-end gap-3">
                      <button
                        onClick={() => toggleSuspend(u._id, u.isSuspended)}
                        className="text-xs font-semibold text-[#7C3AED] hover:underline"
                      >
                        {u.isSuspended ? t('ui.admin.activate') : t('ui.admin.suspend')}
                      </button>
                      <button
                        onClick={() => deleteUser(u._id, u.email)}
                        className="text-xs font-semibold text-rose-500 hover:underline"
                      >
                        {t('ui.admin.delete')}
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const AdminContentPage: React.FC = () => {
  const { t } = useTranslation();
  const { notify } = useNotification();
  const [categories, setCategories] = useState<any[]>([]);
  const [careers, setCareers] = useState<any[]>([]);
  const [challenges, setChallenges] = useState<any[]>([]);
  const [catName, setCatName] = useState('');

  const load = async () => {
    const [c1, c2, c3] = await Promise.all([
      api.get('/admin/categories'),
      api.get('/admin/careers'),
      api.get('/admin/challenges'),
    ]);
    setCategories(c1.data);
    setCareers(c2.data);
    setChallenges(c3.data);
  };

  useEffect(() => {
    load();
  }, []);

  const addCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    await api.post('/admin/categories', { name: catName, description: 'Admin added interest category' });
    setCatName('');
    notify(t('ui.admin.categoryAdded'), 'success');
    load();
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{t('ui.admin.contentManagement')}</h1>

      <form onSubmit={addCategory} className="glass-card p-4 flex gap-3">
        <input
          type="text"
          value={catName}
          onChange={(e) => setCatName(e.target.value)}
          placeholder={t('ui.admin.categoryPlaceholder')}
          className="input-field"
        />
        <button type="submit" className="gradient-btn text-sm shrink-0">{t('ui.admin.addCategory')}</button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="glass-card p-5">
          <h2 className="font-semibold mb-3">{t('ui.admin.categoriesCount', { count: categories.length })}</h2>
          <ul className="space-y-1.5 text-sm max-h-64 overflow-y-auto">
            {categories.map((c) => <li key={c._id}>• {c.name}</li>)}
          </ul>
        </div>
        <div className="glass-card p-5">
          <h2 className="font-semibold mb-3">{t('ui.admin.careersCount', { count: careers.length })}</h2>
          <ul className="space-y-1.5 text-sm max-h-64 overflow-y-auto">
            {careers.map((c) => <li key={c._id}>• {c.title}</li>)}
          </ul>
        </div>
        <div className="glass-card p-5">
          <h2 className="font-semibold mb-3">{t('ui.admin.challengesCount', { count: challenges.length })}</h2>
          <ul className="space-y-1.5 text-sm max-h-64 overflow-y-auto">
            {challenges.map((c) => <li key={c._id}>• {c.title} ({c.xpReward} XP)</li>)}
          </ul>
        </div>
      </div>
    </div>
  );
};

export const AdminLogsPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const [logs, setLogs] = useState<any[]>([]);
  useEffect(() => {
    api.get('/admin/logs').then((res) => setLogs(res.data));
  }, []);

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">{t('ui.admin.activityLogs')}</h1>
      <div className="glass-card p-5 space-y-2.5">
        {logs.length === 0 ? (
          <p className="text-sm text-slate-500">{t('ui.admin.noActivity')}</p>
        ) : (
          logs.map((l) => (
            <div key={l._id} className="p-3 rounded-xl bg-slate-50 dark:bg-[#0B1020]/50 flex justify-between text-sm">
              <div>
                <span className="font-semibold text-[#7C3AED]">{l.action}</span> — {l.targetType} ({l.targetId})
              </div>
              <span className="text-xs text-slate-400">
                {new Date(l.createdAt).toLocaleString(i18n.resolvedLanguage || i18n.language)}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
