import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Settings, Download, Trash2, Upload } from 'lucide-react';
import { api, resolveMediaUrl } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { useNotification } from '../../contexts/NotificationContext';
import { ThemeToggle } from '../../components/ThemeToggle';
import { LanguageSwitcher } from '../../components/LanguageSwitcher';

export const SettingsPage: React.FC = () => {
  const { t } = useTranslation();
  const { user, refreshUser, logout } = useAuth();
  const { notify } = useNotification();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [participateBattle, setParticipateBattle] = useState(true);
  const [publicPortfolio, setPublicPortfolio] = useState(true);
  const [isMinorMode, setIsMinorMode] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);

  useEffect(() => {
    api.get('/students/profile').then((res) => {
      setParticipateBattle(res.data.participateInSkillBattle ?? true);
      setPublicPortfolio(res.data.publicPortfolioEnabled ?? true);
      setIsMinorMode(res.data.isMinorMode ?? false);
    });
  }, []);

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await Promise.all([
      api.patch('/users/me', { fullName }),
      api.patch('/students/profile', {
        participateInSkillBattle: participateBattle,
        publicPortfolioEnabled: publicPortfolio,
        isMinorMode,
      }),
    ]);
    await refreshUser();
    notify(t('ui.settings.saved'), 'success');
  };

  const uploadAvatar = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      notify(t('ui.settings.avatarInvalidFile'), 'error');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      notify(t('ui.settings.avatarTooLarge'), 'error');
      return;
    }

    const form = new FormData();
    form.append('file', file);
    setIsUploadingAvatar(true);
    try {
      await api.post('/users/me/avatar', form);
      await refreshUser();
      notify(t('ui.settings.avatarUpdated'), 'success');
    } catch {
      notify(t('ui.settings.avatarUploadFailed'), 'error');
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const exportData = async () => {
    const res = await api.get('/users/me/export');
    const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'zorvix-user-data.json';
    a.click();
  };

  const deleteAccount = async () => {
    if (!window.confirm(t('ui.settings.deleteConfirm'))) return;
    await api.delete('/users/me');
    await logout();
  };

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-2xl font-bold flex items-center gap-2">
        <Settings className="w-6 h-6 text-[#7C3AED]" /> {t('nav.settings')}
      </h1>

      <form onSubmit={saveSettings} className="glass-card p-6 space-y-5">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#7C3AED] to-[#2563EB] text-white flex items-center justify-center text-xl font-bold overflow-hidden">
            {user?.avatarUrl ? (
              <img src={resolveMediaUrl(user.avatarUrl)} alt={user.fullName} className="w-full h-full object-cover" />
            ) : (
              user?.fullName?.charAt(0).toUpperCase()
            )}
          </div>
          <label className={`px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1.5 ${isUploadingAvatar ? 'opacity-60 cursor-wait' : 'cursor-pointer'}`}>
            <Upload className="w-3.5 h-3.5" /> {t(isUploadingAvatar ? 'ui.settings.avatarUploading' : 'ui.settings.changePicture')}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              disabled={isUploadingAvatar}
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (file) void uploadAvatar(file);
              }}
            />
          </label>
        </div>

        <div>
          <label className="block text-xs font-medium mb-1">{t('auth.fullName')}</label>
          <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} className="input-field" />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 py-2">
          <span className="text-sm font-medium">{t('ui.settings.themeLanguage')}</span>
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <ThemeToggle />
          </div>
        </div>

        <div className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-slate-800 text-sm">
          <label className="flex items-center gap-2.5">
            <input type="checkbox" checked={participateBattle} onChange={(e) => setParticipateBattle(e.target.checked)} />
            {t('ui.settings.participateBattle')}
          </label>
          <label className="flex items-center gap-2.5">
            <input type="checkbox" checked={publicPortfolio} onChange={(e) => setPublicPortfolio(e.target.checked)} />
            {t('ui.settings.publicPortfolio')}
          </label>
          <label className="flex items-center gap-2.5">
            <input type="checkbox" checked={isMinorMode} onChange={(e) => setIsMinorMode(e.target.checked)} />
            {t('ui.settings.youthPrivacy')}
          </label>
        </div>

        <button type="submit" className="gradient-btn text-sm">{t('app.save')}</button>
      </form>

      <div className="glass-card p-6 flex flex-wrap items-center justify-between gap-4">
        <button onClick={exportData} className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-medium inline-flex items-center gap-2">
          <Download className="w-4 h-4" /> {t('ui.settings.exportData')}
        </button>
        <button onClick={deleteAccount} className="px-4 py-2 rounded-xl bg-rose-500/15 text-rose-500 text-sm font-semibold inline-flex items-center gap-2">
          <Trash2 className="w-4 h-4" /> {t('ui.settings.deleteAccount')}
        </button>
      </div>
    </div>
  );
};
