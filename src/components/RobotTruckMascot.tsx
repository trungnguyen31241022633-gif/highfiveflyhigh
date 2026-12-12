import React, { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { MessageSquare, Send, X, Sparkles, Minimize2 } from 'lucide-react';
import { UI_COPY, type Lang } from '../i18n';

interface RobotTruckMascotProps {
  lang: Lang;
  householdName?: string;
  nextPickupSummary?: string;
  onNavigateTab?: (tab: 'scanner' | 'tracker' | 'rewards') => void;
}

interface ChatMessage {
  id: string;
  sender: 'bot' | 'user';
  text: string;
}

export const RobotTruckMascot: React.FC<RobotTruckMascotProps> = ({
  lang,
  householdName,
  nextPickupSummary,
  onNavigateTab,
}) => {
  const t = UI_COPY[lang].mascot;
  const [isOpen, setIsOpen] = useState(true);
  const [isMinimized, setIsMinimized] = useState(false);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-1',
      sender: 'bot',
      text: t.initialGreeting,
    },
  ]);

  // Keep initial greeting synced if language switches before user chats
  useEffect(() => {
    setMessages((prev) => {
      return prev.map((m) => {
        if (m.id === 'welcome-1') {
          return { ...m, text: UI_COPY[lang].mascot.initialGreeting };
        }
        if (m.id === 'welcome-auth' && householdName) {
          return {
            ...m,
            text: `${UI_COPY[lang].mascot.authGreetingPrefix} ${householdName} ${UI_COPY[lang].mascot.authGreetingSuffix}`,
          };
        }
        return m;
      });
    });
  }, [lang, householdName]);

  useEffect(() => {
    if (householdName) {
      setMessages((prev) => {
        if (prev.some((m) => m.id === 'welcome-auth')) return prev;
        return [
          ...prev,
          {
            id: 'welcome-auth',
            sender: 'bot',
            text: `${t.authGreetingPrefix} ${householdName} ${t.authGreetingSuffix}`,
          },
        ];
      });
    }
  }, [householdName, t.authGreetingPrefix, t.authGreetingSuffix]);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || sending) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');

    if (
      (trimmed === 'Check next pickup' || trimmed === 'Xem lịch thu gom tới') &&
      nextPickupSummary
    ) {
      setMessages((prev) => [
        ...prev,
        {
          id: `bot-${Date.now()}`,
          sender: 'bot',
          text:
            lang === 'vi'
              ? `Chuyến xe thu gom tiếp theo của bạn dự kiến vào ${nextPickupSummary}. Nhớ rửa ráo rác tái chế trước giờ gom nhé!`
              : `Your next collection is scheduled for ${nextPickupSummary}. Remember to keep recyclables rinsed and dry!`,
        },
      ]);
      if (onNavigateTab) onNavigateTab('tracker');
      return;
    }

    setSending(true);
    try {
      const res = await fetch('/api/mascot/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          householdName: householdName || (lang === 'vi' ? 'Cư dân' : 'Visitor'),
          lang,
        }),
      });
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        {
          id: `bot-${Date.now()}`,
          sender: 'bot',
          text:
            res.ok && data.ok && data.reply
              ? data.reply
              : data.message ||
                (lang === 'vi'
                  ? 'Không thể kết nối EcoBot-01 lúc này.'
                  : 'Unable to reach EcoBot-01 right now. Please try again.'),
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `bot-${Date.now()}`,
          sender: 'bot',
          text:
            lang === 'vi'
              ? 'Kết nối tới trạm bị gián đoạn nhẹ, bạn thử gửi lại nhé!'
              : 'Signal hiccup from the eco-depot, but I am still rolling! Try asking again in a moment.',
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const quickPrompts = householdName ? t.quickAuth : t.quickGuest;

  return (
    <div className="fixed bottom-4 left-4 z-40 flex flex-col items-start max-w-[calc(100vw-2rem)]">
      <AnimatePresence mode="wait">
        {isOpen && !isMinimized && (
          <motion.div
            key="mascot-card"
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            transition={{ duration: 0.22 }}
            className="mb-3 w-80 sm:w-96 rounded-2xl bg-white/95 backdrop-blur-xl border border-emerald-900/15 shadow-2xl overflow-hidden"
          >
            <div className="bg-emerald-900 text-white px-4 py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src="/images/eco_robot_truck_mascot_1797087966083.jpg"
                  alt="EcoBot-01 Robot Garbage Truck"
                  referrerPolicy="no-referrer"
                  className="w-9 h-9 rounded-lg object-cover border border-emerald-400/50 shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-xs font-bold truncate">{t.name}</p>
                  <p className="text-[11px] text-emerald-200 truncate">{t.role}</p>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsMinimized(true)}
                  aria-label="Minimize EcoBot assistant"
                  className="btn-neon-outline p-1.5 rounded-lg text-emerald-100 hover:bg-emerald-800 cursor-pointer"
                >
                  <Minimize2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Close EcoBot assistant"
                  className="btn-neon-outline p-1.5 rounded-lg text-emerald-100 hover:bg-emerald-800 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="p-3.5 max-h-56 overflow-y-auto space-y-2.5 bg-slate-50/70">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-xl px-3 py-2 text-xs leading-relaxed ${
                      msg.sender === 'user'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-white border border-slate-200 text-slate-800'
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              ))}
              {sending && (
                <div className="flex justify-start">
                  <div className="rounded-xl px-3 py-2 text-xs bg-white border border-slate-200 text-slate-500">
                    {t.thinking}
                  </div>
                </div>
              )}
            </div>

            <div className="px-3 py-2 bg-white border-t border-slate-100 flex flex-wrap gap-1.5">
              {quickPrompts.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendMessage(q)}
                  className="btn-neon-outline text-[11px] font-medium px-2.5 py-1 rounded-md border border-emerald-200 bg-emerald-50/80 text-emerald-900 hover:bg-emerald-100 cursor-pointer whitespace-nowrap"
                >
                  {q}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage(input);
              }}
              className="p-2.5 bg-white border-t border-slate-200 flex items-center gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={t.placeholder}
                className="flex-1 text-xs px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <button
                type="submit"
                disabled={sending || !input.trim()}
                aria-label="Send message to EcoBot-01"
                className="btn-neon p-2 rounded-lg bg-emerald-600 text-white hover:bg-emerald-500 disabled:opacity-50 cursor-pointer shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <button
        type="button"
        onClick={() => {
          setIsOpen(true);
          setIsMinimized(false);
        }}
        className="btn-neon flex items-center gap-2.5 pl-1.5 pr-3.5 py-1.5 rounded-full bg-emerald-900/95 text-white border border-emerald-400/50 shadow-xl cursor-pointer"
      >
        <div className="relative w-9 h-9 rounded-full overflow-hidden border border-emerald-300/60 bg-emerald-800 shrink-0">
          <img
            src="/images/eco_robot_truck_mascot_1797087966083.jpg"
            alt="EcoBot-01 Robot Truck"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="text-left">
          <div className="text-xs font-bold leading-tight flex items-center gap-1 whitespace-nowrap">
            <span>{t.pillName}</span>
            <Sparkles className="w-3 h-3 text-emerald-300" />
          </div>
          <div className="text-[10px] text-emerald-200 leading-tight whitespace-nowrap">
            {isOpen && !isMinimized ? t.chatActive : t.askBtn}
          </div>
        </div>
        {(!isOpen || isMinimized) && <MessageSquare className="w-3.5 h-3.5 text-emerald-300 ml-1" />}
      </button>
    </div>
  );
};
