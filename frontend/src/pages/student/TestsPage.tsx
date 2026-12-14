import React, { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ClipboardCheck, RotateCcw, CheckCircle2, XCircle, Sparkles } from 'lucide-react';
import { api } from '../../services/api';
import { useNotification } from '../../contexts/NotificationContext';

export const TestsPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { notify } = useNotification();
  const [params] = useSearchParams();
  const lessonId = params.get('lessonId');
  const assessmentId = params.get('assessmentId');

  const [assessment, setAssessment] = useState<any>(null);
  const [questions, setQuestions] = useState<any[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [availableExams, setAvailableExams] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const subjectLabel = (subject: string) => {
    if (subject === 'English') return t('lessons.learnEnglish');
    if (subject === 'Mathematics') return t('lessons.learnMathematics');
    return subject;
  };

  const loadHistory = async () => {
    const res = await api.get('/assessments/history');
    setHistory(res.data);
  };

  const loadAvailableExams = async () => {
    const res = await api.get('/assessments');
    setAvailableExams(res.data);
  };

  const openAssessment = async (id: string) => {
    setLoading(true);
    setResult(null);
    setAnswers({});
    try {
      const res = await api.get(`/assessments/${id}`);
      setAssessment(res.data.assessment);
      setQuestions(res.data.questions);
    } catch {
      notify(t('ui.tests.loadFailed'), 'error');
    } finally {
      setLoading(false);
    }
  };

  const generateTest = async (targetLessonId: string) => {
    setLoading(true);
    setResult(null);
    setAnswers({});
    try {
      const existing = await api.get('/assessments', { params: { lessonId: targetLessonId } });
      if (existing.data.length > 0) {
        const saved = await api.get(`/assessments/${existing.data[0]._id}`);
        setAssessment(saved.data.assessment);
        setQuestions(saved.data.questions);
        return;
      }
      const res = await api.post('/assessments/generate', {
        lessonId: targetLessonId,
        questionCount: 6,
        language: i18n.language,
      });
      setAssessment(res.data.assessment);
      setQuestions(res.data.questions);
      await loadAvailableExams();
    } catch {
      notify(t('ui.tests.generateFailed'), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
    loadAvailableExams();
    if (assessmentId) {
      openAssessment(assessmentId);
      return;
    }
    if (lessonId) {
      generateTest(lessonId);
    }
  }, [lessonId, assessmentId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assessment) return;
    setLoading(true);
    try {
      const res = await api.post(`/assessments/${assessment._id}/submit`, { answers });
      setResult(res.data);
      notify(t('ui.tests.scored', { score: res.data.attempt.scorePercent }), 'success');
      loadHistory();
    } catch {
      notify(t('ui.tests.submitFailed'), 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <ClipboardCheck className="w-6 h-6 text-[#7C3AED]" /> {t('tests.title')}
        </h1>
        {lessonId && (
          <button onClick={() => generateTest(lessonId)} className="gradient-btn text-sm inline-flex items-center gap-1.5">
            <RotateCcw className="w-4 h-4" /> {t('tests.retake')}
          </button>
        )}
        {assessment && (
          <button
            onClick={() => {
              setAssessment(null);
              setQuestions([]);
              setAnswers({});
              setResult(null);
            }}
            className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-sm"
          >
            {t('tests.available')}
          </button>
        )}
      </div>

      {loading && <div className="glass-card p-8 text-center">{t('app.loading')}</div>}

      {!loading && !assessment && !result && (
        <div className="glass-card p-5 space-y-3">
          <h2 className="font-semibold">{t('tests.available')}</h2>
          {availableExams.length === 0 ? (
            <p className="text-sm text-slate-500">{t('lessons.noAvailableExams')}</p>
          ) : (
            <div className="space-y-2">
              {availableExams.map((exam) => (
                <div
                  key={exam._id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-[#0B1020]/50"
                >
                  <div>
                    <p className="font-medium text-sm">{exam.title}</p>
                    <p className="text-xs text-slate-500">
                      {subjectLabel(exam.subject)} · {exam.questionCount} {t('ui.tests.questions')}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openAssessment(exam._id)}
                    className="gradient-btn text-sm"
                  >
                    {t('tests.startExam')}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {!loading && assessment && !result && (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="glass-card p-5">
            <h2 className="font-bold text-lg">{assessment.title}</h2>
            <p className="text-xs text-slate-500">{questions.length} {t('ui.tests.questions')}</p>
          </div>

          {questions.map((q, idx) => (
            <div key={q._id} className="glass-card p-5 space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-xs font-semibold uppercase text-[#7C3AED]">
                  Q{idx + 1} • {q.type.replace('_', ' ')}
                </span>
                <span className="text-xs text-slate-400">{q.topicTag}</span>
              </div>
              <p className="font-medium text-sm">{q.prompt}</p>
              {q.codeSnippet && (
                <pre className="p-3 rounded-xl bg-slate-900 text-slate-100 text-xs overflow-x-auto">
                  {q.codeSnippet}
                </pre>
              )}
              <div className="space-y-2">
                {q.options?.length > 0 ? (
                  q.options.map((opt: string, oIdx: number) => (
                    <label
                      key={oIdx}
                      className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
                        answers[q._id] === opt
                          ? 'border-[#7C3AED] bg-[#7C3AED]/10'
                          : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <input
                        type="radio"
                        name={q._id}
                        value={opt}
                        checked={answers[q._id] === opt}
                        onChange={() => setAnswers((prev) => ({ ...prev, [q._id]: opt }))}
                      />
                      <span className="text-sm">{opt}</span>
                    </label>
                  ))
                ) : (
                  <input
                    type="text"
                    value={answers[q._id] || ''}
                    onChange={(e) => setAnswers((prev) => ({ ...prev, [q._id]: e.target.value }))}
                    placeholder={t('ui.tests.answerPlaceholder')}
                    className="input-field"
                  />
                )}
              </div>
            </div>
          ))}

          <button type="submit" className="gradient-btn px-8 py-3">
            {t('tests.submitTest')}
          </button>
        </form>
      )}

      {result && (
        <div className="glass-card p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h2 className="text-xl font-bold">
                {t('tests.score')}: {result.attempt.scorePercent}% ({result.attempt.correctCount}/{result.attempt.totalQuestions})
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">{result.attempt.recommendation}</p>
            </div>
            {result.unlockedNextLessonId ? (
              <Link to="/lessons" className="gradient-btn text-sm inline-flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" /> {t('ui.tests.continue')}
              </Link>
            ) : lessonId ? (
              <button onClick={() => generateTest(lessonId)} className="gradient-btn text-sm">
                {t('tests.retake')}
              </button>
            ) : null}
          </div>

          {result.attempt.weakTopics?.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold mb-2">{t('tests.weakTopics')}</h3>
              <div className="flex flex-wrap gap-2">
                {result.attempt.weakTopics.map((w: string, i: number) => (
                  <span key={i} className="px-3 py-1 rounded-full text-xs bg-amber-500/15 text-amber-500 font-medium">
                    {w}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-3">
            {result.attempt.detailedResults?.map((r: any, i: number) => (
              <div key={i} className="p-4 rounded-xl bg-slate-50 dark:bg-[#0B1020]/60 space-y-1">
                <div className="flex items-center gap-2 font-medium text-sm">
                  {r.isCorrect ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  ) : (
                    <XCircle className="w-4 h-4 text-rose-500 shrink-0" />
                  )}
                  <span>{r.prompt}</span>
                </div>
                <p className="text-xs text-slate-500">
                  {t('ui.tests.yourAnswer')}: {r.userAnswer || '—'} | {t('ui.tests.correctAnswer')}: {r.correctAnswer}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300">{r.explanation}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="glass-card p-5">
        <h2 className="font-semibold mb-3">{t('tests.history')}</h2>
        {history.length === 0 ? (
          <p className="text-sm text-slate-500">
            {t('ui.tests.noAttempts')}{' '}
            <Link to="/lessons" className="text-[#7C3AED] underline">{t('ui.tests.lessonsLink')}</Link>{' '}
            {t('ui.tests.takeLessonTest')}
          </p>
        ) : (
          <div className="space-y-2">
            {history.map((h) => (
              <div key={h._id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-[#0B1020]/50 text-sm">
                <div>
                  <span className="font-semibold">{h.scorePercent}%</span> — {h.correctCount}/{h.totalQuestions} {t('ui.tests.correctCount')}
                  <p className="text-xs text-slate-500">{h.recommendation}</p>
                </div>
                <span className="text-xs text-slate-400">
                  {new Date(h.createdAt).toLocaleDateString(i18n.resolvedLanguage || i18n.language)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
