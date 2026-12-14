import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Flame, Trophy, Swords, Send } from 'lucide-react';
import { api } from '../../services/api';
import { useNotification } from '../../contexts/NotificationContext';

export const ChallengesPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { notify } = useNotification();
  const [challenges, setChallenges] = useState<any[]>([]);
  const [history, setHistory] = useState<any>(null);
  const [solutions, setSolutions] = useState<Record<string, string>>({});
  const frequencyLabel = (frequency: string) => {
    const key = frequency.toLowerCase();
    return key === 'daily' || key === 'weekly'
      ? t(`ui.challenges.frequency.${key}`)
      : frequency;
  };

  const loadAll = async () => {
    const [cRes, hRes] = await Promise.all([api.get('/challenges'), api.get('/challenges/my-history')]);
    setChallenges(cRes.data);
    setHistory(hRes.data);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const submit = async (challengeId: string) => {
    const text = solutions[challengeId];
    if (!text?.trim()) return;
    try {
      const res = await api.post(`/challenges/${challengeId}/submit`, {
        solutionText: text,
        language: i18n.language,
      });
      notify(t('ui.challenges.scored', { score: res.data.score, xp: res.data.xpAwarded }), 'success');
      setSolutions((p) => ({ ...p, [challengeId]: '' }));
      loadAll();
    } catch {
      notify(t('ui.challenges.submitFailed'), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Flame className="w-6 h-6 text-amber-500" /> {t('nav.challenges')}
        </h1>
        {history?.personalRecords && (
          <div className="flex gap-3 text-xs font-semibold">
            <span className="px-3 py-1.5 rounded-xl bg-amber-500/15 text-amber-500">
              {t('ui.challenges.completed')}: {history.personalRecords.totalCompleted}
            </span>
            <span className="px-3 py-1.5 rounded-xl bg-[#7C3AED]/15 text-[#7C3AED]">
              {t('ui.challenges.best')}: {history.personalRecords.bestScore}%
            </span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {challenges.map((c) => (
          <div key={c._id} className="glass-card p-5 space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-500">
                {c.category} • {frequencyLabel(c.frequency)}
              </span>
              <span className="text-xs font-bold text-[#7C3AED]">+{c.xpReward} XP</span>
            </div>
            <h3 className="font-bold text-lg">{c.title}</h3>
            <p className="text-sm text-slate-600 dark:text-slate-300">{c.description}</p>
            {c.starterPrompt && (
              <p className="text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-[#0B1020]/60 text-slate-500">
                {c.starterPrompt}
              </p>
            )}
            <div className="flex gap-2 pt-2">
              <input
                type="text"
                value={solutions[c._id] || ''}
                onChange={(e) => setSolutions((p) => ({ ...p, [c._id]: e.target.value }))}
                placeholder={t('ui.challenges.solutionPlaceholder')}
                className="input-field"
              />
              <button onClick={() => submit(c._id)} className="gradient-btn px-4">
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {history?.achievements?.length > 0 && (
        <div className="glass-card p-5">
          <h2 className="font-semibold mb-3 flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-500" /> {t('ui.challenges.badges')}
          </h2>
          <div className="flex flex-wrap gap-3">
            {history.achievements.map((a: any) => (
              <div key={a._id} className="px-4 py-2 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs font-semibold">
                🏆 {a.title}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export const SkillBattlePage: React.FC = () => {
  const { t } = useTranslation();
  const { notify } = useNotification();
  const [battles, setBattles] = useState<any[]>([]);
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [friendTitle, setFriendTitle] = useState('');
  const battleTypeLabel = (type: string) => {
    const key = type.toLowerCase();
    return key === 'daily' || key === 'weekly' || key === 'friend'
      ? t(`ui.challenges.frequency.${key}`)
      : type;
  };

  const load = async () => {
    const [bRes, lRes] = await Promise.all([
      api.get('/skill-battle'),
      api.get('/skill-battle/leaderboard'),
    ]);
    setBattles(bRes.data);
    setLeaderboard(lRes.data);
  };

  useEffect(() => {
    load();
  }, []);

  const joinBattle = async (id: string) => {
    const res = await api.post(`/skill-battle/${id}/submit`, { score: 85 });
    notify(t('ui.challenges.battleRecorded', { xp: res.data.xpEarned }), 'success');
    load();
  };

  const createFriend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!friendTitle.trim()) return;
    await api.post('/skill-battle/friend-challenge', {
      title: friendTitle,
      skillCategory: 'Programming',
    });
    setFriendTitle('');
    notify(t('ui.challenges.friendChallengeCreated'), 'success');
    load();
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold flex items-center gap-2">
        <Swords className="w-6 h-6 text-[#7C3AED]" /> {t('nav.skillBattle')}
      </h1>

      <form onSubmit={createFriend} className="glass-card p-4 flex gap-3">
        <input
          type="text"
          value={friendTitle}
          onChange={(e) => setFriendTitle(e.target.value)}
          placeholder={t('ui.challenges.friendTitlePlaceholder')}
          className="input-field"
        />
        <button type="submit" className="gradient-btn text-sm shrink-0">{t('ui.challenges.challengeFriends')}</button>
      </form>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-4">
          <h2 className="font-semibold">{t('ui.challenges.activeCompetitions')}</h2>
          {battles.map((b) => (
            <div key={b._id} className="glass-card p-5 flex items-center justify-between gap-4">
              <div>
                <span className="text-[11px] uppercase font-bold text-[#7C3AED]">
                  {battleTypeLabel(b.battleType)} • {b.skillCategory}
                </span>
                <h3 className="font-bold">{b.title}</h3>
                <p className="text-xs text-slate-500">
                  {t('ui.challenges.participantsPrize', { count: b.participants?.length || 0, xp: b.xpPrize })}
                </p>
              </div>
              <button onClick={() => joinBattle(b._id)} className="gradient-btn text-xs">
                {t('ui.challenges.compete')}
              </button>
            </div>
          ))}
        </div>

        <div className="glass-card p-5">
          <h2 className="font-semibold mb-3">{t('ui.challenges.leaderboard')}</h2>
          <div className="space-y-2">
            {leaderboard.map((entry) => (
              <div key={entry.rank} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-[#0B1020]/50 text-sm">
                <div className="flex items-center gap-3">
                  <span className="font-bold text-[#7C3AED]">#{entry.rank}</span>
                  <div>
                    <p className="font-semibold">{entry.fullName}</p>
                    <p className="text-xs text-slate-500">{entry.selectedCareer}</p>
                  </div>
                </div>
                <span className="font-bold text-xs">{entry.xpPoints} XP</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
