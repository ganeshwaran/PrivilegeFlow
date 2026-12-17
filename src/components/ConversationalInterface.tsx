import React, { useState, useRef, useEffect } from 'react';
import {
  Send,
  Sparkles,
  Bot,
  User,
  Trash2
} from 'lucide-react';
import { ChatMessage, TenantSummary } from '../types.js';
import { McpPipelineVisualizer } from './McpPipelineVisualizer.js';
import { PrivilegeRecommendationCard } from './PrivilegeRecommendationCard.js';

interface ConversationalInterfaceProps {
  tenant: TenantSummary;
  messages: ChatMessage[];
  onSendMessage: (prompt: string) => Promise<void>;
  onApproveRecommendation: (recommendationId: string, duration: number | null, justification: string) => Promise<void>;
  isLoading: boolean;
  onClearChat: () => void;
}

export const ConversationalInterface: React.FC<ConversationalInterfaceProps> = ({
  tenant,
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
    <div id="conversational-console-container" className="flex flex-col h-[calc(100vh-11rem)] max-w-5xl mx-auto px-3 sm:px-6 py-4">
      {/* Top Banner with Tenant Context */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-200/80 mb-3">
        <div className="flex items-center gap-2 text-xs text-slate-600">
          <span className="font-semibold text-slate-900">{tenant.name}</span>
          <span aria-hidden="true">·</span>
          <span>Isolated RAG + MCP Orchestrator</span>
          <span aria-hidden="true" className="hidden sm:inline">·</span>
          <span className="text-slate-500 hidden sm:inline font-mono tabular-nums">
            {tenant.stats.activePolicyCount} PDP policies / {tenant.stats.vectorChunkCount} vectors
          </span>
        </div>

        <button
          id="btn-clear-chat"
          onClick={onClearChat}
          className="flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-800 px-2.5 py-1 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
          title="Reset tenant conversation"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Clear Chat</span>
        </button>
      </div>

      {/* Message Stream Area */}
      <div id="chat-message-stream" className="flex-1 overflow-y-auto pr-1 space-y-4">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-6">
            <div className="w-14 h-14 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
              <Sparkles className="w-7 h-7" />
            </div>

            <div className="max-w-lg space-y-2">
              <h2 className="text-lg font-bold text-slate-900">
                {tenant.name} · Conversational Access Console
              </h2>
              <p className="text-xs text-slate-500 leading-relaxed">
                Describe an access grant, revocation, or break-glass elevation in plain English. PrivilegeFlow resolves identities via {tenant.name}&apos;s PIP, retrieves ground-truth policies from its isolated PDP Vector KB, and synthesizes PoLP diffs.
              </p>
            </div>

            {/* Tenant-Specific Prompt Presets */}
            <div className="w-full max-w-xl space-y-2">
              <div className="text-xs font-semibold text-slate-500 text-left">
                Suggested Intents for {tenant.name}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-left">
                {tenant.promptPresets.map((preset, idx) => (
                  <button
                    key={idx}
                    id={`btn-preset-prompt-${idx}`}
                    onClick={() => handlePresetClick(preset.prompt)}
                    className="p-3.5 rounded-xl bg-white border border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/20 transition-colors text-xs group cursor-pointer text-left"
                  >
                    <div className="flex items-center justify-between gap-2 font-semibold text-slate-800 group-hover:text-indigo-700">
                      <span className="truncate">{preset.title}</span>
                      <span className="text-[11px] font-mono text-slate-500 shrink-0">
                        {preset.tag}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                      &ldquo;{preset.prompt}&rdquo;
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
                  <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0 mt-1">
                    <Bot className="w-4 h-4" />
                  </div>
                )}

                <div className={`max-w-2xl ${msg.sender === 'user' ? 'w-auto' : 'w-full'}`}>
                  <div
                    className={`p-4 rounded-xl text-xs sm:text-sm leading-relaxed ${
                      msg.sender === 'user'
                        ? 'bg-indigo-600 text-white font-medium ml-auto'
                        : 'bg-white text-slate-800 border border-slate-200'
                    }`}
                  >
                    <div className="space-y-2 whitespace-pre-wrap">{msg.content}</div>
                  </div>

                  {msg.mcpSteps && msg.mcpSteps.length > 0 && (
                    <McpPipelineVisualizer steps={msg.mcpSteps} />
                  )}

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
                  <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0 mt-1">
                    <User className="w-4 h-4" />
                  </div>
                )}
              </div>
            ))}

            {isLoading && (
              <div className="flex gap-3 justify-start items-start">
                <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
                  <Bot className="w-4 h-4" />
                </div>
                <div className="p-4 rounded-xl bg-white border border-slate-200 text-xs text-slate-600 flex items-center gap-2">
                  <span className="font-medium text-slate-700">
                    Executing {tenant.name} PIP resolution, RAG vector search & MCP pipeline...
                  </span>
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
          className="relative flex items-center bg-white rounded-xl border border-slate-300 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20 transition-all p-1.5"
        >
          <input
            ref={inputRef}
            id="chat-input-field"
            type="text"
            value={inputPrompt}
            onChange={(e) => setInputPrompt(e.target.value)}
            placeholder={`Describe an access intent for ${tenant.name}...`}
            className="flex-1 px-3.5 py-2 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none bg-transparent"
            disabled={isLoading}
          />

          <button
            id="btn-send-chat"
            type="submit"
            disabled={!inputPrompt.trim() || isLoading}
            className="p-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white transition-colors cursor-pointer"
            title="Send Intent"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>

        <div className="flex items-center justify-between px-1 pt-2 text-[11px] text-slate-500">
          <span>Tenant-isolated PIP, PDP Vector Store & PoLP synthesis</span>
          <span className="font-mono">
            actor: {tenant.adminActor.name} ({tenant.slug})
          </span>
        </div>
      </div>
    </div>
  );
};
