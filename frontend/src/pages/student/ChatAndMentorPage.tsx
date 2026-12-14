import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Bot, MessageSquare, Plus, Send, Trash2, Volume2, Square } from 'lucide-react';
import { api } from '../../services/api';
import { useNotification } from '../../contexts/NotificationContext';
import { playAISpeech, stopAISpeech } from '../../services/speech';

export const ChatAndMentorPage: React.FC<{ mode: 'chat' | 'mentor' }> = ({ mode }) => {
  const { t, i18n } = useTranslation();
  const { notify } = useNotification();
  const [conversations, setConversations] = useState<any[]>([]);
  const [activeConv, setActiveConv] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [aiDemoMode, setAiDemoMode] = useState(false);

  const toggleSpeech = async (id: string, text: string) => {
    if (speakingId === id) {
      stopAISpeech();
      setSpeakingId(null);
      return;
    }
    setSpeakingId(id);
    try {
      await playAISpeech(text, i18n.language);
    } catch {
      notify(t('ui.chat.speechError'), 'error');
    } finally {
      setSpeakingId(null);
    }
  };

  const loadConversations = async () => {
    const res = await api.get('/conversations', { params: { mode } });
    setConversations(res.data);
    if (res.data.length > 0 && !activeConv) {
      selectConversation(res.data[0]._id);
    }
  };

  useEffect(() => {
    setActiveConv(null);
    setMessages([]);
    loadConversations();
  }, [mode]);

  const selectConversation = async (id: string) => {
    const res = await api.get(`/conversations/${id}`);
    setActiveConv(res.data.conversation);
    setMessages(res.data.messages);
  };

  const createNew = async () => {
    const res = await api.post('/conversations', {
      title: mode === 'mentor' ? t('nav.mentor') : t('nav.chat'),
      mode,
      language: i18n.language,
    });
    setConversations((prev) => [res.data, ...prev]);
    setActiveConv(res.data);
    setMessages([]);
  };

  const sendMsg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    setSending(true);
    try {
      let convId = activeConv?._id;
      if (!convId) {
        const created = await api.post('/conversations', {
          title: input.slice(0, 40),
          mode,
          language: i18n.language,
        });
        convId = created.data._id;
        setActiveConv(created.data);
        setConversations((prev) => [created.data, ...prev]);
      }
      const res = await api.post(`/conversations/${convId}/messages`, {
        content: input,
        language: i18n.language,
      });
      setAiDemoMode(Boolean(res.data.isMock));
      setMessages((prev) => [...prev, res.data.userMessage, res.data.assistantMessage]);
      setInput('');
    } catch {
      notify(t('ui.chat.sendFailed'), 'error');
    } finally {
      setSending(false);
    }
  };

  const deleteConv = async (id: string) => {
    await api.delete(`/conversations/${id}`);
    setConversations((prev) => prev.filter((c) => c._id !== id));
    if (activeConv?._id === id) {
      setActiveConv(null);
      setMessages([]);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          {mode === 'mentor' ? (
            <Bot className="w-6 h-6 text-[#7C3AED]" />
          ) : (
            <MessageSquare className="w-6 h-6 text-[#3B82F6]" />
          )}
          {mode === 'mentor' ? t('nav.mentor') : t('nav.chat')}
        </h1>
        <button onClick={createNew} className="gradient-btn text-sm inline-flex items-center gap-1.5">
          <Plus className="w-4 h-4" /> {t('ui.chat.new')}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-5 h-[650px]">
        <div className="glass-card p-3 space-y-2 overflow-y-auto">
          {conversations.map((c) => (
            <div
              key={c._id}
              onClick={() => selectConversation(c._id)}
              className={`p-3 rounded-xl cursor-pointer flex items-center justify-between gap-2 text-sm ${
                activeConv?._id === c._id
                  ? 'bg-[#7C3AED]/15 text-[#7C3AED] dark:text-[#8B5CF6] font-semibold'
                  : 'hover:bg-slate-100 dark:hover:bg-slate-800/50'
              }`}
            >
              <span className="truncate">{c.title}</span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  deleteConv(c._id);
                }}
                className="text-slate-400 hover:text-rose-500"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>

        <div className="glass-card lg:col-span-3 flex flex-col overflow-hidden">
          {aiDemoMode && (
            <div className="mx-4 mt-4 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-300">
              {t('ui.chat.demoMode')}
            </div>
          )}
          <div className="flex-1 p-5 overflow-y-auto space-y-4">
            {messages.length === 0 && (
              <div className="text-center text-slate-400 mt-20 text-sm">
                {mode === 'mentor'
                  ? t('ui.chat.mentorEmpty')
                  : t('ui.chat.chatEmpty')}
              </div>
            )}
            {messages.map((m) => (
              <div
                key={m._id}
                className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm whitespace-pre-line ${
                    m.role === 'user'
                      ? 'bg-gradient-to-r from-[#7C3AED] to-[#2563EB] text-white'
                      : 'bg-slate-100 dark:bg-[#0B1020] text-slate-800 dark:text-slate-200'
                  }`}
                >
                  {m.content}
                  {m.role === 'assistant' && (
                    <button
                      onClick={() => toggleSpeech(m._id, m.content)}
                      className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-[#7C3AED] dark:text-[#A78BFA]"
                      aria-label={speakingId === m._id ? t('ui.chat.stopSpeaking') : t('ui.chat.readAloud')}
                    >
                      {speakingId === m._id ? <Square className="w-3.5 h-3.5" /> : <Volume2 className="w-4 h-4" />}
                      {speakingId === m._id ? t('ui.chat.stop') : t('ui.chat.listen')}
                    </button>
                  )}
                </div>
              </div>
            ))}
            {sending && (
              <div className="text-xs text-slate-400 animate-pulse">{t('ui.chat.thinking')}</div>
            )}
          </div>

          <form onSubmit={sendMsg} className="p-4 border-t border-slate-200 dark:border-slate-800 flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={mode === 'mentor' ? t('ui.chat.mentorPlaceholder') : t('ui.chat.messagePlaceholder')}
              className="input-field"
            />
            <button type="submit" disabled={sending} className="gradient-btn px-4">
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
