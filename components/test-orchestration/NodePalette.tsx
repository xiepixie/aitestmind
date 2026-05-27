"use client";

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { NodeType } from '@/types/test-case';
import { Network, Clock, CheckCircle, Flag, GitBranch, ChevronLeft, ChevronRight, Brain, Users, Compass } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface NodePaletteProps {
  onAddNode: (nodeType: NodeType) => void;
  hasEndNode?: boolean;
}

export default function NodePalette({ onAddNode, hasEndNode = false }: NodePaletteProps) {
  const [collapsed, setCollapsed] = useState(false);
  const t = useTranslations('nodePalette');
  
  const nodeTypes = [
    {
      type: 'api' as NodeType,
      labelKey: 'api',
      descriptionKey: 'api',
      icon: Network,
      colorStyle: { color: 'hsl(var(--chart-1))' },
      bgColorClass: 'hover:bg-accent/50',
      bgColorStyle: { backgroundColor: 'hsl(var(--chart-1) / 0.1)' },
    },
    {
      type: 'parallel' as NodeType,
      labelKey: 'parallel',
      descriptionKey: 'parallel',
      icon: GitBranch,
      colorStyle: { color: 'hsl(var(--chart-2))' },
      bgColorClass: 'hover:bg-accent/50',
      bgColorStyle: { backgroundColor: 'hsl(var(--chart-2) / 0.1)' },
    },
    {
      type: 'wait' as NodeType,
      labelKey: 'delay',
      descriptionKey: 'delay',
      icon: Clock,
      colorStyle: { color: 'hsl(var(--chart-3))' },
      bgColorClass: 'hover:bg-accent/50',
      bgColorStyle: { backgroundColor: 'hsl(var(--chart-3) / 0.1)' },
    },
    {
      type: 'assertion' as NodeType,
      labelKey: 'assert',
      descriptionKey: 'assert',
      icon: CheckCircle,
      colorStyle: { color: 'hsl(var(--chart-4))' },
      bgColorClass: 'hover:bg-accent/50',
      bgColorStyle: { backgroundColor: 'hsl(var(--chart-4) / 0.1)' },
    },
    {
      type: 'agent' as NodeType,
      labelKey: 'agent',
      descriptionKey: 'agentDesc',
      icon: Brain,
      colorStyle: { color: '#5E5CF6' },
      bgColorClass: 'hover:bg-indigo-500/5',
      bgColorStyle: { backgroundColor: 'rgba(94, 92, 246, 0.08)' },
    },
    {
      type: 'crew' as NodeType,
      labelKey: 'crew',
      descriptionKey: 'crewDesc',
      icon: Users,
      colorStyle: { color: '#A855F7' },
      bgColorClass: 'hover:bg-purple-500/5',
      bgColorStyle: { backgroundColor: 'rgba(168, 85, 247, 0.08)' },
    },
    {
      type: 'mcp' as NodeType,
      labelKey: 'mcp',
      descriptionKey: 'mcpDesc',
      icon: Compass,
      colorStyle: { color: '#0EA5E9' },
      bgColorClass: 'hover:bg-sky-500/5',
      bgColorStyle: { backgroundColor: 'rgba(14, 165, 233, 0.08)' },
    },
    {
      type: 'end' as NodeType,
      labelKey: 'condition',
      descriptionKey: 'condition',
      icon: Flag,
      colorStyle: { color: 'hsl(var(--chart-5))' },
      bgColorClass: 'hover:bg-accent/50',
      bgColorStyle: { backgroundColor: 'hsl(var(--chart-5) / 0.1)' },
    },
  ];

  const onDragStart = (event: React.DragEvent, nodeType: NodeType) => {
    if (nodeType === 'end' && hasEndNode) {
      event.preventDefault();
      return;
    }

    event.dataTransfer.setData('application/reactflow', nodeType);
    event.dataTransfer.effectAllowed = 'move';
    window.dispatchEvent(new CustomEvent('test-flow-drag-start', { detail: { nodeType } }));
  };

  const onDragEnd = () => {
    window.dispatchEvent(new CustomEvent('test-flow-drag-end'));
  };

  const handleAddNode = (nodeType: NodeType) => {
    if (nodeType === 'end' && hasEndNode) return;
    onAddNode(nodeType);
  };

  if (collapsed) {
    return (
      <div className="w-12 h-full bg-muted/50 border-r border-[#e5e7eb] dark:border-[#4b5563] flex flex-col items-center py-4 gap-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setCollapsed(false)}
          className="p-2"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
        
        {nodeTypes.map((nodeType) => {
          const Icon = nodeType.icon;
          return (
            <div
              key={nodeType.type}
              draggable={!(nodeType.type === 'end' && hasEndNode)}
              onDragStart={(event) => onDragStart(event, nodeType.type)}
              onDragEnd={onDragEnd}
              onClick={() => handleAddNode(nodeType.type)}
              className={nodeType.type === 'end' && hasEndNode ? 'cursor-not-allowed opacity-45' : 'cursor-move'}
            >
              <Button
                variant="ghost"
                size="sm"
                className="p-2"
                title={nodeType.type === 'end' && hasEndNode ? t('endAlreadyExists') : t(nodeType.labelKey as any)}
                disabled={nodeType.type === 'end' && hasEndNode}
              >
                <Icon className="h-5 w-5" style={nodeType.colorStyle} />
              </Button>
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div className="w-64 h-full bg-muted/50 border-r border-[#e5e7eb] dark:border-[#4b5563] flex flex-col">
      {/* 头部 */}
      <div className="flex items-center justify-between p-4 border-b border-[#e5e7eb] dark:border-[#4b5563] bg-background">
        <h3 className="font-semibold text-sm">{t('title')}</h3>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setCollapsed(true)}
          className="p-2 h-8 w-8"
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
      </div>

      {/* 节点列表 */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        <div className="text-xs text-muted-foreground mb-4">
        {t('dragTip')}
        </div>
        
        {nodeTypes.map((nodeType) => {
          const Icon = nodeType.icon;
          return (
            <Card
              key={nodeType.type}
              draggable={!(nodeType.type === 'end' && hasEndNode)}
              onDragStart={(event) => onDragStart(event, nodeType.type)}
              onDragEnd={onDragEnd}
              onClick={() => handleAddNode(nodeType.type)}
              title={nodeType.type === 'end' && hasEndNode ? t('endAlreadyExists') : undefined}
              className={`p-3 transition-all border-2 ${
                nodeType.type === 'end' && hasEndNode
                  ? 'cursor-not-allowed opacity-50 grayscale border-dashed'
                  : `cursor-move ${nodeType.bgColorClass} hover:border-primary hover:shadow-md`
              }`}
              style={nodeType.bgColorStyle}
            >
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-md bg-background/80" style={nodeType.colorStyle}>
                  <Icon className="h-5 w-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-sm">{t(nodeType.labelKey as any)}</div>
                  <div className="text-xs text-muted-foreground mt-1">
                    {nodeType.type === 'end' && hasEndNode ? t('endAlreadyExists') : t(nodeType.descriptionKey as any)}
                  </div>
                </div>
              </div>
            </Card>
          );
        })}
        
      </div>

    </div>
  );
}

