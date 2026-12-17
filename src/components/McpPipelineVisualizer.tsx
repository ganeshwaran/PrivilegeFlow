import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Terminal,
  ChevronDown,
  ChevronRight,
  Cpu,
  Search,
  ShieldCheck,
  Send
} from 'lucide-react';
import { McpExecutionStep } from '../types.js';

interface McpPipelineVisualizerProps {
  steps: McpExecutionStep[];
}

export const McpPipelineVisualizer: React.FC<McpPipelineVisualizerProps> = ({ steps }) => {
  const [isExpanded, setIsExpanded] = useState<boolean>(false);

  if (!steps || steps.length === 0) return null;

  const totalDuration = steps.reduce((acc, step) => acc + (step.durationMs || 0), 0);
  const tenantId = steps[0]?.tenantId;

  const getToolIcon = (toolName: string) => {
    if (toolName.includes('identity') || toolName.includes('pip')) return <Search className="w-3.5 h-3.5 text-blue-600" />;
    if (toolName.includes('rag') || toolName.includes('pdp')) return <Cpu className="w-3.5 h-3.5 text-purple-600" />;
    if (toolName.includes('polp') || toolName.includes('optimizer')) return <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />;
    return <Send className="w-3.5 h-3.5 text-indigo-600" />;
  };

  return (
    <div id="mcp-pipeline-container" className="my-3 rounded-xl border border-slate-200 bg-slate-50 overflow-hidden text-xs">
      <button
        id="btn-toggle-mcp-pipeline"
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full px-3.5 py-2.5 flex items-center justify-between bg-white hover:bg-slate-50 transition-colors border-b border-slate-200 text-left cursor-pointer"
      >
        <div className="flex items-center gap-2">
          <Terminal className="w-4 h-4 text-indigo-600" />
          <span className="font-semibold text-slate-800">MCP Tool Orchestration Trace</span>
          <span className="text-[11px] font-mono text-slate-500">
            · {steps.length} tools{tenantId ? ` · ${tenantId}` : ''}
          </span>
        </div>

        <div className="flex items-center gap-2 text-slate-500">
          <span className="flex items-center gap-1 text-[11px] font-mono tabular-nums">
            <Clock className="w-3 h-3 text-slate-400" />
            {totalDuration}ms
          </span>
          {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
        </div>
      </button>

      {!isExpanded && (
        <div className="px-3.5 py-2 flex flex-wrap items-center gap-1.5 bg-slate-50">
          {steps.map((step, idx) => (
            <React.Fragment key={step.stepId || idx}>
              <div className="flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700 text-[11px]">
                {getToolIcon(step.toolName)}
                <span className="font-mono text-[10px] font-medium text-slate-800">{step.toolName.replace('mcp:', '')}</span>
                <CheckCircle2 className="w-3 h-3 text-emerald-600 ml-0.5" />
              </div>
              {idx < steps.length - 1 && (
                <span className="text-slate-400 font-mono text-[10px]">→</span>
              )}
            </React.Fragment>
          ))}
        </div>
      )}

      {isExpanded && (
        <div className="p-3 space-y-2.5 bg-slate-50">
          {steps.map((step) => (
            <div
              key={step.stepId}
              className="p-2.5 rounded-lg bg-white border border-slate-200 space-y-1.5"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="p-1 rounded bg-slate-100 border border-slate-200">
                    {getToolIcon(step.toolName)}
                  </div>
                  <div>
                    <span className="font-semibold text-slate-900">{step.label}</span>
                    <span className="ml-2 font-mono text-[10px] text-slate-400">({step.toolName})</span>
                  </div>
                </div>
                <div className="flex items-center gap-1 text-[10px] text-slate-500 font-mono tabular-nums">
                  <span>{step.durationMs}ms</span>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                </div>
              </div>

              {step.inputSummary && (
                <div className="text-[11px] text-slate-600 bg-slate-50 px-2 py-1 rounded border border-slate-100">
                  <span className="font-mono text-[10px] font-semibold text-slate-500 mr-1">Input:</span>
                  {step.inputSummary}
                </div>
              )}

              {step.outputSummary && (
                <div className="text-[11px] text-slate-700 bg-emerald-50/50 px-2 py-1 rounded border border-emerald-100">
                  <span className="font-mono text-[10px] font-semibold text-emerald-700 mr-1">Result:</span>
                  {step.outputSummary}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
