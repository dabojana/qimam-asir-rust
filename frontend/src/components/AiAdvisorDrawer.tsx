import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  Sparkles,
  Send,
  KeyRound,
  ArrowLeft,
} from 'lucide-react';
import { PROPERTIES, PropertyItem } from '../data/asirData';
import { AiChatMessage, askAsirAdvisor } from '../utils/aiEngine';
import { formatShortPrice } from '../utils/spatialUtils';

interface AiAdvisorDrawerProps {
  open: boolean;
  onClose: () => void;
  initialPrompt?: string;
  onOpenProperty: (property: PropertyItem) => void;
  darkMode: boolean;
}

const QUICK_PROMPTS = [
  'أبحث عن فيلا جبلية بإطلالة ضباب في النماص أو بلسمر بميزانية 3 مليون',
  'قارن العائد السياحي بين رجال ألمع وبلحمر وتنومة',
  'كم ضريبة التصرفات العقارية للمسكن الأول في السعودية؟',
  'ما أفضل الأحياء السكنية في أبها القريبة من المطار؟',
];

export const AiAdvisorDrawer: React.FC<AiAdvisorDrawerProps> = ({
  open,
  onClose,
  initialPrompt,
  onOpenProperty,
  darkMode,
}) => {
  const [messages, setMessages] = useState<AiChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'أهلاً بك في المستشار العقاري الذكي لمنصة قمم عسير. اسألني عن أسعار الأحياء في أبها ورجال ألمع وبلحمر وبلسمر والنماص وتنومة، أو قارن العائد الاستثماري، أو اطلب ترشيحاً دقيقاً يناسب ميزانيتك.',
      timestamp: 'الآن',
    },
  ]);
  const [input, setInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [showKeyConfig, setShowKeyConfig] = useState(false);
  const [geminiKey, setGeminiKey] = useState(() => localStorage.getItem('qimam_gemini_key') ?? '');

  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (open && initialPrompt) {
      handleSend(initialPrompt);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialPrompt]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isThinking]);

  const handleSend = async (textOverride?: string) => {
    const query = (textOverride ?? input).trim();
    if (!query || isThinking) return;

    const now = new Date().toLocaleTimeString('ar-SA', {
      hour: '2-digit',
      minute: '2-digit',
    });

    const userMsg: AiChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: query,
      timestamp: now,
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!textOverride) setInput('');
    setIsThinking(true);

    const reply = await askAsirAdvisor(query, geminiKey);

    const aiMsg: AiChatMessage = {
      id: `a-${Date.now()}`,
      role: 'assistant',
      content: reply.content,
      recommendedIds: reply.recommendedIds,
      timestamp: new Date().toLocaleTimeString('ar-SA', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };

    setMessages((prev) => [...prev, aiMsg]);
    setIsThinking(false);
  };

  if (!open) return null;

  const renderFormattedText = (text: string) => {
    const parts = text.split(/(\*\*[^*]+\*\*)/g);
    return parts.map((part, idx) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <strong key={idx} className="font-extrabold">
            {part.slice(2, -2)}
          </strong>
        );
      }
      return <React.Fragment key={idx}>{part}</React.Fragment>;
    });
  };

  return (
    <div
      className="fixed inset-0 z-[1200] flex justify-end bg-[#04140F]/50 backdrop-blur-[3px]"
      onClick={onClose}
    >
      <aside
        onClick={(e) => e.stopPropagation()}
        className={`flex h-full w-full max-w-md flex-col border-r shadow-2xl ${
          darkMode
            ? 'border-emerald-900 bg-[#061510] text-emerald-50'
            : 'border-emerald-200/80 bg-[#F5FAF7] text-[#0A1F18]'
        }`}
      >
        {/* Header */}
        <div
          className={`flex items-center justify-between border-b px-5 py-4 ${
            darkMode ? 'border-emerald-900 bg-[#0B221B]' : 'border-emerald-100 bg-white'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-300 via-emerald-400 to-green-400 text-emerald-950 shadow-md shadow-emerald-400/35">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-display text-base font-black">
                المستشار العقاري الذكي
              </h3>
              <p className="text-xs text-slate-500">
                خبير أبها ورجال ألمع والنماص وتنومة وعسير
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowKeyConfig((v) => !v)}
              title="ربط مفتاح Gemini API (اختياري)"
              className={`inline-flex h-8 w-8 items-center justify-center rounded-full border transition-colors cursor-pointer ${
                geminiKey
                  ? 'border-emerald-400 bg-emerald-100 text-emerald-800'
                  : darkMode
                    ? 'border-emerald-800 text-emerald-300 hover:bg-emerald-950'
                    : 'border-emerald-200 text-slate-500 hover:bg-emerald-50'
              }`}
            >
              <KeyRound className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-emerald-50 dark:hover:bg-emerald-950 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Optional Gemini API Key Bar */}
        {showKeyConfig && (
          <div
            className={`border-b px-4 py-3 text-xs space-y-2 ${
              darkMode ? 'border-emerald-900 bg-[#081A14]' : 'border-emerald-100 bg-emerald-50/70'
            }`}
          >
            <p className="font-bold text-slate-600 dark:text-emerald-200">
              يعمل المستشار فوراً بمحرك ذكاء عسير المدمج. يمكنك اختيارياً إضافة مفتاح Gemini API لتفعيل الردود السحابية الحية:
            </p>
            <div className="flex gap-2">
              <input
                type="password"
                value={geminiKey}
                onChange={(e) => {
                  setGeminiKey(e.target.value);
                  localStorage.setItem('qimam_gemini_key', e.target.value);
                }}
                placeholder="AIza..."
                className={`flex-1 rounded-full border px-3 py-1.5 text-xs outline-none ${
                  darkMode
                    ? 'border-emerald-800 bg-[#0B221B] text-white'
                    : 'border-emerald-200 bg-white text-[#0A1F18]'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowKeyConfig(false)}
                className="rounded-full bg-gradient-to-l from-emerald-400 to-green-400 px-4 py-1.5 font-extrabold text-emerald-950 cursor-pointer"
              >
                حفظ
              </button>
            </div>
          </div>
        )}

        {/* Messages Stream */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((msg) => {
            const recs = (msg.recommendedIds ?? [])
              .map((id) => PROPERTIES.find((p) => p.id === id))
              .filter((p): p is PropertyItem => Boolean(p));

            return (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === 'user' ? 'items-start' : 'items-end'
                }`}
              >
                <div
                  className={`max-w-[90%] rounded-3xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line shadow-sm ${
                    msg.role === 'user'
                      ? 'bg-gradient-to-l from-emerald-400 to-green-400 text-emerald-950 font-semibold rounded-br-md'
                      : darkMode
                        ? 'bg-[#0B221B] border border-emerald-900/70 text-emerald-50 rounded-bl-md'
                        : 'bg-white border border-emerald-950/[0.07] text-[#0A1F18] rounded-bl-md'
                  }`}
                >
                  {renderFormattedText(msg.content)}
                </div>

                {/* Clickable Recommended Property Cards */}
                {recs.length > 0 && (
                  <div className="mt-2 w-[90%] space-y-1.5">
                    {recs.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenProperty(p);
                        }}
                        className={`flex w-full items-center justify-between gap-2 rounded-2xl border p-3 text-right text-xs transition-all hover:border-emerald-400 cursor-pointer ${
                          darkMode
                            ? 'border-emerald-900 bg-[#0B221B] text-emerald-50'
                            : 'border-emerald-200/80 bg-white text-[#0A1F18]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="font-bold text-emerald-600 dark:text-emerald-400">
                            {p.cityName} · عائد {p.expectedRoiPct}%
                          </div>
                          <div className="truncate font-display font-extrabold">{p.title}</div>
                        </div>
                        <div className="shrink-0 flex items-center gap-1 font-extrabold tabular-nums">
                          <span>{formatShortPrice(p.price)}</span>
                          <ArrowLeft className="h-3.5 w-3.5 text-emerald-500" />
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                <span className="mt-1 px-1 text-[10px] text-slate-400">
                  {msg.timestamp}
                </span>
              </div>
            );
          })}

          {isThinking && (
            <div className="flex justify-end">
              <div className="rounded-2xl border border-emerald-200 bg-white px-4 py-2.5 text-xs font-bold text-emerald-700 animate-pulse dark:border-emerald-900 dark:bg-[#0B221B] dark:text-emerald-300">
                جارٍ تحليل بيانات مؤشر العدل ومرتفعات عسير...
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Quick Prompts + Composer */}
        <div
          className={`border-t p-4 space-y-3 ${
            darkMode ? 'border-emerald-900 bg-[#0B221B]' : 'border-emerald-100 bg-white'
          }`}
        >
          <div className="flex flex-wrap gap-1.5">
            {QUICK_PROMPTS.map((qp) => (
              <button
                key={qp}
                type="button"
                onClick={() => handleSend(qp)}
                className={`rounded-full border px-3.5 py-1.5 text-[11px] font-semibold text-right transition-colors cursor-pointer ${
                  darkMode
                    ? 'border-emerald-900 bg-[#071813] text-emerald-200 hover:border-emerald-500 hover:text-white'
                    : 'border-emerald-200/80 bg-[#F4FBF7] text-slate-700 hover:border-emerald-400 hover:bg-emerald-50'
                }`}
              >
                {qp}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="اسأل عن عقارات النماص أو أبها أو الأسعار..."
              className={`flex-1 rounded-full border px-4 py-3 text-sm outline-none transition-colors ${
                darkMode
                  ? 'border-emerald-800 bg-[#071813] text-white placeholder:text-emerald-200/40 focus:border-emerald-400'
                  : 'border-emerald-200/80 bg-[#F4FBF7] text-[#0A1F18] placeholder:text-slate-400 focus:border-emerald-400 focus:bg-white'
              }`}
            />
            <button
              type="submit"
              disabled={!input.trim() || isThinking}
              aria-label="إرسال"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-l from-emerald-400 to-green-400 text-emerald-950 shadow-md shadow-emerald-400/35 transition-all hover:brightness-105 disabled:opacity-40 cursor-pointer"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      </aside>
    </div>
  );
};
