import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  BookOpen,
  Plus,
  Lock,
  CheckCircle2,
  Send,
  Sparkles,
  ClipboardCheck,
  Code2,
  Volume2,
  Square,
} from 'lucide-react';
import { api } from '../../services/api';
import { useNotification } from '../../contexts/NotificationContext';
import { playAISpeech, stopAISpeech } from '../../services/speech';

const LEARNING_SUBJECTS = ['English', 'Mathematics'] as const;
type LearningSubject = (typeof LEARNING_SUBJECTS)[number];
const LEARNING_LEVELS = ['Beginner', 'Elementary', 'Intermediate', 'Advanced'] as const;
type LearningLevel = (typeof LEARNING_LEVELS)[number];

const isLearningSubject = (value: string) =>
  LEARNING_SUBJECTS.some((name) => name.toLowerCase() === value.trim().toLowerCase());

export const LessonsPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { notify } = useNotification();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [paths, setPaths] = useState<any[]>([]);
  const [lessons, setLessons] = useState<any[]>([]);
  const [activeLesson, setActiveLesson] = useState<any>(null);
  const [lessonUsesFallback, setLessonUsesFallback] = useState(false);
  const [loadingLesson, setLoadingLesson] = useState(false);
  const [subjectStatuses, setSubjectStatuses] = useState<any[]>([]);
  const [placement, setPlacement] = useState<any>(null);
  const [placementSubject, setPlacementSubject] = useState<'English' | 'Mathematics' | null>(null);
  const [placementAnswer, setPlacementAnswer] = useState('');
  const [englishLevel, setEnglishLevel] = useState<LearningLevel | ''>('');
  const [hubBusy, setHubBusy] = useState(false);
  const [learningRequest, setLearningRequest] = useState('');

  const [showCreate, setShowCreate] = useState(false);
  const [subject, setSubject] = useState(() => {
    const requestedSubject = searchParams.get('subject')?.trim().toLowerCase();
    return LEARNING_SUBJECTS.find((name) => name.toLowerCase() === requestedSubject) || 'English';
  });
  const [learningGoal, setLearningGoal] = useState('');
  const [knowledgeLevel, setKnowledgeLevel] = useState('Beginner');
  const [creating, setCreating] = useState(false);

  const [askInput, setAskInput] = useState('');
  const [aiReply, setAiReply] = useState('');
  const [asking, setAsking] = useState(false);
  const [speaking, setSpeaking] = useState<string | null>(null);

  const getSubjectLabel = (value: string) => {
    if (value === 'English') return t('lessons.learnEnglish');
    if (value === 'Mathematics') return t('lessons.learnMathematics');
    return value;
  };
  const getLevelLabel = (value: string) => {
    const levelKeys: Record<string, string> = {
      Beginner: 'ui.levels.beginner',
      Elementary: 'ui.levels.elementary',
      Intermediate: 'ui.levels.intermediate',
      Advanced: 'ui.levels.advanced',
    };
    return levelKeys[value] ? t(levelKeys[value]) : value;
  };

  const toggleSpeech = async (target: string, text: string) => {
    if (speaking === target) {
      stopAISpeech();
      setSpeaking(null);
      return;
    }
    setSpeaking(target);
    try {
      await playAISpeech(text, i18n.language);
    } catch {
      notify(t('ui.lessons.speechError'), 'error');
    } finally {
      setSpeaking(null);
    }
  };

  const loadSubjectStatuses = async () => {
    const res = await api.get('/learning/subjects');
    setSubjectStatuses(res.data);
    const englishStatus = res.data.find((item: any) => item.subject === 'English');
    if (englishStatus?.placementStatus === 'completed') {
      setEnglishLevel(englishStatus.level);
    }
    return res.data as any[];
  };

  const hasSubjectLevel = (
    subjectName: LearningSubject,
    statuses = subjectStatuses,
  ) =>
    statuses.find((item) => item.subject === subjectName)?.placementStatus === 'completed';
  const hasBothPlacements = (statuses = subjectStatuses) =>
    LEARNING_SUBJECTS.every((name) => hasSubjectLevel(name, statuses));

  const loadPathsAndLessons = async () => {
    const [pRes, lRes, sRes] = await Promise.all([
      api.get('/learning/paths'),
      api.get('/lessons'),
      api.get('/learning/subjects'),
    ]);
    const supportedPaths = pRes.data.filter((path: any) => isLearningSubject(path.subject));
    const supportedLessons = lRes.data.filter((lesson: any) => isLearningSubject(lesson.subject));
    const supportedStatuses = sRes.data.filter((status: any) => isLearningSubject(status.subject));
    setPaths(supportedPaths);
    setLessons(supportedLessons);
    setSubjectStatuses(supportedStatuses);
    const englishStatus = supportedStatuses.find((item: any) => item.subject === 'English');
    if (englishStatus?.placementStatus === 'completed') {
      setEnglishLevel(englishStatus.level);
    }
    if (supportedLessons.length > 0 && !activeLesson) {
      const firstAvailable = supportedLessons.find((lesson: any) =>
        hasSubjectLevel(lesson.subject, supportedStatuses),
      );
      if (firstAvailable) openLesson(firstAvailable._id);
    } else if (
      isLearningSubject(searchParams.get('subject') || '') &&
      supportedPaths.length === 0
    ) {
      setShowCreate(true);
    }
  };

  useEffect(() => {
    loadPathsAndLessons();
  }, []);

  const openLesson = async (id: string) => {
    const lesson = lessons.find((item) => item._id === id);
    if (lesson && !isLearningSubject(lesson.subject)) return;
    if (lesson && !hasSubjectLevel(lesson.subject)) {
      notify(
        lesson.subject === 'English'
          ? t('lessons.englishLevelRequired')
          : t('lessons.mathematicsLevelRequired'),
        'error',
      );
      return;
    }
    setLoadingLesson(true);
    setAiReply('');
    try {
      const res = await api.get(`/lessons/${id}?lang=${i18n.language}`);
      setActiveLesson(res.data.lesson);
      setLessonUsesFallback(res.data.lesson.generationMode === 'fallback');
    } catch {
      notify(t('ui.lessons.loadFailed'), 'error');
    } finally {
      setLoadingLesson(false);
    }
  };

  const handleCreatePath = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasSubjectLevel(subject)) {
      notify(
        subject === 'English'
          ? t('lessons.englishLevelRequired')
          : t('lessons.mathematicsLevelRequired'),
        'error',
      );
      return;
    }
    setCreating(true);
    try {
      const res = await api.post('/learning/paths', {
        subject,
        learningGoal: learningGoal || t('ui.lessons.goalPlaceholder'),
        knowledgeLevel,
        language: i18n.language,
      });
      notify(t('ui.lessons.pathCreated'), 'success');
      setShowCreate(false);
      await loadPathsAndLessons();
      if (res.data.lessons?.[0]?._id) {
        openLesson(res.data.lessons[0]._id);
      }
    } catch {
      notify(t('ui.lessons.pathFailed'), 'error');
    } finally {
      setCreating(false);
    }
  };

  const handleStartPlacement = async (target: 'English' | 'Mathematics') => {
    if (
      target === 'Mathematics' &&
      subjectStatuses.find((status) => status.subject === 'English')?.placementStatus !== 'completed'
    ) {
      notify(t('lessons.englishLevelRequired'), 'error');
      return;
    }
    setHubBusy(true);
    setPlacementAnswer('');
    try {
      const res = await api.post('/learning/placement/start', {
        subject: target,
        language: i18n.language,
      });
      setPlacementSubject(target);
      setPlacement(res.data);
    } catch {
      notify(t('ui.lessons.placementStartFailed'), 'error');
    } finally {
      setHubBusy(false);
    }
  };

  const generateSubjectLesson = async (target: LearningSubject) => {
    const res = await api.post('/learning/lessons/generate', {
      subject: target,
      learningRequest: learningRequest.trim(),
      language: i18n.language,
    });
    const newLesson = {
      ...res.data.lesson,
      progress: { status: 'not_started', timeSpentMinutes: 0 },
    };
    setLessons((current) => [
      newLesson,
      ...current.filter((item) => item._id !== newLesson._id),
    ]);
    setActiveLesson(newLesson);
    setLessonUsesFallback(
      res.data.lesson.generationMode === 'fallback' || Boolean(res.data.isMock),
    );
    if (res.data.examError) {
      notify(t('lessons.examUnavailable'), 'error');
    } else {
      notify(t('lessons.examReady'), 'success');
    }
  };

  const handleSaveEnglishLevel = async () => {
    if (!englishLevel) return;
    setHubBusy(true);
    try {
      try {
        await api.post('/learning/placement/english-level', {
          level: englishLevel,
          language: i18n.language,
        });
        const statuses = await loadSubjectStatuses();
        if (!hasSubjectLevel('English', statuses)) {
          throw new Error('English level was not saved');
        }
        notify(t('lessons.levelSaved'), 'success');
      } catch {
        notify(t('ui.lessons.levelSaveFailed'), 'error');
        return;
      }

      try {
        await generateSubjectLesson('English');
        setLearningRequest('');
        await loadSubjectStatuses();
      } catch {
        notify(t('ui.lessons.generationFailed'), 'error');
      }
    } finally {
      setHubBusy(false);
    }
  };

  const handlePlacementAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!placementSubject || !placement?.question || !placementAnswer.trim()) return;
    setHubBusy(true);
    try {
      const res = await api.post('/learning/placement/answer', {
        subject: placementSubject,
        questionId: placement.question.id,
        answer: placementAnswer,
        language: i18n.language,
      });
      setPlacement(res.data);
      setPlacementAnswer('');
      if (res.data.status === 'completed') {
        await loadSubjectStatuses();
        notify(
          `${getSubjectLabel(placementSubject)}: ${getLevelLabel(res.data.result.level)}`,
          'success',
        );
      }
    } catch {
      notify(t('ui.lessons.answerSaveFailed'), 'error');
    } finally {
      setHubBusy(false);
    }
  };

  const handleGenerateSubjectLesson = async (
    choice: LearningSubject | 'both' | 'recommend',
  ) => {
    setHubBusy(true);
    try {
      let targets: LearningSubject[];
      if (choice === 'both') {
        targets = ['English', 'Mathematics'];
      } else if (choice === 'recommend') {
        const recommendation = await api.get('/learning/recommendation', {
          params: { language: i18n.language },
        });
        targets = [recommendation.data.subject];
      } else {
        targets = [choice];
      }

      const missingLevel = targets.find((target) => !hasSubjectLevel(target));
      if (missingLevel) {
        notify(
          missingLevel === 'English'
            ? t('lessons.englishLevelRequired')
            : t('lessons.mathematicsLevelRequired'),
          'error',
        );
        return;
      }

      for (const target of targets) {
        await generateSubjectLesson(target);
      }
      setLearningRequest('');
      await loadSubjectStatuses();
    } catch {
      notify(t('ui.lessons.generationFailed'), 'error');
    } finally {
      setHubBusy(false);
    }
  };

  const handleAskAi = async (mode: 'ask' | 'explain_differently' = 'ask') => {
    if (!activeLesson) return;
    const q = mode === 'explain_differently' ? 'Please explain this topic differently with a simpler analogy.' : askInput.trim();
    if (!q) return;
    setAsking(true);
    try {
      const res = await api.post(`/lessons/${activeLesson._id}/ask`, {
        question: q,
        mode,
        language: i18n.language,
      });
      setAiReply(res.data.content);
      if (mode === 'ask') setAskInput('');
    } catch {
      notify(t('ui.lessons.teacherFailed'), 'error');
    } finally {
      setAsking(false);
    }
  };

  const handleComplete = async () => {
    if (!activeLesson) return;
    try {
      await api.post(`/lessons/${activeLesson._id}/complete`, { timeSpentMinutes: 20 });
      notify(t('ui.lessons.completed'), 'success');
      loadPathsAndLessons();
    } catch {
      notify(t('ui.lessons.completionFailed'), 'error');
    }
  };

  const handleTakeTest = () => {
    if (!activeLesson) return;
    navigate(`/tests?lessonId=${activeLesson._id}`);
  };

  const recentSubjectLessons = subjectStatuses
    .flatMap((status) =>
      (status.lessons || []).map((lesson: any) => ({ ...lesson, subject: status.subject })),
    )
    .sort(
      (left: any, right: any) =>
        new Date(right.createdAt || 0).getTime() - new Date(left.createdAt || 0).getTime(),
    )
    .slice(0, 6);
  const visibleLessons = lessons.filter(
    (lesson) =>
      isLearningSubject(lesson.subject) &&
      hasSubjectLevel(lesson.subject),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-[#7C3AED]" /> {t('lessons.title')}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {paths[0]?.aiEvaluationSummary || t('ui.lessons.pathSummaryPlaceholder')}
          </p>
        </div>
        <button onClick={() => setShowCreate(!showCreate)} className="gradient-btn text-sm inline-flex items-center gap-1.5">
          <Plus className="w-4 h-4" /> {t('lessons.createPath')}
        </button>
      </div>

      <section className="glass-card p-5 sm:p-6 space-y-5 border border-[#7C3AED]/20">
        <div>
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#7C3AED]" /> {t('lessons.hubTitle')}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {t('lessons.hubDescription')}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {(['English', 'Mathematics'] as const).map((name) => {
            const status = subjectStatuses.find((item) => item.subject === name);
            const assessed = status?.placementStatus === 'completed';
            const isEnglish = name === 'English';
            const englishLevelSelected = subjectStatuses.find(
              (item) => item.subject === 'English',
            )?.placementStatus === 'completed';
            const isCurrentPlacement = placementSubject === name && placement?.status === 'in_progress';
            return (
              <div key={name} className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold">{name}</h3>
                    <p className="text-xs text-slate-500 mt-1">
                      {isEnglish ? t('lessons.englishLevel') : t('lessons.placement')}:{' '}
                      {assessed ? getLevelLabel(status.level) : t('lessons.notAssessed')}
                    </p>
                  </div>
                  {!isEnglish && !assessed && (
                    <button
                      type="button"
                      onClick={() => handleStartPlacement(name)}
                      disabled={hubBusy}
                      className="gradient-btn text-xs"
                    >
                      {status?.placementStatus === 'in_progress'
                        ? t('lessons.resumeAssessment')
                        : t('lessons.startAssessment')}
                    </button>
                  )}
                </div>
                {isEnglish && (
                  <div className="flex flex-wrap items-end gap-2">
                    <label className="flex-1 min-w-[180px] text-xs font-medium">
                      {t('lessons.chooseEnglishLevel')}
                      <select
                        value={englishLevel}
                        onChange={(event) => {
                          const selectedLevel = LEARNING_LEVELS.find(
                            (level) => level === event.target.value,
                          );
                          setEnglishLevel(selectedLevel || '');
                        }}
                        className="input-field mt-1"
                      >
                        <option value="" disabled>{t('lessons.chooseEnglishLevel')}</option>
                        {LEARNING_LEVELS.map((level) => (
                          <option key={level} value={level}>{getLevelLabel(level)}</option>
                        ))}
                      </select>
                    </label>
                    <button
                      type="button"
                      onClick={handleSaveEnglishLevel}
                      disabled={hubBusy || !englishLevel}
                      className="gradient-btn text-xs"
                    >
                      {t('lessons.saveLevel')}
                    </button>
                  </div>
                )}
                {!isEnglish && !englishLevelSelected && (
                  <p className="text-xs text-slate-500">{t('lessons.englishLevelRequired')}</p>
                )}
                {assessed && status.assessmentSummary && (
                  <p className="text-xs text-slate-600 dark:text-slate-300">{status.assessmentSummary}</p>
                )}
                {assessed && (status.strengths?.length > 0 || status.weakTopics?.length > 0) && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <p className="font-semibold text-emerald-600 dark:text-emerald-400">
                        {t('lessons.strengths')}
                      </p>
                      <p className="text-slate-500 mt-1">{status.strengths?.join(', ') || '—'}</p>
                    </div>
                    <div>
                      <p className="font-semibold text-amber-600 dark:text-amber-400">
                        {t('lessons.weaknesses')}
                      </p>
                      <p className="text-slate-500 mt-1">{status.weakTopics?.join(', ') || '—'}</p>
                    </div>
                  </div>
                )}
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-500">
                  <span>{t('lessons.completedLessons')}: {status?.completedLessons || 0}</span>
                  <span>
                    {t('lessons.examAverage')}: {status?.averageExamScore == null ? '—' : `${status.averageExamScore}%`}
                  </span>
                </div>
                {isCurrentPlacement && placement?.question && (
                  <form onSubmit={handlePlacementAnswer} className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>{getLevelLabel(placement.question.difficulty)} • {placement.question.topic}</span>
                      <span>
                        {t('lessons.assessmentProgress', {
                          current: placement.answeredCount + 1,
                          total: placement.totalQuestions,
                        })}
                      </span>
                    </div>
                    <p className="text-sm font-medium">{placement.question.prompt}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {placement.question.options.map((option: string) => (
                        <label
                          key={option}
                          className={`flex items-center gap-2 rounded-lg border p-2.5 text-sm cursor-pointer ${
                            placementAnswer === option
                              ? 'border-[#7C3AED] bg-[#7C3AED]/10'
                              : 'border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          <input
                            type="radio"
                            name={`placement-${name}`}
                            value={option}
                            checked={placementAnswer === option}
                            onChange={() => setPlacementAnswer(option)}
                          />
                          {option}
                        </label>
                      ))}
                    </div>
                    <button
                      type="submit"
                      disabled={hubBusy || !placementAnswer}
                      className="gradient-btn text-sm"
                    >
                      {hubBusy ? t('app.loading') : t('lessons.answerNext')}
                    </button>
                  </form>
                )}
                {placementSubject === name && placement?.status === 'completed' && placement.result && (
                  <p className="text-sm rounded-lg bg-emerald-500/10 p-3">
                    <span className="font-semibold">{getLevelLabel(placement.result.level)}.</span> {placement.result.summary}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {hasSubjectLevel('English') ? (
          <div className="space-y-3 border-t border-slate-200 dark:border-slate-800 pt-4">
            <div>
              <h3 className="font-semibold">{t('lessons.mentorQuestion')}</h3>
              <input
                type="text"
                maxLength={180}
                value={learningRequest}
                onChange={(event) => setLearningRequest(event.target.value)}
                placeholder={t('lessons.mentorHint')}
                className="input-field mt-2"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={hubBusy || !hasSubjectLevel('English')}
                onClick={() => handleGenerateSubjectLesson('English')}
                className="gradient-btn text-sm"
              >
                {t('lessons.learnEnglish')}
              </button>
              <button
                type="button"
                disabled={hubBusy || !hasSubjectLevel('Mathematics')}
                onClick={() => handleGenerateSubjectLesson('Mathematics')}
                className="gradient-btn text-sm"
              >
                {t('lessons.learnMathematics')}
              </button>
              <button
                type="button"
                disabled={hubBusy || !hasBothPlacements()}
                onClick={() => handleGenerateSubjectLesson('both')}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-sm"
              >
                {t('lessons.learnBoth')}
              </button>
              <button
                type="button"
                disabled={hubBusy || !hasBothPlacements()}
                onClick={() => handleGenerateSubjectLesson('recommend')}
                className="px-4 py-2 rounded-xl border border-[#7C3AED]/40 text-[#7C3AED] dark:text-[#A78BFA] text-sm"
              >
                {t('lessons.recommendSubject')}
              </button>
            </div>
            {hubBusy && <p className="text-sm text-slate-500">{t('lessons.generatingLesson')}</p>}
          </div>
        ) : (
          <p className="rounded-lg bg-amber-500/10 px-3 py-2 text-sm text-amber-700 dark:text-amber-300">
            {t('lessons.englishLevelRequired')}
          </p>
        )}

        {recentSubjectLessons.length > 0 && (
          <div className="border-t border-slate-200 dark:border-slate-800 pt-4">
            <h3 className="font-semibold text-sm mb-2">{t('lessons.lessonHistory')}</h3>
            <div className="flex flex-wrap gap-2">
              {recentSubjectLessons.map((lesson: any) => (
                <button
                  type="button"
                  key={lesson._id}
                  onClick={() => openLesson(lesson._id)}
                  className="rounded-lg border border-slate-200 dark:border-slate-800 px-3 py-2 text-left text-xs hover:border-[#7C3AED]"
                >
                  <span className="font-semibold">{getSubjectLabel(lesson.subject)}</span> · {lesson.title}
                  <span className="block text-slate-500 mt-1">
                    {lesson.progress?.status === 'completed' ? '✓ ' : ''}{getLevelLabel(lesson.difficulty)}
                  </span>
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => navigate('/tests')}
              className="mt-3 text-xs font-semibold text-[#7C3AED] dark:text-[#A78BFA] underline"
            >
              {t('lessons.availableExams')}
            </button>
          </div>
        )}
      </section>

      {showCreate && (
        <form onSubmit={handleCreatePath} className="glass-card p-6 space-y-4 border-[#7C3AED]/30">
          <h2 className="font-semibold text-lg">{t('lessons.createPath')}</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">{t('lessons.subject')}</label>
              <select
                required
                value={subject}
                onChange={(e) => {
                  const selectedSubject = LEARNING_SUBJECTS.find((name) => name === e.target.value);
                  if (selectedSubject) setSubject(selectedSubject);
                }}
                className="input-field"
              >
                <option value="English">{t('lessons.learnEnglish')}</option>
                <option value="Mathematics">{t('lessons.learnMathematics')}</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">{t('lessons.goal')}</label>
              <input
                type="text"
                required
                value={learningGoal}
                onChange={(e) => setLearningGoal(e.target.value)}
                placeholder={t('ui.lessons.goalPlaceholder')}
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">{t('lessons.level')}</label>
              <select value={knowledgeLevel} onChange={(e) => setKnowledgeLevel(e.target.value)} className="input-field">
                <option value="Beginner">{t('ui.levels.beginner')}</option>
                {LEARNING_LEVELS.slice(1).map((level) => (
                  <option key={level} value={level}>
                    {t(`ui.levels.${level.toLowerCase()}`)}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowCreate(false)} className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-sm">
              {t('app.cancel')}
            </button>
            <button type="submit" disabled={creating} className="gradient-btn text-sm">
              {creating ? t('app.loading') : t('app.create')}
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="space-y-2 max-h-[750px] overflow-y-auto pr-1">
          {visibleLessons.map((l) => {
            const isCompleted = l.progress?.status === 'completed';
            const isActive = activeLesson?._id === l._id;
            return (
              <button
                key={l._id}
                disabled={!l.isUnlocked}
                onClick={() => openLesson(l._id)}
                className={`w-full text-left glass-card p-3.5 transition-all flex items-center justify-between gap-2 ${
                  isActive ? 'ring-2 ring-[#7C3AED] dark:ring-[#8B5CF6]' : ''
                } ${!l.isUnlocked ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <div className="min-w-0">
                  <p className="text-[11px] text-slate-400">{getSubjectLabel(l.subject)} • #{l.order}</p>
                  <p className="text-sm font-semibold truncate">{l.title}</p>
                </div>
                {!l.isUnlocked ? (
                  <Lock className="w-4 h-4 text-slate-400 shrink-0" />
                ) : isCompleted ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                ) : null}
              </button>
            );
          })}
          {visibleLessons.length === 0 && (
            <div className="glass-card p-5 text-sm text-slate-500">
              {t('ui.lessons.noLessons', { action: t('lessons.createPath') })}
            </div>
          )}
        </div>

        <div className="lg:col-span-3 space-y-5">
          {loadingLesson ? (
            <div className="glass-card p-8 text-center">{t('app.loading')}</div>
          ) : activeLesson ? (
            <div className="glass-card p-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[#7C3AED]/10 text-[#7C3AED] dark:text-[#8B5CF6]">
                    {getSubjectLabel(activeLesson.subject)} • {getLevelLabel(activeLesson.difficulty)}
                  </span>
                  <h2 className="text-2xl font-bold mt-2">{activeLesson.title}</h2>
                  {lessonUsesFallback && (
                    <p className="text-xs text-amber-600 dark:text-amber-400 mt-2">
                      {t('lessons.aiFallback')}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button onClick={handleComplete} className="px-4 py-2 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-sm font-semibold hover:bg-emerald-500/25">
                    ✓ {t('lessons.markCompleted')}
                  </button>
                  <button onClick={handleTakeTest} className="gradient-btn text-sm inline-flex items-center gap-1.5">
                    <ClipboardCheck className="w-4 h-4" /> {
                      isLearningSubject(activeLesson.subject)
                        ? t('lessons.optionalExam')
                        : t('lessons.takeTest')
                    }
                  </button>
                </div>
              </div>

              <div>
                <h3 className="font-semibold text-sm mb-2">{t('lessons.objectives')}</h3>
                <ul className="list-disc pl-5 text-sm text-slate-600 dark:text-slate-300 space-y-1">
                  {activeLesson.objectives?.map((o: string, i: number) => <li key={i}>{o}</li>)}
                </ul>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-semibold text-sm">{t('lessons.theory')}</h3>
                  <button
                    onClick={() => toggleSpeech('lesson', `${activeLesson.title}. ${activeLesson.theoreticalExplanation || ''}`)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7C3AED] dark:text-[#8B5CF6]"
                  >
                    {speaking === 'lesson' ? <Square className="w-3.5 h-3.5" /> : <Volume2 className="w-4 h-4" />}
                    {speaking === 'lesson' ? t('ui.chat.stop') : t('ui.chat.readAloud')}
                  </button>
                </div>
                <p className="text-sm leading-relaxed whitespace-pre-line text-slate-700 dark:text-slate-200">
                  {activeLesson.theoreticalExplanation}
                </p>
              </div>

              {activeLesson.practicalExamples?.length > 0 && (
                <div>
                  <h3 className="font-semibold text-sm mb-2">{t('lessons.examples')}</h3>
                  <div className="space-y-2">
                    {activeLesson.practicalExamples.map((ex: string, i: number) => (
                      <div key={i} className="p-3 rounded-xl bg-slate-50 dark:bg-[#0B1020]/60 text-sm">
                        {ex}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeLesson.codeExamples?.length > 0 && (
                <div>
                  <h3 className="font-semibold text-sm mb-2 flex items-center gap-1.5">
                    <Code2 className="w-4 h-4 text-[#7C3AED]" /> {t('lessons.codeExamples')}
                  </h3>
                  {activeLesson.codeExamples.map((c: any, i: number) => (
                    <div key={i} className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 mb-3">
                      <pre className="p-4 bg-slate-900 text-slate-100 text-xs overflow-x-auto">{c.code}</pre>
                      <p className="p-3 text-xs text-slate-500 bg-slate-50 dark:bg-[#0B1020]">{c.explanation}</p>
                    </div>
                  ))}
                </div>
              )}

              {activeLesson.interactiveExercises?.length > 0 && (
                <div>
                  <h3 className="font-semibold text-sm mb-2">{t('lessons.exercises')}</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {activeLesson.interactiveExercises.map((ex: any, i: number) => (
                      <div key={i} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800">
                        <p className="text-sm font-medium">{ex.prompt}</p>
                        <p className="text-xs text-slate-500 mt-1">{t('ui.lessons.hint')}: {ex.hint}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeLesson.qaItems?.length > 0 && (
                <div>
                  <h3 className="font-semibold text-sm mb-2">{t('lessons.qa')}</h3>
                  <div className="space-y-2">
                    {activeLesson.qaItems.map((qa: any, i: number) => (
                      <div key={i} className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0B1020]/60">
                        <p className="text-sm font-semibold">{t('ui.lessons.question')}: {qa.question}</p>
                        <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{t('ui.lessons.answer')}: {qa.answer}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="p-4 rounded-xl bg-[#7C3AED]/10 border border-[#7C3AED]/20">
                <h3 className="font-semibold text-sm mb-1">{t('lessons.summary')}</h3>
                <p className="text-sm">{activeLesson.summary}</p>
              </div>

              {/* Ask AI Teacher */}
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-sm flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-[#7C3AED]" /> {t('lessons.askAi')}
                  </h3>
                  <button
                    onClick={() => handleAskAi('explain_differently')}
                    disabled={asking}
                    className="text-xs font-semibold text-[#7C3AED] dark:text-[#8B5CF6] hover:underline"
                  >
                    {t('lessons.explainDifferently')}
                  </button>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={askInput}
                    onChange={(e) => setAskInput(e.target.value)}
                    placeholder={t('ui.lessons.askPlaceholder')}
                    className="input-field"
                  />
                  <button onClick={() => handleAskAi('ask')} disabled={asking} className="gradient-btn px-4">
                    <Send className="w-4 h-4" />
                  </button>
                </div>
                {aiReply && (
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0B1020]/70 text-sm whitespace-pre-line">
                    {aiReply}
                    <button
                      onClick={() => toggleSpeech('teacher-reply', aiReply)}
                      className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-[#7C3AED] dark:text-[#8B5CF6]"
                    >
                      {speaking === 'teacher-reply' ? <Square className="w-3.5 h-3.5" /> : <Volume2 className="w-4 h-4" />}
                      {speaking === 'teacher-reply' ? t('ui.chat.stop') : t('ui.lessons.listenReply')}
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};
