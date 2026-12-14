import React from 'react';
import { useTranslation } from 'react-i18next';
import { Globe } from 'lucide-react';
import { changeAppLanguage } from '../i18n';

const LANGS: { code: 'uz' | 'ru' | 'en'; label: string }[] = [
  { code: 'uz', label: 'UZB' },
  { code: 'ru', label: 'RUS' },
  { code: 'en', label: 'ENG' },
];

export const LanguageSwitcher: React.FC = () => {
  const { i18n } = useTranslation();
  return (
    <div className="flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#141B2D] p-1">
      <Globe className="w-3.5 h-3.5 text-slate-400 ml-1.5" />
      {LANGS.map((l) => {
        const active = (i18n.resolvedLanguage || i18n.language).split('-')[0] === l.code;
        return (
          <button
            key={l.code}
            type="button"
            aria-pressed={active}
            onClick={() => void changeAppLanguage(l.code)}
            className={`px-2 py-1 text-xs font-semibold rounded-lg transition-all ${
              active
                ? 'bg-[#7C3AED] dark:bg-[#8B5CF6] text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {l.label}
          </button>
        );
      })}
    </div>
  );
};
