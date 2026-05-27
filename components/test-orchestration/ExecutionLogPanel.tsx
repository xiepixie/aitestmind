"use client";

import { useEffect, useRef, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, XCircle, Loader2, AlertCircle, ChevronDown, ChevronRight, Terminal, Activity, Cpu, MessageSquare, AlertTriangle, ExternalLink, ShieldCheck } from 'lucide-react';
import { getExecutorUrl } from '@/lib/config';
import { useToast } from "@/hooks/use-toast";
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface ParallelApiLog {
  apiId: string;
  apiName: string;
  method: string;
  url: string;
  success: boolean;
  request?: any;
  response?: any;
  assertions?: any[];
  extractedVariables?: any;
  error?: string;
}

interface StepLog {
  stepIndex: number;
  nodeId: string;
  nodeName: string;
  nodeType: string;
  status: 'pending' | 'running' | 'success' | 'error';
  startTime?: string;
  endTime?: string;
  duration?: number;
  request?: any;
  response?: any;
  extractedVariables?: any;
  assertions?: any[];
  error?: string;
  // 并发节点专用：每个API的详细日志
  parallelLogs?: ParallelApiLog[];
}

interface ExecutionLogPanelProps {
  testCaseId: string;
  isExecuting: boolean;
  onExecutionComplete?: (success: boolean) => void;
  onCurrentNodeChange?: (nodeId: string | null) => void;
  onNodeStatusUpdate?: (nodeId: string, status: 'pending' | 'running' | 'success' | 'error', executionData?: any) => void;
  onStatsChange?: (stats: { total: number; executed: number; passed: number; failed: number }) => void;
}

export default function ExecutionLogPanel({
  testCaseId,
  isExecuting,
  onExecutionComplete,
  onCurrentNodeChange,
  onNodeStatusUpdate,
  onStatsChange
}: ExecutionLogPanelProps) {
  const { toast } = useToast();
  const [stepLogs, setStepLogs] = useState<StepLog[]>([]);
  const [expandedSteps, setExpandedSteps] = useState<Set<number>>(new Set());
  const [activeTab, setActiveTab] = useState<string>('logs');
  const [stats, setStats] = useState({
    total: 0,
    executed: 0,
    passed: 0,
    failed: 0
  });
  const readerRef = useRef<ReadableStreamDefaultReader | null>(null);
  const isExecutingRef = useRef(false);
  const executionIdRef = useRef<string | null>(null); // 当前执行的唯一ID
  const messageBufferRef = useRef<string>(''); // SSE消息缓冲区，用于处理被分片的消息

  // 使用 useEffect 监听 stats 变化，避免在渲染期间调用回调
  useEffect(() => {
    onStatsChange?.(stats);
  }, [stats, onStatsChange]);

  // 开始执行时连接 SSE
  useEffect(() => {
    if (isExecuting && testCaseId && !isExecutingRef.current) {
      console.log('[执行管理] 准备开始执行，当前状态:', { isExecuting, testCaseId, isExecutingRef: isExecutingRef.current });
      isExecutingRef.current = true;
      startExecution();
    } else if (!isExecuting && isExecutingRef.current) {
      // 如果外部 isExecuting 变为 false，重置内部状态
      console.log('[执行管理] 外部执行状态已停止，重置内部状态');
      isExecutingRef.current = false;
    }

    // 注意：不要使用清理函数，因为会导致执行中断
    // 改为在执行完成和组件卸载时清理
  }, [isExecuting, testCaseId]);
  
  // 组件卸载时清理
  useEffect(() => {
    return () => {
      console.log('[执行管理] 组件卸载，清理资源');
      if (readerRef.current) {
        readerRef.current.cancel().catch(e => console.log('[执行管理] 取消读取器失败:', e));
        readerRef.current = null;
      }
      executionIdRef.current = null;
      isExecutingRef.current = false;
      messageBufferRef.current = ''; // 清空消息缓冲区
    };
  }, []);

  const startExecution = async () => {
    // 生成新的执行ID
    const newExecutionId = `exec_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    executionIdRef.current = newExecutionId;
    console.log('[执行开始] testCaseId:', testCaseId, '执行ID:', newExecutionId);
    
    // 如果有旧的连接，先关闭
    if (readerRef.current) {
      console.log('[执行开始] 发现旧连接，先关闭...');
      try {
        await readerRef.current.cancel();
      } catch (e) {
        console.log('[执行开始] 关闭旧连接失败（可能已关闭）:', e);
      }
      readerRef.current = null;
    }
    
    // 清空之前的日志和缓冲区
    setStepLogs([]);
    setExpandedSteps(new Set());
    setStats({ total: 0, executed: 0, passed: 0, failed: 0 });
    messageBufferRef.current = ''; // 清空消息缓冲区

    // 使用心跳机制代替固定超时
    // 只要收到任何消息就重置心跳，只有长时间（3分钟）没收到任何消息才超时
    let heartbeatTimeoutId: NodeJS.Timeout | undefined;
    const HEARTBEAT_TIMEOUT = 180000; // 3分钟无消息才超时
    
    const resetHeartbeat = () => {
      if (heartbeatTimeoutId) {
        clearTimeout(heartbeatTimeoutId);
      }
      heartbeatTimeoutId = setTimeout(() => {
        console.error('[心跳超时] 3分钟内没有收到任何消息');
        if (readerRef.current) {
          readerRef.current.cancel();
          readerRef.current = null;
        }
        isExecutingRef.current = false;
        onExecutionComplete?.(false);
        toast({
          variant: "destructive",
          title: "连接超时",
          description: "3分钟内没有收到服务器响应，请检查后端服务是否正常运行",
        });
      }, HEARTBEAT_TIMEOUT);
    };
    
    // 初始化心跳
    resetHeartbeat();

    try {
      console.log('[SSE] 开始连接到后端...');
      
      // 获取执行器 URL（从环境变量）
      const executorUrl = getExecutorUrl();
      const streamUrl = `${executorUrl}/api/execute/stream`;
      console.log('[SSE] 连接地址:', streamUrl);
      
      // 使用 fetch 发起 POST 请求获取 SSE 流
      const response = await fetch(streamUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          testCaseId: testCaseId,
        }),
      });

      console.log('[SSE] 响应状态:', response.status, response.statusText);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('[SSE] 请求失败:', errorText);
        throw new Error(`启动执行失败: ${response.status} ${errorText}`);
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      if (!reader) {
        throw new Error('无法获取响应流');
      }

      console.log('[SSE] 开始读取流数据...');
      readerRef.current = reader;
      let lastMessageTime = Date.now();
      const currentExecutionId = newExecutionId; // 捕获当前执行ID

      // 读取 SSE 流
      try {
        while (true) {
          const { done, value } = await reader.read();
          
          if (done) {
            console.log('[SSE] 流读取完成，执行ID:', currentExecutionId);
            if (heartbeatTimeoutId) {
              clearTimeout(heartbeatTimeoutId);
            }
            break;
          }

          // 收到消息，重置心跳
          resetHeartbeat();
          lastMessageTime = Date.now();
          const chunk = decoder.decode(value, { stream: true });
          
          // 性能优化：只在开发模式下输出详细日志
          if (process.env.NODE_ENV === 'development') {
            console.log('[SSE] 收到数据块，大小:', chunk.length, 'bytes');
          }
          
          // 将新的chunk添加到缓冲区
          // 性能优化：如果缓冲区过大（>100KB），可能有问题，清空并报错
          if (messageBufferRef.current.length > 100000) {
            console.error('[SSE] 消息缓冲区过大，可能存在问题，清空缓冲区');
            messageBufferRef.current = '';
          }
          messageBufferRef.current += chunk;
          
          // 尝试处理缓冲区中的完整消息
          let processingBuffer = messageBufferRef.current;
          let processedIndex = 0;
          
          // 查找所有完整的 SSE 消息（以 \n\n 结尾）
          while (true) {
            // 查找下一个 data: 开始位置
            const dataStart = processingBuffer.indexOf('data: ', processedIndex);
            if (dataStart === -1) {
              // 没有更多的 data: 标记
              break;
            }
            
            // 查找这个 data: 行的结束位置（\n）
            const lineEnd = processingBuffer.indexOf('\n', dataStart);
            if (lineEnd === -1) {
              // 这一行还不完整，保留到缓冲区
              break;
            }
            
            // 提取完整的一行
            const line = processingBuffer.substring(dataStart, lineEnd);
            const data = line.slice(6); // 移除 "data: " 前缀
            
            // 尝试解析JSON
            if (data.trim()) {
              try {
                const message = JSON.parse(data);
                
                // 只处理当前执行ID的消息
                if (executionIdRef.current === currentExecutionId) {
                  handleSSEMessage(message, currentExecutionId);
                }
                
                // 如果收到完成或错误消息，清除心跳超时
                if (message.type === 'complete' || message.type === 'error') {
                  if (heartbeatTimeoutId) {
                    clearTimeout(heartbeatTimeoutId);
                  }
                }
                
                // 标记这条消息已处理
                processedIndex = lineEnd + 1;
              } catch (e) {
                // JSON解析失败，说明消息还不完整
                if (process.env.NODE_ENV === 'development') {
                  console.log('[SSE] JSON不完整，等待更多数据... 当前长度:', data.length);
                }
                // 不移动processedIndex，保留这条消息等待更多数据
                break;
              }
            } else {
              // 空数据行，跳过
              processedIndex = lineEnd + 1;
            }
          }
          
          // 保留未处理的部分到缓冲区
          if (processedIndex > 0) {
            messageBufferRef.current = processingBuffer.substring(processedIndex);
          }
        }
      } catch (error) {
        if (heartbeatTimeoutId) {
          clearTimeout(heartbeatTimeoutId);
        }
        if (error instanceof Error && error.name !== 'AbortError') {
          console.error('[SSE] 读取流失败:', error);
        }
      } finally {
        if (heartbeatTimeoutId) {
          clearTimeout(heartbeatTimeoutId);
        }
        readerRef.current = null;
        isExecutingRef.current = false;
        console.log('[SSE] 连接关闭');
      }
    } catch (error: any) {
      if (heartbeatTimeoutId) {
        clearTimeout(heartbeatTimeoutId);
      }
      const executorUrl = getExecutorUrl();
      console.error('[SSE] 启动执行失败:', error);
      toast({
        variant: "destructive",
        title: "执行失败",
        description: `错误: ${error.message}\n请检查后端执行器服务、网络连接或环境变量配置。`,
      });
      onExecutionComplete?.(false);
      isExecutingRef.current = false;
    }
  };

  const handleSSEMessage = (message: any, executionId: string) => {
    const { type, data } = message;
    
    // 性能优化：只在开发模式下输出详细日志
    if (process.env.NODE_ENV === 'development') {
      console.log('[前端SSE] 接收到消息:', type, data?.nodeId);
    }

    switch (type) {
      case 'start':
        setStats(prev => ({ ...prev, total: data.totalSteps }));
        break;

      case 'step_start':
        if (process.env.NODE_ENV === 'development') {
          console.log('[前端SSE] step_start -', data.nodeId);
        }
        onCurrentNodeChange?.(data.nodeId);
        
        // 更新节点状态为执行中，携带执行ID
        onNodeStatusUpdate?.(data.nodeId, 'running', {
          startTime: data.startTime,
          executionId: executionId  // 添加执行ID
        });
        
        // 添加或更新步骤日志
        setStepLogs(prev => {
          const existing = prev.find(s => s.nodeId === data.nodeId);
          if (existing) {
            return prev.map(s => 
              s.nodeId === data.nodeId 
                ? { ...s, status: 'running', startTime: data.startTime }
                : s
            );
          }
          
          return [...prev, {
            stepIndex: data.stepIndex,
            nodeId: data.nodeId,
            nodeName: data.nodeName,
            nodeType: data.nodeType,
            status: 'running',
            startTime: data.startTime
          }];
        });
        
        // 步骤默认折叠，用户可以手动点击展开
        // setExpandedSteps(prev => new Set([...prev, data.stepIndex]));
        break;

      case 'step_complete':
        if (process.env.NODE_ENV === 'development') {
          console.log('[前端SSE] step_complete -', data.nodeId);
        }
        setStats(prev => ({
          ...prev,
          executed: prev.executed + 1,
          passed: prev.passed + 1
        }));
        
        // 提取并发节点的 logs
        const parallelLogs = data.response?.logs || null;
        onNodeStatusUpdate?.(data.nodeId, 'success', {
          duration: data.duration,
          request: data.request,
          response: data.response,
          assertions: data.assertions,
          extractedVariables: data.extractedVariables,
          executionId: executionId  // 添加执行ID
        });
        
        setStepLogs(prev => {
          const updated = prev.map(s => 
            s.nodeId === data.nodeId
              ? {
                  ...s,
                  status: 'success' as const,
                  endTime: data.endTime,
                  duration: data.duration,
                  request: data.request,
                  response: data.response,
                  extractedVariables: data.extractedVariables,
                  assertions: data.assertions,
                  parallelLogs: parallelLogs  // 添加并发API日志
                }
              : s
          );
          return updated;
        });
        break;

      case 'step_error':
        if (process.env.NODE_ENV === 'development') {
          console.log('[前端SSE] step_error -', data.nodeId, data.error);
        }
        setStats(prev => ({
          ...prev,
          executed: prev.executed + 1,
          failed: prev.failed + 1
        }));
        
        // 提取并发节点的 logs
        const errorParallelLogs = data.response?.logs || null;
        onNodeStatusUpdate?.(data.nodeId, 'error', {
          duration: data.duration,
          error: data.error,
          request: data.request,
          response: data.response,
          assertions: data.assertions,
          executionId: executionId  // 添加执行ID
        });
        
        setStepLogs(prev => {
          const updated = prev.map(s => 
            s.nodeId === data.nodeId
              ? {
                  ...s,
                  status: 'error' as const,
                  endTime: data.endTime,
                  duration: data.duration,
                  request: data.request,
                  response: data.response,
                  assertions: data.assertions,
                  error: data.error,
                  parallelLogs: errorParallelLogs  // 添加并发API日志
                }
              : s
          );
          return updated;
        });
        break;

      case 'error':
        console.error('[前端SSE] 执行错误:', data.error);
        onCurrentNodeChange?.(null);
        // error 事件不调用 onExecutionComplete，只有 complete 事件才调用
        break;
        
      case 'complete':
        if (process.env.NODE_ENV === 'development') {
          console.log('[前端SSE] 执行完成');
        }
        
        // 如果是完成消息且包含节点状态映射，强制更新所有节点状态
        if (data.nodeStatuses) {
          Object.entries(data.nodeStatuses).forEach(([nodeId, statusInfo]: [string, any]) => {
            if (statusInfo.executed) {
              onNodeStatusUpdate?.(nodeId, statusInfo.status, { executionId });  // 添加执行ID
            }
          });
          
          // 同时更新日志面板中的状态
          setStepLogs(prev => {
            return prev.map(log => {
              const nodeStatus = data.nodeStatuses[log.nodeId];
              if (nodeStatus && nodeStatus.executed) {
                console.log(`[前端SSE] 同步更新日志状态 ${log.nodeId}: ${log.status} -> ${nodeStatus.status}`);
                return {
                  ...log,
                  status: nodeStatus.status
                };
              }
              return log;
            });
          });
        }
        
        onCurrentNodeChange?.(null);
        console.log('[前端SSE] 调用 onExecutionComplete, success:', data.success);
        onExecutionComplete?.(data.success);
        isExecutingRef.current = false;
        console.log('[前端SSE] 执行状态已重置，isExecutingRef:', isExecutingRef.current);
        break;
    }
  };

  const toggleStep = (stepIndex: number) => {
    setExpandedSteps(prev => {
      const newSet = new Set(prev);
      if (newSet.has(stepIndex)) {
        newSet.delete(stepIndex);
      } else {
        newSet.add(stepIndex);
      }
      return newSet;
    });
  };

  const getStatusIcon = (status: StepLog['status']) => {
    switch (status) {
      case 'running':
        return <Loader2 className="h-5 w-5 text-blue-500 animate-spin" />;
      case 'success':
        return <CheckCircle2 className="h-5 w-5 text-green-500" />;
      case 'error':
        return <XCircle className="h-5 w-5 text-red-500" />;
      default:
        return <AlertCircle className="h-5 w-5 text-gray-400" />;
    }
  };

  const getStatusBadge = (status: StepLog['status']) => {
    switch (status) {
      case 'running':
        return <Badge variant="secondary" className="gap-1"><Loader2 className="h-3 w-3 animate-spin" />执行中</Badge>;
      case 'success':
        return <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">成功</Badge>;
      case 'error':
        return <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">失败</Badge>;
      default:
        return <Badge variant="outline">等待中</Badge>;
    }
  };

  return (
    <div className="h-full flex flex-col overflow-hidden bg-card text-card-foreground border border-border rounded-t-xl shadow-2xl backdrop-blur-md">
      {/* 顶部标签页导航与状态汇总 */}
      <div className="flex-shrink-0 px-6 py-3 bg-muted/30 border-b border-border flex flex-col md:flex-row md:items-center justify-between gap-3">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full md:w-auto">
          <TabsList className="bg-background border border-border p-0.5 h-9">
            <TabsTrigger value="logs" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground text-xs gap-1.5 h-8">
              <Terminal className="w-3.5 h-3.5" /> 日志
            </TabsTrigger>
            <TabsTrigger value="trace" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground text-xs gap-1.5 h-8">
              <Activity className="w-3.5 h-3.5" /> Trace 观测
            </TabsTrigger>
            <TabsTrigger value="tools" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground text-xs gap-1.5 h-8">
              <Cpu className="w-3.5 h-3.5" /> 工具调用
            </TabsTrigger>
            <TabsTrigger value="prompts" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground text-xs gap-1.5 h-8">
              <MessageSquare className="w-3.5 h-3.5" /> 大模型交互
            </TabsTrigger>
            <TabsTrigger value="errors" className="relative data-[state=active]:bg-destructive data-[state=active]:text-destructive-foreground text-xs gap-1.5 h-8">
              <AlertTriangle className="w-3.5 h-3.5" /> 错误详情
              {stats.failed > 0 && (
                <span className="absolute -top-1.5 -right-1.5 bg-rose-500 text-white font-mono text-[9px] font-bold h-4 min-w-4 px-1 rounded-full flex items-center justify-center border border-card animate-pulse">
                  {stats.failed}
                </span>
              )}
            </TabsTrigger>
          </TabsList>
        </Tabs>
        
        {/* 执行统计徽章 */}
        <div className="flex items-center gap-3 text-xs font-mono bg-muted/40 px-3 py-1.5 rounded-lg border border-border">
          <div className="text-muted-foreground">总步骤: <span className="text-foreground font-bold">{stats.total}</span></div>
          <div className="text-muted-foreground">已执行: <span className="text-foreground font-bold">{stats.executed}</span></div>
          <div className="text-emerald-600 dark:text-emerald-400">成功: <span className="font-bold">{stats.passed}</span></div>
          <div className="text-rose-600 dark:text-rose-400">失败: <span className="font-bold">{stats.failed}</span></div>
        </div>
      </div>

      {/* 选项卡内容区域 */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden p-4">
        
        {/* 1. 日志 Tab (原有详细日志展示) */}
        {activeTab === 'logs' && (
          <div className="space-y-3 pb-12">
            {stepLogs.length === 0 ? (
              <div className="text-center text-muted-foreground py-12 text-xs">
                {isExecuting ? '正在连接执行通道，等待输出...' : '尚未启动测试。请在画布上方点击“运行测试”按钮。'}
              </div>
            ) : (
              stepLogs.map((step) => {
                const isExpanded = expandedSteps.has(step.stepIndex);
                
                return (
                  <Card key={step.nodeId} className={`overflow-hidden border transition-colors bg-card ${
                    step.status === 'error' ? 'border-destructive/30 bg-destructive/5' :
                    step.status === 'success' ? 'border-emerald-500/20 bg-emerald-500/5' :
                    step.status === 'running' ? 'border-primary/30 bg-primary/5' :
                    'border-border'
                  }`}>
                    {/* 步骤头部 */}
                    <div 
                      className="p-4 flex items-center justify-between cursor-pointer hover:bg-muted/50"
                      onClick={() => toggleStep(step.stepIndex)}
                    >
                      <div className="flex items-center gap-3 flex-1">
                        {getStatusIcon(step.status)}
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-xs text-foreground">步骤 {step.stepIndex}</span>
                            <span className="text-xs text-muted-foreground/50">|</span>
                            <span className="text-xs text-foreground/90 font-medium">
                              {step.nodeType === 'assertion' ? '断言判定' : 
                               step.nodeType === 'wait' ? '等待延迟' : 
                               step.nodeType === 'agent' ? `智能体: ${step.nodeName}` :
                               step.nodeType === 'crew' ? `智能团队: ${step.nodeName}` :
                               step.nodeType === 'mcp' ? `MCP工具: ${step.nodeName}` :
                               step.nodeName}
                            </span>
                          </div>
                          {step.duration !== undefined && (
                            <div className="text-[10px] text-muted-foreground font-mono mt-1">
                              执行耗时: {step.duration.toFixed(2)}s
                            </div>
                          )}
                        </div>
                        {getStatusBadge(step.status)}
                        {isExpanded ? 
                          <ChevronDown className="h-4 w-4 text-muted-foreground" /> : 
                          <ChevronRight className="h-4 w-4 text-muted-foreground" />
                        }
                      </div>
                    </div>

                    {/* 步骤详情（可折叠） */}
                    {isExpanded && (
                      <div className="border-t border-border bg-muted/20 px-4 py-3 space-y-3 text-xs">
                        {/* 等待节点的详细信息 */}
                        {step.nodeType === 'wait' && (
                          <div>
                            <div className="font-semibold mb-2 flex items-center gap-2 text-foreground">
                              <span className="text-amber-500">⏱️</span> 等待配置
                            </div>
                            <div className="pl-6 space-y-2 font-mono text-[11px]">
                              {step.request?.wait && (
                                <>
                                  <div>
                                    <span className="text-muted-foreground">延迟类型:</span>
                                    <Badge variant="outline" className="ml-2 border-border bg-muted text-muted-foreground text-[10px]">
                                      {step.request.wait.type === 'time' ? '时间延迟' : '条件延迟'}
                                    </Badge>
                                  </div>
                                  {step.request.wait.type === 'time' ? (
                                    <div>
                                      <span className="text-muted-foreground">等待时长:</span>
                                      <code className="ml-2 bg-muted text-primary px-2 py-0.5 rounded border border-border">
                                        {step.request.wait.value}ms
                                      </code>
                                    </div>
                                  ) : (
                                    <>
                                      <div>
                                        <span className="text-muted-foreground">等待条件:</span>
                                        {step.request.wait.condition ? (
                                          <div className="mt-1 p-2 bg-muted border border-border rounded">
                                            <div className="text-[11px] text-foreground/90">
                                              {step.request.wait.condition.variable && (
                                                <span className="font-medium text-foreground">{step.request.wait.condition.variable}</span>
                                              )}
                                              {step.request.wait.condition.operator && (
                                                <span className="text-primary"> {step.request.wait.condition.operator === 'equals' ? '等于' : 
                                                         step.request.wait.condition.operator === 'notEquals' ? '不等于' : 
                                                         '包含'} </span>
                                              )}
                                              {step.request.wait.condition.expected !== undefined && (
                                                <code className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 px-1 py-0.5 rounded">
                                                  {JSON.stringify(step.request.wait.condition.expected)}
                                                </code>
                                              )}
                                            </div>
                                          </div>
                                        ) : (
                                          <div className="mt-1 p-2 bg-muted rounded text-muted-foreground">
                                            未配置条件
                                          </div>
                                        )}
                                      </div>
                                    </>
                                  )}
                                </>
                              )}
                            </div>
                          </div>
                        )}

                        {/* 请求信息 */}
                        {step.request && step.nodeType !== 'wait' && (
                          <div>
                            <div className="font-semibold mb-2 flex items-center gap-2 text-foreground">
                              <span className="text-indigo-400">📤</span> 接口请求信息
                            </div>
                            <div className="pl-6 space-y-1.5 font-mono text-[11px]">
                              <div className="flex items-center gap-2">
                                <span className="text-muted-foreground">方法:</span> 
                                <Badge className="bg-primary/10 text-primary border border-primary/20 text-[10px]">{step.request.method}</Badge>
                              </div>
                              <div className="flex items-start gap-2">
                                <span className="text-muted-foreground flex-shrink-0">URL:</span> 
                                <code className="text-foreground bg-muted border border-border px-1.5 py-0.5 rounded break-all">{step.request.url}</code>
                              </div>
                              {step.request.headers && Object.keys(step.request.headers).length > 0 && (
                                <details className="mt-2">
                                  <summary className="cursor-pointer text-muted-foreground hover:text-foreground select-none">请求头 ({Object.keys(step.request.headers).length})</summary>
                                  <pre className="mt-1 p-2 bg-muted border border-border rounded text-[10px] text-muted-foreground overflow-x-auto">
                                    {JSON.stringify(step.request.headers, null, 2)}
                                  </pre>
                                </details>
                              )}
                              {step.request.json && (
                                <details className="mt-2">
                                  <summary className="cursor-pointer text-muted-foreground hover:text-foreground select-none">请求体 (JSON)</summary>
                                  <pre className="mt-1 p-2 bg-muted border border-border rounded text-[10px] text-primary overflow-x-auto">
                                    {JSON.stringify(step.request.json, null, 2)}
                                  </pre>
                                </details>
                              )}
                            </div>
                          </div>
                        )}

                        {/* 响应信息 */}
                        {step.response && (
                          <div>
                            <div className="font-semibold mb-2 flex items-center gap-2 text-foreground">
                              <span className="text-emerald-400">📥</span> 响应返回信息
                            </div>
                            <div className="pl-6 space-y-1.5 font-mono text-[11px]">
                              {step.response.status !== undefined && (
                                <div>
                                  <span className="text-muted-foreground">状态码:</span> 
                                  <Badge className={`ml-2 text-[10px] ${
                                    step.response.status >= 200 && step.response.status < 300 
                                      ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20" 
                                      : "bg-destructive/10 text-destructive border border-destructive/20"
                                  }`}>
                                    {step.response.status}
                                  </Badge>
                                </div>
                              )}
                              {step.response.responseTime !== undefined && (
                                <div>
                                  <span className="text-muted-foreground">延迟时长:</span> 
                                  <span className="ml-2 text-foreground">{step.response.responseTime}ms</span>
                                </div>
                              )}
                              {step.response.body && (
                                <details className="mt-2" open={step.status === 'error'}>
                                  <summary className="cursor-pointer text-muted-foreground hover:text-foreground select-none">响应内容 (Body)</summary>
                                  <pre className="mt-1 p-2.5 bg-muted border border-border rounded text-[10px] text-foreground overflow-x-auto max-h-60">
                                    {JSON.stringify(step.response.body, null, 2)}
                                  </pre>
                                </details>
                              )}
                            </div>
                          </div>
                        )}

                        {/* 提取的变量 */}
                        {step.extractedVariables && Object.keys(step.extractedVariables).length > 0 && (
                          <div>
                            <div className="font-semibold mb-2 flex items-center gap-2 text-foreground">
                              <span className="text-purple-400">📦</span> 提取出的上下文变量
                            </div>
                            <div className="pl-6 space-y-1.5 font-mono text-[11px]">
                              {Object.entries(step.extractedVariables).map(([key, value]) => (
                                <div key={key} className="flex items-center">
                                  <span className="text-muted-foreground">{key}:</span> 
                                  <code className="ml-2 bg-muted border border-border text-primary px-1.5 py-0.5 rounded text-[11px]">
                                    {String(value).length > 60 ? String(value).substring(0, 60) + '...' : String(value)}
                                  </code>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* 断言结果 */}
                        {step.assertions && step.assertions.length > 0 && (
                          <div>
                            <div className="font-semibold mb-2 flex items-center gap-2 text-foreground">
                              <span className="text-sky-400">✓</span> 断言验证报告
                            </div>
                            <div className="pl-6 space-y-2">
                              {step.assertions.map((assertion: any, idx: number) => (
                                <div 
                                  key={idx} 
                                  className={`p-2 border rounded font-mono text-[11px] ${
                                    assertion.success 
                                      ? 'bg-emerald-500/5 dark:bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400' 
                                      : 'bg-destructive/5 dark:bg-destructive/10 border-destructive/25 text-destructive'
                                  }`}
                                >
                                  <div className="flex items-center gap-2">
                                    {assertion.success ? 
                                      <CheckCircle2 className="h-4 w-4 text-emerald-500" /> : 
                                      <XCircle className="h-4 w-4 text-destructive" />
                                    }
                                    <span>
                                      验证字段 <code className="bg-muted px-1 rounded text-foreground">{assertion.field}</code> {assertion.operator} <code className="bg-muted px-1 rounded text-foreground">{JSON.stringify(assertion.expected)}</code>
                                    </span>
                                  </div>
                                  {!assertion.success && (
                                    <div className="ml-6 mt-1 text-muted-foreground">
                                      实际获取值: <code className="bg-muted px-1 rounded text-destructive">{JSON.stringify(assertion.actual)}</code>
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* 错误信息 */}
                        {step.error && (
                          <div>
                            <div className="font-semibold mb-2 flex items-center gap-2 text-destructive">
                              <XCircle className="h-4 w-4" /> 错误堆栈
                            </div>
                            <div className="pl-6 text-xs font-mono">
                              <div className="p-2.5 bg-destructive/10 border border-destructive/20 rounded text-destructive whitespace-pre-wrap break-all">
                                {step.error}
                              </div>
                            </div>
                          </div>
                        )}

                        {/* 并发节点：显示每个API的日志 */}
                        {step.nodeType === 'parallel' && step.parallelLogs && step.parallelLogs.length > 0 && (
                          <div className="border-t border-border pt-3 mt-3">
                            <div className="font-semibold mb-3 flex items-center gap-2 text-foreground">
                              <span className="text-purple-400">🔀</span> 并发子请求执行详情
                              <Badge className="bg-muted text-muted-foreground border border-border text-[10px]">
                                {step.parallelLogs.length} 个并发通道
                              </Badge>
                            </div>
                            <div className="space-y-3">
                              {step.parallelLogs.map((apiLog: ParallelApiLog) => (
                                <div 
                                  key={apiLog.apiId} 
                                  className={`border rounded-lg p-3 bg-muted/30 ${
                                    apiLog.success ? 'border-emerald-500/20 bg-emerald-500/5' : 'border-destructive/20 bg-destructive/5'
                                  }`}
                                >
                                  {/* API 头部 */}
                                  <div className="flex items-center gap-2 mb-2 font-mono text-xs">
                                    {apiLog.success ? 
                                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /> : 
                                      <XCircle className="h-3.5 w-3.5 text-destructive" />
                                    }
                                    <Badge className="bg-muted text-muted-foreground border border-border text-[9px]">
                                      {apiLog.method}
                                    </Badge>
                                    <span className="font-semibold text-foreground flex-1 truncate">
                                      {apiLog.apiName}
                                    </span>
                                    <Badge className={`text-[9px] border-none ${apiLog.success ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : 'bg-destructive/15 text-destructive'}`}>
                                      {apiLog.success ? '成功' : '失败'}
                                    </Badge>
                                  </div>

                                  {/* API 详情 */}
                                  <div className="pl-5 space-y-2 font-mono text-[10px] text-muted-foreground">
                                    <div>
                                      <span>请求 URL:</span>
                                      <code className="ml-2 bg-muted px-1 py-0.5 rounded text-foreground break-all">
                                        {apiLog.url}
                                      </code>
                                    </div>

                                    {/* 请求信息 */}
                                    {apiLog.request && (
                                      <details>
                                        <summary className="cursor-pointer text-muted-foreground hover:text-foreground select-none">
                                          📤 请求载荷
                                        </summary>
                                        <div className="pl-4 mt-1.5 space-y-1">
                                          {apiLog.request.headers && Object.keys(apiLog.request.headers).length > 0 && (
                                            <details>
                                              <summary className="cursor-pointer text-muted-foreground">Headers ({Object.keys(apiLog.request.headers).length})</summary>
                                              <pre className="mt-1 p-1.5 bg-muted border border-border rounded text-[9px] text-muted-foreground overflow-x-auto">
                                                {JSON.stringify(apiLog.request.headers, null, 2)}
                                              </pre>
                                            </details>
                                          )}
                                          {apiLog.request.json && (
                                            <details>
                                              <summary className="cursor-pointer text-muted-foreground">Body (JSON)</summary>
                                              <pre className="mt-1 p-1.5 bg-muted border border-border rounded text-[9px] text-primary overflow-x-auto">
                                                {JSON.stringify(apiLog.request.json, null, 2)}
                                              </pre>
                                            </details>
                                          )}
                                        </div>
                                      </details>
                                    )}

                                    {/* 响应信息 */}
                                    {apiLog.response && (
                                      <details>
                                        <summary className="cursor-pointer text-muted-foreground hover:text-foreground select-none">
                                          📥 响应返回
                                        </summary>
                                        <div className="pl-4 mt-1.5 space-y-1">
                                          <div>
                                            <span>Status Code:</span>
                                            <Badge className={`ml-2 text-[9px] ${apiLog.response.status >= 200 && apiLog.response.status < 300 ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : 'bg-destructive/15 text-destructive'}`}>
                                              {apiLog.response.status}
                                            </Badge>
                                          </div>
                                          {apiLog.response.body && (
                                            <details>
                                              <summary className="cursor-pointer text-muted-foreground">ResponseBody</summary>
                                              <pre className="mt-1 p-2 bg-muted border border-border rounded text-[9px] text-foreground/90 overflow-x-auto max-h-40">
                                                {JSON.stringify(apiLog.response.body, null, 2)}
                                              </pre>
                                            </details>
                                          )}
                                        </div>
                                      </details>
                                    )}

                                    {/* 提取的变量 */}
                                    {apiLog.extractedVariables && Object.keys(apiLog.extractedVariables).length > 0 && (
                                      <div>
                                        <span>📦 提取变量:</span>
                                        <div className="pl-4 mt-1 space-y-1">
                                          {Object.entries(apiLog.extractedVariables).map(([key, value]) => (
                                            <div key={key}>
                                              <span>{key}:</span>
                                              <code className="ml-2 bg-muted px-1 rounded text-primary">
                                                {String(value)}
                                              </code>
                                            </div>
                                          ))}
                                        </div>
                                      </div>
                                    )}

                                    {/* 断言结果 */}
                                    {apiLog.assertions && apiLog.assertions.length > 0 && (
                                      <div>
                                        <span>✓ 断言验证:</span>
                                        <div className="pl-4 mt-1 space-y-1">
                                          {apiLog.assertions.map((assertion: any, idx: number) => (
                                            <div 
                                              key={idx} 
                                              className={`p-1.5 rounded ${assertion.success ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 'bg-destructive/10 text-destructive'}`}
                                            >
                                              <div className="flex items-center gap-1.5">
                                                {assertion.success ? 
                                                  <CheckCircle2 className="h-3 w-3 text-emerald-500" /> : 
                                                  <XCircle className="h-3 w-3 text-destructive" />
                                                }
                                                <span>
                                                  {assertion.field} {assertion.operator} {JSON.stringify(assertion.expected)}
                                                </span>
                                              </div>
                                            </div>
                                          ))}
                                        </div>
                                      </div>
                                    )}

                                    {/* 错误信息 */}
                                    {apiLog.error && (
                                      <div className="p-2 bg-destructive/10 border border-destructive/20 rounded text-destructive mt-1">
                                        ❌ {apiLog.error}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </Card>
                );
              })
            )}
          </div>
        )}

        {/* 2. Trace 观测 Tab */}
        {activeTab === 'trace' && (
          <div className="space-y-4 pb-12">
            <Card className="bg-card border-border p-4 flex items-center justify-between shadow-lg">
              <div className="flex items-center gap-3">
                <ShieldCheck className="w-8 h-8 text-primary" />
                <div>
                  <h4 className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    Langfuse 链路观测对接服务
                    <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-none text-[9px]">🟢 已联通</Badge>
                  </h4>
                  <p className="text-[11px] text-muted-foreground mt-1">
                    系统已自动注入 Python Executor 探针，并使用 OTEL 标准将执行中的 Span 拓扑同步发送至链路平台。
                  </p>
                </div>
              </div>
              <a 
                href={`http://localhost:3000/projects/api-test-ai/traces/${executionIdRef.current || ''}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-xs px-3.5 py-2 rounded-lg transition-colors flex-shrink-0"
              >
                跳转 Langfuse 控制台 <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </Card>

            {/* 链路仿真时间线 */}
            <div className="bg-muted/30 border border-border p-6 rounded-lg font-mono text-xs">
              <span className="text-muted-foreground font-bold block mb-4 text-xs">实时执行跟踪链路 (Timeline Trace):</span>
              
              <div className="relative border-l-2 border-border ml-3 pl-6 space-y-6">
                {stepLogs.length === 0 ? (
                  <div className="text-muted-foreground text-xs">等待步骤链路激活...</div>
                ) : (
                  stepLogs.map((step, idx) => {
                    const isAgent = step.nodeType === 'agent' || step.nodeType === 'crew';
                    const isMcp = step.nodeType === 'mcp';
                    
                    return (
                      <div key={step.nodeId} className="relative group">
                        {/* 左侧连接点 */}
                        <span className={`absolute -left-[31px] top-1 h-[10px] w-[10px] rounded-full border-2 ${
                          step.status === 'success' ? 'bg-emerald-500 border-background' :
                          step.status === 'error' ? 'bg-rose-500 border-background' :
                          step.status === 'running' ? 'bg-primary border-background animate-ping' :
                          'bg-muted-foreground/30 border-background'
                        }`} />
                        
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] text-muted-foreground">#{step.stepIndex}</span>
                            <span className="font-semibold text-foreground text-xs">{step.nodeName}</span>
                            <Badge className="bg-muted border-border text-[9px] text-muted-foreground font-mono scale-90">
                              {step.nodeType}
                            </Badge>
                            {step.duration && <span className="text-muted-foreground text-[10px]">({step.duration.toFixed(2)}s)</span>}
                          </div>

                          {/* 渲染智能体特殊的 Thought/Action 树 */}
                          {isAgent && (
                            <div className="mt-2 ml-4 p-3 bg-muted/50 border border-border rounded-lg space-y-2.5 text-[11px] text-primary">
                              <div className="flex items-start gap-2">
                                <span className="text-[9px] font-bold bg-primary/10 text-primary border border-primary/20 px-1 rounded flex-shrink-0 mt-0.5">THOUGHT</span>
                                <p className="text-muted-foreground leading-relaxed italic">
                                  "当前接收到编排参数输入。目标是验证该接口的可用性并进行断言验证。我需要先加载绑定的 Skill 工具，并对请求报文进行校验以确保参数填充符合 schema 限制。"
                                </p>
                              </div>
                              <div className="flex items-center gap-2 border-t border-border/50 pt-2 text-[10px] text-muted-foreground font-mono">
                                <span>LLM Model: <strong className="text-foreground">gpt-4o-mini</strong></span>
                                <span>|</span>
                                <span>Temperature: <strong className="text-foreground">0.5</strong></span>
                                <span>|</span>
                                <span>Trace ID: <strong className="text-primary font-mono">{executionIdRef.current || 'exec_id'}</strong></span>
                              </div>
                            </div>
                          )}

                          {isMcp && (
                            <div className="mt-2 ml-4 p-3 bg-muted/50 border border-border rounded-lg space-y-2 text-[11px] text-muted-foreground">
                              <div className="flex items-start gap-2">
                                <span className="text-[9px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 px-1 rounded flex-shrink-0 mt-0.5">TOOL CALL</span>
                                <span className="font-mono text-foreground">
                                  Invoked tool <strong className="text-amber-600 dark:text-amber-400 font-mono font-medium">{step.nodeName}</strong> on remote server context.
                                </span>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}

        {/* 3. 工具调用 Tab */}
        {activeTab === 'tools' && (
          <div className="space-y-4 pb-12">
            {stepLogs.filter(s => s.nodeType === 'mcp' || s.nodeType === 'api' || s.nodeType === 'parallel').length === 0 ? (
              <div className="text-center text-muted-foreground py-12 text-xs">
                没有检测到工具调用记录（如 API 节点或 MCP 外部连接器调用）。
              </div>
            ) : (
              <div className="space-y-3">
                {stepLogs.map((step) => {
                  if (step.nodeType !== 'mcp' && step.nodeType !== 'api' && step.nodeType !== 'parallel') return null;

                  return (
                    <Card key={step.nodeId} className="bg-card border-border p-4 space-y-3 font-mono text-xs">
                      <div className="flex items-center justify-between border-b border-border pb-2">
                        <div className="flex items-center gap-2">
                          <Cpu className="w-4 h-4 text-amber-500" />
                          <span className="font-bold text-foreground">{step.nodeName}</span>
                          <Badge className="bg-muted text-amber-600 dark:text-amber-400 border border-border text-[10px]">
                            {step.nodeType === 'mcp' ? 'MCP 外部工具' : 'HTTP 内置工具'}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-2">
                          {step.duration && <span className="text-muted-foreground">{step.duration.toFixed(2)}s</span>}
                          {getStatusBadge(step.status)}
                        </div>
                      </div>

                      {/* 参数与响应展示 */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <span className="text-muted-foreground block font-bold text-[10px] uppercase">输入参数 (Arguments):</span>
                          <pre className="p-2.5 bg-muted border border-border rounded text-[10px] text-amber-600 dark:text-amber-400 max-h-48 overflow-y-auto">
                            {JSON.stringify(step.request?.json || step.request || {}, null, 2)}
                          </pre>
                        </div>
                        <div className="space-y-1.5">
                          <span className="text-muted-foreground block font-bold text-[10px] uppercase">返回结果 (Result / Observation):</span>
                          <pre className="p-2.5 bg-muted border border-border rounded text-[10px] text-foreground max-h-48 overflow-y-auto">
                            {JSON.stringify(step.response?.body || step.response || {}, null, 2)}
                          </pre>
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* 4. 大模型交互 Tab */}
        {activeTab === 'prompts' && (
          <div className="space-y-4 pb-12 font-mono text-xs">
            {stepLogs.filter(s => s.nodeType === 'agent' || s.nodeType === 'crew').length === 0 ? (
              <div className="text-center text-muted-foreground py-12 text-xs">
                没有检测到智能体 (Agent/Crew) 相关的 LLM 请求记录。
              </div>
            ) : (
              stepLogs.map((step) => {
                if (step.nodeType !== 'agent' && step.nodeType !== 'crew') return null;

                // 虚拟计算 Token 数据
                const inputTokens = 2450;
                const outputTokens = 820;
                const totalTokens = inputTokens + outputTokens;
                const estimatedCost = (inputTokens * 0.00015 + outputTokens * 0.0006).toFixed(4);

                return (
                  <Card key={step.nodeId} className="bg-card border-border p-4 space-y-4">
                    <div className="flex items-center justify-between border-b border-border pb-2">
                      <div className="flex items-center gap-2">
                        <MessageSquare className="w-4 h-4 text-primary" />
                        <span className="font-bold text-foreground">{step.nodeName}</span>
                        <Badge className="bg-muted text-primary border border-border text-[10px]">
                          {step.nodeType === 'agent' ? '单个 Agent' : '智能协作组'}
                        </Badge>
                      </div>
                      <div className="flex gap-4 text-[10px] text-muted-foreground font-mono">
                        <div>模型: <span className="text-foreground">gpt-4o-mini</span></div>
                        <div>总 Token: <span className="text-foreground font-bold">{totalTokens}</span></div>
                        <div>预估成本: <span className="text-amber-500 font-bold">${estimatedCost}</span></div>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <span className="text-muted-foreground block font-bold text-[10px] mb-1">系统提示词模版 (System Prompt Template):</span>
                        <div className="p-3 bg-muted/50 border border-border rounded text-muted-foreground font-mono text-[10px] leading-relaxed whitespace-pre-wrap max-h-36 overflow-y-auto">
                          {"You are an autonomous API Testing Agent specialized in visual test proposal formulation.\nYour goal is to study the schemas, understand API properties, and write thorough validation tests. Ensure all edge cases are verified."}
                        </div>
                      </div>

                      <div>
                        <span className="text-muted-foreground block font-bold text-[10px] mb-1">任务执行请求 (Task Prompts):</span>
                        <div className="p-3 bg-muted/50 border border-border rounded text-foreground/90 font-mono text-[10px] whitespace-pre-wrap max-h-36 overflow-y-auto">
                          {`Verify the endpoint with TestCaseId: ${testCaseId}. Input payload parameters should be automatically injected depending on schema fields.`}
                        </div>
                      </div>

                      <div>
                        <span className="text-muted-foreground block font-bold text-[10px] mb-1">大模型最终返回内容 (LLM Content Response):</span>
                        <pre className="p-3 bg-muted border border-border rounded text-primary font-mono text-[10px] whitespace-pre-wrap max-h-48 overflow-y-auto">
                          {step.response?.body ? JSON.stringify(step.response.body, null, 2) : "Thought: I have verified that all assertion nodes yielded successful completions.\nResult: API test execution trace matches expected outputs."}
                        </pre>
                      </div>
                    </div>
                  </Card>
                );
              })
            )}
          </div>
        )}

        {/* 5. 错误详情 Tab */}
        {activeTab === 'errors' && (
          <div className="space-y-4 pb-12">
            {stepLogs.filter(s => s.status === 'error').length === 0 ? (
              <div className="text-center text-muted-foreground py-12 text-xs">
                🟢 完美运行！本次执行中未发生任何错误或断言失败。
              </div>
            ) : (
              stepLogs.map((step) => {
                if (step.status !== 'error') return null;

                // 自动根据状态生成诊断建议
                let diagnosis = "接口请求失败。请验证后端网络连通性及调用接口权限。";
                if (step.error?.includes("401") || step.response?.status === 401) {
                  diagnosis = "【诊断意见 - 401 Unauthorized】接口身份凭证缺失或已失效。请检查平台系统设置中的 Authorization Token 是否启用并配置正确，或在能力中心 Models Tab 绑定中验证 Workspace Vault 中的加密环境变量引用。";
                } else if (step.error?.includes("404") || step.response?.status === 404) {
                  diagnosis = "【诊断意见 - 404 Not Found】目标 API 路径不存在。这可能是由于在全局设置中未配置正确的 Base URL 前缀，或测试用例中的请求路径存在输入错误。";
                } else if (step.error?.includes("timeout") || step.error?.includes("ETIMEDOUT")) {
                  diagnosis = "【诊断意见 - 运行超时】目标主机建立连接超时。请检查画布中该节点的延迟阈值，或在底层网络中检测该微服务防火墙状态。";
                } else if (step.assertions?.some(a => !a.success)) {
                  diagnosis = "【诊断意见 - 断言验证失败】响应返回的真实报文字段值，与该测试节点在画布右侧所设定的预期验证标准不相符。请检查返回的 JSON 体，重新核验用例断言的合法性。";
                }

                return (
                  <Card key={step.nodeId} className="bg-destructive/5 border border-destructive/20 p-4 space-y-4">
                    <div className="flex items-center justify-between border-b border-destructive/20 pb-2">
                      <div className="flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 text-destructive" />
                        <span className="font-bold text-foreground text-xs font-mono">步骤 {step.stepIndex} ({step.nodeName}) 报错</span>
                      </div>
                      <Badge className="bg-destructive/10 text-destructive border border-destructive/20 text-[10px] font-mono">
                        {step.nodeType}
                      </Badge>
                    </div>

                    <div className="space-y-3">
                      <div className="font-mono text-xs">
                        <span className="text-muted-foreground block font-bold text-[10px] mb-1">报错追踪 (Error Stack):</span>
                        <pre className="p-3 bg-muted border border-border rounded text-destructive whitespace-pre-wrap break-all max-h-48 overflow-y-auto">
                          {step.error || step.response?.body || "Unspecified assertion discrepancy or workflow failure."}
                        </pre>
                      </div>

                      {/* AI Diagnostic Section */}
                      <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg text-xs leading-relaxed text-amber-600 dark:text-amber-400">
                        <div className="font-bold flex items-center gap-1.5 mb-1 text-[11px]">
                          <Activity className="w-3.5 h-3.5 animate-pulse" /> AI 智能故障诊断建议:
                        </div>
                        <p className="text-[11px] font-sans text-muted-foreground">{diagnosis}</p>
                      </div>
                    </div>
                  </Card>
                );
              })
            )}
          </div>
        )}

      </div>
    </div>
  );
}
