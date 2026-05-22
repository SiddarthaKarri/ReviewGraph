'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Code2, GitPullRequest, FileCode2, Terminal, KeyRound, ArrowRight } from 'lucide-react';

export default function LandingPage() {
  const router = useRouter();
  
  // State for form inputs
  const [githubUrl, setGithubUrl] = useState('');
  const [prDescription, setPrDescription] = useState('');
  const [rawDiff, setRawDiff] = useState('');
  const [githubToken, setGithubToken] = useState('');
  const [inputMode, setInputMode] = useState<'url' | 'diff'>('url');
  const [validationError, setValidationError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError('');

    // Validations
    if (inputMode === 'url' && !githubUrl.trim()) {
      setValidationError('Please enter a valid GitHub Pull Request URL.');
      return;
    }
    if (inputMode === 'diff' && !rawDiff.trim()) {
      setValidationError('Please paste a raw git/unified diff.');
      return;
    }

    // Save configurations to localStorage for retrieval in the dashboard page
    localStorage.setItem('code_reviewer_github_url', inputMode === 'url' ? githubUrl.trim() : '');
    localStorage.setItem('code_reviewer_raw_diff', inputMode === 'diff' ? rawDiff.trim() : '');
    localStorage.setItem('code_reviewer_pr_description', prDescription.trim());
    localStorage.setItem('code_reviewer_github_token', githubToken.trim());

    // Redirect to Dashboard
    router.push('/dashboard');
  };

  return (
    <div className="min-h-screen bg-[#0B0F19] text-[#E2E8F0] flex flex-col items-center justify-center p-6 select-none">
      {/* Background visual grids */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1f293710_1px,transparent_1px),linear-gradient(to_bottom,#1f293710_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] pointer-events-none" />

      <div className="w-full max-w-2xl bg-[#111827] border border-[#1F2937] rounded-2xl shadow-2xl p-8 z-10 space-y-8 relative overflow-hidden">
        {/* Top corner gradient accent */}
        <div className="absolute -top-32 -right-32 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Header */}
        <div className="text-center space-y-3">
          <div className="inline-flex h-12 w-12 rounded-xl bg-indigo-600/10 border border-indigo-500/35 items-center justify-center text-indigo-400 mb-2">
            <Code2 className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Autonomous Code Review Agent
          </h1>
          <p className="text-sm text-slate-400 max-w-md mx-auto">
            A Senior-level multi-agent AI system that inspects code logic, architecture dependencies, and validates feedback using LangGraph.
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Mode Switcher */}
          <div className="flex bg-slate-950 p-1.5 rounded-lg border border-slate-900">
            <button
              type="button"
              onClick={() => {
                setInputMode('url');
                setValidationError('');
              }}
              className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-md text-xs font-semibold font-mono transition-all ${
                inputMode === 'url'
                  ? 'bg-slate-900 text-white border border-slate-800 shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <GitPullRequest className="h-3.5 w-3.5" />
              GitHub PR URL
            </button>
            <button
              type="button"
              onClick={() => {
                setInputMode('diff');
                setValidationError('');
              }}
              className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-md text-xs font-semibold font-mono transition-all ${
                inputMode === 'diff'
                  ? 'bg-slate-900 text-white border border-slate-800 shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <FileCode2 className="h-3.5 w-3.5" />
              Upload Raw Diff
            </button>
          </div>

          {/* Form Fields */}
          <div className="space-y-4">
            {inputMode === 'url' ? (
              <div className="space-y-2">
                <label className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider block">
                  GitHub Pull Request URL
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500 font-mono text-xs">
                    https://
                  </span>
                  <input
                    type="text"
                    value={githubUrl}
                    onChange={(e) => setGithubUrl(e.target.value)}
                    placeholder="github.com/owner/repo/pull/42"
                    className="w-full bg-slate-950 border border-slate-900 rounded-lg py-2.5 pl-18 pr-4 text-sm font-mono text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500/50"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <label className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider block">
                  Pasted Git Diff Content
                </label>
                <textarea
                  value={rawDiff}
                  onChange={(e) => setRawDiff(e.target.value)}
                  rows={6}
                  placeholder="Paste output from: git diff origin/main... or git show"
                  className="w-full bg-slate-950 border border-slate-900 rounded-lg p-3 text-xs font-mono text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500/50 resize-y"
                />
              </div>
            )}

            {/* Description/Intent */}
            <div className="space-y-2">
              <label className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider block">
                PR Description / Review Intent (Optional)
              </label>
              <textarea
                value={prDescription}
                onChange={(e) => setPrDescription(e.target.value)}
                rows={3}
                placeholder="Explain the context of this change or specific areas to focus on (e.g. check for security leaks, verify database query efficiency)."
                className="w-full bg-slate-950 border border-slate-900 rounded-lg p-3 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500/50 resize-none font-sans"
              />
            </div>

            {/* Github Token (only visible or helpful for private repos) */}
            {inputMode === 'url' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                    <KeyRound className="h-3.5 w-3.5 text-slate-500" />
                    GitHub Token (Optional)
                  </label>
                  <span className="text-[10px] text-slate-500 italic">Required for private repos</span>
                </div>
                <input
                  type="password"
                  value={githubToken}
                  onChange={(e) => setGithubToken(e.target.value)}
                  placeholder="ghp_..."
                  className="w-full bg-slate-950 border border-slate-900 rounded-lg py-2 px-3 text-sm font-mono text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500/50"
                />
              </div>
            )}
          </div>

          {/* Validation Alert */}
          {validationError && (
            <div className="bg-rose-950/20 border border-rose-900/50 p-3 rounded-lg text-xs text-rose-400 font-mono">
              ERROR: {validationError}
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-semibold py-3 px-4 rounded-lg flex items-center justify-center gap-2 transition-all shadow-lg hover:shadow-indigo-600/10 cursor-pointer"
          >
            Start Autonomous Review
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        {/* Footer notes */}
        <div className="flex items-center justify-center gap-4 text-[10px] text-slate-500 font-mono pt-2 border-t border-slate-900">
          <span className="flex items-center gap-1">
            <Terminal className="h-3 w-3" /> LangGraph Orchestrated
          </span>
          <span className="h-1.5 w-1.5 bg-slate-800 rounded-full" />
          <span>Strict LLM Validator Layer</span>
        </div>
      </div>
    </div>
  );
}
