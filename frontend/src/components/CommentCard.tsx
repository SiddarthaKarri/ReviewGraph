'use client';

import React, { useState } from 'react';
import { AlertCircle, AlertTriangle, Info, Terminal, ChevronDown, ChevronUp, UserCheck, ShieldCheck, Wrench } from 'lucide-react';
import { ReviewComment } from '../types';

interface CommentCardProps {
  comment: ReviewComment;
}

export default function CommentCard({ comment }: CommentCardProps) {
  const [showSuggestion, setShowSuggestion] = useState(true);

  // Set style mappings based on severity
  let severityConfig = {
    bg: 'bg-blue-950/20',
    border: 'border-blue-900/40',
    text: 'text-blue-400',
    icon: Info
  };

  if (comment.severity === 'critical') {
    severityConfig = {
      bg: 'bg-rose-950/25',
      border: 'border-rose-900/50',
      text: 'text-rose-400',
      icon: AlertCircle
    };
  } else if (comment.severity === 'warning') {
    severityConfig = {
      bg: 'bg-amber-950/20',
      border: 'border-amber-900/40',
      text: 'text-amber-400',
      icon: AlertTriangle
    };
  }

  const SeverityIcon = severityConfig.icon;

  // Set style mappings for validation status
  let validatorConfig = {
    badge: 'bg-emerald-950/40 text-emerald-400 border-emerald-900/50',
    icon: ShieldCheck,
    text: 'Approved'
  };

  if (comment.validation_status === 'modified') {
    validatorConfig = {
      badge: 'bg-amber-950/40 text-amber-400 border-amber-900/50',
      icon: Wrench,
      text: 'Validator Polished'
    };
  }

  const ValidatorIcon = validatorConfig.icon;

  return (
    <div className={`w-full rounded-xl border ${severityConfig.border} ${severityConfig.bg} p-5 space-y-4 shadow-lg transition-all hover:translate-x-0.5`}>
      {/* Card Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            {/* Severity Badge */}
            <span className={`inline-flex items-center gap-1 text-[10px] font-bold font-mono uppercase tracking-wider px-2 py-0.5 rounded-md border ${severityConfig.border} ${severityConfig.text}`}>
              <SeverityIcon className="h-3 w-3" />
              {comment.severity}
            </span>

            {/* Category Badge */}
            <span className="inline-flex items-center text-[10px] font-bold font-mono uppercase tracking-wider bg-slate-900 border border-slate-800 text-slate-400 px-2 py-0.5 rounded-md">
              {comment.category}
            </span>

            {/* Line mapping */}
            <span className="inline-flex items-center text-[10px] font-mono bg-slate-900 border border-slate-800 text-slate-300 px-2 py-0.5 rounded-md select-none">
              Line {comment.line_number}
            </span>
          </div>

          <h3 className="text-sm font-bold text-white mt-2 select-all">{comment.title}</h3>
          <p className="text-xs font-mono text-slate-500 font-semibold truncate select-all">{comment.file_path}</p>
        </div>

        {/* Validation Status Indicator */}
        {comment.validation_status && (
          <div className={`flex items-center gap-1.5 text-[9px] font-bold font-mono uppercase tracking-wider px-2 py-1 rounded-md border ${validatorConfig.badge} select-none`}>
            <ValidatorIcon className="h-3 w-3" />
            <span>{validatorConfig.text}</span>
          </div>
        )}
      </div>

      {/* Comment Details */}
      <div className="text-xs text-slate-300 font-sans leading-relaxed space-y-3">
        <p className="whitespace-pre-wrap select-all">{comment.description}</p>
        
        {/* Validator Feedback note */}
        {comment.validation_feedback && (
          <div className="bg-slate-950/40 p-2.5 rounded-md border border-slate-900 flex items-start gap-2">
            <span className="text-[10px] font-bold font-mono text-indigo-400 uppercase select-none mt-0.5">Audit:</span>
            <p className="text-[10px] font-mono text-slate-400 select-all leading-normal">{comment.validation_feedback}</p>
          </div>
        )}
      </div>

      {/* Code Suggestion Dropdown */}
      {comment.suggestion && (
        <div className="bg-slate-950 rounded-lg border border-slate-900 overflow-hidden">
          <button
            onClick={() => setShowSuggestion(!showSuggestion)}
            className="w-full bg-slate-900/50 hover:bg-slate-900 px-4 py-2.5 flex items-center justify-between text-left text-xs font-mono font-semibold text-slate-300 border-b border-slate-900 select-none"
          >
            <div className="flex items-center gap-2">
              <Terminal className="h-3.5 w-3.5 text-emerald-400" />
              <span>Suggested Code Fix</span>
            </div>
            {showSuggestion ? <ChevronUp className="h-4 w-4 text-slate-500" /> : <ChevronDown className="h-4 w-4 text-slate-500" />}
          </button>
          
          {showSuggestion && (
            <div className="p-4 overflow-x-auto text-[11px] font-mono bg-slate-950 text-slate-300 selection:bg-emerald-500/20 max-h-[220px] select-all leading-relaxed whitespace-pre">
              {comment.suggestion}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
