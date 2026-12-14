import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  Radar,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  LineChart,
  Line,
} from 'recharts';
import { Orbit, TrendingUp, Map, Plus, CheckCircle2, Trash2, Sparkles } from 'lucide-react';
import { api } from '../../services/api';
import { useNotification } from '../../contexts/NotificationContext';

export const SkillUniversePage: React.FC = () => {
  const { t } = useTranslation();
  const [universe, setUniverse] = useState<any>(null);

  useEffect(() => {
    api.get('/students/skill-universe').then((res) => setUniverse(res.data));
  }, []);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold flex items-center gap-2">
        <Orbit className="w-6 h-6 text-[#7C3AED]" /> {t('nav.skillUniverse')}
      </h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-card p-5">
          <h2 className="font-semibold mb-4">{t('ui.skillUniverse.dimensions')}</h2>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={universe?.skills || []}>
                <PolarGrid stroke="#334155" strokeOpacity={0.3} />
                <PolarAngleAxis dataKey="category" tick={{ fontSize: 11, fill: '#94A3B8' }} />
                <Radar dataKey="score" stroke="#8B5CF6" fill="#8B5CF6" fillOpacity={0.45} />
                <Tooltip />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card p-5">
          <h2 className="font-semibold mb-4">{t('ui.skillUniverse.percentages')}</h2>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={universe?.skills || []} layout="vertical">
                <XAxis type="number" domain={[0, 100]} />
                <YAxis dataKey="category" type="category" width={120} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="score" fill="#3B82F6" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

export const MyProgressPage: React.FC = () => {
  const { t } = useTranslation();
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    api.get('/analytics/my-progress').then((res) => setData(res.data));
  }, []);

  const s = data?.summary || {};

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold flex items-center gap-2">
        <TrendingUp className="w-6 h-6 text-[#7C3AED]" /> {t('nav.progress')}
      </h1>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="glass-card p-4">
          <p className="text-xs text-slate-500">{t('ui.progress.completedLessons')}</p>
          <p className="text-2xl font-bold mt-1">{s.completedLessons ?? 0} / {s.totalLessons ?? 0}</p>
        </div>
        <div className="glass-card p-4">
          <p className="text-xs text-slate-500">{t('ui.progress.averageScore')}</p>
          <p className="text-2xl font-bold mt-1">{s.avgTestScore ?? 0}%</p>
        </div>
        <div className="glass-card p-4">
          <p className="text-xs text-slate-500">{t('ui.progress.interviews')}</p>
          <p className="text-2xl font-bold mt-1">{s.completedInterviews ?? 0}</p>
        </div>
        <div className="glass-card p-4">
          <p className="text-xs text-slate-500">{t('ui.progress.challenges')}</p>
          <p className="text-2xl font-bold mt-1">{s.completedChallenges ?? 0}</p>
        </div>
      </div>

      <div className="glass-card p-5">
        <h2 className="font-semibold mb-4">{t('ui.progress.scoreProgression')}</h2>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data?.testTrend || []}>
              <XAxis dataKey="label" />
              <YAxis domain={[0, 100]} />
              <Tooltip />
              <Line type="monotone" dataKey="score" stroke="#8B5CF6" strokeWidth={3} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export const RoadmapPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { notify } = useNotification();
  const [planData, setPlanData] = useState<any>(null);
  const [newTask, setNewTask] = useState('');
  const [loading, setLoading] = useState(false);

  const load = async () => {
    const res = await api.get('/growth-plans');
    setPlanData(res.data);
  };

  useEffect(() => {
    load();
  }, []);

  const generate = async () => {
    setLoading(true);
    try {
      await api.post(`/growth-plans/generate?lang=${i18n.language}`, {});
      notify(t('ui.roadmap.generated'), 'success');
      load();
    } finally {
      setLoading(false);
    }
  };

  const addTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTask.trim() || !planData?.activePlan?._id) return;
    await api.post(`/growth-plans/${planData.activePlan._id}/tasks`, {
      title: newTask,
      horizon: 'personal',
    });
    setNewTask('');
    load();
  };

  const toggle = async (taskId: string) => {
    await api.patch(`/growth-plans/tasks/${taskId}/toggle`);
    load();
  };

  const remove = async (taskId: string) => {
    await api.delete(`/growth-plans/tasks/${taskId}`);
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Map className="w-6 h-6 text-[#7C3AED]" /> {t('nav.roadmap')}
        </h1>
        <button onClick={generate} disabled={loading} className="gradient-btn text-sm inline-flex items-center gap-1.5">
          <Sparkles className="w-4 h-4" />           {loading ? t('app.loading') : t('ui.roadmap.generate')}
        </button>
      </div>

      {planData?.activePlan && (
        <div className="glass-card p-6 space-y-4">
          <h2 className="text-lg font-bold">{planData.activePlan.title}</h2>
          <form onSubmit={addTask} className="flex gap-2">
            <input
              type="text"
              value={newTask}
              onChange={(e) => setNewTask(e.target.value)}
              placeholder={t('ui.roadmap.taskPlaceholder')}
              className="input-field"
            />
            <button type="submit" className="gradient-btn px-4">
              <Plus className="w-4 h-4" />
            </button>
          </form>

          <div className="space-y-2">
            {planData.tasks?.map((task: any) => (
              <div key={task._id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-[#0B1020]/50">
                <button onClick={() => toggle(task._id)} className="flex items-center gap-3 text-left">
                  <CheckCircle2 className={`w-5 h-5 ${task.isCompleted ? 'text-emerald-500' : 'text-slate-400'}`} />
                  <div>
                    <p className={`text-sm font-medium ${task.isCompleted ? 'line-through text-slate-400' : ''}`}>
                      {task.title}
                    </p>
                    <span className="text-[11px] uppercase text-[#7C3AED] font-semibold">{task.horizon}</span>
                  </div>
                </button>
                <button onClick={() => remove(task._id)} className="text-slate-400 hover:text-rose-500">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
