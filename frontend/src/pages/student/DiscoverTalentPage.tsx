import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Sparkles, TrendingUp, AlertCircle, Compass, RefreshCw } from 'lucide-react';
import { api } from '../../services/api';
import { useNotification } from '../../contexts/NotificationContext';

export const DiscoverTalentPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { notify } = useNotification();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get('/students/profile').then((res) => setProfile(res.data));
  }, []);

  const runAnalysis = async () => {
    setLoading(true);
    try {
      const res = await api.post(`/students/talent-analysis?lang=${i18n.language}`);
      setProfile((prev: any) => ({ ...prev, talentProfile: res.data.talentProfile }));
      notify(t('ui.discover.updated'), 'success');
    } catch {
      notify(t('ui.discover.failed'), 'error');
    } finally {
      setLoading(false);
    }
  };

  const tp = profile?.talentProfile || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-[#7C3AED]" /> {t('nav.discover')}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {t('ui.discover.description')}
          </p>
        </div>
        <button onClick={runAnalysis} disabled={loading} className="gradient-btn text-sm inline-flex items-center gap-2">
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          {loading ? t('app.loading') : t('ui.discover.runAnalysis')}
        </button>
      </div>

      {tp.disclaimer && (
        <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/20 text-xs text-blue-600 dark:text-blue-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{tp.disclaimer}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        <div className="glass-card p-5">
          <h3 className="font-semibold mb-3 flex items-center gap-2 text-emerald-500">
            <TrendingUp className="w-4 h-4" /> {t('ui.discover.strongestSkills')}
          </h3>
          <div className="flex flex-wrap gap-2">
            {(tp.strongestSkills || [t('ui.discover.noSkills')]).map((s: string, i: number) => (
              <span key={i} className="px-3 py-1 rounded-full text-xs font-medium bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                {s}
              </span>
            ))}
          </div>
        </div>

        <div className="glass-card p-5">
          <h3 className="font-semibold mb-3 flex items-center gap-2 text-amber-500">
            <AlertCircle className="w-4 h-4" /> {t('ui.discover.skillsToImprove')}
          </h3>
          <div className="flex flex-wrap gap-2">
            {(tp.skillsToImprove || [t('ui.discover.takeTest')]).map((s: string, i: number) => (
              <span key={i} className="px-3 py-1 rounded-full text-xs font-medium bg-amber-500/15 text-amber-600 dark:text-amber-400">
                {s}
              </span>
            ))}
          </div>
        </div>

        <div className="glass-card p-5">
          <h3 className="font-semibold mb-3 flex items-center gap-2 text-[#7C3AED]">
            <Compass className="w-4 h-4" /> {t('ui.discover.careerDirections')}
          </h3>
          <div className="flex flex-wrap gap-2">
            {(tp.potentialDirections || [t('ui.discover.exploreCareers')]).map((s: string, i: number) => (
              <span key={i} className="px-3 py-1 rounded-full text-xs font-medium bg-[#7C3AED]/15 text-[#7C3AED] dark:text-[#8B5CF6]">
                {s}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="glass-card p-6">
        <h3 className="font-semibold mb-3">{t('ui.discover.suggestions')}</h3>
        <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300 list-disc pl-5">
          {(tp.personalizedSuggestions || [t('ui.discover.generateSteps')]).map(
            (item: string, idx: number) => (
              <li key={idx}>{item}</li>
            ),
          )}
        </ul>
      </div>
    </div>
  );
};
