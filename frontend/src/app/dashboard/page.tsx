'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { 
  ArrowLeft, RefreshCw, AlertCircle, Play, 
  MessageSquareCode, GitCommit, FileDiff, HelpCircle, Layers 
} from 'lucide-react';

import { ChangedFile, ReviewComment, CodeContext, LogEntry } from '../../types';
import AgentWorkflow from '../../components/AgentWorkflow';
import ConsoleLogs from '../../components/ConsoleLogs';
import FileSelector from '../../components/FileSelector';
import CommentCard from '../../components/CommentCard';
import ArchitectureSummary from '../../components/ArchitectureSummary';

export default function Dashboard() {
  const router = useRouter();

  // Settings loaded from localStorage
  const [githubUrl, setGithubUrl] = useState<string | null>(null);
  const [rawDiff, setRawDiff] = useState<string | null>(null);
  const [prDescription, setPrDescription] = useState('');
  const [githubToken, setGithubToken] = useState('');

  // Workflow State
  const [status, setStatus] = useState<'idle' | 'running' | 'completed' | 'error'>('idle');
  const [currentAgent, setCurrentAgent] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  
  // Data State
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [changedFiles, setChangedFiles] = useState<ChangedFile[]>([]);
  const [codeContext, setCodeContext] = useState<CodeContext | null>(null);
  const [draftComments, setDraftComments] = useState<ReviewComment[]>([]);
  const [validatedComments, setValidatedComments] = useState<ReviewComment[]>([]);
  
  // UI State
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'comments' | 'architecture' | 'drafts' | 'diff'>('comments');

  // Load configuration on mount
  useEffect(() => {
    const storedUrl = localStorage.getItem('code_reviewer_github_url');
    const storedDiff = localStorage.getItem('code_reviewer_raw_diff');
    const storedDesc = localStorage.getItem('code_reviewer_pr_description') || '';
    const storedToken = localStorage.getItem('code_reviewer_github_token') || '';

    if (!storedUrl && !storedDiff) {
      // Redirect to landing page if no PR URL or diff is stored
      router.push('/');
      return;
    }

    setGithubUrl(storedUrl);
    setRawDiff(storedDiff);
    setPrDescription(storedDesc);
    setGithubToken(storedToken);
  }, [router]);

  // Trigger the review process once inputs are loaded
  useEffect(() => {
    if (githubUrl === null && rawDiff === null) return;
    
    // Automatically trigger
    handleStartReview();
  }, [githubUrl, rawDiff]);

  const handleStartReview = async () => {
    // Reset state
    setStatus('running');
    setCurrentAgent('System Setup');
    setLogs([]);
    setChangedFiles([]);
    setCodeContext(null);
    setDraftComments([]);
    setValidatedComments([]);
    setErrorMessage(null);
    setSelectedFile(null);
    setActiveTab('comments');

    const API_BASE = 'http://localhost:8000';

    try {
      // 1. Trigger POST endpoint to initialize review workspace
      const resp = await fetch(`${API_BASE}/api/review/trigger`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          github_url: githubUrl || undefined,
          raw_diff: rawDiff || undefined,
          pr_description: prDescription,
          github_token: githubToken || undefined
        }),
      });

      if (!resp.ok) {
        const errorData = await resp.json();
        throw new Error(errorData.detail || 'Failed to trigger review workflow.');
      }

      const { task_id } = await resp.json();

      // 2. Open Server-Sent Events stream
      const eventSource = new EventSource(`${API_BASE}/api/review/stream/${task_id}`);

      // Handle logs
      eventSource.addEventListener('log', (e: MessageEvent) => {
        const logData = JSON.parse(e.data);
        setLogs((prev) => [...prev, {
          message: logData.message,
          agent: logData.agent,
          level: logData.level
        }]);

        // Keep current agent updated based on logs
        if (logData.agent !== 'System' && logData.agent !== 'Validator Agent' && logData.agent !== 'Review Agent' && logData.agent !== 'Context Agent') {
          // ignore
        } else {
          setCurrentAgent(logData.agent);
        }
      });

      // Handle agent completion steps
      eventSource.addEventListener('agent_complete', (e: MessageEvent) => {
        const stepData = JSON.parse(e.data);
        const agentName = stepData.agent;
        
        // Add log entry
        setLogs((prev) => [...prev, {
          message: `${agentName} complete. ${stepData.message} (${stepData.duration_seconds}s)`,
          agent: agentName,
          level: 'success'
        }]);

        // Update corresponding state blocks
        const updates = stepData.state_update;
        if (updates.code_context) {
          setCodeContext(updates.code_context);
        }
        if (updates.review_comments) {
          setDraftComments(updates.review_comments);
        }
        if (updates.validated_comments) {
          setValidatedComments(updates.validated_comments);
        }
      });

      // Handle overall completion
      eventSource.addEventListener('complete', (e: MessageEvent) => {
        const completeData = JSON.parse(e.data);
        
        setLogs((prev) => [...prev, {
          message: completeData.message,
          agent: 'System',
          level: 'success'
        }]);

        if (completeData.changed_files) {
          setChangedFiles(completeData.changed_files);
        }

        setStatus('completed');
        setCurrentAgent(null);
        eventSource.close();
      });

      // Handle error events
      eventSource.addEventListener('error', (e: MessageEvent) => {
        // SSE sometimes fires simple error objects or custom JSON errors
        try {
          const errData = JSON.parse(e.data);
          setErrorMessage(errData.detail || 'An unexpected execution error occurred.');
        } catch {
          setErrorMessage('Failed to connect to review stream. Please make sure the backend server is running.');
        }
        
        setStatus('error');
        setCurrentAgent(null);
        eventSource.close();
      });

      // Fallback listener for connection issues
      eventSource.onerror = (e) => {
        // If graph hasn't finished, treat as connection error
        setStatus((currentStatus) => {
          if (currentStatus === 'running') {
            setErrorMessage('Review stream connection closed unexpectedly.');
            return 'error';
          }
          return currentStatus;
        });
        eventSource.close();
      };

    } catch (err: any) {
      setErrorMessage(err.message || 'Connection to API failed.');
      setStatus('error');
      setCurrentAgent(null);
    }
  };

  // Helper count aggregates
  const criticalCount = validatedComments.filter(c => c.severity === 'critical').length;
  const warningCount = validatedComments.filter(c => c.severity === 'warning').length;
  
  // Calculate comment counts per file
  const commentCounts: Record<string, number> = {};
  validatedComments.forEach((c) => {
    commentCounts[c.file_path] = (commentCounts[c.file_path] || 0) + 1;
  });

  // Filter comments based on selected file
  const filteredValidatedComments = selectedFile
    ? validatedComments.filter((c) => c.file_path === selectedFile)
    : validatedComments;

  const filteredDraftComments = selectedFile
    ? draftComments.filter((c) => c.file_path === selectedFile)
    : draftComments;

  // Selected file's diff patch
  const selectedFileDiff = selectedFile
    ? changedFiles.find((f) => f.filepath === selectedFile)?.patch || ''
    : '';

  return (
    <div className="min-h-screen bg-[#0B0F19] text-[#E2E8F0] p-6 space-y-6 flex flex-col">
      {/* Top Header Bar */}
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-[#111827] border border-[#1F2937] p-4 rounded-xl shadow-md">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.push('/')}
            className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition-colors cursor-pointer border border-[#1F2937]"
            title="Go Back"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h1 className="text-sm font-bold text-white tracking-wide">
              {githubUrl ? githubUrl.split('/').slice(-3).join('/') : 'Raw Diff Inspection Workspace'}
            </h1>
            <p className="text-xs text-slate-500 font-mono mt-0.5">
              Target Mode: {githubUrl ? 'GitHub Pull Request' : 'Manual Code Diff'}
            </p>
          </div>
        </div>

        {/* Severity Metrics & Actions */}
        <div className="flex items-center gap-3 self-end sm:self-center">
          {status === 'completed' && (
            <div className="flex items-center gap-2 mr-2 select-none">
              <span className="text-[10px] font-mono font-bold bg-rose-950/40 text-rose-400 border border-rose-900/50 px-2 py-1 rounded">
                CRITICAL: {criticalCount}
              </span>
              <span className="text-[10px] font-mono font-bold bg-amber-950/40 text-amber-400 border border-amber-900/50 px-2 py-1 rounded">
                WARNINGS: {warningCount}
              </span>
            </div>
          )}

          <button
            onClick={handleStartReview}
            disabled={status === 'running'}
            className="bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-semibold py-2 px-4 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${status === 'running' ? 'animate-spin' : ''}`} />
            Run Review Again
          </button>
        </div>
      </header>

      {/* Orchestration Workflow and Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-5 h-full">
          <AgentWorkflow currentAgent={currentAgent} status={status} />
        </div>
        <div className="lg:col-span-7">
          <ConsoleLogs logs={logs} />
        </div>
      </div>

      {/* Error Message banner */}
      {errorMessage && (
        <div className="bg-rose-950/20 border border-rose-900/50 p-4 rounded-xl flex items-start gap-3">
          <AlertCircle className="h-5 w-5 text-rose-400 shrink-0 mt-0.5" />
          <div>
            <h4 className="text-sm font-bold text-rose-300">Execution Error Encountered</h4>
            <p className="text-xs text-rose-200 mt-1 whitespace-pre-wrap">{errorMessage}</p>
          </div>
        </div>
      )}

      {/* Main Workspace Panels */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch min-h-[480px]">
        {/* Sidebar: Files Selector */}
        <div className="lg:col-span-3">
          <FileSelector
            files={changedFiles}
            selectedFile={selectedFile}
            onSelectFile={setSelectedFile}
            commentCounts={commentCounts}
          />
        </div>

        {/* Details and Review View Panel */}
        <div className="lg:col-span-9 bg-[#111827] border border-[#1F2937] rounded-xl flex flex-col overflow-hidden shadow-xl">
          {/* Tab Navigation Header */}
          <div className="bg-slate-900/60 border-b border-[#1F2937] px-4 flex overflow-x-auto gap-2">
            <button
              onClick={() => setActiveTab('comments')}
              className={`py-3 px-4 text-xs font-semibold font-mono border-b-2 transition-all flex items-center gap-1.5 ${
                activeTab === 'comments'
                  ? 'border-indigo-500 text-white'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <MessageSquareCode className="h-4 w-4" />
              Validated Reviews ({filteredValidatedComments.length})
            </button>
            
            <button
              onClick={() => setActiveTab('architecture')}
              className={`py-3 px-4 text-xs font-semibold font-mono border-b-2 transition-all flex items-center gap-1.5 ${
                activeTab === 'architecture'
                  ? 'border-indigo-500 text-white'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Layers className="h-4 w-4" />
              Architecture Context
            </button>

            <button
              onClick={() => setActiveTab('drafts')}
              className={`py-3 px-4 text-xs font-semibold font-mono border-b-2 transition-all flex items-center gap-1.5 ${
                activeTab === 'drafts'
                  ? 'border-indigo-500 text-white'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <GitCommit className="h-4 w-4" />
              Raw LLM Drafts ({filteredDraftComments.length})
            </button>

            <button
              onClick={() => setActiveTab('diff')}
              className={`py-3 px-4 text-xs font-semibold font-mono border-b-2 transition-all flex items-center gap-1.5 ${
                activeTab === 'diff'
                  ? 'border-indigo-500 text-white'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <FileDiff className="h-4 w-4" />
              Unified Patch
            </button>
          </div>

          {/* Tab Contents */}
          <div className="flex-1 p-6 overflow-y-auto max-h-[500px]">
            {activeTab === 'comments' && (
              <div className="space-y-4">
                {filteredValidatedComments.length === 0 ? (
                  <div className="text-center text-slate-500 py-12 flex flex-col justify-center items-center gap-2">
                    <MessageSquareCode className="h-10 w-10 text-slate-700" />
                    <p className="text-sm font-medium">No validated review comments found.</p>
                    <p className="text-xs text-slate-600">The validator agent may have removed weak feedback, or no issues were detected.</p>
                  </div>
                ) : (
                  filteredValidatedComments.map((comment, index) => (
                    <CommentCard key={index} comment={comment} />
                  ))
                )}
              </div>
            )}

            {activeTab === 'architecture' && (
              <ArchitectureSummary context={codeContext} />
            )}

            {activeTab === 'drafts' && (
              <div className="space-y-4">
                <div className="bg-indigo-950/15 border border-indigo-900/50 p-4 rounded-xl text-xs text-indigo-300 font-mono flex items-start gap-2.5 mb-2">
                  <HelpCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold">Educational Insight:</span> This tab displays the raw comments generated by the **Review Agent** BEFORE they were filtered and refined by the **Validator Agent**. This allows you to inspect the audit layer in action!
                  </div>
                </div>

                {filteredDraftComments.length === 0 ? (
                  <div className="text-center text-slate-500 py-12 flex flex-col justify-center items-center gap-2">
                    <GitCommit className="h-10 w-10 text-slate-700" />
                    <p className="text-sm font-medium">No raw drafts generated.</p>
                  </div>
                ) : (
                  filteredDraftComments.map((comment, index) => (
                    <CommentCard key={index} comment={comment} />
                  ))
                )}
              </div>
            )}

            {activeTab === 'diff' && (
              <div className="bg-slate-950 rounded-xl border border-slate-900 overflow-hidden font-mono text-[11px] leading-relaxed p-4 whitespace-pre overflow-x-auto text-slate-300">
                {selectedFile ? (
                  selectedFileDiff ? (
                    selectedFileDiff.split('\n').map((line, idx) => {
                      let color = 'text-slate-300';
                      if (line.startsWith('+') && !line.startsWith('+++')) {
                        color = 'bg-emerald-950/30 text-emerald-400';
                      } else if (line.startsWith('-') && !line.startsWith('---')) {
                        color = 'bg-rose-950/30 text-rose-400';
                      } else if (line.startsWith('@@')) {
                        color = 'text-cyan-400 font-bold';
                      }
                      return (
                        <div key={idx} className={`${color} px-2 py-0.5`}>
                          {line}
                        </div>
                      );
                    })
                  ) : (
                    <span className="text-slate-600 italic">No patch details available for this file change.</span>
                  )
                ) : (
                  <span className="text-slate-600 italic">Select a file from the sidebar to view its unified patch.</span>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
