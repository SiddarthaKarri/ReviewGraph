'use client';

import React from 'react';
import { Files, AlertCircle, FileText, Check } from 'lucide-react';
import { ChangedFile } from '../types';

interface FileSelectorProps {
  files: ChangedFile[];
  selectedFile: string | null;
  onSelectFile: (filepath: string | null) => void;
  commentCounts: Record<string, number>;
}

export default function FileSelector({
  files,
  selectedFile,
  onSelectFile,
  commentCounts
}: FileSelectorProps) {
  return (
    <div className="bg-[#111827] border border-[#1F2937] rounded-xl p-4 shadow-xl flex flex-col h-full">
      <div className="flex items-center gap-2 border-b border-[#1F2937] pb-3 mb-3">
        <Files className="h-5 w-5 text-indigo-400" />
        <h2 className="text-sm font-semibold text-white">Modified Files</h2>
        <span className="ml-auto text-xs bg-slate-800 text-slate-300 font-mono px-2 py-0.5 rounded">
          {files.length}
        </span>
      </div>

      <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
        {/* All Files Option */}
        <button
          onClick={() => onSelectFile(null)}
          className={`w-full flex items-center justify-between text-left px-3 py-2.5 rounded-lg text-xs font-medium font-mono transition-all border ${
            selectedFile === null
              ? 'bg-indigo-600/15 border-indigo-500/40 text-white'
              : 'bg-slate-900/20 border-transparent hover:bg-slate-900/60 text-slate-400 hover:text-slate-200'
          }`}
        >
          <div className="flex items-center gap-2">
            <FileText className="h-3.5 w-3.5" />
            <span>ALL FILES</span>
          </div>
          {Object.values(commentCounts).reduce((a, b) => a + b, 0) > 0 && (
            <span className="bg-slate-800 text-indigo-300 border border-slate-700 rounded-md font-bold font-mono px-1.5 py-0.5 text-[10px]">
              {Object.values(commentCounts).reduce((a, b) => a + b, 0)}
            </span>
          )}
        </button>

        {files.length === 0 ? (
          <div className="text-center text-slate-600 py-6 text-xs italic">
            No files available.
          </div>
        ) : (
          files.map((file) => {
            const isSelected = selectedFile === file.filepath;
            const count = commentCounts[file.filepath] || 0;
            
            // Format status styling
            let statusBadge = "M";
            let statusColor = "bg-amber-950/40 text-amber-400 border-amber-900/50";
            if (file.status === 'added') {
              statusBadge = "A";
              statusColor = "bg-emerald-950/40 text-emerald-400 border-emerald-900/50";
            } else if (file.status === 'removed') {
              statusBadge = "D";
              statusColor = "bg-rose-950/40 text-rose-400 border-rose-900/50";
            }

            return (
              <button
                key={file.filepath}
                onClick={() => onSelectFile(file.filepath)}
                className={`w-full flex flex-col items-stretch text-left p-3 rounded-lg border transition-all ${
                  isSelected
                    ? 'bg-indigo-600/10 border-indigo-500/40 text-white shadow-md'
                    : 'bg-slate-900/30 border-slate-900 hover:border-slate-800 hover:bg-slate-900/60 text-slate-400 hover:text-slate-200'
                }`}
              >
                {/* File Header */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className={`w-4 h-4 text-[9px] rounded font-mono font-bold flex items-center justify-center border ${statusColor} shrink-0`}>
                      {statusBadge}
                    </span>
                    <span className="text-xs truncate font-mono select-all" title={file.filepath}>
                      {file.filepath.split('/').pop()}
                    </span>
                  </div>
                  {count > 0 && (
                    <span className="bg-rose-950/30 text-rose-400 border border-rose-900/30 rounded-md font-bold font-mono px-1.5 py-0.5 text-[9px] shrink-0">
                      {count}
                    </span>
                  )}
                </div>

                {/* Subtitle with full path and counts */}
                <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-500 font-mono">
                  <span className="truncate max-w-[120px]" title={file.filepath}>
                    {file.filepath.includes('/') ? file.filepath.substring(0, file.filepath.lastIndexOf('/')) + '/' : './'}
                  </span>
                  <div className="flex items-center gap-1.5 select-none font-bold shrink-0">
                    <span className="text-emerald-500">+{file.additions}</span>
                    <span className="text-rose-500">-{file.deletions}</span>
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
