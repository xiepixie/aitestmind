/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars */
'use client';

import React, { forwardRef, useEffect, useImperativeHandle, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Cpu, Brain, Users, Code, BookOpen, Settings, AlertCircle, FileText, CheckSquare, Terminal } from 'lucide-react';

export interface MentionListItem {
  id: string;
  label: string;
  type: string;
  description?: string;
  resourceId: string;
  versionId?: string;
  riskLevel?: 'read' | 'write' | 'high';
}

interface MentionListProps {
  items: MentionListItem[];
  command: (item: MentionListItem) => void;
}

export const MentionList = forwardRef<any, MentionListProps>((props, ref) => {
  const [selectedIndex, setSelectedIndex] = useState(0);

  const selectItem = (index: number) => {
    const item = props.items[index];
    if (item) {
      props.command(item);
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'agent':
        return <Brain className="w-3.5 h-3.5 text-primary" />;
      case 'crew':
        return <Users className="w-3.5 h-3.5 text-purple-400" />;
      case 'skill':
        return <Code className="w-3.5 h-3.5 text-emerald-400" />;
      case 'mcp_server':
      case 'mcp_tool':
      case 'mcp':
        return <Cpu className="w-3.5 h-3.5 text-blue-400" />;
      case 'model_profile':
      case 'model':
        return <Settings className="w-3.5 h-3.5 text-indigo-400" />;
      case 'api_contract':
      case 'api':
        return <Terminal className="w-3.5 h-3.5 text-amber-500" />;
      case 'knowledge':
        return <BookOpen className="w-3.5 h-3.5 text-sky-400" />;
      case 'test_case':
      case 'test-case':
        return <CheckSquare className="w-3.5 h-3.5 text-teal-400" />;
      case 'test_suite':
      case 'test-suite':
        return <FileText className="w-3.5 h-3.5 text-purple-400" />;
      case 'test_run':
      case 'test-run':
        return <Cpu className="w-3.5 h-3.5 text-rose-400" />;
      case 'requirement_model':
        return <FileText className="w-3.5 h-3.5 text-indigo-400" />;
      default:
        return <Settings className="w-3.5 h-3.5 text-muted-foreground" />;
    }
  };

  const getBadgeColor = (type: string) => {
    switch (type) {
      case 'agent':
        return 'bg-primary/10 text-primary border-primary/20';
      case 'crew':
        return 'bg-purple-500/10 text-purple-400 border-purple-500/20';
      case 'skill':
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
      case 'mcp_server':
      case 'mcp_tool':
      case 'mcp':
        return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
      case 'model_profile':
      case 'model':
        return 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20';
      case 'api_contract':
      case 'api':
        return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
      case 'test_case':
      case 'test-case':
        return 'bg-teal-500/10 text-teal-400 border-teal-500/20';
      case 'test_suite':
      case 'test-suite':
        return 'bg-purple-500/10 text-purple-400 border-purple-500/20';
      case 'test_run':
      case 'test-run':
        return 'bg-rose-500/10 text-rose-400 border-rose-500/20';
      default:
        return 'bg-muted text-muted-foreground border-border/80';
    }
  };

  const getRiskBadge = (level?: 'read' | 'write' | 'high') => {
    if (!level) return null;
    if (level === 'high') {
      return <Badge className="bg-rose-500/10 text-rose-400 border border-rose-500/20 text-[8px] h-4 scale-90 px-1 font-mono">HIGH RISK</Badge>;
    }
    if (level === 'write') {
      return <Badge className="bg-amber-500/10 text-amber-400 border border-amber-500/20 text-[8px] h-4 scale-90 px-1 font-mono">WRITE</Badge>;
    }
    return <Badge className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[8px] h-4 scale-90 px-1 font-mono">READ</Badge>;
  };

  useImperativeHandle(ref, () => ({
    onKeyDown: (x: { event: KeyboardEvent }) => {
      if (x.event.key === 'ArrowUp') {
        setSelectedIndex((selectedIndex + props.items.length - 1) % props.items.length);
        return true;
      }

      if (x.event.key === 'ArrowDown') {
        setSelectedIndex((selectedIndex + 1) % props.items.length);
        return true;
      }

      if (x.event.key === 'Enter') {
        selectItem(selectedIndex);
        return true;
      }

      return false;
    },
  }));

  useEffect(() => {
    setSelectedIndex(0);
  }, [props.items]);

  if (props.items.length === 0) {
    return (
      <div className="bg-popover border border-border text-popover-foreground rounded-lg shadow-lg p-2.5 text-xs text-muted-foreground w-64 flex items-center gap-1.5 font-sans">
        <AlertCircle className="w-3.5 h-3.5 text-rose-400" />
        No results found
      </div>
    );
  }

  return (
    <div className="bg-popover/95 border-2 border-border text-popover-foreground rounded-lg shadow-2xl overflow-hidden w-80 font-sans backdrop-blur-md max-h-72 overflow-y-auto scrollbar-thin flex flex-col p-1 z-50">
      {props.items.map((item, index) => (
        <button
          key={item.id}
          type="button"
          onClick={() => selectItem(index)}
          className={`w-full text-left px-3 py-2 rounded-md flex items-center justify-between text-xs transition-colors border border-transparent ${
            index === selectedIndex
              ? 'bg-primary/10 border-primary/20 text-foreground font-semibold'
              : 'hover:bg-muted/40 text-muted-foreground hover:text-foreground'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <div className="flex-shrink-0">{getIcon(item.type)}</div>
            <div className="flex flex-col truncate flex-1">
              <span className="truncate text-[11px] text-foreground font-medium">{item.label}</span>
              {item.description && (
                <span className="text-[9px] text-muted-foreground/80 truncate font-light mt-0.5">
                  {item.description}
                </span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-1 ml-2 flex-shrink-0">
            {getRiskBadge(item.riskLevel)}
            <Badge className={`${getBadgeColor(item.type)} border text-[8px] uppercase tracking-wider px-1 py-0.5 scale-90`}>
              {item.type}
            </Badge>
          </div>
        </button>
      ))}
    </div>
  );
});

MentionList.displayName = 'MentionList';
