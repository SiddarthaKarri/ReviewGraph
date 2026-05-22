'use client';

import React from 'react';
import { Search, Code, CheckCircle, ArrowRight, Activity } from 'lucide-react';

interface AgentWorkflowProps {
  currentAgent: string | null;
  status: 'idle' | 'running' | 'completed' | 'error';
}

export default function AgentWorkflow({ currentAgent, status }: AgentWorkflowProps) {
  // Normalize agent string to lowercase for comparisons
  const agentLower = currentAgent ? currentAgent.toLowerCase() : '';

  const steps = [
    {
      name: 'Context Agent',
      icon: Search,
      desc: 'Architecture & Imports mapping',
      isActive: agentLower.includes('context'),
      isDone: status === 'completed' || agentLower.includes('review') || agentLower.includes('validator'),
    },
    {
      name: 'Review Agent',
      icon: Code,
      desc: 'Logic, bug & security review',
      isActive: agentLower.includes('review'),
      isDone: status === 'completed' || agentLower.includes('validator'),
    },
    {
      name: 'Validator Agent',
      icon: CheckCircle,
      desc: 'Quality check & code rewrite',
      isActive: agentLower.includes('validator'),
      isDone: status === 'completed',
    },
  ];

  return (
    <div className="w-full bg-[#111827] border border-[#1F2937] rounded-xl p-6 shadow-xl">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-lg font-semibold flex items-center gap-2 text-white">
          <Activity className="h-5 w-5 text-emerald-500" />
          Live Agent Orchestration
        </h2>
        {status === 'running' && (
          <span className="flex items-center gap-1.5 text-xs text-emerald-400 bg-emerald-950/50 px-2.5 py-1 rounded-full border border-emerald-900/50 font-mono">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
            Agent graph running...
          </span>
        )}
        {status === 'completed' && (
          <span className="text-xs text-sky-400 bg-sky-950/50 px-2.5 py-1 rounded-full border border-sky-900/50 font-mono">
            Orchestration Finished
          </span>
        )}
        {status === 'idle' && (
          <span className="text-xs text-gray-400 bg-gray-900 px-2.5 py-1 rounded-full border border-gray-800 font-mono">
            Idle
          </span>
        )}
      </div>

      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4 lg:gap-2">
        {steps.map((step, idx) => {
          const StepIcon = step.icon;
          let containerClass = "flex-1 relative flex items-center gap-4 p-4 rounded-lg border ";
          let iconClass = "h-10 w-10 rounded-lg flex items-center justify-center ";

          if (step.isActive && status === 'running') {
            containerClass += "bg-emerald-950/20 border-emerald-500/50 running-ring";
            iconClass += "bg-emerald-500 text-black";
          } else if (step.isDone) {
            containerClass += "bg-slate-900/40 border-slate-800/80";
            iconClass += "bg-emerald-500/10 text-emerald-400";
          } else {
            containerClass += "bg-slate-950/20 border-slate-900 text-gray-500";
            iconClass += "bg-slate-900 text-gray-600";
          }

          return (
            <React.Fragment key={step.name}>
              <div className={containerClass}>
                <div className={iconClass}>
                  <StepIcon className="h-5 w-5" />
                </div>
                <div>
                  <h3 className={`text-sm font-semibold ${step.isActive || step.isDone ? 'text-white' : 'text-gray-500'}`}>
                    {step.name}
                  </h3>
                  <p className="text-xs text-gray-400 mt-0.5">{step.desc}</p>
                </div>
                {step.isDone && (
                  <div className="absolute top-2 right-2">
                    <span className="text-[10px] uppercase font-mono tracking-wider font-semibold text-emerald-400 bg-emerald-950/50 px-1.5 py-0.5 rounded border border-emerald-900/30">
                      Done
                    </span>
                  </div>
                )}
                {step.isActive && status === 'running' && (
                  <div className="absolute top-2 right-2">
                    <span className="text-[10px] uppercase font-mono tracking-wider font-semibold text-emerald-400 bg-emerald-950/50 px-1.5 py-0.5 rounded border border-emerald-900/30 animate-pulse">
                      Active
                    </span>
                  </div>
                )}
              </div>

              {idx < steps.length - 1 && (
                <div className="hidden lg:flex items-center justify-center px-2">
                  <ArrowRight className={`h-5 w-5 ${step.isDone ? 'text-emerald-500' : 'text-slate-800'}`} />
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}
