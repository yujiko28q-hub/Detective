import React, { useState, useRef, useEffect } from 'react';
import { Bot, Send, GitCompare, Lightbulb, Sparkles } from 'lucide-react';
import type { AIMessage } from '../types/game';

interface DetectiveAIPanelProps {
  messages: AIMessage[];
  isThinking: boolean;
  onSendMessage: (text: string) => void;
  onQuickCrossCheck: () => void;
  onQuickNudge: () => void;
  hasApiKey: boolean;
}

function renderFormattedText(text: string) {
  const lines = text.split('\n');
  return lines.map((line, i) => {
    const parts = line.split(/(\*\*.*?\*\*)/g);
    return (
      <p key={i} className={line.trim() === '' ? 'h-2' : 'mb-1 last:mb-0'}>
        {parts.map((part, j) => {
          if (part.startsWith('**') && part.endsWith('**')) {
            return (
              <strong key={j} className="text-amber-200 font-semibold">
                {part.slice(2, -2)}
              </strong>
            );
          }
          return <span key={j}>{part}</span>;
        })}
      </p>
    );
  });
}

export const DetectiveAIPanel: React.FC<DetectiveAIPanelProps> = ({
  messages,
  isThinking,
  onSendMessage,
  onQuickCrossCheck,
  onQuickNudge,
  hasApiKey,
}) => {
  const [input, setInput] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, isThinking]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isThinking) return;
    onSendMessage(input.trim());
    setInput('');
  };

  return (
    <aside className="bg-[#0e121b] border border-slate-800 rounded-xl flex flex-col h-[620px] lg:h-[calc(100vh-140px)] sticky top-4">
      {/* AI Header */}
      <div className="p-3.5 border-b border-slate-800 flex items-center justify-between bg-[#121723] rounded-t-xl">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-amber-500/15 border border-amber-500/40 flex items-center justify-center">
            <Bot className="w-4 h-4 text-amber-400" />
          </div>
          <div>
            <div className="text-xs font-bold text-slate-100 flex items-center gap-1.5">
              Detective AI
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            </div>
            <div className="text-[10px] text-slate-400 font-mono">
              {hasApiKey ? 'Gemini Connected' : 'Local Forensic Engine'}
            </div>
          </div>
        </div>
        <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-amber-300 border border-slate-700 font-mono">
          NO-SPOILER
        </span>
      </div>

      {/* Quick Action Buttons */}
      <div className="p-2.5 border-b border-slate-800/80 grid grid-cols-2 gap-2 bg-[#0c1018]">
        <button
          onClick={onQuickCrossCheck}
          disabled={isThinking}
          className="py-2 px-2.5 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 text-cyan-200 text-[11px] font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
        >
          <GitCompare className="w-3.5 h-3.5 text-cyan-400" />
          Cross-Check ข้อมูล
        </button>
        <button
          onClick={onQuickNudge}
          disabled={isThinking}
          className="py-2 px-2.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-200 text-[11px] font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
        >
          <Lightbulb className="w-3.5 h-3.5 text-amber-400" />
          ขอคำแนะนำก้าวต่อไป
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[92%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed ${
                m.sender === 'user'
                  ? 'bg-amber-500/20 border border-amber-500/30 text-amber-100'
                  : 'bg-[#161c2a] border border-slate-800 text-slate-200'
              }`}
            >
              {m.badge && (
                <div className="text-[10px] font-mono text-cyan-400 mb-1 flex items-center gap-1">
                  <Sparkles className="w-3 h-3" />
                  {m.badge}
                </div>
              )}
              <div>{renderFormattedText(m.text)}</div>
              <div className="text-[9px] text-slate-500 font-mono mt-1.5 text-right">
                {m.timestamp}
              </div>
            </div>
          </div>
        ))}
        {isThinking && (
          <div className="text-xs text-amber-300/80 italic flex items-center gap-2 px-2">
            <Sparkles className="w-3.5 h-3.5 animate-spin" />
            Detective AI กำลังวิเคราะห์ฐานข้อมูล...
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Input */}
      <form
        onSubmit={handleSubmit}
        className="p-2.5 border-t border-slate-800 flex items-center gap-2 bg-[#121723] rounded-b-xl"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="ถาม AI วิเคราะห์หลักฐานหรือเวลา..."
          className="flex-1 bg-[#090b10] border border-slate-700/80 rounded-lg px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
        />
        <button
          type="submit"
          disabled={!input.trim() || isThinking}
          className="p-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 transition-colors cursor-pointer"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </aside>
  );
};
