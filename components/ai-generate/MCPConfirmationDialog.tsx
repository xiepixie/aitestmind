/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars */
'use client';

import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ShieldAlert, AlertTriangle, Play, XCircle } from 'lucide-react';

interface MCPConfirmationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  toolCall: {
    id: string;
    serverName: string;
    toolName: string;
    riskLevel: 'read' | 'write' | 'high';
    arguments: any;
  } | null;
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
}

export function MCPConfirmationDialog({
  open,
  onOpenChange,
  toolCall,
  onApprove,
  onReject,
}: MCPConfirmationDialogProps) {
  if (!toolCall) return null;

  const getRiskLabel = (level: 'read' | 'write' | 'high') => {
    switch (level) {
      case 'high':
        return <Badge className="bg-rose-500/10 text-rose-400 border border-rose-500/20 font-mono text-[9px]">HIGH RISK ACTION</Badge>;
      case 'write':
        return <Badge className="bg-amber-500/10 text-amber-400 border border-amber-500/20 font-mono text-[9px]">WRITABLE ACTION</Badge>;
      default:
        return <Badge className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-mono text-[9px]">READ ONLY ACTION</Badge>;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md bg-card border-border text-foreground font-sans rounded-xl p-5 shadow-2xl">
        <DialogHeader className="space-y-3">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
              toolCall.riskLevel === 'high' ? 'bg-rose-500/10 text-rose-500' : 'bg-amber-500/10 text-amber-500'
            }`}>
              {toolCall.riskLevel === 'high' ? <ShieldAlert className="w-5 h-5" /> : <AlertTriangle className="w-5 h-5" />}
            </div>
            <div>
              <DialogTitle className="text-sm font-bold text-foreground">需要确认 AI 安全调用授权</DialogTitle>
              <DialogDescription className="text-[10px] text-muted-foreground mt-0.5">
                AI 智能体请求通过 MCP 协议在您本地运行写入或高风险命令
              </DialogDescription>
            </div>
          </div>
          
          <div className="flex items-center gap-2 mt-2 pt-2 border-t border-border/40">
            {getRiskLabel(toolCall.riskLevel)}
            <span className="text-[10px] font-mono text-muted-foreground font-bold">
              {toolCall.serverName} / {toolCall.toolName}
            </span>
          </div>
        </DialogHeader>

        {/* Arguments inspector */}
        <div className="my-4 space-y-1.5">
          <label className="text-[10px] uppercase font-bold text-muted-foreground block">操作入参 (Arguments)</label>
          <pre className="font-mono text-[10px] p-3 rounded-lg border border-border/80 bg-muted/30 overflow-x-auto max-h-44 scrollbar-thin text-foreground leading-relaxed">
            {JSON.stringify(toolCall.arguments, null, 2)}
          </pre>
        </div>

        <div className="p-3 border border-rose-500/20 rounded-lg bg-rose-500/5 text-[10px] text-rose-400 leading-relaxed">
          {toolCall.riskLevel === 'high' ? (
            <strong>🚨 警告: 这是一个高风险操作，可能会修改数据库表、向外部推送分支、部署服务或调用 Jira 写入，请仔细确认入参内容！</strong>
          ) : (
            <strong>⚠️ 提示: 此操作属于写入类型，但仍在沙盒控制边界内，确认后将允许 AI 智能体继续往下执行。</strong>
          )}
        </div>

        {/* Footer actions */}
        <DialogFooter className="mt-5 flex gap-2 sm:justify-end">
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              onReject(toolCall.id);
              onOpenChange(false);
            }}
            className="h-8 text-[11px] text-muted-foreground hover:text-foreground font-sans gap-1"
          >
            <XCircle className="w-3.5 h-3.5 text-rose-500" /> 拒绝执行 (Deny)
          </Button>
          <Button
            size="sm"
            onClick={() => {
              onApprove(toolCall.id);
              onOpenChange(false);
            }}
            className={`h-8 text-[11px] font-sans gap-1 text-white ${
              toolCall.riskLevel === 'high' ? 'bg-rose-600 hover:bg-rose-500' : 'bg-primary hover:bg-primary/95'
            }`}
          >
            <Play className="w-3.5 h-3.5" /> 批准执行 (Approve)
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
