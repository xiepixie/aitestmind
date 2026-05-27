/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars */
'use client';

import { useState, useEffect, useRef } from 'react';
import { ConversationList } from '@/components/ai-generate/ConversationList';
import { MessageList, Message } from '@/components/ai-generate/MessageList';
import { MessageInput, TestType } from '@/components/ai-generate/MessageInput';
import { StreamBlock } from '@/components/ai-generate/StreamingAIMessage';
import { useToast } from '@/hooks/use-toast';
import {
  Sparkles,
  Menu,
  StopCircle,
  Sliders,
  Layers,
  Brain,
  SlidersHorizontal,
  Check,
  X,
  Users,
  FolderOpen,
  Cpu,
  BookOpen,
  FileCheck,
  CheckSquare
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetFooter } from '@/components/ui/sheet';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useTranslations } from 'next-intl';
import { ConversationReference, ProposalItem, ChangeProposal } from '@/types/ai-chat';
import { ProposalDetailDrawer } from '@/components/ai-generate/ProposalDetailDrawer';
import { MCPConfirmationDialog } from '@/components/ai-generate/MCPConfirmationDialog';

// Mock constant data
const PROJECT_FILES: Record<string, string[]> = {
  'checkout-service': [
    '/contracts/checkout_api.json',
    '/controllers/checkout_controller.ts',
    '/models/order_schema.sql',
    '/services/payment_gateway_mock.ts',
    '/tests/smoke_checkout.spec.ts'
  ],
  'auth-gateway': [
    '/contracts/auth_api_v1.json',
    '/controllers/login_controller.ts',
    '/models/user_schema.sql',
    '/middleware/auth_jwt.ts',
    '/tests/auth_flow.spec.ts'
  ],
  'inventory-api': [
    '/contracts/inventory_api.json',
    '/controllers/stock_controller.ts',
    '/models/inventory_schema.sql',
    '/services/warehouse_sync.ts',
    '/tests/stock_level.spec.ts'
  ]
};

const KNOWLEDGE_DOCS = [
  { id: 'doc1', name: 'API Test Design Guidelines.pdf', type: 'PDF' },
  { id: 'doc2', name: 'Standard Assert Rules.md', type: 'Markdown' },
  { id: 'doc3', name: 'Database Security Policy.pdf', type: 'PDF' }
];

const AVAILABLE_SKILLS = [
  { id: 'api-test-design', name: 'api-test-design', desc: '基于接口契约与等价类自动划分测试边界与异常用例' },
  { id: 'bug-triage', name: 'bug-triage', desc: '解析系统运行异常日志，诊断根因并匹配经典异常诊断树' }
];

const AVAILABLE_MCPS = [
  {
    id: 'mcp1',
    name: 'GitHub MCP Server',
    host: 'localhost:4000',
    tools: [
      { name: 'github/read_file', desc: '读取代码仓库中的文件内容' },
      { name: 'github/create_branch', desc: '在代码仓库中创建新的 Git 分支' },
      { name: 'github/push_commit', desc: '向远程代码仓库推送新的 commits（需二次确认）' }
    ]
  },
  {
    id: 'mcp2',
    name: 'Jira MCP Server',
    host: 'https://jira.internal',
    tools: [
      { name: 'jira/get_ticket', desc: '拉取 Jira 缺陷单与需求单的详细信息' },
      { name: 'jira/create_ticket', desc: '在 Jira 中新建缺陷单（需二次确认）' }
    ]
  },
  {
    id: 'mcp3',
    name: 'Database MCP Server',
    host: 'postgresql://db.internal',
    tools: [
      { name: 'db/query', desc: '只读执行 SELECT SQL 语句，提取验证数据' },
      { name: 'db/execute', desc: '执行 INSERT/UPDATE/DELETE SQL，修改数据状态（需二次确认）' }
    ]
  }
];

// ProposalItem is imported from @/types/ai-chat


export default function AIGeneratePage() {
  const t = useTranslations('aiGenerate');
  const tCommon = useTranslations('common');
  const tCapabilities = useTranslations('aiCapabilities');
  const [currentConversationId, setCurrentConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [conversationNeedsRefresh, setConversationNeedsRefresh] = useState(0); 
  const [currentConversationMeta, setCurrentConversationMeta] = useState<{ title?: string; createdByUser?: { username: string }; updatedByUser?: { username: string } } | null>(null);
  const { toast } = useToast();
  const abortControllerRef = useRef<AbortController | null>(null);

  // New P0 States
  const [targetAssetType, setTargetAssetType] = useState<'RequirementModel' | 'TestPointSet' | 'TestCase'>('TestCase');
  const [selectedPreset, setSelectedPreset] = useState('standard-smoke');
  const [isAdvancedDrawerOpen, setIsAdvancedDrawerOpen] = useState(false);
  const [activeWorkflowRun, setActiveWorkflowRun] = useState<{
    running: boolean;
    agentName: string;
    step: string;
    elapsed: number;
    tokens: number;
  } | null>(null);

  // Advanced Drawer Config Form
  const [advancedForm, setAdvancedForm] = useState({
    executorType: 'agent' as 'agent' | 'crew',
    executorId: 'a2', // Test Case Writer Agent
    modelProfileId: 'm1', // GPT-4o
    temperature: 0.7,
    timeout: 300,
    maxIterations: 12,
    boundApiContracts: [] as string[],
    boundKnowledgeBases: [] as string[],
    memoryEnabled: true,
    planningEnabled: true,
    verboseEnabled: true
  });

  // Project & Context States
  const [selectedProject, setSelectedProject] = useState<'checkout-service' | 'auth-gateway' | 'inventory-api'>('checkout-service');
  const [selectedApiSpec, setSelectedApiSpec] = useState<'v1.2.0' | 'v1.1.0' | 'v1.0.0'>('v1.2.0');
  const [selectedSkills, setSelectedSkills] = useState<string[]>(['api-test-design']);
  const [enabledMcps, setEnabledMcps] = useState<string[]>(['mcp1', 'mcp3']); // GitHub and Database
  const [selectedFiles, setSelectedFiles] = useState<string[]>([]);
  const [selectedDocs, setSelectedDocs] = useState<string[]>([]);
  
  // Right Panel UI States
  const [isRightPanelOpen, setIsRightPanelOpen] = useState(true);
  const [rightPanelTab, setRightPanelTab] = useState<'capabilities' | 'context' | 'proposals'>('capabilities');

  // Toggle handlers
  const toggleSkill = (id: string) => {
    setSelectedSkills(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };
  const toggleMcp = (id: string) => {
    setEnabledMcps(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };
  const toggleFile = (path: string) => {
    setSelectedFiles(prev => prev.includes(path) ? prev.filter(x => x !== path) : [...prev, path]);
  };
  const toggleDoc = (id: string) => {
    setSelectedDocs(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  // Change Proposal Panel States
  const [changeProposal, setChangeProposal] = useState<ChangeProposal | null>(null);
  const [isProposalPanelOpen, setIsProposalPanelOpen] = useState(false);
  const [localRewriteTargetId, setLocalRewriteTargetId] = useState<string | null>(null);
  const [localRewritePrompt, setLocalRewritePrompt] = useState('');

  // Overlays & drawer states
  const [isDetailDrawerOpen, setIsDetailDrawerOpen] = useState(false);
  const [selectedProposalItem, setSelectedProposalItem] = useState<ProposalItem | null>(null);

  // MCP Confirmation Dialog states
  const [isMcpConfirmOpen, setIsMcpConfirmOpen] = useState(false);
  const [activeMcpToolCall, setActiveMcpToolCall] = useState<{
    id: string;
    serverName: string;
    toolName: string;
    riskLevel: 'read' | 'write' | 'high';
    arguments: any;
  } | null>(null);
  const pendingMcpResolveRef = useRef<((approved: boolean) => void) | null>(null);

  // Sandbox Trial Run states
  const [trialRunStatus, setTrialRunStatus] = useState<Record<string, { running: boolean; logs: string[]; success?: boolean }>>({});


  // Timer reference for workflow metrics simulation
  const workflowTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Auth Headers helper
  const authHeaders = (): HeadersInit => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  // Listen to workflow execution simulation
  useEffect(() => {
    if (activeWorkflowRun?.running) {
      workflowTimerRef.current = setInterval(() => {
        setActiveWorkflowRun(prev => {
          if (!prev) return null;
          
          let nextStep = prev.step;
          const isCrew = advancedForm.executorType === 'crew';
          const isC1 = advancedForm.executorId === 'c1';
          const elapsed = prev.elapsed + 1;
          
          if (isCrew) {
            if (elapsed <= 2) {
              nextStep = advancedForm.planningEnabled 
                ? `[${tCapabilities('planning')}] Orchestrating task execution plan...` 
                : "Initializing Crew pipeline...";
            } else if (elapsed <= 6) {
              nextStep = isC1 
                ? `Task 1/2: ${tCapabilities('mockTask1Desc')} (${tCapabilities('mockAgent1Name')})` 
                : `Task 1/1: ${tCapabilities('mockTask2Desc')} (${tCapabilities('mockAgent2Name')})`;
            } else {
              nextStep = isC1 
                ? `Task 2/2: ${tCapabilities('mockTask3Desc')} (${tCapabilities('mockAgent3Name')})` 
                : "Finalizing Crew outputs...";
            }
          }
          
          return {
            ...prev,
            step: nextStep,
            elapsed,
            tokens: prev.tokens + Math.floor(Math.random() * 300) + 100
          };
        });
      }, 1000);
    } else {
      if (workflowTimerRef.current) {
        clearInterval(workflowTimerRef.current);
        workflowTimerRef.current = null;
      }
    }

    return () => {
      if (workflowTimerRef.current) clearInterval(workflowTimerRef.current);
    };
  }, [activeWorkflowRun?.running, advancedForm.executorType, advancedForm.executorId, advancedForm.planningEnabled, tCapabilities]);

  // Load Messages
  const loadMessages = async (conversationId: string) => {
    try {
      const res = await fetch(`/api/conversations/${conversationId}/messages`, { headers: authHeaders() });
      const data = await res.json();
      if (data.success) {
        const parsedMessages = data.data.map((msg: any) => {
          if (msg.metadata && msg.metadata.blocks) {
            return {
              ...msg,
              blocks: msg.metadata.blocks,
            };
          }
          return msg;
        });
        setMessages(parsedMessages);
      }
    } catch (error) {
      console.error('Failed to load messages:', error);
      toast({
        title: t('error'),
        description: t('loadMessagesFailed'),
        variant: 'destructive',
      });
    }
  };

  // Load Detail
  const loadConversationDetail = async (id: string) => {
    try {
      const res = await fetch(`/api/conversations/${id}`, { headers: authHeaders() });
      const data = await res.json();
      if (data.success && data.data) {
        setCurrentConversationMeta({
          title: data.data.title,
          createdByUser: data.data.createdByUser,
          updatedByUser: data.data.updatedByUser,
        });
      } else {
        setCurrentConversationMeta(null);
      }
    } catch {
      setCurrentConversationMeta(null);
    }
  };

  const handleSelectConversation = async (id: string) => {
    setCurrentConversationId(id);
    setCurrentConversationMeta(null);
    setChangeProposal(null);
    setIsProposalPanelOpen(false);
    await loadMessages(id);
    if (id) loadConversationDetail(id);
    setIsSidebarOpen(false);
  };

  const handleNewConversation = async () => {
    try {
      const res = await fetch('/api/conversations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({
          title: t('newConversation'),
        }),
      });

      const data = await res.json();
      if (data.success) {
        setCurrentConversationId(data.data.id);
        setMessages([]);
        setChangeProposal(null);
        setIsProposalPanelOpen(false);
        setCurrentConversationMeta(data.data.createdByUser || data.data.updatedByUser ? { title: data.data.title, createdByUser: data.data.createdByUser, updatedByUser: data.data.updatedByUser } : null);
        setIsSidebarOpen(false);
        setConversationNeedsRefresh(prev => prev + 1);
      }
    } catch (error: any) {
      console.error('Failed to create conversation:', error);
      toast({
        title: t('error'),
        description: t('createConversationFailed'),
        variant: 'destructive',
      });
    }
  };

  const handleDeleteConversation = (id: string) => {
    if (id === currentConversationId) {
      setCurrentConversationId(null);
      setMessages([]);
      setChangeProposal(null);
      setIsProposalPanelOpen(false);
      setCurrentConversationMeta(null);
    }
    setConversationNeedsRefresh(prev => prev + 1);
    toast({
      title: tCommon('success'),
      description: t('conversationDeleted'),
    });
  };

  const handleUpdateConversation = (id: string, data: any) => {
    setConversationNeedsRefresh(prev => prev + 1);
  };

  const handleStopGeneration = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
      setLoading(false);
      setActiveWorkflowRun(null);
      
      toast({
        title: t('stopped'),
        description: t('aiGenerationStopped'),
      });
    }
  };

  // Triggered when user submits prompt
  const handleSendMessage = async (
    content: string, 
    type: TestType = 'api', 
    references: ConversationReference[] = [], 
    command?: string
  ) => {
    let conversationId = currentConversationId;
    let isNewConversation = false;

    try {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }

      abortControllerRef.current = new AbortController();

      if (!conversationId) {
        const createRes = await fetch('/api/conversations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...authHeaders() },
          body: JSON.stringify({
            title: content.slice(0, 50) + (content.length > 50 ? '...' : ''),
          }),
        });

        const createData = await createRes.json();
        if (!createData.success) {
          throw new Error(t('createConversationFailed'));
        }

        conversationId = createData.data.id;
        setCurrentConversationId(conversationId);
        isNewConversation = true;
        setConversationNeedsRefresh(prev => prev + 1);
      }

      // Add user message to UI
      const userMessageId = `user-${Date.now()}`;
      const userMessage: Message = {
        id: userMessageId,
        role: 'user',
        content,
        references,
        command,
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, userMessage]);
      setLoading(true);

      // Start the simulated AIWorkflowRun status bar
      const agentNames: Record<string, string> = {
        a1: tCapabilities('mockAgent1Name'),
        a2: tCapabilities('mockAgent2Name'),
        a3: tCapabilities('mockAgent3Name'),
        a4: tCapabilities('mockAgent4Name'),
      };
      const crewNames: Record<string, string> = {
        c1: tCapabilities('mockCrew1Name'),
        c2: tCapabilities('mockCrew2Name'),
      };

      const initStep = advancedForm.executorType === 'crew'
        ? (advancedForm.planningEnabled ? `[${tCapabilities('planning')}] Planning task execution order...` : "Initializing Crew pipeline...")
        : t('mockWorkflowStepInit');

      setActiveWorkflowRun({
        running: true,
        agentName: advancedForm.executorType === 'agent' 
          ? (agentNames[advancedForm.executorId] || "AI Agent")
          : (crewNames[advancedForm.executorId] || "AI Crew"),
        step: initStep,
        elapsed: 0,
        tokens: 0
      });

      // Save user message to database
      await fetch(`/api/conversations/${conversationId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({
          role: 'user',
          content,
          references,
          command
        }),
      });

      // Create streaming AI message placeholder
      const aiMessageId = `assistant-${Date.now()}`;
      const aiMessage: Message = {
        id: aiMessageId,
        role: 'assistant',
        content: '',
        createdAt: new Date().toISOString(),
        blocks: [],
        isStreaming: true,
      };
      setMessages((prev) => [...prev, aiMessage]);

      // Call actual API
      const response = await fetch('/api/ai/smart-generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({ 
          userInput: content,
          testType: type,
          selectedProject,
          selectedApiSpec,
          selectedSkills,
          enabledMcps,
          selectedFiles,
          selectedDocs,
          executorType: advancedForm.executorType,
          executorId: advancedForm.executorId,
          memoryEnabled: advancedForm.memoryEnabled,
          planningEnabled: advancedForm.planningEnabled,
          verboseEnabled: advancedForm.verboseEnabled,
          temperature: advancedForm.temperature,
          timeout: advancedForm.timeout,
          references,
          command
        }),
        signal: abortControllerRef.current.signal,
      });

      if (!response.ok) {
        throw new Error(t('requestFailed'));
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      if (!reader) {
        throw new Error(t('cannotReadStream'));
      }

      let fullContent = '';
      const blocks: StreamBlock[] = [];
      let toolCallCounter = 0;
      let thinkingBlockIndex = -1;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6));
              
              if (data.type === 'data-agent-step') {
                if (thinkingBlockIndex === -1) {
                  thinkingBlockIndex = blocks.length;
                  blocks.push({
                    id: `thinking-block`,
                    type: 'data-agent-step',
                    content: data.content,
                    timestamp: Date.now(),
                  });
                } else {
                  blocks[thinkingBlockIndex].content += '\n' + data.content;
                }
                fullContent += `[${t('thinking')}] ${data.content}\n\n`;

              } else if (data.type === 'data-tool-call-status') {
                const toolName = data.data.tool;
                
                if (data.content === 'start') {
                  toolCallCounter++;
                  const blockIndex = blocks.length;
                  blocks.push({
                    id: `tool-${Date.now()}-${Math.random()}`,
                    type: 'data-tool-call-status',
                    content: data.content,
                    data: data.data,
                    timestamp: Date.now(),
                  });
                  fullContent += `[${t('toolCall')}] ${data.data.tool}\n`;

                  // Update UI workflow step to show tool calls
                  setActiveWorkflowRun(prev => prev ? { ...prev, step: t('mockWorkflowStepToolCall', { toolName }) } : null);

                } else {
                  let blockIndex = -1;
                  for (let i = blocks.length - 1; i >= 0; i--) {
                    if ((blocks[i].type === 'tool_call' || blocks[i].type === 'data-tool-call-status') && 
                        blocks[i].data?.tool === toolName &&
                        (blocks[i].data?.status === 'running' || !blocks[i].data?.status)) {
                      blockIndex = i;
                      break;
                    }
                  }
                  
                  if (blockIndex !== -1) {
                    blocks[blockIndex] = {
                      ...blocks[blockIndex],
                      content: data.content,
                      data: data.data,
                    };
                  }
                  
                  if (data.content === 'success' && data.data.summary) {
                    fullContent += `${data.data.summary}\n`;
                  } else if (data.content === 'error') {
                    fullContent += `${t('errorMsg')}: ${data.data.error}\n`;
                  }
                }

              } else if (data.type === 'data-mcp-confirmation-required') {
                const callId = data.data.callId;
                const toolName = data.data.tool;
                
                setActiveMcpToolCall({
                  id: callId,
                  serverName: toolName.split('/')[0],
                  toolName: toolName.split('/')[1] || toolName,
                  riskLevel: data.data.riskLevel || 'write',
                  arguments: data.data.args || {}
                });
                setIsMcpConfirmOpen(true);

                // Await resolution from user action
                const approved = await new Promise<boolean>((resolve) => {
                  pendingMcpResolveRef.current = resolve;
                });

                if (!approved) {
                  throw new Error(`MCP tool call ${toolName} execution denied by user.`);
                }

              } else if (data.type === 'content') {
                blocks.push({
                  id: `content-${Date.now()}-${Math.random()}`,
                  type: 'content',
                  content: data.content,
                  timestamp: Date.now(),
                });
                fullContent += `${data.content}\n\n`;

              } else if (data.type === 'data-proposal-created') {
                blocks.push({
                  id: `summary-${Date.now()}-${Math.random()}`,
                  type: 'data-proposal-created',
                  content: data.content,
                  data: data.data,
                  timestamp: Date.now(),
                });
                fullContent += `[${t('summary')}] ${data.content}\n`;

                // Update right panel ChangeProposal with actual generated test cases if present
                if (data.data?.testCases && data.data.testCases.length > 0) {
                  const actualItems: ProposalItem[] = data.data.testCases.map((tc: any, index: number) => ({
                    id: tc.id || `tc-actual-${index}`,
                    action: 'create',
                    targetAssetType: 'TestCase',
                    state: 'Proposed',
                    title: tc.name || `TestCase #${index + 1}`,
                    confidenceScore: 95,
                    schemaVersion: 'TestCase@v1',
                    reasons: ['Generated by AI design agent based on system prompts'],
                    payload: {
                      name: tc.name || `TestCase #${index + 1}`,
                      preconditions: [t('mockPrecondition1')],
                      steps: [
                        { order: 1, action: 'Execute request matching details', expected: 'Verification criteria matches schema definition' }
                      ],
                      assertionRules: ['status_code == 200']
                    }
                  }));

                  setChangeProposal({
                    id: `CP-${Math.floor(Math.random() * 9000) + 1000}`,
                    state: 'Draft',
                    intent: t('mockIntent', { input: content.slice(0, 20) }),
                    source: 'AI_CONTRIBUTOR',
                    qualityScore: 90,
                    items: actualItems,
                    createdAt: new Date().toISOString()
                  });
                  setIsProposalPanelOpen(true);
                }

              } else if (data.type === 'data-error') {
                blocks.push({
                  id: `error-${Date.now()}-${Math.random()}`,
                  type: 'data-error',
                  content: data.content,
                  timestamp: Date.now(),
                });
                fullContent += `[${t('errorMsg')}] ${data.content}\n`;
              }

              setMessages((prev) =>
                prev.map((msg) =>
                  msg.id === aiMessageId
                    ? {
                        ...msg,
                        blocks: [...blocks],
                        content: fullContent,
                      }
                    : msg
                )
              );

            } catch (e) {
              console.error(t('parseError'), e);
            }
          }
        }
      }

      // Finish streaming
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === aiMessageId
            ? { ...msg, isStreaming: false }
            : msg
        )
      );

      // Save to database
      await fetch(`/api/conversations/${conversationId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({
          role: 'assistant',
          content: fullContent,
          metadata: { blocks },
        }),
      });

      // Update title
      if (isNewConversation || messages.length === 0) {
        await fetch(`/api/conversations/${conversationId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', ...authHeaders() },
          body: JSON.stringify({
            title: content.slice(0, 30) + (content.length > 30 ? '...' : ''),
          }),
        });
        setConversationNeedsRefresh(prev => prev + 1);
      }

      // Now populate the Right Panel with structured Change Proposal (P0 addition)
      // We will parse the generated content or mock a beautiful structured proposal
      const mockItems: ProposalItem[] = [
        {
          id: 'cp-item-1',
          action: 'create',
          targetAssetType: 'TestCase',
          state: 'Proposed',
          title: `TC-101: ${content.slice(0, 40) || 'API Boundary Validation'}`,
          confidenceScore: 94,
          schemaVersion: 'TestCase@v1',
          reasons: ['Targeting boundary cartId = -1', 'Auto-generated negative scenario'],
          payload: {
            name: `TC-101: ${content.slice(0, 40) || 'API Boundary Validation'}`,
            preconditions: [t('mockPrecondition1'), t('mockPrecondition2')],
            steps: [
              { order: 1, action: t('mockStep1Action'), expected: t('mockStep1Expected') },
              { order: 2, action: t('mockStep2Action'), expected: t('mockStep2Expected') }
            ],
            assertionRules: ['status_code == 400', 'body.error.code == "invalid_cart_id"', 'body.error.message != null']
          }
        },
        {
          id: 'cp-item-2',
          action: 'update',
          targetAssetType: 'TestCase',
          state: 'Proposed',
          title: 'TC-102: API Standard Flow (Update)',
          confidenceScore: 89,
          schemaVersion: 'TestCase@v1',
          reasons: ['Injecting standard authentication check step'],
          payload: {
            name: 'TC-102: API Standard Flow (Update)',
            preconditions: [t('mockPrecondition1')],
            steps: [
              { order: 1, action: 'GET /api/v1/checkout/cart', expected: 'HTTP 200 OK' },
              { order: 2, action: 'POST /api/v1/checkout/payment', expected: 'HTTP 200 OK' }
            ],
            assertionRules: ['status_code == 200', 'body.status == "success"']
          },
          originalPayload: {
            name: 'TC-102: API Standard Flow',
            preconditions: [t('mockPrecondition1')],
            steps: [
              { order: 1, action: 'GET /api/v1/checkout/cart', expected: 'HTTP 200 OK' }
            ],
            assertionRules: ['status_code == 200']
          }
        },
        {
          id: 'cp-item-3',
          action: 'link',
          targetAssetType: 'TraceLink',
          state: 'Proposed',
          title: t('mockTraceLinkTitle'),
          confidenceScore: 88,
          schemaVersion: 'TraceLink@v1',
          payload: {
            source: t('mockTraceLinkSource'),
            target: t('mockTraceLinkTarget'),
            relationType: 'covers'
          }
        }
      ];

      // Only set mock if not already set by backend stream
      setChangeProposal(prev => {
        if (prev) return prev;
        
        return {
          id: `CP-${Math.floor(Math.random() * 9000) + 1000}`,
          state: 'Draft',
          intent: t('mockIntent', { input: content.slice(0, 20) }),
          source: 'AI_CONTRIBUTOR',
          qualityScore: 88,
          items: mockItems,
          createdAt: new Date().toISOString()
        };
      });
      setIsProposalPanelOpen(true);

    } catch (error: any) {
      if (error.name === 'AbortError') return;
      console.error('Failed to send message:', error);
      toast({
        title: t('error'),
        description: error.message || t('sendMessageFailed'),
        variant: 'destructive',
      });
      setMessages((prev) => prev.filter((msg) => !msg.isStreaming));
    } finally {
      setLoading(false);
      setActiveWorkflowRun(null);
      abortControllerRef.current = null;
    }
  };

  // Proposal Item Review Drawer Triggers
  const handleReviewProposalItem = (item: ProposalItem) => {
    setSelectedProposalItem(item);
    setIsDetailDrawerOpen(true);
  };

  const handleSaveProposalItem = (itemId: string, updatedPayload: any) => {
    setChangeProposal(prev => {
      if (!prev) return null;
      return {
        ...prev,
        items: prev.items.map(item => {
          if (item.id === itemId) {
            return {
              ...item,
              payload: updatedPayload
            };
          }
          return item;
        })
      };
    });
    setSelectedProposalItem(prev => prev && prev.id === itemId ? { ...prev, payload: updatedPayload } : prev);
  };

  // Proposal Item Actions (Accept/Reject)
  const handleAcceptItem = (itemId: string) => {
    setChangeProposal(prev => {
      if (!prev) return null;
      return {
        ...prev,
        items: prev.items.map(item => item.id === itemId ? { ...item, state: 'Accepted' as const } : item)
      };
    });
    setSelectedProposalItem(prev => prev && prev.id === itemId ? { ...prev, state: 'Accepted' as const } : prev);
    toast({ title: t('toastAccepted'), description: t('toastAcceptedDesc') });
  };

  const handleRejectItem = (itemId: string) => {
    setChangeProposal(prev => {
      if (!prev) return null;
      return {
        ...prev,
        items: prev.items.map(item => item.id === itemId ? { ...item, state: 'Rejected' as const } : item)
      };
    });
    setSelectedProposalItem(prev => prev && prev.id === itemId ? { ...prev, state: 'Rejected' as const } : prev);
    toast({ title: t('toastRejected'), description: t('toastRejectedDesc') });
  };

  // Local Rewrite Handler
  const handleTriggerLocalRewrite = (itemId: string) => {
    setLocalRewriteTargetId(itemId);
    setLocalRewritePrompt('');
  };

  const handleExecuteLocalRewrite = () => {
    if (!localRewritePrompt.trim() || !localRewriteTargetId) return;
    
    // Simulate regeneration
    toast({ title: t('toastRegenerating'), description: t('toastRegeneratingDesc') });
    
    setTimeout(() => {
      setChangeProposal(prev => {
        if (!prev) return null;
        return {
          ...prev,
          items: prev.items.map(item => {
            if (item.id === localRewriteTargetId) {
              return {
                ...item,
                title: item.title + ` ${t('rewrittenBoundary')}`,
                payload: {
                  ...item.payload,
                  assertionRules: [...(item.payload.assertionRules || []), 'body.content_type == "application/json"']
                }
              };
            }
            return item;
          })
        };
      });
      setLocalRewriteTargetId(null);
      toast({ title: t('toastRewriteComplete'), description: t('toastRewriteCompleteDesc') });
    }, 1500);
  };

  // Adopt Proposal Commit
  const handleAdoptProposal = (destination: 'TestCase' | 'TestSuite' | 'FlowOrchestration') => {
    if (!changeProposal) return;
    
    const destLabel = destination === 'TestCase' 
      ? t('destTestCase') 
      : destination === 'TestSuite' 
        ? t('destTestSuite') 
        : t('destFlowOrchestration');

    toast({
      title: t('toastAdoptSuccess'),
      description: t('toastAdoptSuccessDesc', { dest: destLabel })
    });

    setChangeProposal(null);
    setIsProposalPanelOpen(false);
  };

  // Sandbox Trial Run execution
  const handleTrialRun = (itemId: string) => {
    setTrialRunStatus(prev => ({
      ...prev,
      [itemId]: {
        running: true,
        logs: [
          '⚡ 启动沙盒环境 TrialExecutionRun...',
          '📦 正在构建执行上下文与依赖快照...',
          '🔍 正在对资产 Draft 进行校验 (语法、类型检查)...'
        ]
      }
    }));

    setTimeout(() => {
      setTrialRunStatus(prev => {
        const status = prev[itemId];
        if (!status) return prev;
        return {
          ...prev,
          [itemId]: {
            ...status,
            logs: [...status.logs, '🔗 绑定 MockRule 沙盒会话 - 完成']
          }
        };
      });
    }, 800);

    setTimeout(() => {
      setTrialRunStatus(prev => {
        const status = prev[itemId];
        if (!status) return prev;
        return {
          ...prev,
          [itemId]: {
            ...status,
            logs: [...status.logs, '🚀 执行用例设计流: 发送模拟请求 POST /api/v1/checkout']
          }
        };
      });
    }, 1600);

    setTimeout(() => {
      setTrialRunStatus(prev => {
        const status = prev[itemId];
        if (!status) return prev;
        return {
          ...prev,
          [itemId]: {
            ...status,
            logs: [...status.logs, '✅ 验证通过: status_code == 400, 返回 cart_id 依赖校验成功']
          }
        };
      });
    }, 2400);

    setTimeout(() => {
      setTrialRunStatus(prev => {
        const status = prev[itemId];
        if (!status) return prev;
        return {
          ...prev,
          [itemId]: {
            running: false,
            success: true,
            logs: [...status.logs, '🎉 TrialExecutionRun 试跑完成！测试结果符合预期。该沙盒结果独立记录，不计入正式用例质量统计。']
          }
        };
      });
    }, 3200);
  };

  // MCP Dialog approval / rejection handlers
  const handleMcpApprove = async (id: string) => {
    setIsMcpConfirmOpen(false);
    setActiveMcpToolCall(null);
    try {
      await fetch('/api/ai/smart-generate', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({ callId: id, approved: true })
      });
    } catch (err) {
      console.error('Failed to submit MCP approval:', err);
    }
    if (pendingMcpResolveRef.current) {
      pendingMcpResolveRef.current(true);
      pendingMcpResolveRef.current = null;
    }
  };

  const handleMcpReject = async (id: string) => {
    setIsMcpConfirmOpen(false);
    setActiveMcpToolCall(null);
    try {
      await fetch('/api/ai/smart-generate', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({ callId: id, approved: false })
      });
    } catch (err) {
      console.error('Failed to submit MCP rejection:', err);
    }
    if (pendingMcpResolveRef.current) {
      pendingMcpResolveRef.current(false);
      pendingMcpResolveRef.current = null;
    }
  };

  return (
    <div className="h-full flex bg-background text-foreground overflow-hidden">
      {/* 1. Left Panel: Conversations (Desktop) */}
      <div className="hidden lg:block w-80 h-full border-r border-border bg-card flex flex-col overflow-hidden">
        {/* Project Selector Block */}
        <div className="p-4 border-b border-border/80 bg-muted/20 space-y-3 flex-shrink-0">
          <div className="space-y-1">
            <label className="text-[10px] uppercase font-bold text-muted-foreground">{t('selectedProjectTitle')}</label>
            <Select
              value={selectedProject}
              onValueChange={(val: any) => {
                setSelectedProject(val);
                setSelectedFiles([]); // Reset files selection
              }}
            >
              <SelectTrigger className="bg-background border-border h-8 text-[11px] text-foreground font-sans">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-popover border-border text-popover-foreground text-[11px] font-sans">
                <SelectItem value="checkout-service">{t('projectCheckout')}</SelectItem>
                <SelectItem value="auth-gateway">{t('projectAuth')}</SelectItem>
                <SelectItem value="inventory-api">{t('projectInventory')}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] uppercase font-bold text-muted-foreground">{t('specsTitle')}</label>
            <Select
              value={selectedApiSpec}
              onValueChange={(val: any) => setSelectedApiSpec(val)}
            >
              <SelectTrigger className="bg-background border-border h-8 text-[11px] text-foreground font-sans">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-popover border-border text-popover-foreground text-[11px] font-sans">
                <SelectItem value="v1.2.0">v1.2.0 API Spec (Current)</SelectItem>
                <SelectItem value="v1.1.0">v1.1.0 API Spec (Legacy)</SelectItem>
                <SelectItem value="v1.0.0">v1.0.0 Initial Spec</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex-1 overflow-hidden flex flex-col">
          <ConversationList
            key={conversationNeedsRefresh}
            currentConversationId={currentConversationId}
            onSelectConversation={handleSelectConversation}
            onNewConversation={handleNewConversation}
            onDeleteConversation={handleDeleteConversation}
            onUpdateConversation={handleUpdateConversation}
          />
        </div>
      </div>

      {/* Left Panel (Mobile Drawer) */}
      <Sheet open={isSidebarOpen} onOpenChange={setIsSidebarOpen}>
        <SheetContent side="left" className="w-80 p-0 bg-card border-border flex flex-col overflow-hidden">
          {/* Project Selector Block */}
          <div className="p-4 border-b border-border/80 bg-muted/20 space-y-3 flex-shrink-0">
            <div className="space-y-1">
              <label className="text-[10px] uppercase font-bold text-muted-foreground">{t('selectedProjectTitle')}</label>
              <Select
                value={selectedProject}
                onValueChange={(val: any) => {
                  setSelectedProject(val);
                  setSelectedFiles([]); // Reset files selection
                }}
              >
                <SelectTrigger className="bg-background border-border h-8 text-[11px] text-foreground font-sans">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-popover border-border text-popover-foreground text-[11px] font-sans">
                  <SelectItem value="checkout-service">{t('projectCheckout')}</SelectItem>
                  <SelectItem value="auth-gateway">{t('projectAuth')}</SelectItem>
                  <SelectItem value="inventory-api">{t('projectInventory')}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] uppercase font-bold text-muted-foreground">{t('specsTitle')}</label>
              <Select
                value={selectedApiSpec}
                onValueChange={(val: any) => setSelectedApiSpec(val)}
              >
                <SelectTrigger className="bg-background border-border h-8 text-[11px] text-foreground font-sans">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-popover border-border text-popover-foreground text-[11px] font-sans">
                  <SelectItem value="v1.2.0">v1.2.0 API Spec (Current)</SelectItem>
                  <SelectItem value="v1.1.0">v1.1.0 API Spec (Legacy)</SelectItem>
                  <SelectItem value="v1.0.0">v1.0.0 Initial Spec</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex-1 overflow-hidden flex flex-col">
            <ConversationList
              key={conversationNeedsRefresh}
              currentConversationId={currentConversationId}
              onSelectConversation={handleSelectConversation}
              onNewConversation={handleNewConversation}
              onDeleteConversation={handleDeleteConversation}
              onUpdateConversation={handleUpdateConversation}
            />
          </div>
        </SheetContent>
      </Sheet>

      {/* 2. Middle Panel: Chat Area */}
      <div className="flex-1 flex flex-col h-full bg-background relative min-w-[300px]">
        {/* Top Navbar */}
        <div className="border-b border-border bg-card/85 backdrop-blur-md px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsSidebarOpen(true)}
              className="lg:hidden text-muted-foreground hover:text-foreground"
            >
              <Menu className="w-5 h-5" />
            </Button>
            <div>
              <h1 className="text-sm font-bold text-foreground flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-purple-500 animate-pulse" />
                {t('workbenchTitle')}
              </h1>
              <p className="text-[11px] text-muted-foreground mt-0.5">{t('workbenchSubtitle')}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                if (isRightPanelOpen && rightPanelTab === 'capabilities') {
                  setIsRightPanelOpen(false);
                } else {
                  setIsRightPanelOpen(true);
                  setRightPanelTab('capabilities');
                }
              }}
              className={`bg-background border-border hover:bg-muted text-xs gap-1 ${isRightPanelOpen && rightPanelTab === 'capabilities' ? 'text-primary border-primary/50' : 'text-foreground'}`}
            >
              <SlidersHorizontal className="w-4 h-4" /> {t('configParams')}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                if (isRightPanelOpen && rightPanelTab === 'context') {
                  setIsRightPanelOpen(false);
                } else {
                  setIsRightPanelOpen(true);
                  setRightPanelTab('context');
                }
              }}
              className={`bg-background border-border hover:bg-muted text-xs gap-1 ${isRightPanelOpen && rightPanelTab === 'context' ? 'text-primary border-primary/50' : 'text-foreground'}`}
            >
              <FolderOpen className="w-4 h-4" /> {t('tabContext')}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                if (isRightPanelOpen && rightPanelTab === 'proposals') {
                  setIsRightPanelOpen(false);
                } else {
                  setIsRightPanelOpen(true);
                  setRightPanelTab('proposals');
                }
              }}
              className={`bg-background border-border hover:bg-muted text-xs gap-1 ${isRightPanelOpen && rightPanelTab === 'proposals' ? 'text-primary border-primary/50' : 'text-foreground'}`}
            >
              <Layers className="w-4 h-4" /> {t('tabProposals')}
            </Button>
          </div>
        </div>

        {/* Default Mode Options Selector Header */}
        <div className="px-6 py-3 border-b border-border/40 bg-muted/30 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">{t('outputTarget')}</span>
            <Select
              value={targetAssetType}
              onValueChange={(val: string) => setTargetAssetType(val as any)}
            >
              <SelectTrigger className="bg-background border-border h-8 text-[11px] w-[140px] text-foreground">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-popover border-border text-popover-foreground text-[11px]">
                <SelectItem value="RequirementModel">Requirement Model</SelectItem>
                <SelectItem value="TestPointSet">Test Point Set</SelectItem>
                <SelectItem value="TestCase">Test Case</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-2 sm:justify-end">
            <span className="text-muted-foreground">{t('presetTemplate')}</span>
            <Select
              value={selectedPreset}
              onValueChange={(val: string) => setSelectedPreset(val)}
            >
              <SelectTrigger className="bg-background border-border h-8 text-[11px] w-[160px] text-foreground">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-popover border-border text-popover-foreground text-[11px]">
                <SelectItem value="standard-smoke">{t('presetStandardSmoke')}</SelectItem>
                <SelectItem value="security-probe">{t('presetSecurityProbe')}</SelectItem>
                <SelectItem value="concurrency-test">{t('presetConcurrencyTest')}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* AIWorkflowRun Active Status Monitor Banner */}
        {activeWorkflowRun?.running && (
          <Alert className="mx-6 mt-4 border-primary bg-primary/10 backdrop-blur-sm animate-pulse flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Brain className="w-5 h-5 text-primary" />
              <div className="text-xs">
                <div className="font-bold text-foreground flex items-center gap-1.5">
                  {t('workflowRunning')}
                  <span className="text-[10px] font-normal text-muted-foreground font-mono">Elapsed: {activeWorkflowRun.elapsed}s</span>
                </div>
                <div className="text-muted-foreground mt-1 flex items-center gap-1">
                  {t('currentStep')} <span className="text-primary font-semibold">{activeWorkflowRun.step}</span>
                </div>
              </div>
            </div>
            <Button
              size="sm"
              variant="destructive"
              onClick={handleStopGeneration}
              className="h-7 text-[10px] gap-1"
            >
              <StopCircle className="w-3.5 h-3.5" /> {t('stopGenerating')}
            </Button>
          </Alert>
        )}

        {/* Messages Stream */}
        <div className="flex-1 overflow-hidden flex flex-col">
          <MessageList
            messages={messages}
            loading={loading}
            onExampleClick={handleSendMessage}
          />
        </div>

        {/* Input Textarea Bar */}
        <MessageInput
          onSend={handleSendMessage}
          loading={loading}
          onStop={handleStopGeneration}
        />
      </div>

      {/* 3. Right Sidebar: Capabilities, Context, and Proposals Tabbed Workspace */}
      {isRightPanelOpen && (
        <div className="w-[460px] border-l border-border bg-card h-full flex flex-col overflow-hidden animate-slide-in relative">
          <Tabs value={rightPanelTab} onValueChange={(val: any) => setRightPanelTab(val)} className="flex-1 flex flex-col h-full overflow-hidden">
            {/* Tab Triggers Header */}
            <div className="px-4 py-2 border-b border-border bg-muted/40 flex items-center justify-between flex-shrink-0">
              <TabsList className="bg-muted/80 p-0.5 border border-border h-8 flex gap-1">
                <TabsTrigger value="capabilities" className="text-[10px] px-2.5 h-7 data-[state=active]:bg-background data-[state=active]:text-primary">
                  <Cpu className="w-3 h-3 mr-1" /> {t('tabCapabilities')}
                </TabsTrigger>
                <TabsTrigger value="context" className="text-[10px] px-2.5 h-7 data-[state=active]:bg-background data-[state=active]:text-primary">
                  <FolderOpen className="w-3 h-3 mr-1" /> {t('tabContext')}
                </TabsTrigger>
                <TabsTrigger value="proposals" className="text-[10px] px-2.5 h-7 data-[state=active]:bg-background data-[state=active]:text-primary">
                  <Layers className="w-3 h-3 mr-1" /> {t('tabProposals')}
                  {changeProposal && (
                    <span className="ml-1 w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                  )}
                </TabsTrigger>
              </TabsList>
              <Button variant="ghost" size="icon" onClick={() => setIsRightPanelOpen(false)} className="h-6 w-6 text-muted-foreground hover:text-foreground">
                <X className="w-4 h-4" />
              </Button>
            </div>

            {/* TAB 1: Capabilities & Orchestration */}
            <TabsContent value="capabilities" className="flex-1 overflow-y-auto p-4 space-y-5 text-xs outline-none scrollbar-thin">
              <div className="space-y-4">
                {/* Executor Type selector */}
                <div className="space-y-1.5">
                  <label className="text-foreground font-bold">{t('executorRole')}</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setAdvancedForm({ ...advancedForm, executorType: 'agent' })}
                      className={`py-2 rounded border text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 ${
                        advancedForm.executorType === 'agent'
                          ? 'bg-primary/20 text-primary border-primary/50'
                          : 'bg-background border-border text-muted-foreground'
                      }`}
                    >
                      <Brain className="w-3.5 h-3.5" /> {t('executorAgent')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setAdvancedForm({ ...advancedForm, executorType: 'crew' })}
                      className={`py-2 rounded border text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 ${
                        advancedForm.executorType === 'crew'
                          ? 'bg-primary/20 text-primary border-primary/50'
                          : 'bg-background border-border text-muted-foreground'
                      }`}
                    >
                      <Users className="w-3.5 h-3.5" /> {t('executorCrew')}
                    </button>
                  </div>
                </div>

                {/* Executor selection */}
                {advancedForm.executorType === 'agent' ? (
                  <div className="space-y-1.5">
                    <label className="text-foreground font-bold">{t('agentSelector')}</label>
                    <Select
                      value={advancedForm.executorId}
                      onValueChange={(val: string) => setAdvancedForm({ ...advancedForm, executorId: val })}
                    >
                      <SelectTrigger className="bg-background border-border text-foreground h-9 text-xs font-sans">
                        <SelectValue placeholder={t('selectAgentPlaceholder')} />
                      </SelectTrigger>
                      <SelectContent className="bg-popover border-border text-popover-foreground font-sans">
                        <SelectItem value="a1">{tCapabilities('mockAgent1Name')}</SelectItem>
                        <SelectItem value="a2">{tCapabilities('mockAgent2Name')}</SelectItem>
                        <SelectItem value="a3">{tCapabilities('mockAgent3Name')}</SelectItem>
                        <SelectItem value="a4">{tCapabilities('mockAgent4Name')}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="space-y-1.5">
                      <label className="text-foreground font-bold">{t('crewSelector')}</label>
                      <Select
                        value={advancedForm.executorId}
                        onValueChange={(val: string) => setAdvancedForm({ ...advancedForm, executorId: val })}
                      >
                        <SelectTrigger className="bg-background border-border text-foreground h-9 text-xs font-sans">
                          <SelectValue placeholder={t('selectCrewPlaceholder')} />
                        </SelectTrigger>
                        <SelectContent className="bg-popover border-border text-popover-foreground font-sans">
                          <SelectItem value="c1">{tCapabilities('mockCrew1Name')}</SelectItem>
                          <SelectItem value="c2">{tCapabilities('mockCrew2Name')}</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* CrewAI Orchestration Settings */}
                    <div className="space-y-3 p-3 bg-muted/40 border border-border rounded-md">
                      <span className="text-[11px] font-bold text-foreground block">{t('crewaiParams')}</span>
                      
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-muted-foreground">{tCapabilities('memory')}</span>
                        <Switch
                          checked={advancedForm.memoryEnabled}
                          onCheckedChange={checked => setAdvancedForm({ ...advancedForm, memoryEnabled: checked })}
                        />
                      </div>

                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-muted-foreground">{tCapabilities('planning')}</span>
                        <Switch
                          checked={advancedForm.planningEnabled}
                          onCheckedChange={checked => setAdvancedForm({ ...advancedForm, planningEnabled: checked })}
                        />
                      </div>

                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-muted-foreground">{tCapabilities('verbose')}</span>
                        <Switch
                          checked={advancedForm.verboseEnabled}
                          onCheckedChange={checked => setAdvancedForm({ ...advancedForm, verboseEnabled: checked })}
                        />
                      </div>

                      {/* Task Sequence Visualizer */}
                      <div className="border-t border-border/60 pt-2.5 space-y-1.5 text-[10px]">
                        <span className="font-semibold text-muted-foreground block">{tCapabilities('taskSequence')}</span>
                        <div className="space-y-1.5 font-mono text-foreground/80">
                          {advancedForm.executorId === 'c1' ? (
                            <>
                              <div className="flex items-start gap-1">
                                <span className="w-1.5 h-1.5 rounded-full bg-primary mt-1 flex-shrink-0" />
                                <span>Task 1/2: {tCapabilities('mockTask1Desc')} ({tCapabilities('mockAgent1Name')})</span>
                              </div>
                              <div className="flex items-start gap-1">
                                <span className="w-1.5 h-1.5 rounded-full bg-primary mt-1 flex-shrink-0" />
                                <span>Task 2/2: {tCapabilities('mockTask3Desc')} ({tCapabilities('mockAgent3Name')})</span>
                              </div>
                            </>
                          ) : (
                            <div className="flex items-start gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-primary mt-1 flex-shrink-0" />
                              <span>Task 1/1: {tCapabilities('mockTask2Desc')} ({tCapabilities('mockAgent2Name')})</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Model selection */}
                <div className="space-y-1.5">
                  <label className="text-foreground font-bold">{t('overrideModelProfile')}</label>
                  <Select
                    value={advancedForm.modelProfileId}
                    onValueChange={(val: string) => setAdvancedForm({ ...advancedForm, modelProfileId: val })}
                  >
                    <SelectTrigger className="bg-background border-border text-foreground h-9 text-xs font-sans">
                      <SelectValue placeholder={t('selectModelPlaceholder')} />
                    </SelectTrigger>
                    <SelectContent className="bg-popover border-border text-popover-foreground font-sans">
                      <SelectItem value="m1">gpt-4o-default</SelectItem>
                      <SelectItem value="m2">claude-3-5-sonnet-high-quality</SelectItem>
                      <SelectItem value="m3">deepseek-v3-coder</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Advanced parameters: Temperature & Timeout */}
                <div className="space-y-3 border border-border rounded-md p-3 bg-muted/20">
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-muted-foreground">{t('runTempOverride')}</span>
                      <span className="text-primary font-mono font-bold">{advancedForm.temperature}</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="1.5"
                      step="0.1"
                      value={advancedForm.temperature}
                      onChange={e => setAdvancedForm({ ...advancedForm, temperature: parseFloat(e.target.value) })}
                      className="w-full h-1 bg-muted rounded-lg appearance-none cursor-pointer accent-primary"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-muted-foreground">{t('runTimeout')}</span>
                      <span className="text-primary font-mono font-bold">{advancedForm.timeout}s</span>
                    </div>
                    <Input
                      type="number"
                      value={advancedForm.timeout}
                      onChange={e => setAdvancedForm({ ...advancedForm, timeout: parseInt(e.target.value) || 300 })}
                      className="bg-background border-border text-foreground h-8 text-[11px] font-sans"
                    />
                  </div>
                </div>

                {/* Skills Toggle List */}
                <div className="space-y-2">
                  <label className="text-foreground font-bold block">{t('skillsSelector')}</label>
                  <div className="space-y-2">
                    {AVAILABLE_SKILLS.map(skill => {
                      const isChecked = selectedSkills.includes(skill.id);
                      return (
                        <div
                          key={skill.id}
                          onClick={() => toggleSkill(skill.id)}
                          className={`p-2.5 rounded-lg border transition-all cursor-pointer text-xs space-y-1 ${
                            isChecked
                              ? 'bg-primary/5 border-primary/40'
                              : 'bg-background border-border/80 hover:border-border'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              readOnly
                              className="rounded text-primary focus:ring-primary bg-background border-border pointer-events-none"
                            />
                            <span className="font-bold text-foreground font-mono">{skill.name}</span>
                          </div>
                          <p className="text-muted-foreground text-[10px] leading-relaxed pl-5">{skill.desc}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* MCP connectors list */}
                <div className="space-y-2">
                  <label className="text-foreground font-bold block">{t('mcpSelector')}</label>
                  <div className="space-y-3">
                    {AVAILABLE_MCPS.map(mcp => {
                      const isChecked = enabledMcps.includes(mcp.id);
                      return (
                        <div
                          key={mcp.id}
                          className={`p-2.5 rounded-lg border transition-all text-xs space-y-2 ${
                            isChecked
                              ? 'bg-emerald-500/5 border-emerald-500/30'
                              : 'bg-background border-border/80'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => toggleMcp(mcp.id)}
                                className="rounded text-emerald-600 focus:ring-emerald-500 bg-background border-border"
                              />
                              <span className="font-bold text-foreground">{mcp.name}</span>
                            </div>
                            <Badge className="bg-emerald-500/10 text-emerald-400 border-none text-[8px] font-mono">MCP</Badge>
                          </div>
                          {isChecked && (
                            <div className="space-y-1.5 pl-5 border-l border-border/60">
                              {mcp.tools.map(tool => (
                                <div key={tool.name} className="text-[10px] leading-relaxed">
                                  <span className="font-mono text-primary font-bold">{tool.name}</span>
                                  <span className="text-muted-foreground block text-[9px]">{tool.desc}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </TabsContent>

            {/* TAB 2: Files & Context */}
            <TabsContent value="context" className="flex-1 overflow-y-auto p-4 space-y-5 text-xs outline-none scrollbar-thin">
              {/* Files Selection Checklist */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-foreground font-bold">{t('filesSelector')}</label>
                  <span className="text-[10px] text-muted-foreground font-mono">Project: {selectedProject}</span>
                </div>
                
                <div className="space-y-2 p-3 bg-muted/30 border border-border/80 rounded-md">
                  <span className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1 mb-2">
                    <FileCheck className="w-3.5 h-3.5 text-primary" /> {t('workspaceFiles')}
                  </span>
                  
                  <div className="space-y-1.5 max-h-56 overflow-y-auto scrollbar-thin">
                    {(PROJECT_FILES[selectedProject] || []).map(filePath => {
                      const isChecked = selectedFiles.includes(filePath);
                      return (
                        <div
                          key={filePath}
                          onClick={() => toggleFile(filePath)}
                          className="flex items-center gap-2 p-1.5 bg-background border border-border/60 hover:border-border rounded cursor-pointer transition-colors"
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            readOnly
                            className="rounded text-primary focus:ring-primary bg-background border-border pointer-events-none"
                          />
                          <span className="font-mono text-[10px] text-foreground/80 truncate">{filePath}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Reference Docs RAG checklists */}
              <div className="space-y-2">
                <label className="text-foreground font-bold block">{t('docsSelector')}</label>
                <div className="space-y-2">
                  {KNOWLEDGE_DOCS.map(doc => {
                    const isChecked = selectedDocs.includes(doc.id);
                    return (
                      <div
                        key={doc.id}
                        onClick={() => toggleDoc(doc.id)}
                        className={`flex items-center justify-between p-2.5 rounded-lg border transition-all cursor-pointer ${
                          isChecked
                            ? 'bg-primary/5 border-primary/40'
                            : 'bg-background border-border/80 hover:border-border'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            readOnly
                            className="rounded text-primary focus:ring-primary bg-background border-border pointer-events-none"
                          />
                          <div className="flex flex-col">
                            <span className="font-bold text-foreground text-[11px]">{doc.name}</span>
                            <span className="text-[9px] text-muted-foreground">{doc.type} Guideline</span>
                          </div>
                        </div>
                        <BookOpen className="w-3.5 h-3.5 text-muted-foreground/60" />
                      </div>
                    );
                  })}
                </div>
              </div>
            </TabsContent>

            {/* TAB 3: Change Proposals */}
            <TabsContent value="proposals" className="flex-1 overflow-y-auto p-4 space-y-4 outline-none scrollbar-thin">
              {changeProposal ? (
                <div className="space-y-4">
                  {/* Quality Score Badge */}
                  <div className="flex items-center justify-between p-2 bg-muted/60 border border-border rounded-lg flex-shrink-0">
                    <div className="flex items-center gap-1.5">
                      <Badge className="bg-primary/20 text-primary border border-primary/30 text-[9px]">{t('proposalBadge')}</Badge>
                      <span className="font-mono font-bold text-xs text-foreground">{changeProposal.id}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-muted-foreground">{t('generationQuality')}:</span>
                      <span className="text-xs font-bold text-emerald-500 font-mono">{changeProposal.qualityScore}</span>
                    </div>
                  </div>

                  {/* Proposal Items list */}
                  <div className="space-y-3">
                    {changeProposal.items.map(item => (
                      <div
                        key={item.id}
                        onClick={() => {
                          if (localRewriteTargetId !== item.id) {
                            handleReviewProposalItem(item);
                          }
                        }}
                        className={`p-3 rounded-lg border text-xs transition-all cursor-pointer ${
                          item.state === 'Accepted' ? 'bg-emerald-500/5 border-emerald-500/30' :
                          item.state === 'Rejected' ? 'bg-destructive/5 border-destructive/20 opacity-70' :
                          'bg-background border-border/80 hover:border-border hover:bg-muted/10'
                        }`}
                      >
                        {/* Item header */}
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <Badge className={`text-[8px] uppercase font-mono ${
                              item.action === 'create' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 
                              item.action === 'update' ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20' :
                              'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                            }`}>{item.action}</Badge>
                            <span className="font-bold text-foreground font-mono truncate max-w-[150px]">{item.title}</span>
                          </div>
                          <div className="flex items-center gap-1 flex-shrink-0">
                            <Badge className="bg-emerald-500/10 text-emerald-400 border-none text-[8px] font-mono">{item.confidenceScore}%</Badge>
                            <Badge className="bg-muted border border-border/80 text-muted-foreground text-[8px] font-mono">{item.schemaVersion.split('@')[1] || item.schemaVersion}</Badge>
                          </div>
                        </div>

                        {/* Validation Errors check */}
                        {item.validationErrors && item.validationErrors.length > 0 && (
                          <div className="flex flex-wrap gap-1 mb-2">
                            {item.validationErrors.map((err, idx) => (
                              <Badge key={idx} className="bg-rose-500/10 text-rose-400 border border-rose-500/20 text-[8px] font-sans">
                                ⚠️ {err}
                              </Badge>
                            ))}
                          </div>
                        )}

                        {/* Payload content */}
                        {item.targetAssetType === 'TestCase' && item.payload && (
                          <div className="space-y-2 mt-2 pl-2 border-l border-border/60 text-[10px] text-muted-foreground font-sans">
                            {item.payload.preconditions && item.payload.preconditions.length > 0 && (
                              <div>
                                <span className="text-muted-foreground font-semibold block">{t('preconditions')}</span>
                                {item.payload.preconditions.map((p: string, idx: number) => (
                                  <div key={idx}>• {p}</div>
                                ))}
                              </div>
                            )}
                            {item.payload.steps && item.payload.steps.length > 0 && (
                              <div>
                                <span className="text-muted-foreground font-semibold block">{t('testSteps')}</span>
                                {item.payload.steps.map((step: any) => (
                                  <div key={step.order} className="mt-0.5">
                                    <span className="text-foreground font-medium">{step.order}. </span>
                                    <span>{step.action} ➡️ {step.expected}</span>
                                  </div>
                                ))}
                              </div>
                            )}
                            {item.payload.assertionRules && item.payload.assertionRules.length > 0 && (
                              <div>
                                <span className="text-muted-foreground font-semibold block">{t('assertionRulesLabel')}</span>
                                <div className="flex flex-wrap gap-1 mt-1">
                                  {item.payload.assertionRules.map((rule: string, idx: number) => (
                                    <Badge key={idx} className="bg-muted border border-border text-muted-foreground font-mono text-[8px]">{rule}</Badge>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        )}

                        {item.targetAssetType === 'TraceLink' && item.payload && (
                          <div className="mt-2 pl-2 border-l border-border/60 text-[10px] text-muted-foreground space-y-0.5 font-sans">
                            <div>{t('sourceAsset')} <span className="font-mono text-foreground">{item.payload.source}</span></div>
                            <div>{t('traceLinkRelation')} <span className="font-mono text-primary font-bold">{item.payload.relationType}</span></div>
                            <div>{t('targetPoint')} <span className="font-mono text-foreground">{item.payload.target}</span></div>
                          </div>
                        )}

                        {/* Actions */}
                        {localRewriteTargetId === item.id ? (
                          <div className="mt-3 p-2 bg-background border border-border rounded space-y-2" onClick={(e) => e.stopPropagation()}>
                            <Textarea
                              value={localRewritePrompt}
                              onChange={e => setLocalRewritePrompt(e.target.value)}
                              placeholder={t('localRewritePlaceholder')}
                              rows={2}
                              className="text-[10px] bg-muted/40 border-border text-foreground resize-none h-12 font-sans"
                            />
                            <div className="flex justify-end gap-1.5">
                              <Button size="sm" variant="ghost" onClick={() => setLocalRewriteTargetId(null)} className="h-6 text-[10px] text-muted-foreground font-sans">
                                {tCommon('cancel')}
                              </Button>
                              <Button size="sm" onClick={handleExecuteLocalRewrite} className="h-6 text-[10px] bg-primary hover:bg-primary/90 text-primary-foreground font-sans">
                                {t('rewriteItem')}
                              </Button>
                            </div>
                          </div>
                        ) : (
                          item.state === 'Proposed' && (
                            <div className="flex justify-end gap-1.5 mt-3 pt-2 border-t border-border/40">
                              <Button size="sm" onClick={(e) => { e.stopPropagation(); handleTriggerLocalRewrite(item.id); }} variant="ghost" className="h-6 text-[10px] text-muted-foreground hover:text-foreground font-sans">
                                {t('localRewrite')}
                              </Button>
                              <Button
                                size="sm"
                                onClick={(e) => { e.stopPropagation(); handleTrialRun(item.id); }}
                                variant="ghost"
                                className="h-6 text-[10px] text-amber-500 hover:bg-amber-500/10 hover:text-amber-400 font-sans"
                              >
                                试跑 (Trial Run)
                              </Button>
                              <Button size="sm" onClick={(e) => { e.stopPropagation(); handleRejectItem(item.id); }} variant="ghost" className="h-6 text-[10px] text-rose-500 hover:bg-rose-500/10 hover:text-rose-400 font-sans">
                                {t('reject')}
                              </Button>
                              <Button size="sm" onClick={(e) => { e.stopPropagation(); handleAcceptItem(item.id); }} className="h-6 text-[10px] bg-emerald-600 hover:bg-emerald-500 font-sans">
                                {t('accept')}
                              </Button>
                            </div>
                          )
                        )}

                        {/* Trial execution run sandbox status logs */}
                        {trialRunStatus[item.id] && (
                          <div className="mt-2.5 p-2 bg-black text-emerald-400 font-mono text-[9px] rounded border border-border/80 space-y-1 overflow-hidden" onClick={(e) => e.stopPropagation()}>
                            <div className="flex items-center justify-between text-muted-foreground border-b border-muted/30 pb-1 mb-1">
                              <span>TrialExecutionRun Log</span>
                              {trialRunStatus[item.id].running ? (
                                <span className="animate-pulse text-amber-400">RUNNING...</span>
                              ) : trialRunStatus[item.id].success ? (
                                <span className="text-emerald-400 font-bold">SUCCESS</span>
                              ) : (
                                <span className="text-rose-500 font-bold">FAILED</span>
                              )}
                            </div>
                            <div className="max-h-24 overflow-y-auto space-y-0.5 scrollbar-thin">
                              {trialRunStatus[item.id].logs.map((log, idx) => (
                                <div key={idx} className="truncate">{log}</div>
                              ))}
                            </div>
                          </div>
                        )}

                        {item.state === 'Accepted' && (
                          <div className="mt-2 text-right text-[10px] text-emerald-600 font-bold flex items-center justify-end gap-0.5 font-mono">
                            <Check className="w-3.5 h-3.5" /> {t('accepted')}
                          </div>
                        )}
                        {item.state === 'Rejected' && (
                          <div className="mt-2 text-right text-[10px] text-rose-600 font-bold flex items-center justify-end gap-0.5 font-mono">
                            <X className="w-3.5 h-3.5" /> {t('rejected')}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Dispatch Commit Targets */}
                  <div className="pt-2 border-t border-border flex-shrink-0">
                    <span className="text-[10px] text-muted-foreground font-semibold block mb-2">{t('dispatchSaveDraft')}</span>
                    <div className="grid grid-cols-3 gap-2">
                      <Button size="sm" onClick={() => handleAdoptProposal('TestCase')} className="bg-background border border-border hover:bg-muted text-[10px] h-9 text-foreground flex flex-col justify-center items-center py-1 font-sans">
                        <span>{t('testCaseLib')}</span>
                        <span className="text-[8px] text-muted-foreground scale-90 mt-0.5">TestCase</span>
                      </Button>
                      <Button size="sm" onClick={() => handleAdoptProposal('TestSuite')} className="bg-background border border-border hover:bg-muted text-[10px] h-9 text-foreground flex flex-col justify-center items-center py-1 font-sans">
                        <span>{t('testSuiteLib')}</span>
                        <span className="text-[8px] text-muted-foreground scale-90 mt-0.5">TestSuite</span>
                      </Button>
                      <Button size="sm" onClick={() => handleAdoptProposal('FlowOrchestration')} className="bg-primary hover:bg-primary/90 text-[10px] h-9 text-primary-foreground flex flex-col justify-center items-center py-1 font-sans">
                        <span>{t('flowCanvas')}</span>
                        <span className="text-[8px] text-primary-foreground/80 scale-90 mt-0.5">Send Flow</span>
                      </Button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-center p-6 h-48 text-muted-foreground">
                  <Layers className="w-10 h-10 mb-2 text-muted-foreground/40" />
                  <p className="text-[11px] leading-relaxed">{t('noProposals')}</p>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>
      )}

      {/* Slide-out Review Drawer and Confirmation Overlays */}
      <ProposalDetailDrawer
        open={isDetailDrawerOpen}
        onOpenChange={setIsDetailDrawerOpen}
        item={selectedProposalItem}
        onAdopt={handleAcceptItem}
        onReject={handleRejectItem}
        onSave={handleSaveProposalItem}
      />

      <MCPConfirmationDialog
        open={isMcpConfirmOpen}
        onOpenChange={setIsMcpConfirmOpen}
        toolCall={activeMcpToolCall}
        onApprove={handleMcpApprove}
        onReject={handleMcpReject}
      />
    </div>
  );
}
