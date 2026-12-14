import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Compass, Sparkles, Search, CheckCircle2, ArrowRight } from 'lucide-react';
import { api } from '../../services/api';
import { useNotification } from '../../contexts/NotificationContext';

export const CareersPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { notify } = useNotification();
  const navigate = useNavigate();
  const [careers, setCareers] = useState<any[]>([]);
  const [selected, setSelected] = useState<any>(null);
  const [recs, setRecs] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const levelLabel = (level: string) => {
    const levelKeys: Record<string, string> = {
      Beginner: 'ui.levels.beginner',
      Elementary: 'ui.levels.elementary',
      Intermediate: 'ui.levels.intermediate',
      Advanced: 'ui.levels.advanced',
    };
    return levelKeys[level] ? t(levelKeys[level]) : level;
  };

  useEffect(() => {
    api.get('/careers', { params: search ? { search } : {} }).then((res) => {
      setCareers(res.data);
      if (!selected && res.data.length > 0) setSelected(res.data[0]);
    });
  }, [search]);

  const getRecommendations = async () => {
    try {
      const res = await api.post(`/careers/recommend?lang=${i18n.language}`);
      setRecs(res.data.recommendations || []);
    } catch {
      notify(t('ui.careers.recommendationsFailed'), 'error');
    }
  };

  const startCareer = async (career: any) => {
    try {
      await api.post('/careers/select', { careerSlug: career.slug });
      notify(t('careers.afterSelection'), 'success');
      navigate('/lessons');
    } catch {
      notify(t('ui.careers.selectionFailed'), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Compass className="w-6 h-6 text-[#7C3AED]" /> {t('careers.title')}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">{t('careers.subtitle')}</p>
        </div>
        <button onClick={getRecommendations} className="gradient-btn text-sm inline-flex items-center gap-2">
          <Sparkles className="w-4 h-4" /> {t('careers.getAiMatch')}
        </button>
      </div>

      {recs.length > 0 && (
        <div className="glass-card p-5 border-[#7C3AED]/30">
          <h2 className="font-semibold text-sm mb-3 text-[#7C3AED] dark:text-[#8B5CF6]">
            {t('ui.careers.recommendationsTitle')}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {recs.map((r, i) => (
              <div key={i} className="p-4 rounded-xl bg-slate-50 dark:bg-[#0B1020]/60">
                <div className="flex justify-between items-center mb-1">
                  <span className="font-bold text-sm">{r.careerTitle}</span>
                  <span className="text-xs font-bold text-emerald-500">
                    {t('ui.careers.match', { score: r.matchScore })}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mb-2">{r.rationale}</p>
                <p className="text-[11px] italic text-slate-400">{r.exploratoryNote}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="relative max-w-md">
        <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t('app.search')}
          className="input-field pl-10"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="space-y-2.5 max-h-[650px] overflow-y-auto pr-1">
          {careers.map((c) => (
            <button
              key={c._id}
              onClick={() => setSelected(c)}
              className={`w-full text-left glass-card p-4 transition-all ${
                selected?._id === c._id ? 'ring-2 ring-[#7C3AED] dark:ring-[#8B5CF6]' : ''
              }`}
            >
              <div className="flex justify-between items-center">
                <h3 className="font-semibold text-sm">{c.title}</h3>
                <span className="text-[11px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800">
                  {levelLabel(c.recommendedLevel)}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1 line-clamp-2">{c.description}</p>
            </button>
          ))}
        </div>

        {selected && (
          <div className="glass-card p-6 lg:col-span-2 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h2 className="text-xl font-bold">{selected.title}</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{selected.description}</p>
              </div>
              <button onClick={() => startCareer(selected)} className="gradient-btn text-sm inline-flex items-center gap-2 shrink-0">
                {t('careers.startPath')} <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div>
              <h3 className="text-sm font-semibold mb-2">{t('careers.requiredSkills')}</h3>
              <div className="flex flex-wrap gap-2">
                {selected.requiredSkills?.map((s: string, i: number) => (
                  <span key={i} className="px-3 py-1 rounded-full text-xs font-medium bg-[#7C3AED]/10 text-[#7C3AED] dark:text-[#8B5CF6]">
                    {s}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold mb-2">{t('careers.roadmap')}</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {selected.learningRoadmap?.map((step: string, i: number) => (
                  <div key={i} className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-[#0B1020]/60 text-xs font-medium">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>{i + 1}. {step}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h3 className="text-sm font-semibold mb-2">{t('careers.projectIdeas')}</h3>
                <ul className="list-disc pl-5 text-xs text-slate-600 dark:text-slate-300 space-y-1">
                  {selected.projectIdeas?.map((p: string, i: number) => <li key={i}>{p}</li>)}
                </ul>
              </div>
              <div>
                <h3 className="text-sm font-semibold mb-2">{t('careers.opportunities')}</h3>
                <ul className="list-disc pl-5 text-xs text-slate-600 dark:text-slate-300 space-y-1">
                  {selected.careerOpportunities?.map((o: string, i: number) => <li key={i}>{o}</li>)}
                </ul>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
