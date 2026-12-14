import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { Search, Plus, Sparkles, Check, Heart, Compass, ArrowRight } from 'lucide-react';
import { api } from '../../services/api';
import { useNotification } from '../../contexts/NotificationContext';
import { useAuth } from '../../contexts/AuthContext';

export const InterestsPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { notify } = useNotification();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [interests, setInterests] = useState<any[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [customInput, setCustomInput] = useState('');
  const [customList, setCustomList] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [aiRecs, setAiRecs] = useState<{ name: string; reason: string }[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    api.get('/interests', { params: search ? { search } : {} })
      .then((res) => {
        if (active) setInterests(res.data);
      })
      .catch(() => {
        if (active) notify(t('ui.interests.loadFailed'), 'error');
      });
    return () => {
      active = false;
    };
  }, [search]);

  useEffect(() => {
    let active = true;
    setSelected([]);
    setCustomList([]);
    if (!user?.id) return () => { active = false; };

    api.get('/students/profile')
      .then((res) => {
        if (!active) return;
        setSelected(res.data?.selectedInterests || []);
        setCustomList(res.data?.customInterests || []);
      })
      .catch(() => {
        if (active) notify(t('ui.interests.savedLoadFailed'), 'error');
      });

    return () => {
      active = false;
    };
  }, [user?.id]);

  const toggleInterest = (name: string) => {
    setSelected((prev) => (prev.includes(name) ? prev.filter((x) => x !== name) : [...prev, name]));
  };

  const addCustom = () => {
    const val = customInput.trim();
    if (!val) return;
    if (!customList.includes(val)) setCustomList((p) => [...p, val]);
    if (!selected.includes(val)) setSelected((p) => [...p, val]);
    setCustomInput('');
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.post('/interests/select', { selectedInterests: selected, customInterests: customList });
      notify(t('ui.interests.saved'), 'success');
      navigate('/onboarding');
    } catch {
      notify(t('ui.interests.saveFailed'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const getAiRecommendations = async () => {
    try {
      const res = await api.post(`/interests/recommend?lang=${i18n.language}`);
      setAiRecs(res.data.recommended || []);
    } catch {
      notify(t('ui.interests.recommendationsFailed'), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Heart className="w-6 h-6 text-[#7C3AED]" /> {t('interests.title')}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">{t('interests.subtitle')}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={getAiRecommendations} className="px-4 py-2.5 rounded-xl border border-[#7C3AED]/40 text-[#7C3AED] text-sm font-medium hover:bg-[#7C3AED]/10 inline-flex items-center gap-1.5">
            <Sparkles className="w-4 h-4" /> {t('interests.aiRecommend')}
          </button>
          <button onClick={handleSave} disabled={saving} className="gradient-btn text-sm">
            {saving ? t('app.loading') : `${t('interests.saveSelection')} (${selected.length})`}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t('app.search')} className="input-field !pl-10" />
        </div>
        <div className="flex gap-2">
          <input type="text" value={customInput} onChange={(e) => setCustomInput(e.target.value)} placeholder={t('interests.addCustom')} className="input-field" />
          <button onClick={addCustom} className="gradient-btn px-4 inline-flex items-center gap-1 shrink-0">
            <Plus className="w-4 h-4" /> {t('app.create')}
          </button>
        </div>
      </div>

      {aiRecs.length > 0 && (
        <div className="glass-card p-5 border-[#7C3AED]/30">
          <h2 className="font-semibold text-sm mb-3 text-[#7C3AED]">{t('ui.interests.recommendedFields')}</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {aiRecs.map((rec, i) => (
              <div key={i} className="p-3 rounded-xl bg-slate-50 dark:bg-[#0B1020]/60">
                <p className="font-semibold text-sm">{rec.name}</p>
                <p className="text-xs text-slate-500 mt-1">{rec.reason}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {interests.map((item) => {
          const isSelected = selected.includes(item.name);
          const localized = item.translations?.[i18n.language] || {};
          return (
            <motion.button
              key={item._id}
              whileHover={{ y: -3 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => toggleInterest(item.name)}
              className={`text-left glass-card p-5 relative overflow-hidden transition-all ${isSelected ? 'ring-2 ring-[#7C3AED] bg-[#7C3AED]/5' : ''}`}
            >
              <div className="flex items-start justify-between mb-3">
                <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${item.gradient || 'from-violet-500 to-blue-500'} text-white flex items-center justify-center font-bold`}>
                  {(localized.name || item.name).charAt(0)}
                </div>
                {isSelected && <span className="w-6 h-6 rounded-full bg-[#7C3AED] text-white flex items-center justify-center"><Check className="w-3.5 h-3.5" /></span>}
              </div>
              <h3 className="font-semibold text-base">{localized.name || item.name}</h3>
              <p className="text-xs text-slate-500 mt-1 line-clamp-2">{localized.description || item.description}</p>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
};

const ONBOARDING_QUESTIONS = [
  { prompt: 'Qanday vazifalarni bajarishda ko‘proq zavq olasiz?', options: [
    ['Dasturlar, saytlar yoki ilovalar yaratish', ['Programming', 'Web Development']],
    ['Logotip, dizayn va vizual kontent yaratish', ['Graphic Design', 'UI/UX Design']],
    ['Ma’lumotni tahlil qilib natija chiqarish', ['Mathematics', 'Artificial Intelligence']],
    ['Insonlar va biznesni rivojlantirish', ['Business', 'Entrepreneurship']],
  ]},
  { prompt: 'Bepul vaqtlaringizda qaysi faoliyatga qiziqasiz?', options: [
    ['Texnologiya va yangi ilovalar', ['Programming', 'Engineering']],
    ['Chizma, foto yoki video', ['Graphic Design', 'Photography', 'Video Editing']],
    ['Eksperiment yoki fan', ['Science', 'Mathematics']],
    ['Loyiha yoki startap g‘oyalari', ['Entrepreneurship', 'Business']],
  ]},
  { prompt: 'Sizga qaysi ish muhiti yaqin?', options: [
    ['Kompyuter oldida fokusli ishlash', ['Programming', 'Artificial Intelligence']],
    ['Ijodiy jamoa bilan brainstorming', ['UI/UX Design', 'Graphic Design']],
    ['Tadqiqot, laboratoriya yoki o‘qish', ['Science', 'Mathematics']],
    ['Insonlar bilan aloqada va sotish', ['Business', 'Digital Marketing']],
  ]},
  { prompt: 'Jamoa loyihasida o‘zingizni qanday ko‘rasiz?', options: [
    ['Tizim va kodni qurish', ['Programming', 'Web Development']],
    ['Foydalanuvchi tajribasini loyihalash', ['UI/UX Design']],
    ['Ma’lumot va natijalarni tahlil qilish', ['Mathematics', 'Artificial Intelligence']],
    ['Strategiya va marketingni boshqarish', ['Business', 'Digital Marketing']],
  ]},
  { prompt: 'Qaysi ko‘nikma sizda kuchliroq?', options: [
    ['Mantiqiy va algoritmik fikrlash', ['Programming', 'Mathematics']],
    ['Estetik ko‘rish va ijod', ['Graphic Design', 'UI/UX Design']],
    ['Tadqiqot va kuzatuv', ['Science']],
    ['Muloqot, yetakchilik va sotuv', ['Business', 'Entrepreneurship']],
  ]},
  { prompt: 'Kelajakda qanday natija qoldirmoqchisiz?', options: [
    ['Katta foydalanuvchilar uchun mahsulot', ['Programming', 'Web Development', 'Mobile Development']],
    ['Kuchli brend yoki vizual madaniyat', ['Graphic Design', 'Digital Marketing']],
    ['Ilmiy kashfiyot yoki foydali g‘oya', ['Science', 'Mathematics', 'Artificial Intelligence']],
    ['O‘z biznesingiz yoki jamoangiz', ['Entrepreneurship', 'Business']],
  ]},
  { prompt: 'Qaysi turdagi topshiriqni tanlaysiz?', options: [
    ['Koddagi xatoni topish', ['Programming', 'Engineering']],
    ['Sahifa yoki mobil ekran dizayni', ['UI/UX Design', 'Graphic Design']],
    ['Hisobot va statistikani tayyorlash', ['Mathematics', 'Business']],
    ['Yangi mahsulot yoki kampaniyani boshlash', ['Entrepreneurship', 'Digital Marketing']],
  ]},
  { prompt: 'Nima o‘rganishni tezroq xohlaysiz?', options: [
    ['Dasturlash, sun’iy intellekt yoki kiberxavfsizlik', ['Programming', 'Artificial Intelligence']],
    ['Figma, dizayn va kontent yaratish', ['UI/UX Design', 'Graphic Design', 'Video Editing']],
    ['Statistika, tadqiqot va ilmiy tahlil', ['Mathematics', 'Science']],
    ['Marketing, menejment va tadbirkorlik', ['Business', 'Entrepreneurship', 'Digital Marketing']],
  ]},
];

const PERSONALIZED_QUESTION_BANK = [
  {
    tags: ['Programming', 'Web Development', 'Mobile Development', 'Artificial Intelligence'],
    prompt: 'Qaysi texnologik loyiha sizni ko‘proq qiziqtiradi?',
    options: [
      ['Mobil ilova yoki veb-sayt yaratish', ['Programming', 'Web Development', 'Mobile Development']],
      ['Sun’iy intellekt yoki avtomatlashtirish', ['Artificial Intelligence', 'Programming', 'Mathematics']],
      ['Kiberxavfsizlik va himoyalanish', ['Programming', 'Engineering']],
      ['O‘yin yoki interaktiv 3D loyiha', ['Programming', 'Engineering']],
    ],
  },
  {
    tags: ['Graphic Design', 'UI/UX Design', 'Photography', 'Video Editing'],
    prompt: 'Qaysi ijodiy ishni bajarib ko‘rishni xohlaysiz?',
    options: [
      ['Mobil ilova yoki sayt interfeysini loyihalash', ['UI/UX Design', 'Graphic Design']],
      ['Brend, logotip yoki plakat yaratish', ['Graphic Design', 'Photography']],
      ['Video montaj va vizual effekt', ['Video Editing', 'Graphic Design']],
      ['Foydalanuvchi tajribasini tadqiq qilish', ['UI/UX Design', 'Photography']],
    ],
  },
  {
    tags: ['Mathematics', 'Science', 'Artificial Intelligence'],
    prompt: 'Qanday ilmiy-tahliliy vazifa sizga yaqin?',
    options: [
      ['Ma’lumotlarni tahlil qilib grafik tayyorlash', ['Mathematics', 'Artificial Intelligence']],
      ['Eksperiment o‘tkazib natija olish', ['Science', 'Mathematics']],
      ['Model yoki algoritm yaratish', ['Artificial Intelligence', 'Programming']],
      ['Fizik hodisalar yoki tadqiqotlarni o‘rganish', ['Science', 'Engineering']],
    ],
  },
  {
    tags: ['Business', 'Entrepreneurship', 'Digital Marketing'],
    prompt: 'Yangi loyiha yoki biznesda siz qanday rolni afzal ko‘rasiz?',
    options: [
      ['G‘oya va strategiyani ishlab chiqish', ['Entrepreneurship', 'Business']],
      ['Mijozlar, sotuv va marketing', ['Digital Marketing', 'Business']],
      ['Jamoa va loyihani boshqarish', ['Business', 'Entrepreneurship']],
      ['Mahsulotni yaratish va sinovdan o‘tkazish', ['Programming', 'Digital Marketing']],
    ],
  },
  {
    tags: ['Engineering', 'Architecture', 'Science'],
    prompt: 'Qanday amaliy texnik muammoni yechishni yoqtirasiz?',
    options: [
      ['Robot, sensor yoki qurilma yaratish', ['Engineering', 'Programming']],
      ['Bino, makon yoki shahar loyihasi', ['Architecture', 'Engineering']],
      ['Energiya yoki tabiat tizimlari', ['Science', 'Engineering']],
      ['Laboratoriya tadqiqoti', ['Science', 'Mathematics']],
    ],
  },
  {
    tags: ['Photography', 'Video Editing', 'Graphic Design'],
    prompt: 'Vizual loyiha uchun sizning asosiy kuchingiz qaysi?',
    options: [
      ['Kadrlash, rang va yorug‘lik', ['Photography', 'Graphic Design']],
      ['Video va montaj', ['Video Editing', 'Photography']],
      ['Brending va dizayn tizimi', ['Graphic Design', 'UI/UX Design']],
      ['Sahna va kontentni rejalashtirish', ['Video Editing', 'Digital Marketing']],
    ],
  },
  {
    tags: ['Sports', 'Health', 'Engineering'],
    prompt: 'Qaysi faoliyatga jismonan yoki amaliy tarzda jalb bo‘lasiz?',
    options: [
      ['Sport, jamoaviy o‘yin va natija', ['Sports', 'Business']],
      ['Texnik sport asboblari yoki qurilmalar', ['Engineering', 'Sports']],
      ['Sog‘liq va mashg‘ulot statistikasini tahlil qilish', ['Science', 'Mathematics']],
      ['Jamoadagi hamkorlik va motivatsiya', ['Sports', 'Entrepreneurship']],
    ],
  },
  {
    tags: ['Architecture', 'Graphic Design', 'UI/UX Design'],
    prompt: 'Qanday makon yoki interfeysni loyihalash sizga yaqin?',
    options: [
      ['Uy, bino yoki shahar makoni', ['Architecture', 'Engineering']],
      ['Mobil yoki veb interfeys', ['UI/UX Design', 'Programming']],
      ['Brend va vizual identifikatsiya', ['Graphic Design', 'Digital Marketing']],
      ['Sustainable va ekologik dizayn', ['Architecture', 'Science']],
    ],
  },
];

const ONBOARDING_COPY_KEYS: Record<string, string> = {
  'Qanday vazifalarni bajarishda ko‘proq zavq olasiz?': 'q1',
  'Dasturlar, saytlar yoki ilovalar yaratish': 'q1o1',
  'Logotip, dizayn va vizual kontent yaratish': 'q1o2',
  'Ma’lumotni tahlil qilib natija chiqarish': 'q1o3',
  'Insonlar va biznesni rivojlantirish': 'q1o4',
  'Bepul vaqtlaringizda qaysi faoliyatga qiziqasiz?': 'q2',
  'Texnologiya va yangi ilovalar': 'q2o1',
  'Chizma, foto yoki video': 'q2o2',
  'Eksperiment yoki fan': 'q2o3',
  'Loyiha yoki startap g‘oyalari': 'q2o4',
  'Sizga qaysi ish muhiti yaqin?': 'q3',
  'Kompyuter oldida fokusli ishlash': 'q3o1',
  'Ijodiy jamoa bilan brainstorming': 'q3o2',
  'Tadqiqot, laboratoriya yoki o‘qish': 'q3o3',
  'Insonlar bilan aloqada va sotish': 'q3o4',
  'Jamoa loyihasida o‘zingizni qanday ko‘rasiz?': 'q4',
  'Tizim va kodni qurish': 'q4o1',
  'Foydalanuvchi tajribasini loyihalash': 'q4o2',
  'Ma’lumot va natijalarni tahlil qilish': 'q4o3',
  'Strategiya va marketingni boshqarish': 'q4o4',
  'Qaysi ko‘nikma sizda kuchliroq?': 'q5',
  'Mantiqiy va algoritmik fikrlash': 'q5o1',
  'Estetik ko‘rish va ijod': 'q5o2',
  'Tadqiqot va kuzatuv': 'q5o3',
  'Muloqot, yetakchilik va sotuv': 'q5o4',
  'Kelajakda qanday natija qoldirmoqchisiz?': 'q6',
  'Katta foydalanuvchilar uchun mahsulot': 'q6o1',
  'Kuchli brend yoki vizual madaniyat': 'q6o2',
  'Ilmiy kashfiyot yoki foydali g‘oya': 'q6o3',
  'O‘z biznesingiz yoki jamoangiz': 'q6o4',
  'Qaysi turdagi topshiriqni tanlaysiz?': 'q7',
  'Koddagi xatoni topish': 'q7o1',
  'Sahifa yoki mobil ekran dizayni': 'q7o2',
  'Hisobot va statistikani tayyorlash': 'q7o3',
  'Yangi mahsulot yoki kampaniyani boshlash': 'q7o4',
  'Nima o‘rganishni tezroq xohlaysiz?': 'q8',
  'Dasturlash, sun’iy intellekt yoki kiberxavfsizlik': 'q8o1',
  'Figma, dizayn va kontent yaratish': 'q8o2',
  'Statistika, tadqiqot va ilmiy tahlil': 'q8o3',
  'Marketing, menejment va tadbirkorlik': 'q8o4',
  'Qaysi texnologik loyiha sizni ko‘proq qiziqtiradi?': 'q9',
  'Mobil ilova yoki veb-sayt yaratish': 'q9o1',
  'Sun’iy intellekt yoki avtomatlashtirish': 'q9o2',
  'Kiberxavfsizlik va himoyalanish': 'q9o3',
  'O‘yin yoki interaktiv 3D loyiha': 'q9o4',
  'Qaysi ijodiy ishni bajarib ko‘rishni xohlaysiz?': 'q10',
  'Mobil ilova yoki sayt interfeysini loyihalash': 'q10o1',
  'Brend, logotip yoki plakat yaratish': 'q10o2',
  'Video montaj va vizual effekt': 'q10o3',
  'Foydalanuvchi tajribasini tadqiq qilish': 'q10o4',
  'Qanday ilmiy-tahliliy vazifa sizga yaqin?': 'q11',
  'Ma’lumotlarni tahlil qilib grafik tayyorlash': 'q11o1',
  'Eksperiment o‘tkazib natija olish': 'q11o2',
  'Model yoki algoritm yaratish': 'q11o3',
  'Fizik hodisalar yoki tadqiqotlarni o‘rganish': 'q11o4',
  'Yangi loyiha yoki biznesda siz qanday rolni afzal ko‘rasiz?': 'q12',
  'G‘oya va strategiyani ishlab chiqish': 'q12o1',
  'Mijozlar, sotuv va marketing': 'q12o2',
  'Jamoa va loyihani boshqarish': 'q12o3',
  'Mahsulotni yaratish va sinovdan o‘tkazish': 'q12o4',
  'Qanday amaliy texnik muammoni yechishni yoqtirasiz?': 'q13',
  'Robot, sensor yoki qurilma yaratish': 'q13o1',
  'Bino, makon yoki shahar loyihasi': 'q13o2',
  'Energiya yoki tabiat tizimlari': 'q13o3',
  'Laboratoriya tadqiqoti': 'q13o4',
  'Vizual loyiha uchun sizning asosiy kuchingiz qaysi?': 'q14',
  'Kadrlash, rang va yorug‘lik': 'q14o1',
  'Video va montaj': 'q14o2',
  'Brending va dizayn tizimi': 'q14o3',
  'Sahna va kontentni rejalashtirish': 'q14o4',
  'Qaysi faoliyatga jismonan yoki amaliy tarzda jalb bo‘lasiz?': 'q15',
  'Sport, jamoaviy o‘yin va natija': 'q15o1',
  'Texnik sport asboblari yoki qurilmalar': 'q15o2',
  'Sog‘liq va mashg‘ulot statistikasini tahlil qilish': 'q15o3',
  'Jamoadagi hamkorlik va motivatsiya': 'q15o4',
  'Qanday makon yoki interfeysni loyihalash sizga yaqin?': 'q16',
  'Uy, bino yoki shahar makoni': 'q16o1',
  'Mobil yoki veb interfeys': 'q16o2',
  'Brend va vizual identifikatsiya': 'q16o3',
  'Sustainable va ekologik dizayn': 'q16o4',
};

const buildPersonalizedQuestions = (selectedInterests: string[], customInterests: string[]) => {
  const interests = [...new Set([...selectedInterests, ...customInterests])];
  const ranked = PERSONALIZED_QUESTION_BANK
    .map((bank) => ({
      bank,
      score: bank.tags.filter((tag) => interests.some((interest) =>
        interest.toLowerCase().includes(tag.toLowerCase()) ||
        tag.toLowerCase().includes(interest.toLowerCase()),
      )).length,
    }))
    .sort((a, b) => b.score - a.score)
    .map(({ bank }) => bank);

  const specific = ranked.slice(0, 5).map((bank) => ({
    prompt: bank.prompt,
    options: bank.options,
  }));

  const remaining = ranked.slice(specific.length, 8);
  if (specific.length < 8) {
    specific.push(...remaining.map((bank) => ({
      prompt: bank.prompt,
      options: bank.options,
    })));
  }

  if (specific.length < 8) {
    for (const item of ONBOARDING_QUESTIONS) {
      if (specific.length >= 8) break;
      if (!specific.some((question) => question.prompt === item.prompt)) {
        specific.push({
          prompt: item.prompt,
          options: item.options as [string, string[]][],
        });
      }
    }
  }

  return specific.slice(0, 8);
};

export const OnboardingQuizPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { notify } = useNotification();
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [careers, setCareers] = useState<any[]>([]);
  const [finished, setFinished] = useState(false);
  const [loading, setLoading] = useState(false);
  const localizeQuestionCopy = (text: string | string[]) => {
    const copy = Array.isArray(text) ? text.join(', ') : text;
    const key = ONBOARDING_COPY_KEYS[copy];
    return key ? t(`ui.onboarding.${key}`) : copy;
  };
  const [questions, setQuestions] = useState<(typeof ONBOARDING_QUESTIONS)[number][]>(ONBOARDING_QUESTIONS);

  useEffect(() => {
    api.get('/students/profile').then((res) => {
      const profile = res.data || {};
      setQuestions(buildPersonalizedQuestions(
        profile.selectedInterests || [],
        profile.customInterests || [],
      ) as (typeof ONBOARDING_QUESTIONS)[number][]);
    }).catch(() => {
      setQuestions(ONBOARDING_QUESTIONS);
    });
  }, []);

  const finishQuiz = async (finalAnswers: Record<number, number>) => {
    setLoading(true);
    try {
      const scores: Record<string, number> = {};
      questions.forEach((question, questionIndex) => {
        const selected = question.options[finalAnswers[questionIndex]];
        const interests = selected?.[1] as string[] | undefined;
        interests?.forEach((interest) => { scores[interest] = (scores[interest] || 0) + 1; });
      });
      const topInterests = Object.entries(scores).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([interest]) => interest);
      await api.post('/interests/select', { selectedInterests: topInterests, customInterests: [] });
      const res = await api.post(`/careers/recommend?lang=${i18n.language}`);
      setCareers((res.data.recommendations || []).slice(0, 5));
      setFinished(true);
    } catch {
      notify(t('ui.interests.analysisFailed'), 'error');
    } finally {
      setLoading(false);
    }
  };

  const next = () => {
    if (answers[index] === undefined) return;
    if (index === 7) finishQuiz(answers);
    else setIndex((prev) => prev + 1);
  };

  if (finished) {
    return (
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="glass-card p-6 text-center">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#7C3AED] to-[#2563EB] text-white mx-auto flex items-center justify-center"><Compass className="w-7 h-7" /></div>
          <h1 className="mt-4 text-2xl font-bold">{t('ui.interests.recommendedCareersTitle')}</h1>
          <p className="mt-2 text-sm text-slate-500">{t('ui.interests.recommendationsSubtitle')}</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {careers.map((career, idx) => (
            <div key={career._id || career.careerSlug || idx} className="glass-card p-5">
              <div className="flex items-start justify-between gap-3">
                <h2 className="font-bold">{career.careerTitle || career.title}</h2>
                {career.matchScore && (
                  <span className="text-xs font-bold text-emerald-500">
                    {t('ui.interests.match', { score: career.matchScore })}
                  </span>
                )}
              </div>
              <p className="mt-2 text-sm text-slate-500">{career.rationale || career.description}</p>
            </div>
          ))}
        </div>
        <button onClick={() => navigate('/careers')} className="gradient-btn w-full h-12 inline-flex items-center justify-center gap-2">
          {t('ui.interests.viewCareers')} <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    );
  }

  const question = questions[index];
  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">{t('ui.interests.analysisTitle')}</h1>
        <span className="text-sm font-semibold text-[#7C3AED]">{index + 1} / 8</span>
      </div>
      <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
        <div className="h-full bg-gradient-to-r from-[#7C3AED] to-[#2563EB] transition-all" style={{ width: `${((index + 1) / 8) * 100}%` }} />
      </div>
      <div className="glass-card p-6 space-y-5">
        <h2 className="text-lg font-bold">{localizeQuestionCopy(question.prompt)}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {question.options.map((option, optionIndex) => (
            <button
              key={optionIndex}
              onClick={() => setAnswers((prev) => ({ ...prev, [index]: optionIndex }))}
              className={`p-4 rounded-xl border text-left text-sm transition-all ${answers[index] === optionIndex ? 'border-[#7C3AED] bg-[#7C3AED]/10 ring-1 ring-[#7C3AED]' : 'border-slate-200 dark:border-slate-800 hover:border-[#7C3AED]/50'}`}
            >
              {localizeQuestionCopy(option[0])}
            </button>
          ))}
        </div>
        <button onClick={next} disabled={answers[index] === undefined || loading} className="gradient-btn w-full h-12">
          {index === 7 ? t('ui.interests.finish') : t('ui.interests.next')}
          {loading
            ? t('ui.interests.analyzing')
            : index === 7
              ? t('ui.interests.viewResult')
              : t('ui.interests.nextQuestion')}
        </button>
      </div>
    </div>
  );
};
