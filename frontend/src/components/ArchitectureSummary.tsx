'use client';

import React from 'react';
import { GitBranch, AlertTriangle, Layers, Info } from 'lucide-react';
import { CodeContext } from '../types';

interface ArchitectureSummaryProps {
  context: CodeContext | null;
}

export default function ArchitectureSummary({ context }: ArchitectureSummaryProps) {
  if (!context || (!context.summary && (!context.impacts || context.impacts.length === 0))) {
    return (
      <div className="bg-[#111827] border border-[#1F2937] rounded-xl p-6 shadow-xl h-full flex flex-col justify-center items-center text-center text-slate-500 min-h-[200px]">
        <Layers className="h-10 w-10 text-slate-700 mb-2" />
        <p className="text-sm">Architectural context will appear here after Context Agent finishes execution.</p>
      </div>
    );
  }

  const dependencyEntries = Object.entries(context.dependency_map || {});

  return (
    <div className="bg-[#111827] border border-[#1F2937] rounded-xl p-6 shadow-xl space-y-6">
      {/* Title */}
      <div className="flex items-center gap-2 border-b border-[#1F2937] pb-3">
        <GitBranch className="h-5 w-5 text-cyan-400" />
        <h2 className="text-base font-semibold text-white">Architectural Analysis</h2>
      </div>

      {/* Summary */}
      {context.summary && (
        <div className="space-y-1.5">
          <h3 className="text-xs uppercase font-mono tracking-wider font-semibold text-cyan-400 flex items-center gap-1.5">
            <Info className="h-3.5 w-3.5" />
            Executive Summary
          </h3>
          <p className="text-sm text-slate-300 leading-relaxed bg-slate-950/40 p-3 rounded-lg border border-slate-900 font-sans">
            {context.summary}
          </p>
        </div>
      )}

      {/* System Impact */}
      {context.impacts && context.impacts.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-xs uppercase font-mono tracking-wider font-semibold text-amber-400 flex items-center gap-1.5">
            <AlertTriangle className="h-3.5 w-3.5" />
            Downstream Impacts & Risks
          </h3>
          <ul className="space-y-1.5">
            {context.impacts.map((impact, idx) => (
              <li key={idx} className="text-xs text-slate-400 flex items-start gap-2 bg-amber-950/5 border border-amber-950/20 px-3 py-2 rounded-md">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0"></span>
                <span>{impact}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Dependencies Mapping */}
      {dependencyEntries.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-xs uppercase font-mono tracking-wider font-semibold text-indigo-400 flex items-center gap-1.5">
            <Layers className="h-3.5 w-3.5" />
            Module Dependency Map
          </h3>
          <div className="bg-slate-950/60 rounded-lg border border-slate-900 p-3 max-h-[160px] overflow-y-auto font-mono text-[11px] space-y-2">
            {dependencyEntries.map(([file, deps]) => (
              <div key={file} className="flex flex-col gap-0.5 border-b border-slate-900 pb-1.5 last:border-b-0 last:pb-0">
                <span className="text-slate-300 truncate font-semibold">{file}</span>
                <div className="flex flex-wrap gap-1 mt-0.5">
                  <span className="text-slate-500 text-[10px]">Imports:</span>
                  {deps && deps.length > 0 ? (
                    deps.map((dep, dIdx) => (
                      <span key={dIdx} className="bg-indigo-950/40 text-indigo-300 border border-indigo-900/50 px-1.5 py-0.5 rounded text-[10px]">
                        {dep}
                      </span>
                    ))
                  ) : (
                    <span className="text-slate-600 text-[10px] italic">No detected imports</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
