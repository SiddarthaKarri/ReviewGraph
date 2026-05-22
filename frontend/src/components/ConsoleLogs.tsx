'use client';

import React, { useEffect, useRef } from 'react';
import { Terminal, ShieldAlert } from 'lucide-react';
import { LogEntry } from '../types';

interface ConsoleLogsProps {
  logs: LogEntry[];
}

export default function ConsoleLogs({ logs }: ConsoleLogsProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  // Automatically scroll to bottom when a new log is added
  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [logs]);

  return (
    <div className="w-full bg-slate-950 border border-slate-800 rounded-xl overflow-hidden shadow-2xl flex flex-col h-[280px]">
      {/* Terminal Title Bar */}
      <div className="bg-slate-900 border-b border-slate-800 px-4 py-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Terminal className="h-4 w-4 text-sky-400" />
          <span className="text-xs font-mono font-bold text-slate-300">SYSTEM CONSOLE & AGENT TRACE</span>
        </div>
        <div className="flex gap-1.5">
          <span className="h-3 w-3 rounded-full bg-rose-500/80 inline-block"></span>
          <span className="h-3 w-3 rounded-full bg-amber-500/80 inline-block"></span>
          <span className="h-3 w-3 rounded-full bg-emerald-500/80 inline-block"></span>
        </div>
      </div>

      {/* Terminal Scroll Container */}
      <div 
        ref={containerRef}
        className="flex-1 p-4 font-mono text-xs overflow-y-auto space-y-2 selection:bg-sky-500/30 text-slate-300"
      >
        {logs.length === 0 ? (
          <div className="text-slate-600 flex items-center gap-2 h-full justify-center">
            <ShieldAlert className="h-4 w-4" />
            <span>Console empty. Trigger a review to see logs...</span>
          </div>
        ) : (
          logs.map((log, index) => {
            let prefixColor = "text-sky-400";
            let textColor = "text-slate-300";

            if (log.level === 'success') {
              prefixColor = "text-emerald-400";
            } else if (log.level === 'warning') {
              prefixColor = "text-amber-400";
              textColor = "text-amber-100/90";
            } else if (log.level === 'error') {
              prefixColor = "text-rose-500 font-bold";
              textColor = "text-rose-200";
            }

            // Custom coloring based on which Agent emitted it
            let agentTagColor = "text-gray-500";
            if (log.agent.includes("Context")) agentTagColor = "text-cyan-400";
            if (log.agent.includes("Review")) agentTagColor = "text-indigo-400";
            if (log.agent.includes("Validator")) agentTagColor = "text-purple-400";

            return (
              <div key={index} className="leading-relaxed hover:bg-slate-900/50 px-1 rounded transition-colors">
                <span className="text-slate-600">[{new Date().toLocaleTimeString()}]</span>{' '}
                <span className={`font-semibold ${agentTagColor}`}>[{log.agent}]</span>{' '}
                <span className={`font-semibold ${prefixColor}`}>$</span>{' '}
                <span className={textColor}>{log.message}</span>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
