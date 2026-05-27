/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars, react-hooks/set-state-in-effect */
'use client';

import React, { useState, useEffect } from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetFooter } from '@/components/ui/sheet';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Check, X, Edit3, Eye, FileText, CheckCircle, AlertTriangle, AlertCircle } from 'lucide-react';
import { ProposalItem } from '@/types/ai-chat';

interface ProposalDetailDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: ProposalItem | null;
  onAdopt: (id: string) => void;
  onReject: (id: string) => void;
  onSave: (id: string, updatedPayload: any) => void;
}

export function ProposalDetailDrawer({
  open,
  onOpenChange,
  item,
  onAdopt,
  onReject,
  onSave,
}: ProposalDetailDrawerProps) {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<'edit' | 'diff' | 'gates'>('edit');
  const [jsonText, setJsonText] = useState('');
  const [jsonError, setJsonError] = useState<string | null>(null);

  useEffect(() => {
    if (item) {
      setJsonText(JSON.stringify(item.payload, null, 2));
      setJsonError(null);
    }
  }, [item]);

  if (!item) return null;

  const handleJsonChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setJsonText(val);
    try {
      JSON.parse(val);
      setJsonError(null);
    } catch (err: any) {
      setJsonError(err.message);
    }
  };

  const handleSavePayload = () => {
    try {
      const parsed = JSON.parse(jsonText);
      onSave(item.id, parsed);
      toast({
        title: '保存成功',
        description: '用例提案负载已更新并重跑本地验证',
      });
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'JSON 格式错误',
        description: err.message,
      });
    }
  };

  // Simple diff generator for visual diff tab
  const renderPayloadDiff = () => {
    const original = item.originalPayload || {};
    const current = item.payload || {};

    const keys = Array.from(new Set([...Object.keys(original), ...Object.keys(current)]));

    return (
      <div className="space-y-4 font-mono text-xs max-h-[500px] overflow-y-auto border border-border/80 rounded-md p-3 bg-muted/20 scrollbar-thin">
        {keys.map((key) => {
          const origVal = JSON.stringify(original[key], null, 2);
          const curVal = JSON.stringify(current[key], null, 2);

          if (origVal === curVal) {
            return (
              <div key={key} className="py-1 border-b border-border/40 text-muted-foreground">
                <span className="text-primary font-bold">{key}</span>: {curVal}
              </div>
            );
          }

          return (
            <div key={key} className="py-2 border-b border-border/60 space-y-1">
              <div className="text-foreground font-bold">{key}</div>
              {origVal !== undefined && (
                <div className="bg-destructive/10 text-rose-400 p-1.5 rounded border border-destructive/20 flex items-start gap-1">
                  <span className="font-bold flex-shrink-0 text-rose-500">-</span>
                  <pre className="whitespace-pre-wrap break-all">{origVal}</pre>
                </div>
              )}
              {curVal !== undefined && (
                <div className="bg-emerald-500/10 text-emerald-400 p-1.5 rounded border border-emerald-500/20 flex items-start gap-1">
                  <span className="font-bold flex-shrink-0 text-emerald-500">+</span>
                  <pre className="whitespace-pre-wrap break-all">{curVal}</pre>
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  // Mock static validation gates
  const renderValidationGates = () => {
    const gates = [
      { id: 'g1', name: 'JSON Schema 格式格式规范', desc: `符合 ${item.schemaVersion} 核心字段约束`, status: 'success' },
      { id: 'g2', name: '断言完整性校验 (status & returnCode)', desc: '每个测试步骤必须包含响应状态码的校验', status: item.payload?.assertionRules?.length ? 'success' : 'warning' },
      { id: 'g3', name: '静态语法扫描 (TypeScript Typecheck)', desc: '参数类型与 API 参数契约定义类型无冲突', status: 'success' },
      { id: 'g4', name: '环境隔离沙盒安全级别检测', desc: '无任何高风险写入指令或明文密匙泄露风险', status: 'success' }
    ];

    return (
      <div className="space-y-3">
        <div className="p-3 border border-border rounded-lg bg-muted/40 text-[11px] leading-relaxed text-muted-foreground">
          用例提案在被 Adopt 存入系统 Draft 库前，必须通过平台的自动质量网关，以防止低质量 AI 资产污染用例库。
        </div>

        {gates.map((g) => (
          <div key={g.id} className="p-3 border border-border/80 rounded-lg bg-card flex items-start gap-3 justify-between">
            <div className="space-y-1">
              <span className="text-[11px] font-bold text-foreground block">{g.name}</span>
              <span className="text-[10px] text-muted-foreground block">{g.desc}</span>
            </div>
            {g.status === 'success' ? (
              <Badge className="bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-mono text-[8px] flex items-center gap-0.5">
                <CheckCircle className="w-3 h-3 text-emerald-500" /> PASSED
              </Badge>
            ) : (
              <Badge className="bg-amber-500/15 text-amber-400 border border-amber-500/30 font-mono text-[8px] flex items-center gap-0.5">
                <AlertTriangle className="w-3 h-3 text-amber-500" /> WARNING
              </Badge>
            )}
          </div>
        ))}
      </div>
    );
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-[580px] sm:w-[580px] p-0 bg-card border-l border-border flex flex-col h-full overflow-hidden font-sans">
        
        {/* Header Section */}
        <div className="p-5 border-b border-border bg-muted/30 flex-shrink-0 flex items-start justify-between gap-4">
          <div className="space-y-1.5 flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <Badge className={`uppercase text-[9px] font-bold border ${
                item.action === 'create' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 
                item.action === 'update' ? 'bg-primary/10 text-primary border-primary/20' : 
                'bg-rose-500/10 text-rose-400 border-rose-500/20'
              }`}>{item.action}</Badge>
              <Badge className="bg-muted border border-border/80 text-muted-foreground text-[9px] font-mono">{item.schemaVersion}</Badge>
            </div>
            <SheetTitle className="text-sm font-bold text-foreground truncate">{item.title}</SheetTitle>
            <SheetDescription className="text-[10px] text-muted-foreground truncate">
              Confidence Score: <span className="font-bold text-emerald-400 font-mono">{item.confidenceScore}%</span>
            </SheetDescription>
          </div>
        </div>

        {/* Tab triggers */}
        <Tabs value={activeTab} onValueChange={(val: any) => setActiveTab(val)} className="flex-1 flex flex-col overflow-hidden">
          <div className="px-5 py-2 border-b border-border/60 bg-muted/10 flex-shrink-0">
            <TabsList className="bg-muted/80 p-0.5 border border-border h-8 flex gap-1">
              <TabsTrigger value="edit" className="text-[10px] px-3.5 h-7 data-[state=active]:bg-background data-[state=active]:text-primary">
                <Edit3 className="w-3 h-3 mr-1" /> 编辑负载 (Edit)
              </TabsTrigger>
              <TabsTrigger value="diff" className="text-[10px] px-3.5 h-7 data-[state=active]:bg-background data-[state=active]:text-primary">
                <Eye className="w-3 h-3 mr-1" /> 变更对比 (Diff)
              </TabsTrigger>
              <TabsTrigger value="gates" className="text-[10px] px-3.5 h-7 data-[state=active]:bg-background data-[state=active]:text-primary">
                <FileText className="w-3 h-3 mr-1" /> 校验网关 (Gates)
              </TabsTrigger>
            </TabsList>
          </div>

          {/* Tab contents */}
          <div className="flex-1 overflow-y-auto p-5 outline-none scrollbar-thin">
            <TabsContent value="edit" className="h-full flex flex-col gap-3 m-0 outline-none">
              <div className="flex-1 flex flex-col min-h-0 relative">
                <label className="text-[11px] font-bold text-muted-foreground mb-1.5 block">Payload JSON Payload Editor</label>
                <Textarea
                  value={jsonText}
                  onChange={handleJsonChange}
                  className={`flex-1 font-mono text-[11px] leading-relaxed p-3 bg-muted/10 border resize-none focus:outline-none ${
                    jsonError ? 'border-rose-500 focus:ring-rose-500' : 'border-border/80 focus:ring-primary'
                  }`}
                  placeholder="{}"
                />
                {jsonError && (
                  <div className="mt-2 p-2 bg-rose-500/10 border border-rose-500/20 text-[10px] font-mono text-rose-400 rounded flex items-start gap-1.5 flex-shrink-0 leading-relaxed">
                    <AlertCircle className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
                    <span>JSON Parsing Error: {jsonError}</span>
                  </div>
                )}
              </div>
              <div className="flex justify-end flex-shrink-0">
                <Button size="sm" onClick={handleSavePayload} disabled={!!jsonError} className="h-8 text-[11px] bg-primary hover:bg-primary/95 text-primary-foreground font-sans">
                  保存并校验 Payload
                </Button>
              </div>
            </TabsContent>

            <TabsContent value="diff" className="m-0 outline-none">
              {renderPayloadDiff()}
            </TabsContent>

            <TabsContent value="gates" className="m-0 outline-none">
              {renderValidationGates()}
            </TabsContent>
          </div>
        </Tabs>

        {/* Footer actions */}
        <SheetFooter className="p-4 border-t border-border bg-muted/20 flex-shrink-0 flex items-center justify-between sm:justify-between">
          <div className="text-[10px] text-muted-foreground font-mono">
            ID: {item.id}
          </div>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                onReject(item.id);
                onOpenChange(false);
              }}
              className="h-8 text-[11px] text-rose-500 hover:bg-rose-500/10 border-border font-sans"
            >
              <X className="w-3.5 h-3.5 mr-1" /> 拒绝 (Reject)
            </Button>
            <Button
              size="sm"
              onClick={() => {
                onAdopt(item.id);
                onOpenChange(false);
              }}
              className="h-8 text-[11px] bg-emerald-600 hover:bg-emerald-500 text-white font-sans"
            >
              <Check className="w-3.5 h-3.5 mr-1" /> 采纳 (Adopt Draft)
            </Button>
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
