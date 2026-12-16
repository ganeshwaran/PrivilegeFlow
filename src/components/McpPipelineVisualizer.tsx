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

  const getToolIcon = (toolName: string) => {
    if (toolName.includes('identity')) return <Search className="w-3.5 h-3.5 text-blue-600" />;
    if (toolName.includes('rag') || toolName.includes('policy')) return <Cpu className="w-3.5 h-3.5 text-purple-600" />;
    if (toolName.includes('least_privilege') || toolName.includes('optimizer')) return <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />;
    return <Send className="w-3.5 h-3.5 text-indigo-600" />;
  };

  return (
    <div id="mcp-pipeline-container" className="my-3 rounded-xl border border-slate-200/90 bg-slate-50/70 overflow-hidden text-xs">
      {/* Header Bar */}
      <button
        id="btn-toggle-mcp-pipeline"
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full px-3.5 py-2.5 flex items-center justify-between bg-white/80 hover:bg-slate-100/80 transition-colors border-b border-slate-200/60 text-left"
      >
        <div className="flex items-center gap-2">
          <Terminal className="w-4 h-4 text-indigo-600" />
          <span className="font-semibold text-slate-800">MCP Tool Orchestration Trace</span>
          <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-indigo-50 text-indigo-700 border border-indigo-200/50">
            {steps.length} tools executed
          </span>
        </div>

        <div className="flex items-center gap-2 text-slate-500">
          <span className="flex items-center gap-1 text-[11px] font-mono">
            <Clock className="w-3 h-3 text-slate-400" />
            {totalDuration}ms
          </span>
          {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
        </div>
      </button>

      {/* Summary Pipeline Pills when collapsed */}
      {!isExpanded && (
        <div className="px-3.5 py-2 flex flex-wrap items-center gap-1.5 bg-slate-50/50">
          {steps.map((step, idx) => (
            <React.Fragment key={step.stepId || idx}>
              <div className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700 text-[11px] shadow-2xs">
                {getToolIcon(step.toolName)}
                <span className="font-mono text-[10px] font-medium text-slate-800">{step.toolName.replace('mcp:', '')}</span>
                <CheckCircle2 className="w-3 h-3 text-emerald-500 ml-0.5" />
              </div>
              {idx < steps.length - 1 && (
                <span className="text-slate-300 font-mono text-[10px]">→</span>
              )}
            </React.Fragment>
          ))}
        </div>
      )}

      {/* Expanded Detailed Step Trace */}
      {isExpanded && (
        <div className="p-3 space-y-2.5 bg-slate-50">
          {steps.map((step) => (
            <div 
              key={step.stepId} 
              className="p-2.5 rounded-lg bg-white border border-slate-200 shadow-2xs space-y-1.5"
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
                <div className="flex items-center gap-1 text-[10px] text-slate-500 font-mono">
                  <span>{step.durationMs}ms</span>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                </div>
              </div>

              {step.inputSummary && (
                <div className="text-[11px] text-slate-600 bg-slate-50 px-2 py-1 rounded border border-slate-100">
                  <span className="font-mono text-[10px] font-semibold text-slate-400 uppercase mr-1">Input:</span>
                  {step.inputSummary}
                </div>
              )}

              {step.outputSummary && (
                <div className="text-[11px] text-slate-700 bg-emerald-50/50 px-2 py-1 rounded border border-emerald-100">
                  <span className="font-mono text-[10px] font-semibold text-emerald-600 uppercase mr-1">Result:</span>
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
