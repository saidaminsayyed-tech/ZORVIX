import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Mic, Square, Play, Pause, Volume2, Trash2, Send } from 'lucide-react';
import { api } from '../../services/api';
import { useNotification } from '../../contexts/NotificationContext';

export const VoiceInterviewPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { notify } = useNotification();

  const [subject, setSubject] = useState('Frontend Development');
  const [difficulty, setDifficulty] = useState('Beginner');
  const [interview, setInterview] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  const [textAnswer, setTextAnswer] = useState('');
  const [recording, setRecording] = useState(false);
  const [loading, setLoading] = useState(false);
  const [lastAudioBase64, setLastAudioBase64] = useState('');
  const interviewStatusKey = (status: string) => {
    if (status === 'active') return 'active';
    if (status === 'paused') return 'paused';
    if (status === 'completed') return 'completed';
    return 'inProgress';
  };
  const levelLabel = (level: string) => {
    const levelKey: Record<string, string> = {
      Beginner: 'ui.levels.beginner',
      Elementary: 'ui.levels.elementary',
      Intermediate: 'ui.levels.intermediate',
      Advanced: 'ui.levels.advanced',
    };
    return levelKey[level] ? t(levelKey[level]) : level;
  };

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);

  const loadHistory = async () => {
    const res = await api.get('/voice-interview/history');
    setHistory(res.data);
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const playQuestionAudio = (base64: string, fallbackText?: string) => {
    if (base64) {
      const audio = new Audio(`data:audio/mpeg;base64,${base64}`);
      audio.play().catch(() => undefined);
    } else if (fallbackText && 'speechSynthesis' in window) {
      const utter = new SpeechSynthesisUtterance(fallbackText);
      window.speechSynthesis.speak(utter);
    }
  };

  const startInterview = async () => {
    setLoading(true);
    try {
      const res = await api.post('/voice-interview/start', {
        subject,
        difficulty,
        language: i18n.language,
      });
      setInterview(res.data.interview);
      setMessages([res.data.firstMessage]);
      const b64 = res.data.tts?.audioBase64 || '';
      setLastAudioBase64(b64);
      playQuestionAudio(b64, res.data.firstMessage.text);
      loadHistory();
    } catch {
      notify(t('ui.voice.startFailed'), 'error');
    } finally {
      setLoading(false);
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => chunksRef.current.push(e.data);
      recorder.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        stream.getTracks().forEach((tr) => tr.stop());
        await submitVoiceBlob(blob);
      };
      recorder.start();
      mediaRecorderRef.current = recorder;
      setRecording(true);
    } catch {
      notify(t('ui.voice.microphoneDenied'), 'error');
    }
  };

  const stopRecording = () => {
    mediaRecorderRef.current?.stop();
    setRecording(false);
  };

  const submitVoiceBlob = async (blob: Blob) => {
    if (!interview) return;
    setLoading(true);
    const form = new FormData();
    form.append('audio', blob, 'answer.webm');
    try {
      const res = await api.post(`/voice-interview/${interview._id}/answer`, form);
      setMessages((prev) => [...prev, res.data.studentMessage, res.data.aiMessage]);
      const b64 = res.data.tts?.audioBase64 || '';
      setLastAudioBase64(b64);
      playQuestionAudio(b64, res.data.aiMessage.text);
    } catch {
      notify(t('ui.voice.processFailed'), 'error');
    } finally {
      setLoading(false);
    }
  };

  const submitTextAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!interview || !textAnswer.trim()) return;
    setLoading(true);
    try {
      const res = await api.post(`/voice-interview/${interview._id}/answer`, { text: textAnswer });
      setMessages((prev) => [...prev, res.data.studentMessage, res.data.aiMessage]);
      setTextAnswer('');
      const b64 = res.data.tts?.audioBase64 || '';
      setLastAudioBase64(b64);
      playQuestionAudio(b64, res.data.aiMessage.text);
    } catch {
      notify(t('ui.voice.submitFailed'), 'error');
    } finally {
      setLoading(false);
    }
  };

  const endInterview = async () => {
    if (!interview) return;
    setLoading(true);
    try {
      const res = await api.post(`/voice-interview/${interview._id}/end`);
      setInterview(res.data.interview);
      notify(t('ui.voice.completed'), 'success');
      loadHistory();
    } finally {
      setLoading(false);
    }
  };

  const deleteAudio = async (id: string) => {
    await api.delete(`/voice-interview/${id}/audio`);
    notify(t('ui.voice.recordingsDeleted'), 'success');
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold flex items-center gap-2">
        <Mic className="w-6 h-6 text-[#7C3AED]" /> {t('voice.title')}
      </h1>

      <div className="glass-card p-5 flex flex-wrap items-end gap-4">
        <div className="flex-1 min-w-[200px]">
          <label className="block text-xs font-medium mb-1">{t('ui.voice.subject')}</label>
          <input
            type="text"
            value={subject === 'Frontend Development' ? t('ui.voice.defaultSubject') : subject}
            onChange={(e) => setSubject(e.target.value)}
            className="input-field"
          />
        </div>
        <div className="w-44">
          <label className="block text-xs font-medium mb-1">{t('ui.voice.difficulty')}</label>
          <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} className="input-field">
            <option value="Beginner">{t('ui.voice.beginner')}</option>
            <option value="Elementary">{t('ui.voice.elementary')}</option>
            <option value="Intermediate">{t('ui.voice.intermediate')}</option>
            <option value="Advanced">{t('ui.voice.advanced')}</option>
          </select>
        </div>
        <button onClick={startInterview} disabled={loading} className="gradient-btn text-sm inline-flex items-center gap-1.5">
          <Play className="w-4 h-4" /> {t('voice.start')}
        </button>
      </div>

      {interview && (
        <div className="glass-card p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h2 className="font-bold">{interview.subject} ({interview.difficulty})</h2>
              <p className="text-xs text-slate-500">
                {t('ui.voice.status')}: {t(`ui.voice.statusValues.${interviewStatusKey(interview.status)}`)}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => playQuestionAudio(lastAudioBase64, messages.filter((m) => m.sender === 'ai').pop()?.text)}
                className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1"
              >
                <Volume2 className="w-3.5 h-3.5" /> {t('voice.replay')}
              </button>
              <button
                onClick={() => api.post(`/voice-interview/${interview._id}/pause`).then((r) => setInterview(r.data))}
                className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1"
              >
                <Pause className="w-3.5 h-3.5" /> {t('voice.pause')}
              </button>
              <button onClick={endInterview} className="px-3 py-2 rounded-xl bg-rose-500/15 text-rose-500 text-xs font-semibold">
                {t('voice.end')}
              </button>
            </div>
          </div>

          <div className="space-y-3 max-h-96 overflow-y-auto">
            {messages.map((m, i) => (
              <div key={i} className={`p-3.5 rounded-xl text-sm ${m.sender === 'ai' ? 'bg-slate-100 dark:bg-[#0B1020]' : 'bg-[#7C3AED]/10'}`}>
                <span className="text-xs font-bold uppercase text-[#7C3AED] block mb-1">
                  {m.sender === 'ai' ? t('ui.voice.interviewer') : t('ui.voice.you')}
                </span>
                <p>{m.text}</p>
                {m.analysisFeedback && (
                  <p className="text-xs text-slate-500 mt-1.5">
                    {t('ui.voice.score')}: {m.turnScore}% — {m.analysisFeedback}
                  </p>
                )}
              </div>
            ))}
          </div>

          {interview.status !== 'completed' && (
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={recording ? stopRecording : startRecording}
                className={`px-4 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 ${
                  recording ? 'bg-rose-500 text-white animate-pulse' : 'bg-[#7C3AED]/15 text-[#7C3AED]'
                }`}
              >
                {recording ? <Square className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                {recording ? t('voice.stopRecord') : t('voice.record')}
              </button>
              <form onSubmit={submitTextAnswer} className="flex-1 flex gap-2">
                <input
                  type="text"
                  value={textAnswer}
                  onChange={(e) => setTextAnswer(e.target.value)}
                  placeholder={t('ui.voice.typeAnswerPlaceholder')}
                  className="input-field"
                />
                <button type="submit" disabled={loading} className="gradient-btn px-4">
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          )}

          {interview.report && (
            <div className="p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 space-y-2">
              <div className="flex justify-between items-center">
                <h3 className="font-bold text-lg">{t('voice.report')}: {interview.report.overallScore}%</h3>
                <button
                  onClick={() => deleteAudio(interview._id)}
                  className="text-xs text-rose-500 inline-flex items-center gap-1 hover:underline"
                >
                  <Trash2 className="w-3.5 h-3.5" /> {t('voice.deleteAudio')}
                </button>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">{interview.report.previousComparison}</p>
              <p className="text-xs">
                {t('ui.voice.nextLevel')}: <strong>{levelLabel(interview.report.recommendedNextLevel)}</strong>
              </p>
              <ul className="list-disc pl-5 text-xs space-y-1">
                {interview.report.improvementRecommendations?.map((r: string, idx: number) => <li key={idx}>{r}</li>)}
              </ul>
            </div>
          )}
        </div>
      )}

      <div className="glass-card p-5">
        <h2 className="font-semibold mb-3">{t('ui.voice.history')}</h2>
        <div className="space-y-2">
          {history.map((h) => (
            <div key={h._id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-[#0B1020]/50 text-sm">
              <div>
                <span className="font-semibold">{h.subject}</span> ({levelLabel(h.difficulty)})
              </div>
              <span className="text-xs font-bold text-[#7C3AED]">
                {h.report
                  ? `${h.report.overallScore}%`
                  : t(`ui.voice.statusValues.${interviewStatusKey(h.status)}`)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
