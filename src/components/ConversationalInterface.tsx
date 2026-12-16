import React, { useState, useRef, useEffect } from 'react';
import { 
  Send, 
  Sparkles, 
  Bot, 
  User, 
  Trash2, 
  ArrowUpRight, 
  ShieldAlert, 
  CheckCircle2, 
  Lock,
  Layers,
  HelpCircle
} from 'lucide-react';
import { ChatMessage, PrivilegeRecommendation } from '../types.js';
import { McpPipelineVisualizer } from './McpPipelineVisualizer.js';
import { PrivilegeRecommendationCard } from './PrivilegeRecommendationCard.js';

interface ConversationalInterfaceProps {
  messages: ChatMessage[];
  onSendMessage: (prompt: string) => Promise<void>;
  onApproveRecommendation: (recommendationId: string, duration: number | null, justification: string) => Promise<void>;
  isLoading: boolean;
  onClearChat: () => void;
}

const PROMPT_PRESETS = [
  {
    title: 'Grant Payroll Summary (John Doe)',
    prompt: 'As IT admin Sara, grant John access to read payroll summary report of the organization.',
    tag: 'POL-FIN-402'
  },
  {
    title: 'Revoke AWS Cloud Access (Alex Kim)',
    prompt: 'Revoke AWS production access from Alex who transferred to Product.',
    tag: 'SEC-701'
  },
  {
    title: 'Break-Glass Emergency Lease (Marcus)',
    prompt: 'Grant Marcus temporary 8-hour break-glass access to AWS EKS cluster for incident INC-5832.',
    tag: 'SEC-701'
  },
  {
    title: 'HR Compensation Worksheet (Elena)',
    prompt: 'Configure HR compensation review worksheet privileges for Elena in Workday.',
    tag: 'POL-HR-109'
  }
];

export const ConversationalInterface: React.FC<ConversationalInterfaceProps> = ({
  messages,
  onSendMessage,
  onApproveRecommendation,
  isLoading,
  onClearChat
}) => {
  const [inputPrompt, setInputPrompt] = useState<string>('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputPrompt.trim() || isLoading) return;
    const text = inputPrompt;
    setInputPrompt('');
    onSendMessage(text);
  };

  const handlePresetClick = (presetPrompt: string) => {
    setInputPrompt('');
    onSendMessage(presetPrompt);
  };

  return (
    <div id="conversational-console-container" className="flex flex-col h-[calc(100vh-4rem)] max-w-5xl mx-auto px-3 sm:px-6 py-4">
      {/* Top Banner with Quick Context */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-200/80 mb-3">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-xs font-semibold text-slate-800">Live Policy RAG & MCP Orchestrator Online</span>
          <span className="text-[11px] text-slate-400 hidden sm:inline">• Ground truth enforced via POL-FIN-402, SEC-701 & SEC-204</span>
        </div>

        <button
          id="btn-clear-chat"
          onClick={onClearChat}
          className="flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-800 px-2.5 py-1 rounded-lg hover:bg-slate-100 transition-colors"
          title="Reset conversation"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Clear Chat</span>
        </button>
      </div>

      {/* Message Stream Area */}
      <div id="chat-message-stream" className="flex-1 overflow-y-auto pr-1 space-y-4">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-6">
            <div className="w-16 h-16 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shadow-sm">
              <Sparkles className="w-8 h-8" />
            </div>
            
            <div className="max-w-md space-y-2">
              <h2 className="text-lg font-bold text-slate-900">Conversational Access Privilege Console</h2>
              <p className="text-xs text-slate-500 leading-relaxed">
                Describe your access grant, revocation, or elevation intent in plain English. The AI agent consults domain access policies as ground truth, optimizes least-privilege configurations, and prepares push-ready provisioning diffs.
              </p>
            </div>

            {/* Quick Prompt Presets */}
            <div className="w-full max-w-xl space-y-2">
              <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider text-left">
                Suggested Intent Prompts
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-left">
                {PROMPT_PRESETS.map((preset, idx) => (
                  <button
                    key={idx}
                    id={`btn-preset-prompt-${idx}`}
                    onClick={() => handlePresetClick(preset.prompt)}
                    className="p-3 rounded-xl bg-white border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/30 transition-all text-xs group cursor-pointer shadow-2xs text-left"
                  >
                    <div className="flex items-center justify-between font-semibold text-slate-800 group-hover:text-indigo-600">
                      <span>{preset.title}</span>
                      <span className="text-[10px] font-mono font-medium px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                        {preset.tag}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                      "{preset.prompt}"
                    </p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <>
            {messages.map((msg) => (
              <div
                key={msg.id}
                id={`chat-msg-${msg.id}`}
                className={`flex gap-3 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.sender !== 'user' && (
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-600 to-indigo-800 text-white flex items-center justify-center shrink-0 shadow-2xs mt-1">
                    <Bot className="w-4 h-4" />
                  </div>
                )}

                <div className={`max-w-2xl ${msg.sender === 'user' ? 'w-auto' : 'w-full'}`}>
                  {/* Message Bubble */}
                  <div
                    className={`p-4 rounded-2xl text-xs sm:text-sm leading-relaxed ${
                      msg.sender === 'user'
                        ? 'bg-indigo-600 text-white rounded-tr-xs shadow-xs font-medium ml-auto'
                        : 'bg-white text-slate-800 border border-slate-200/90 rounded-tl-xs shadow-xs'
                    }`}
                  >
                    {/* Render message text with simple markdown formatting */}
                    <div className="space-y-2 whitespace-pre-wrap">
                      {msg.content}
                    </div>
                  </div>

                  {/* Render MCP Tool Orchestration Pipeline */}
                  {msg.mcpSteps && msg.mcpSteps.length > 0 && (
                    <McpPipelineVisualizer steps={msg.mcpSteps} />
                  )}

                  {/* Render Privilege Recommendation Card if present */}
                  {msg.recommendation && (
                    <PrivilegeRecommendationCard
                      recommendation={msg.recommendation}
                      onApprove={onApproveRecommendation}
                      isExecuted={Boolean(msg.executedAuditId)}
                      executedAuditId={msg.executedAuditId}
                    />
                  )}
                </div>

                {msg.sender === 'user' && (
                  <div className="w-8 h-8 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0 shadow-2xs mt-1">
                    <User className="w-4 h-4" />
                  </div>
                )}
              </div>
            ))}

            {isLoading && (
              <div className="flex gap-3 justify-start items-start">
                <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-2xs animate-pulse">
                  <Bot className="w-4 h-4" />
                </div>
                <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs text-xs text-slate-600 flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-indigo-600 animate-bounce" />
                  <div className="w-2 h-2 rounded-full bg-indigo-600 animate-bounce [animation-delay:0.2s]" />
                  <div className="w-2 h-2 rounded-full bg-indigo-600 animate-bounce [animation-delay:0.4s]" />
                  <span className="font-medium text-slate-700 ml-1">Executing RAG policy reasoning & MCP tool pipeline...</span>
                </div>
              </div>
            )}
          </>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Prompt Bar */}
      <div className="pt-3">
        <form
          id="chat-input-form"
          onSubmit={handleSubmit}
          className="relative flex items-center bg-white rounded-2xl border border-slate-300 shadow-sm focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20 transition-all p-1.5"
        >
          <input
            ref={inputRef}
            id="chat-input-field"
            type="text"
            value={inputPrompt}
            onChange={(e) => setInputPrompt(e.target.value)}
            placeholder="e.g., As IT admin Sara, grant John access to read payroll summary report of the organization..."
            className="flex-1 px-3.5 py-2 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none bg-transparent"
            disabled={isLoading}
          />

          <button
            id="btn-send-chat"
            type="submit"
            disabled={!inputPrompt.trim() || isLoading}
            className="p-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 disabled:hover:bg-indigo-600 text-white transition-all cursor-pointer shadow-2xs"
            title="Send Intent"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>

        <div className="flex items-center justify-between px-2 pt-2 text-[10px] text-slate-400">
          <span>Target Identity resolution & Least-Privilege synthesis powered by policy ground truth</span>
          <span className="font-mono">actor: Sara Chen (IT Admin)</span>
        </div>
      </div>
    </div>
  );
};
