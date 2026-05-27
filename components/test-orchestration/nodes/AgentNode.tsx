"use client";

import React, { useState } from 'react';
import { Handle, Position, NodeProps } from '@xyflow/react';
import { Brain, Loader2, CheckCircle2, XCircle, Trash2 } from 'lucide-react';

interface ExecutionStatus {
  status?: 'pending' | 'running' | 'success' | 'error';
  duration?: number;
  error?: string;
  tokensUsed?: number;
}

export default function AgentNode({ data, selected, id }: NodeProps) {
  const nodeData = data as any;
  const agentName = nodeData?.name || '未指定智能体';
  const role = nodeData?.role || 'Agent';
  const modelName = nodeData?.modelName || 'gpt-4o';
  const execution = nodeData?.execution as ExecutionStatus | undefined;
  const [isHovered, setIsHovered] = useState(false);

  const getStatusIcon = () => {
    if (!execution?.status || execution.status === 'pending') {
      return <Brain className="h-5 w-5 text-indigo-500" />;
    }
    
    switch (execution.status) {
      case 'running':
        return <Loader2 className="h-5 w-5 text-indigo-500 animate-spin" />;
      case 'success':
        return <CheckCircle2 className="h-5 w-5 text-emerald-500" />;
      case 'error':
        return <XCircle className="h-5 w-5 text-rose-500" />;
      default:
        return <Brain className="h-5 w-5 text-indigo-500" />;
    }
  };

  const getBorderColor = () => {
    if (!execution?.status) return 'border-[#e5e7eb] dark:border-[#4b5563] hover:border-indigo-500';
    
    switch (execution.status) {
      case 'running':
        return 'border-indigo-500 shadow-[0_0_8px_rgba(94,92,246,0.5)]';
      case 'success':
        return 'border-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.4)]';
      case 'error':
        return 'border-rose-500 shadow-[0_0_8px_rgba(239,68,68,0.4)]';
      default:
        return 'border-[#e5e7eb] dark:border-[#4b5563] hover:border-indigo-500';
    }
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    const deleteEvent = new CustomEvent('node-delete', { 
      detail: { nodeId: id },
      bubbles: true 
    });
    document.dispatchEvent(deleteEvent);
  };
  
  return (
    <>
      <div 
        className={`group relative px-4 py-3 shadow-lg rounded-lg bg-card border-2 transition-all min-w-[180px] select-none ${
          selected ? 'border-indigo-600 ring-2 ring-indigo-500/20' : getBorderColor()
        }`}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        <button
          onClick={handleDelete}
          className="absolute -top-2 -right-2 w-5 h-5 bg-destructive text-destructive-foreground rounded-full opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center shadow-md hover:scale-110 z-10"
        >
          <Trash2 className="w-3 h-3" />
        </button>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {getStatusIcon()}
              <div className="font-bold text-xs text-slate-100">{agentName}</div>
            </div>
          </div>
          
          <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
            <span>{role}</span>
            <span className="bg-indigo-500/10 text-indigo-400 px-1 rounded">{modelName}</span>
          </div>

          {execution?.tokensUsed !== undefined && (
            <div className="text-[10px] text-slate-400 font-mono">
              Tokens: {execution.tokensUsed}
            </div>
          )}

          {execution?.status === 'error' && execution.error && (
            <div className="text-[10px] p-1.5 bg-rose-500/10 border border-rose-500/20 rounded text-rose-400 mt-2 font-mono break-words">
              {execution.error}
            </div>
          )}
        </div>
      </div>

      <Handle type="target" position={Position.Top} id="top" className="w-3 h-3 !bg-[#e5e7eb] dark:!bg-[#4b5563] hover:!bg-indigo-500 transition-colors" />
      <Handle type="target" position={Position.Left} id="left" className="w-3 h-3 !bg-[#e5e7eb] dark:!bg-[#4b5563] hover:!bg-indigo-500 transition-colors" />
      <Handle type="source" position={Position.Bottom} id="bottom" className="w-3 h-3 !bg-[#e5e7eb] dark:!bg-[#4b5563] hover:!bg-indigo-500 transition-colors" />
      <Handle type="source" position={Position.Right} id="right" className="w-3 h-3 !bg-[#e5e7eb] dark:!bg-[#4b5563] hover:!bg-indigo-500 transition-colors" />
    </>
  );
}
