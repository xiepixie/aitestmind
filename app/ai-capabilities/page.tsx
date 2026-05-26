/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars, react-hooks/set-state-in-effect, react-hooks/exhaustive-deps */
'use client'

import React, { useState, useEffect } from 'react'
import {
  Brain,
  Sliders,
  Users,
  Compass,
  Cpu,
  Layers,
  Search,
  Plus,
  Play,
  Settings2,
  Trash2,
  Edit3,
  ExternalLink,
  Shield,
  Clock,
  CheckCircle2,
  AlertTriangle,
  FileCode,
  Check,
  ChevronRight,
  Database,
  ArrowRight,
  X,
  Sparkles,
  Info,
  CheckSquare,
  FileText
} from 'lucide-react'
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { useToast } from '@/hooks/use-toast'
import { useTranslations } from 'next-intl'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Placeholder from '@tiptap/extension-placeholder'


// Mock Data
const INITIAL_MODELS = [
  {
    id: 'm1',
    name: 'gpt-4o-default',
    provider: 'openai',
    modelName: 'gpt-4o',
    apiKey: '[vault:OPENAI_KEY]',
    defaultTemperature: 0.7,
    maxTokens: 4096,
    topP: 1.0,
    frequencyPenalty: 0.0,
    presencePenalty: 0.0,
    maxInputTokens: 128000,
    status: 'Active'
  },
  {
    id: 'm2',
    name: 'claude-3-5-sonnet-high-quality',
    provider: 'anthropic',
    modelName: 'claude-3-5-sonnet',
    apiKey: '[vault:ANTHROPIC_KEY]',
    defaultTemperature: 0.5,
    maxTokens: 8192,
    topP: 0.9,
    frequencyPenalty: 0.0,
    presencePenalty: 0.0,
    maxInputTokens: 200000,
    status: 'Active'
  },
  {
    id: 'm3',
    name: 'deepseek-v3-coder',
    provider: 'deepseek',
    modelName: 'deepseek-coder',
    apiKey: '[vault:DEEPSEEK_KEY]',
    defaultTemperature: 0.2,
    maxTokens: 4096,
    topP: 0.95,
    frequencyPenalty: 0.1,
    presencePenalty: 0.1,
    maxInputTokens: 64000,
    status: 'Active'
  },
  {
    id: 'm4',
    name: 'gemini-1-5-pro-large-window',
    provider: 'gemini',
    modelName: 'gemini-1.5-pro',
    apiKey: '[vault:GEMINI_KEY]',
    defaultTemperature: 0.8,
    maxTokens: 8192,
    topP: 1.0,
    frequencyPenalty: 0.0,
    presencePenalty: 0.0,
    maxInputTokens: 1048576,
    status: 'Active'
  }
]

export default function AICapabilitiesPage() {
  const t = useTranslations('aiCapabilities')
  const tCommon = useTranslations('common')
  const { toast } = useToast()
  
  // Navigation State
  const [activeTab, setActiveTab] = useState<'models' | 'agents' | 'tasks' | 'crews' | 'skills' | 'tools' | 'mcp' | 'knowledge' | 'permissions'>('models')

  // Search State
  const [searchQuery, setSearchQuery] = useState('')
  const [mcpSearchQuery, setMcpSearchQuery] = useState('')
  const [mcpSearchResult, setMcpSearchResult] = useState<string[]>([])

  // Data States
  const [models, setModels] = useState<any[]>(INITIAL_MODELS)
  const [agents, setAgents] = useState<any[]>([])
  const [tasks, setTasks] = useState<any[]>([])
  const [crews, setCrews] = useState<any[]>([])
  const [skills, setSkills] = useState<any[]>([])
  const [tools, setTools] = useState<any[]>([])
  const [mcps, setMcps] = useState<any[]>([])

  // Active / Selected Item States
  const [selectedModel, setSelectedModel] = useState<any | null>(null)
  const [selectedAgent, setSelectedAgent] = useState<any | null>(null)
  const [selectedTask, setSelectedTask] = useState<any | null>(null)
  const [selectedCrew, setSelectedCrew] = useState<any | null>(null)
  const [selectedSkill, setSelectedSkill] = useState<any | null>(null)
  
  const [selectedMcpId, setSelectedMcpId] = useState<string>('mcp1')
  const [selectedToolId, setSelectedToolId] = useState<string>('t1')
  const [selectedDocId, setSelectedDocId] = useState<string>('doc1')
  const [selectedRoleId, setSelectedRoleId] = useState<string>('u1')

  // Form Edit Toggle States
  const [isModelDrawerOpen, setIsModelDrawerOpen] = useState(false)
  const [isAgentDrawerOpen, setIsAgentDrawerOpen] = useState(false)
  const [isTaskDrawerOpen, setIsTaskDrawerOpen] = useState(false)
  const [isCrewDrawerOpen, setIsCrewDrawerOpen] = useState(false)
  const [isSkillEditorOpen, setIsSkillEditorOpen] = useState(false)

  // Skill Directory Workspace States
  const [activeSkillFile, setActiveSkillFile] = useState<string>('prompts.yaml')
  const [skillFiles, setSkillFiles] = useState<Record<string, string>>({})
  const [newFileName, setNewFileName] = useState('')
  const [editorMode, setEditorMode] = useState<'code' | 'visual'>('code')

  const editor = useEditor({
    extensions: [
      StarterKit,
      Placeholder.configure({
        placeholder: '在此输入 Markdown 或文档说明内容...',
      }),
    ],
    content: '',
    onUpdate: ({ editor }) => {
      const htmlContent = editor.getHTML()
      setSkillFiles(prev => ({ ...prev, [activeSkillFile]: htmlContent }))
    },
  })

  // Synchronize editor content when active file changes
  useEffect(() => {
    if (editor && activeSkillFile) {
      const fileContent = skillFiles[activeSkillFile] || ''
      if (editor.getHTML() !== fileContent) {
        editor.commands.setContent(fileContent)
      }
      
      // Auto-toggle editor mode: yaml and python can only use code mode!
      const isCodeOnly = activeSkillFile.endsWith('.yaml') || activeSkillFile.endsWith('.py');
      if (isCodeOnly) {
        setEditorMode('code')
      } else {
        setEditorMode('visual')
      }
    }
  }, [activeSkillFile, selectedSkill, editor])

  const [isCreatingFile, setIsCreatingFile] = useState(false)

  // Trial Run Sandbox States
  const [isTrialConsoleOpen, setIsTrialConsoleOpen] = useState(false)
  const [trialTarget, setTrialTarget] = useState<{ type: 'agent' | 'crew'; name: string; id: string } | null>(null)
  const [trialRunning, setTrialRunning] = useState(false)
  const [trialLogs, setTrialLogs] = useState<string[]>([])
  const [trialInput, setTrialInput] = useState('{\n  "apiPath": "/api/v1/checkout",\n  "method": "POST"\n}')
  const [trialMetrics, setTrialMetrics] = useState<{ duration: string; tokens: string; cost: string; error: string | null } | null>(null)

  // Permissions States
  const [userPermissions, setUserPermissions] = useState([
    { id: 'u1', name: 'Alice (Admin)', role: 'Platform Admin', gen: true, agent: true, skill: true, mcp: true, cost: true, model: true },
    { id: 'u2', name: 'Bob (Tester)', role: 'Tester', gen: true, agent: false, skill: false, mcp: false, cost: false, model: false },
    { id: 'u3', name: 'Charlie (Lead)', role: 'Test Lead', gen: true, agent: true, skill: true, mcp: false, cost: true, model: true },
    { id: 'u4', name: 'David (Guest)', role: 'Guest', gen: false, agent: false, skill: false, mcp: false, cost: false, model: false }
  ]);

  // Form Initial states
  const [modelForm, setModelForm] = useState({
    name: '',
    provider: 'openai',
    modelName: '',
    apiKey: '',
    defaultTemperature: 0.7,
    maxTokens: 4096,
    topP: 1.0,
    frequencyPenalty: 0.0,
    presencePenalty: 0.0,
    maxInputTokens: 128000,
    status: 'Active'
  })

  const [agentForm, setAgentForm] = useState({
    name: '',
    role: '',
    goal: '',
    backstory: '',
    modelId: '',
    skills: [] as string[],
    mcps: [] as string[],
    delegationEnabled: false,
    maxIterations: 12,
    timeout: 240,
    status: 'Active'
  })

  const [taskForm, setTaskForm] = useState({
    description: '',
    expectedOutput: '',
    agentId: '',
    tools: [] as string[],
    asyncExecution: false,
    status: 'Active'
  })

  const [crewForm, setCrewForm] = useState({
    name: '',
    processType: 'sequential',
    managerAgentId: '',
    agents: [] as string[],
    tasks: [] as string[],
    memoryEnabled: true,
    planningEnabled: true,
    verboseEnabled: true,
    tracing: true,
    status: 'Active'
  })

  const [skillForm, setSkillForm] = useState({
    name: '',
    version: '1.0.0',
    targetAgent: '',
    description: '',
    status: 'Active',
    content: ''
  })

  // Mock loaders
  useEffect(() => {
    setAgents([
      {
        id: 'a1',
        name: t('mockAgent1Name') || '设计专家智能体',
        role: 'Senior Business Analyst',
        goal: t('mockAgent1Goal') || '分析接口文档并智能补全测试用例的业务场景逻辑。',
        backstory: t('mockAgent1Backstory') || '资深系统分析师，善于从海量业务流中提炼出关键路径与临界条件。',
        modelId: 'm2',
        skills: ['api-test-design'],
        mcps: ['github/read_file', 'jira/get_ticket'],
        delegationEnabled: false,
        maxIterations: 12,
        timeout: 240,
        status: 'Active',
        stats: { runs: 1242, successRate: 98.4, avgToken: '12.3K', lastRun: t('lastRunHoursAgo', { count: 2 }) || '2 小时前' }
      },
      {
        id: 'a2',
        name: t('mockAgent2Name') || '自动化编写智能体',
        role: 'Senior QA Automation Engineer',
        goal: t('mockAgent2Goal') || '将自然语言用例转换成 Playwright/REST-Assured 可执行代码。',
        backstory: t('mockAgent2Backstory') || '多年自动化测试开发老兵，写出的测试脚本健壮、易读且高复用。',
        modelId: 'm1',
        skills: ['api-test-design', 'bug-triage'],
        mcps: ['github/read_file', 'db/query'],
        delegationEnabled: true,
        maxIterations: 15,
        timeout: 300,
        status: 'Active',
        stats: { runs: 840, successRate: 95.2, avgToken: '18.1K', lastRun: t('lastRunDaysAgo', { count: 1 }) || '1 天前' }
      },
      {
        id: 'a3',
        name: t('mockAgent3Name') || '缺陷诊断智能体',
        role: 'Debug Specialist',
        goal: t('mockAgent3Goal') || '分析测试运行的失败堆栈，智能匹配缺陷根因与相关开发负责人。',
        backstory: t('mockAgent3Backstory') || '常年坚守在三线支持，对各种底层异常、竞态死锁了如指掌。',
        modelId: 'm3',
        skills: ['bug-triage'],
        mcps: ['db/query', 'github/read_file'],
        delegationEnabled: false,
        maxIterations: 20,
        timeout: 450,
        status: 'Draft',
        stats: { runs: 320, successRate: 91.8, avgToken: '24.5K', lastRun: t('lastRunDaysAgo', { count: 3 }) || '3 天前' }
      },
      {
        id: 'a4',
        name: t('mockAgent4Name') || '分支推送智能体',
        role: 'SDET Specialist',
        goal: t('mockAgent4Goal') || '自动创建测试用例开发分支、提交代码并创建 PR 提单。',
        backstory: t('mockAgent4Backstory') || '专注持续集成流水线建设，保障代码提交规范与高频集成测试。',
        modelId: 'm2',
        skills: ['api-test-design'],
        mcps: ['github/read_file', 'github/create_branch', 'github/push_commit'],
        delegationEnabled: false,
        maxIterations: 10,
        timeout: 180,
        status: 'Active',
        stats: { runs: 154, successRate: 88.0, avgToken: '32.0K', lastRun: t('lastRunDaysAgo', { count: 5 }) || '5 天前' }
      }
    ]);

    setTasks([
      {
        id: 't-101',
        description: t('mockTask1Desc') || '从 Swagger Spec 规格书中读取接口数据模型，并自动设计对应的校验规则表。',
        expectedOutput: t('mockTask1Expected') || '符合契约规范的请求报文样例，并附带字段等价类划分测试大纲。',
        agentId: 'a1',
        tools: ['github/read_file'],
        asyncExecution: false,
        status: 'Active'
      },
      {
        id: 't-102',
        description: t('mockTask2Desc') || '编写并调试结算服务 (Checkout Service) 的 API 边界集成自动化用例。',
        expectedOutput: t('mockTask2Expected') || '符合平台规范的自动化测试脚本及用例断言规则链条。',
        agentId: 'a2',
        tools: ['github/read_file', 'db/query'],
        asyncExecution: false,
        status: 'Active'
      },
      {
        id: 't-103',
        description: t('mockTask3Desc') || '拉取最近一次 CI 失败日志并诊断分析，给出分类报告。',
        expectedOutput: t('mockTask3Expected') || '包含错误类别归因、错误堆栈定位以及推荐解决人列表的诊断卡片。',
        agentId: 'a3',
        tools: ['db/query', 'github/read_file'],
        asyncExecution: true,
        status: 'Active'
      }
    ]);

    setCrews([
      {
        id: 'c1',
        name: t('mockCrew1Name') || '全自动用例生成工作组',
        processType: 'sequential',
        managerAgentId: '',
        agents: ['a1', 'a3'],
        tasks: ['t-101', 't-103'],
        memoryEnabled: true,
        planningEnabled: true,
        verboseEnabled: true,
        tracing: true,
        status: 'Active',
        stats: { runs: 280, successRate: 94.6, avgDuration: '14.2s' }
      },
      {
        id: 'c2',
        name: t('mockCrew2Name') || '回归测试自动化编写小组',
        processType: 'sequential',
        managerAgentId: '',
        agents: ['a2', 'a4'],
        tasks: ['t-102'],
        memoryEnabled: true,
        planningEnabled: false,
        verboseEnabled: true,
        tracing: true,
        status: 'Active',
        stats: { runs: 145, successRate: 92.1, avgDuration: '28.5s' }
      }
    ]);

    setSkills([
      {
        id: 's1',
        name: 'api-test-design',
        version: '1.0.2',
        targetAgent: 'Senior Business Analyst',
        description: t('mockSkill1Desc') || '通过业务接口规范提炼等价类与边界值测试点的标准指令集。',
        status: 'Active',
        content: t('mockSkill1Content') || `# 接口用例设计指令集\ninstructions:\n  1. 仔细阅读输入的数据契约结构。\n  2. 针对每一个必填字段，生成边界条件测试用例。\n  3. 返回 JSON 格式的用例规则列表。\n`
      },
      {
        id: 's2',
        name: 'bug-triage',
        version: '2.1.0',
        targetAgent: 'Debug Specialist',
        description: t('mockSkill2Desc') || '根据系统运行日志和堆栈信息诊断分析异常原因的专有指令。',
        status: 'Active',
        content: t('mockSkill2Content') || `# 异常归因指令\ninstructions:\n  1. 解析输入日志中的 Exception 堆栈。\n  2. 提取出最靠近业务代码的栈帧。\n  3. 智能关联并返回推荐指派开发的名单。\n`
      }
    ]);

    setTools([
      { id: 't1', name: t('mockTool1Name') || 'file_reader', type: 'Built-in', description: t('mockTool1Desc') || '读取本地环境和隔离沙箱内指定文本文件的只读工具。', status: 'Active' },
      { id: 't2', name: t('mockTool2Name') || 'http_request', type: 'Built-in', description: t('mockTool2Desc') || '向被测系统发送标准的 RESTful API 协议请求并返回响应体。', status: 'Active' },
      { id: 't3', name: t('mockTool3Name') || 'assertion_evaluator', type: 'Built-in', description: t('mockTool3Desc') || '智能执行并判定给定的多维度断言规则是否全部通过。', status: 'Active' }
    ]);

    setMcps([
      {
        id: 'mcp1',
        name: 'GitHub MCP Server',
        host: 'localhost:4000',
        status: 'Connected',
        tools: [
          { name: 'github/read_file', risk: 'Safe', description: t('mockMcp1Tool1Desc') || '从目标 GitHub 仓库的分支中读取文件内容。', requireConfirmation: false },
          { name: 'github/create_branch', risk: 'Writable', description: t('mockMcp1Tool2Desc') || '为当前仓库创建一个新的开发或修复分支。', requireConfirmation: false },
          { name: 'github/push_commit', risk: 'High-Risk', description: t('mockMcp1Tool3Desc') || '将本地提交推送到远程分支上。', requireConfirmation: true }
        ]
      },
      {
        id: 'mcp2',
        name: 'Jira MCP Server',
        host: 'https://jira.internal',
        status: 'Connected',
        tools: [
          { name: 'jira/get_ticket', risk: 'Safe', description: t('mockMcp2Tool1Desc') || '根据工单 ID 查询指定的 Jira Ticket 详细信息。', requireConfirmation: false },
          { name: 'jira/create_ticket', risk: 'High-Risk', description: t('mockMcp2Tool2Desc') || '新建一张 Jira 缺陷工单或任务故事。', requireConfirmation: true }
        ]
      },
      {
        id: 'mcp3',
        name: 'Database MCP Server',
        host: 'postgresql://db.internal',
        status: 'Connected',
        tools: [
          { name: 'db/query', risk: 'Safe', description: t('mockMcp3Tool1Desc') || '执行指定的 SELECT 查询以获取被测系统数据库状态。', requireConfirmation: false },
          { name: 'db/execute', risk: 'High-Risk', description: t('mockMcp3Tool2Desc') || '在受控的临时沙箱库中运行写入、修改或结构变更 SQL。', requireConfirmation: true }
        ]
      }
    ]);

    // Select defaults
    if (INITIAL_MODELS.length > 0) setSelectedModel(INITIAL_MODELS[0])
  }, [t]);

  const handleSelectSkill = (skill: any) => {
    setSelectedSkill(skill)
    const initialFiles = skill.files || {
      'config.yaml': `# Skill configuration\nname: ${skill.name}\ntype: boundary-check\ntarget_agent: ${skill.targetAgent || 'All'}\nversion: ${skill.version || '1.0.0'}\n`,
      'prompts.yaml': skill.content || `# Prompts definitions\nsystem:\n  You are an expert design assistant.\n`,
      'README.md': `# ${skill.name}\n\nSkill description: ${skill.description || ''}\n`
    };
    setSkillFiles(initialFiles)
    if (!initialFiles[activeSkillFile]) {
      setActiveSkillFile('prompts.yaml')
    }
  }

  // Synchronize selection state when tab changes
  useEffect(() => {
    setSearchQuery('')
    setIsModelDrawerOpen(false)
    setIsAgentDrawerOpen(false)
    setIsTaskDrawerOpen(false)
    setIsCrewDrawerOpen(false)
    setIsSkillEditorOpen(false)

    if (activeTab === 'models' && models.length > 0 && !selectedModel) setSelectedModel(models[0])
    if (activeTab === 'agents' && agents.length > 0 && !selectedAgent) setSelectedAgent(agents[0])
    if (activeTab === 'tasks' && tasks.length > 0 && !selectedTask) setSelectedTask(tasks[0])
    if (activeTab === 'crews' && crews.length > 0 && !selectedCrew) setSelectedCrew(crews[0])
    if (activeTab === 'skills' && skills.length > 0 && !selectedSkill) handleSelectSkill(skills[0])
  }, [activeTab])

  // Open Handlers (renders inline edit form)
  const handleOpenModelDrawer = (model: any | null = null) => {
    if (model) {
      setSelectedModel(model)
      setModelForm({ ...model })
    } else {
      setSelectedModel(null)
      setModelForm({
        name: '',
        provider: 'openai',
        modelName: '',
        apiKey: '',
        defaultTemperature: 0.7,
        maxTokens: 4096,
        topP: 1.0,
        frequencyPenalty: 0.0,
        presencePenalty: 0.0,
        maxInputTokens: 128000,
        status: 'Active'
      })
    }
    setIsModelDrawerOpen(true)
  }

  const handleOpenAgentDrawer = (agent: any | null = null) => {
    if (agent) {
      setSelectedAgent(agent)
      setAgentForm({ ...agent })
    } else {
      setSelectedAgent(null)
      setAgentForm({
        name: '',
        role: '',
        goal: '',
        backstory: '',
        modelId: models[0]?.id || '',
        skills: [],
        mcps: [],
        delegationEnabled: false,
        maxIterations: 12,
        timeout: 240,
        status: 'Active'
      })
    }
    setIsAgentDrawerOpen(true)
  }

  const handleOpenTaskDrawer = (task: any | null = null) => {
    if (task) {
      setSelectedTask(task)
      setTaskForm({ ...task })
    } else {
      setSelectedTask(null)
      setTaskForm({
        description: '',
        expectedOutput: '',
        agentId: agents[0]?.id || '',
        tools: [],
        asyncExecution: false,
        status: 'Active'
      })
    }
    setIsTaskDrawerOpen(true)
  }

  const handleOpenCrewDrawer = (crew: any | null = null) => {
    if (crew) {
      setSelectedCrew(crew)
      setCrewForm({
        name: crew.name || '',
        processType: crew.processType || 'sequential',
        managerAgentId: crew.managerAgentId || '',
        agents: crew.agents || [],
        tasks: crew.tasks || [],
        memoryEnabled: crew.memoryEnabled !== undefined ? crew.memoryEnabled : true,
        planningEnabled: crew.planningEnabled !== undefined ? crew.planningEnabled : true,
        verboseEnabled: crew.verboseEnabled !== undefined ? crew.verboseEnabled : true,
        tracing: crew.tracing !== undefined ? crew.tracing : true,
        status: crew.status || 'Active'
      })
    } else {
      setSelectedCrew(null)
      setCrewForm({
        name: '',
        processType: 'sequential',
        managerAgentId: '',
        agents: [],
        tasks: [],
        memoryEnabled: true,
        planningEnabled: true,
        verboseEnabled: true,
        tracing: true,
        status: 'Active'
      })
    }
    setIsCrewDrawerOpen(true)
  }

  const handleOpenSkillEditor = (skill: any | null = null) => {
    if (skill) {
      setSelectedSkill(skill)
      setSkillForm({ ...skill })
      const initialFiles = skill.files || {
        'config.yaml': `# Skill configuration\nname: ${skill.name}\ntype: boundary-check\ntarget_agent: ${skill.targetAgent || 'All'}\nversion: ${skill.version || '1.0.0'}\n`,
        'prompts.yaml': skill.content || `# Prompts definitions\nsystem:\n  You are an expert design assistant.\n`,
        'README.md': `# ${skill.name}\n\nSkill description: ${skill.description || ''}\n`
      };
      setSkillFiles(initialFiles);
      setActiveSkillFile('prompts.yaml');
    } else {
      setSelectedSkill(null)
      setSkillForm({
        name: '',
        version: '1.0.0',
        targetAgent: '',
        description: '',
        status: 'Active',
        content: '# New system prompts'
      })
      const defaultFiles = {
        'config.yaml': `# Skill configuration\nname: new-skill\ntype: validation\nversion: 1.0.0\n`,
        'prompts.yaml': `# System prompts\nsystem:\n  Provide instructions for the agent here.\n`,
        'README.md': `# New Skill\n\nProvide details about this skill.\n`
      };
      setSkillFiles(defaultFiles);
      setActiveSkillFile('prompts.yaml');
    }
    setIsSkillEditorOpen(true)
  }

  // Save Handlers
  const handleSaveModel = (e: React.FormEvent) => {
    e.preventDefault()
    if (selectedModel) {
      setModels(prev => prev.map(m => m.id === selectedModel.id ? { ...m, ...modelForm } : m))
      setSelectedModel({ ...selectedModel, ...modelForm })
      toast({ title: tCommon('success') || '成功', description: t('toastSaveModelSuccess', { name: modelForm.name }) || `保存模型预设 ${modelForm.name} 成功。` })
    } else {
      const newModel = { ...modelForm, id: `m-${Date.now()}` }
      setModels(prev => [...prev, newModel])
      setSelectedModel(newModel)
      toast({ title: tCommon('success') || '成功', description: t('toastCreateModelSuccess', { name: modelForm.name }) || `创建模型预设 ${modelForm.name} 成功。` })
    }
    setIsModelDrawerOpen(false)
  }

  const handleSaveAgent = (e: React.FormEvent) => {
    e.preventDefault()
    if (selectedAgent) {
      setAgents(prev => prev.map(a => a.id === selectedAgent.id ? { ...a, ...agentForm } : a))
      setSelectedAgent({ ...selectedAgent, ...agentForm })
      toast({ title: tCommon('success') || '成功', description: t('toastSaveAgentSuccess', { name: agentForm.name }) || `保存智能体 ${agentForm.name} 成功。` })
    } else {
      const newAgent = {
        ...agentForm,
        id: `a-${Date.now()}`,
        stats: { runs: 0, successRate: 100, avgToken: '0K', lastRun: t('lastRunNone') || '未曾运行' }
      }
      setAgents(prev => [...prev, newAgent])
      setSelectedAgent(newAgent)
      toast({ title: tCommon('success') || '成功', description: t('toastCreateAgentSuccess', { name: agentForm.name }) || `创建智能体 ${agentForm.name} 成功。` })
    }
    setIsAgentDrawerOpen(false)
  }

  const handleSaveTask = (e: React.FormEvent) => {
    e.preventDefault()
    if (selectedTask) {
      setTasks(prev => prev.map(tItem => tItem.id === selectedTask.id ? { ...tItem, ...taskForm } : tItem))
      setSelectedTask({ ...selectedTask, ...taskForm })
      toast({ title: tCommon('success') || '成功', description: t('toastSaveTaskSuccess', { name: taskForm.description.slice(0, 20) }) || `保存任务成功。` })
    } else {
      const newTask = { ...taskForm, id: `t-${Date.now()}` }
      setTasks(prev => [...prev, newTask])
      setSelectedTask(newTask)
      toast({ title: tCommon('success') || '成功', description: t('toastCreateTaskSuccess', { name: taskForm.description.slice(0, 20) }) || `创建任务成功。` })
    }
    setIsTaskDrawerOpen(false)
  }

  const handleSaveCrew = (e: React.FormEvent) => {
    e.preventDefault()
    if (selectedCrew) {
      setCrews(prev => prev.map(c => c.id === selectedCrew.id ? { ...c, ...crewForm } : c))
      setSelectedCrew({ ...selectedCrew, ...crewForm })
      toast({ title: tCommon('success') || '成功', description: t('toastSaveCrewSuccess', { name: crewForm.name }) || `保存编排团队 ${crewForm.name} 成功。` })
    } else {
      const newCrew = {
        ...crewForm,
        id: `c-${Date.now()}`,
        stats: { runs: 0, successRate: 100, avgDuration: '0s' }
      }
      setCrews(prev => [...prev, newCrew])
      setSelectedCrew(newCrew)
      toast({ title: tCommon('success') || '成功', description: t('toastCreateCrewSuccess', { name: crewForm.name }) || `创建编排团队 ${crewForm.name} 成功。` })
    }
    setIsCrewDrawerOpen(false)
  }

  const handleSaveSkill = () => {
    const finalContent = skillFiles['prompts.yaml'] || '';
    const finalForm = {
      ...skillForm,
      content: finalContent,
      files: skillFiles
    };

    if (selectedSkill) {
      setSkills(prev => prev.map(s => s.id === selectedSkill.id ? { ...s, ...finalForm } : s))
      setSelectedSkill({ ...selectedSkill, ...finalForm })
      toast({ title: tCommon('success') || '成功', description: t('toastSaveSkillSuccess', { name: skillForm.name }) || `保存技能指令 ${skillForm.name} 成功。` })
    } else {
      const newSkill = { ...finalForm, id: `s-${Date.now()}` }
      setSkills(prev => [...prev, newSkill])
      setSelectedSkill(newSkill)
      toast({ title: tCommon('success') || '成功', description: t('toastCreateSkillSuccess', { name: skillForm.name }) || `创建技能指令 ${skillForm.name} 成功。` })
    }
    setIsSkillEditorOpen(false)
  }

  // Delete Handlers
  const handleDeleteItem = (type: string, id: string, name: string) => {
    if (!confirm(t('confirmDelete', { name }) || `确认要删除 ${name} 吗？`)) return
    switch (type) {
      case 'model':
        setModels(prev => prev.filter(m => m.id !== id))
        if (selectedModel?.id === id) setSelectedModel(null)
        break
      case 'agent':
        setAgents(prev => prev.filter(a => a.id !== id))
        if (selectedAgent?.id === id) setSelectedAgent(null)
        break
      case 'task':
        setTasks(prev => prev.filter(tItem => tItem.id !== id))
        if (selectedTask?.id === id) setSelectedTask(null)
        break
      case 'crew':
        setCrews(prev => prev.filter(c => c.id !== id))
        if (selectedCrew?.id === id) setSelectedCrew(null)
        break
      case 'skill':
        setSkills(prev => prev.filter(s => s.id !== id))
        if (selectedSkill?.id === id) setSelectedSkill(null)
        break
    }
    toast({ title: t('toastDeleted') || '已删除', description: t('toastDeletedDesc', { name }) || `${name} 已被彻底删除。` })
  }

  // File explorer tree actions
  const handleCreateFile = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newFileName.trim()) return
    const name = newFileName.trim()
    if (skillFiles[name] !== undefined) {
      toast({
        title: '文件已存在',
        description: `该文件夹中已包含名为 ${name} 的文件。`,
        variant: 'destructive'
      })
      return
    }
    setSkillFiles(prev => ({ ...prev, [name]: '' }))
    setActiveSkillFile(name)
    setNewFileName('')
    setIsCreatingFile(false)
    toast({
      title: '文件已新建',
      description: `成功创建文件 ${name}。`
    })
  }

  const handleDeleteFile = (fileName: string) => {
    if (['config.yaml', 'prompts.yaml', 'README.md'].includes(fileName)) {
      toast({
        title: '禁止删除',
        description: '系统核心文件配置文件不可删除。',
        variant: 'destructive'
      })
      return
    }
    if (!confirm(`确认要从该 Skill 文件夹中删除 ${fileName} 吗？`)) return
    
    setSkillFiles(prev => {
      const updated = { ...prev }
      delete updated[fileName]
      return updated
    })
    
    if (activeSkillFile === fileName) {
      setActiveSkillFile('prompts.yaml')
    }
    toast({
      title: '文件已删除',
      description: `文件 ${fileName} 已彻底删除。`
    })
  }

  // Trial Run Simulation
  const handleStartTrialRun = (type: 'agent' | 'crew', id: string, name: string) => {
    setTrialTarget({ type, id, name })
    setTrialLogs([])
    setTrialMetrics(null)
    setIsTrialConsoleOpen(true)
    setTrialRunning(true)

    let currentStep = 0
    const logs = [
      `[${new Date().toLocaleTimeString()}] ⚡ 正在初始化隔离的 Python Executor 沙箱运行环境...`,
      `[${new Date().toLocaleTimeString()}] ⚡ 成功载入执行凭证与全局 Vault 变量环境。`,
      `[${new Date().toLocaleTimeString()}] ⚡ 读取 ${type === 'agent' ? '智能体' : '团队协作'} 相关配置指令及 Prompts...`,
      `[${new Date().toLocaleTimeString()}] ⚡ 发起大语言模型 (LLM) 服务请求连接并等待流响应...`,
      `[${new Date().toLocaleTimeString()}] ⚡ 响应返回成功。触发工具拦截决策中...`,
      `[${new Date().toLocaleTimeString()}] ⚡ 调用平台内置文件阅读工具: file_reader("swagger.json")...`,
      `[${new Date().toLocaleTimeString()}] ⚡ 执行结果已自动输出且完成语义断言匹配。`,
      `[${new Date().toLocaleTimeString()}] ⚡ 试运行链路执行完毕。运行日志保存归档成功。`
    ]

    const interval = setInterval(() => {
      if (currentStep < logs.length) {
        setTrialLogs(prev => [...prev, logs[currentStep]])
        currentStep++
      } else {
        clearInterval(interval)
        setTrialRunning(false)
        setTrialMetrics({
          duration: '4.8s',
          tokens: '14,210 (输入: 10,000, 生成: 4,210)',
          cost: '$0.071',
          error: null
        })
        toast({ title: t('toastTrialRunSuccess') || '试运行完成', description: t('toastTrialRunSuccessDesc') || '沙箱管道流成功生成用例大纲与校验提案。' })
      }
    }, 600)
  }

  const toggleUserPermission = (userId: string, field: string) => {
    setUserPermissions(prev => prev.map(u => {
      if (u.id === userId) {
        return { ...u, [field]: !u[field as keyof typeof u] };
      }
      return u;
    }));
    toast({
      title: '策略权限更新',
      description: '相关用户的细粒度 AI 能力准入控制权限已被重置。'
    });
  };

  const toggleMcpToolConfirmation = (mcpId: string, toolName: string) => {
    setMcps(prev => prev.map(mcp => {
      if (mcp.id === mcpId) {
        return {
          ...mcp,
          tools: mcp.tools.map((tool: any) => {
            if (tool.name === toolName) {
              return { ...tool, requireConfirmation: !tool.requireConfirmation };
            }
            return tool;
          })
        };
      }
      return mcp;
    }));
    toast({
      title: '安全确认策略调整',
      description: `针对 MCP 工具 ${toolName} 的强制手动准入确认条件已修改。`
    });
  };

  // Helper Workspace Components
  const renderTiptapToolbar = () => {
    if (!editor) return null;

    return (
      <div className="flex flex-wrap gap-1 p-2 border-b border-border bg-muted/30 flex-shrink-0">
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={`h-7 px-2 text-xs text-foreground hover:bg-muted ${editor.isActive('bold') ? 'bg-primary/20 text-primary font-bold' : ''}`}
        >
          粗体
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={`h-7 px-2 text-xs text-foreground hover:bg-muted ${editor.isActive('italic') ? 'bg-primary/20 text-primary font-bold' : ''}`}
        >
          斜体
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
          className={`h-7 px-2 text-xs text-foreground hover:bg-muted ${editor.isActive('heading', { level: 1 }) ? 'bg-primary/20 text-primary font-bold' : ''}`}
        >
          H1
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          className={`h-7 px-2 text-xs text-foreground hover:bg-muted ${editor.isActive('heading', { level: 2 }) ? 'bg-primary/20 text-primary font-bold' : ''}`}
        >
          H2
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={`h-7 px-2 text-xs text-foreground hover:bg-muted ${editor.isActive('bulletList') ? 'bg-primary/20 text-primary font-bold' : ''}`}
        >
          无序
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          className={`h-7 px-2 text-xs text-foreground hover:bg-muted ${editor.isActive('orderedList') ? 'bg-primary/20 text-primary font-bold' : ''}`}
        >
          有序
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={() => editor.chain().focus().toggleCodeBlock().run()}
          className={`h-7 px-2 text-xs text-foreground hover:bg-muted ${editor.isActive('codeBlock') ? 'bg-primary/20 text-primary font-bold' : ''}`}
        >
          代码块
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          className={`h-7 px-2 text-xs text-foreground hover:bg-muted ${editor.isActive('blockquote') ? 'bg-primary/20 text-primary font-bold' : ''}`}
        >
          引用
        </Button>
      </div>
    );
  };

  const renderWorkspacePlaceholder = (tab: string, title: string, desc: string, onCreate?: () => void) => {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground p-8 text-center bg-background">
        <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center text-primary mb-4 border border-primary/20">
          {tab === 'models' && <Sliders className="w-7 h-7" />}
          {tab === 'agents' && <Brain className="w-7 h-7" />}
          {tab === 'crews' && <Users className="w-7 h-7" />}
          {tab === 'tasks' && <CheckSquare className="w-7 h-7" />}
          {tab === 'skills' && <FileCode className="w-7 h-7" />}
        </div>
        <h4 className="text-base font-bold text-foreground mb-2">{title}</h4>
        <p className="text-xs leading-relaxed max-w-sm text-muted-foreground/80">{desc}</p>
        {onCreate && (
          <Button onClick={onCreate} size="sm" className="mt-5 bg-primary hover:bg-primary/90 text-xs text-white">
            <Plus className="w-3.5 h-3.5 mr-1" /> {t(`new${tab.charAt(0).toUpperCase() + tab.slice(1, -1)}`) || '新建配置'}
          </Button>
        )}
      </div>
    );
  };

  const renderModelWorkspace = () => {
    if (isModelDrawerOpen) {
      return (
        <form onSubmit={handleSaveModel} className="flex-1 flex flex-col overflow-hidden text-xs bg-card border border-border rounded-lg m-4">
          <div className="px-6 py-4 border-b border-border flex items-center justify-between flex-shrink-0 bg-muted/60">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-primary" />
              <span className="font-bold text-foreground">{selectedModel ? t('editModel') : t('createModel')}</span>
            </div>
            <div className="flex items-center gap-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => setIsModelDrawerOpen(false)} className="text-xs h-8 text-muted-foreground hover:text-foreground">
                {tCommon('cancel') || '取消'}
              </Button>
              <Button type="submit" size="sm" className="bg-primary hover:bg-primary/90 text-xs text-white h-8">
                {t('saveModel') || '保存模型'}
              </Button>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-6 space-y-4 max-w-xl">
            <div className="space-y-1.5">
              <label className="text-foreground font-medium">{t('modelName')}</label>
              <Input
                value={modelForm.name}
                onChange={e => setModelForm({ ...modelForm, name: e.target.value })}
                required
                placeholder="gpt-4o-custom"
                className="bg-background border-border text-foreground h-9 text-xs focus:ring-primary"
              />
            </div>
            
            <div className="space-y-1.5">
              <label className="text-foreground font-medium">{t('provider')}</label>
              <Select
                value={modelForm.provider}
                onValueChange={val => setModelForm({ ...modelForm, provider: val })}
              >
                <SelectTrigger className="bg-background border-border text-foreground h-9 text-xs">
                  <SelectValue placeholder="Select provider" />
                </SelectTrigger>
                <SelectContent className="bg-muted border-border text-foreground">
                  <SelectItem value="openai">OpenAI</SelectItem>
                  <SelectItem value="anthropic">Anthropic</SelectItem>
                  <SelectItem value="deepseek">DeepSeek</SelectItem>
                  <SelectItem value="gemini">Gemini</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <label className="text-foreground font-medium">{t('providerModelName')}</label>
              <Input
                value={modelForm.modelName}
                onChange={e => setModelForm({ ...modelForm, modelName: e.target.value })}
                required
                placeholder="gpt-4o / claude-3-5-sonnet"
                className="bg-background border-border text-foreground h-9 text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-foreground font-medium flex items-center justify-between">
                <span>{t('apiKeyRef')}</span>
                <span className="text-[10px] text-amber-500 font-medium">{t('apiKeyVault')}</span>
              </label>
              <Input
                value={modelForm.apiKey}
                onChange={e => setModelForm({ ...modelForm, apiKey: e.target.value })}
                required
                placeholder="[vault:OPENAI_KEY]"
                className="bg-background border-border text-foreground h-9 text-xs font-mono"
              />
            </div>

            <div className="border border-border rounded-md p-4 bg-muted/40">
              <h4 className="font-semibold text-foreground flex items-center gap-1.5 mb-3">
                <Settings2 className="w-4 h-4 text-primary" /> {t('advancedParams')}
              </h4>
              <div className="space-y-4">
                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">{t('temperature')}:</span>
                    <span className="text-primary font-mono">{modelForm.defaultTemperature}</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="2"
                    step="0.1"
                    value={modelForm.defaultTemperature}
                    onChange={e => setModelForm({ ...modelForm, defaultTemperature: parseFloat(e.target.value) })}
                    className="w-full h-1 bg-slate-200 dark:bg-slate-800 rounded-lg appearance-none cursor-pointer accent-primary"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">{t('maxTokens')}</span>
                    <span className="text-primary font-mono">{modelForm.maxTokens}</span>
                  </div>
                  <Input
                    type="number"
                    value={modelForm.maxTokens}
                    onChange={e => setModelForm({ ...modelForm, maxTokens: parseInt(e.target.value) || 2048 })}
                    className="bg-background border-border text-foreground h-8 text-[11px]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <span className="text-muted-foreground block text-xs">{t('topP')}</span>
                    <Input
                      type="number"
                      step="0.05"
                      min="0"
                      max="1"
                      value={modelForm.topP}
                      onChange={e => setModelForm({ ...modelForm, topP: parseFloat(e.target.value) || 1.0 })}
                      className="bg-background border-border text-foreground h-8 text-[11px]"
                    />
                  </div>
                  <div className="space-y-1">
                    <span className="text-muted-foreground block text-xs">{t('maxInput')}</span>
                    <Input
                      type="number"
                      value={modelForm.maxInputTokens}
                      onChange={e => setModelForm({ ...modelForm, maxInputTokens: parseInt(e.target.value) || 128000 })}
                      className="bg-background border-border text-foreground h-8 text-[11px] font-mono"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </form>
      );
    }

    if (selectedModel) {
      return (
        <div className="flex-1 flex flex-col overflow-hidden text-xs bg-background">
          <div className="px-6 py-4 border-b border-border flex items-center justify-between flex-shrink-0 bg-card/40">
            <div className="flex items-center gap-2">
              <Sliders className="w-5 h-5 text-primary" />
              <span className="font-bold text-foreground text-sm">{selectedModel.name}</span>
              <Badge className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 ml-2">{selectedModel.status}</Badge>
            </div>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="ghost" onClick={() => handleOpenModelDrawer(selectedModel)} className="text-xs text-primary hover:text-primary/90 hover:bg-muted gap-1 h-8">
                <Edit3 className="w-3.5 h-3.5" /> {t('edit')}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => handleDeleteItem('model', selectedModel.id, selectedModel.name)} className="text-xs text-rose-400 hover:text-rose-300 hover:bg-muted gap-1 h-8">
                <Trash2 className="w-3.5 h-3.5" /> {t('delete')}
              </Button>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-6 space-y-4 max-w-xl">
            <div className="grid grid-cols-2 gap-4 border border-border rounded-lg p-4 bg-muted/30">
              <div>
                <span className="text-muted-foreground block mb-0.5 text-[10px] uppercase font-bold">{t('provider')}</span>
                <span className="font-semibold text-foreground capitalize">{selectedModel.provider}</span>
              </div>
              <div>
                <span className="text-muted-foreground block mb-0.5 text-[10px] uppercase font-bold">{t('providerModelName')}</span>
                <span className="font-mono text-foreground font-semibold">{selectedModel.modelName}</span>
              </div>
              <div>
                <span className="text-muted-foreground block mb-0.5 text-[10px] uppercase font-bold">{t('apiKeyRef')}</span>
                <span className="font-mono text-primary font-bold">{selectedModel.apiKey}</span>
              </div>
              <div>
                <span className="text-muted-foreground block mb-0.5 text-[10px] uppercase font-bold">{t('temperature')}</span>
                <span className="font-semibold text-foreground">{selectedModel.defaultTemperature}</span>
              </div>
              <div>
                <span className="text-muted-foreground block mb-0.5 text-[10px] uppercase font-bold">{t('maxTokens')}</span>
                <span className="font-mono text-foreground">{selectedModel.maxTokens}</span>
              </div>
              <div>
                <span className="text-muted-foreground block mb-0.5 text-[10px] uppercase font-bold">{t('contextLimit')}</span>
                <span className="font-mono text-foreground">{selectedModel.maxInputTokens?.toLocaleString()} tokens</span>
              </div>
            </div>
          </div>
        </div>
      );
    }

    return renderWorkspacePlaceholder('models', t('modelsTab'), t('modelDrawerDesc'), () => handleOpenModelDrawer());
  };

  const renderAgentWorkspace = () => {
    if (isAgentDrawerOpen) {
      return (
        <form onSubmit={handleSaveAgent} className="flex-1 flex flex-col overflow-hidden text-xs bg-card border border-border rounded-lg m-4">
          <div className="px-6 py-4 border-b border-border flex items-center justify-between flex-shrink-0 bg-muted/60">
            <div className="flex items-center gap-2">
              <Brain className="w-4 h-4 text-primary" />
              <span className="font-bold text-foreground">{selectedAgent ? t('editAgent') : t('createAgent')}</span>
            </div>
            <div className="flex items-center gap-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => setIsAgentDrawerOpen(false)} className="text-xs h-8 text-muted-foreground hover:text-foreground">
                {tCommon('cancel') || '取消'}
              </Button>
              <Button type="submit" size="sm" className="bg-primary hover:bg-primary/90 text-xs text-white h-8">
                {t('saveAgent') || '保存智能体'}
              </Button>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-6 space-y-4 max-w-xl">
            <div className="space-y-1.5">
              <label className="text-foreground font-medium">{t('agentName')}</label>
              <Input
                value={agentForm.name}
                onChange={e => setAgentForm({ ...agentForm, name: e.target.value })}
                required
                placeholder="Automator Expert"
                className="bg-background border-border text-foreground h-9 text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-foreground font-medium">{t('agentRole')}</label>
              <Input
                value={agentForm.role}
                onChange={e => setAgentForm({ ...agentForm, role: e.target.value })}
                required
                placeholder="Senior QA Automation Engineer"
                className="bg-background border-border text-foreground h-9 text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-foreground font-medium">{t('agentGoal')}</label>
              <Textarea
                value={agentForm.goal}
                onChange={e => setAgentForm({ ...agentForm, goal: e.target.value })}
                required
                rows={3}
                placeholder="智能分析并输出集成测试用例。"
                className="bg-background border-border text-foreground text-xs focus:ring-primary"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-foreground font-medium">{t('agentBackstory')}</label>
              <Textarea
                value={agentForm.backstory}
                onChange={e => setAgentForm({ ...agentForm, backstory: e.target.value })}
                required
                rows={4}
                placeholder="设定智能体的背景故事、知识局限以及系统设定指令..."
                className="bg-background border-border text-foreground text-xs focus:ring-primary"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-foreground font-medium">{t('boundModel')}</label>
                <Select
                  value={agentForm.modelId}
                  onValueChange={val => setAgentForm({ ...agentForm, modelId: val })}
                >
                  <SelectTrigger className="bg-background border-border text-foreground h-9 text-xs">
                    <SelectValue placeholder="Model profile" />
                  </SelectTrigger>
                  <SelectContent className="bg-muted border-border text-foreground">
                    {models.map(m => (
                      <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <label className="text-foreground font-medium">{t('maxIterations')}</label>
                <Input
                  type="number"
                  value={agentForm.maxIterations}
                  onChange={e => setAgentForm({ ...agentForm, maxIterations: parseInt(e.target.value) || 12 })}
                  className="bg-background border-border text-foreground h-9 text-xs"
                />
              </div>
            </div>

            <div className="flex items-center justify-between p-3 bg-muted/40 border border-border rounded-md">
              <div>
                <span className="font-semibold text-foreground block">{t('delegation')}</span>
                <span className="text-[11px] text-muted-foreground">{t('delegationDesc')}</span>
              </div>
              <Switch
                checked={agentForm.delegationEnabled}
                onCheckedChange={checked => setAgentForm({ ...agentForm, delegationEnabled: checked })}
              />
            </div>
          </div>
        </form>
      );
    }

    if (selectedAgent) {
      const activeModel = models.find(m => m.id === selectedAgent.modelId);
      return (
        <div className="flex-1 flex flex-col overflow-hidden text-xs bg-background">
          <div className="px-6 py-4 border-b border-border flex items-center justify-between flex-shrink-0 bg-card/40">
            <div className="flex items-center gap-2">
              <Brain className="w-5 h-5 text-primary" />
              <span className="font-bold text-foreground text-sm">{selectedAgent.name}</span>
              <Badge className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 ml-2">{selectedAgent.status}</Badge>
            </div>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="outline" onClick={() => {
                setTrialTarget({ type: 'agent', name: selectedAgent.name, id: selectedAgent.id });
                setTrialInput(JSON.stringify({ targetApi: '/api/v1/checkout', method: 'POST', cartId: '123' }, null, 2));
                setTrialLogs([`⚡ 启动 ${selectedAgent.name} 试运行...`]);
                setTrialMetrics(null);
                setIsTrialConsoleOpen(true);
              }} className="text-xs text-amber-500 hover:bg-amber-500/10 hover:text-amber-400 border-amber-500/20 gap-1 h-8">
                <Play className="w-3.5 h-3.5" /> 试运行 (Trial Run)
              </Button>
              <Button size="sm" variant="ghost" onClick={() => handleOpenAgentDrawer(selectedAgent)} className="text-xs text-primary hover:text-primary/90 hover:bg-muted gap-1 h-8">
                <Edit3 className="w-3.5 h-3.5" /> {t('edit')}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => handleDeleteItem('agent', selectedAgent.id, selectedAgent.name)} className="text-xs text-rose-400 hover:text-rose-300 hover:bg-muted gap-1 h-8">
                <Trash2 className="w-3.5 h-3.5" /> {t('delete')}
              </Button>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-6 space-y-4 max-w-xl flex flex-col">
            <div className="grid grid-cols-2 gap-4 border border-border rounded-lg p-4 bg-muted/30">
              <div>
                <span className="text-muted-foreground block mb-0.5 text-[10px] uppercase font-bold">{t('agentRole')}</span>
                <span className="font-semibold text-foreground">{selectedAgent.role}</span>
              </div>
              <div>
                <span className="text-muted-foreground block mb-0.5 text-[10px] uppercase font-bold">{t('boundModel')}</span>
                <span className="font-semibold text-foreground font-mono">{activeModel?.name || 'default'}</span>
              </div>
              <div>
                <span className="text-muted-foreground block mb-0.5 text-[10px] uppercase font-bold">{t('maxIterations')}</span>
                <span className="font-semibold text-foreground">{selectedAgent.maxIterations}</span>
              </div>
              <div>
                <span className="text-muted-foreground block mb-0.5 text-[10px] uppercase font-bold">{t('delegation')}</span>
                <span className="font-semibold text-foreground">{selectedAgent.delegationEnabled ? 'Enabled' : 'Disabled'}</span>
              </div>
            </div>

            <div className="space-y-2 border border-border rounded-lg p-4 bg-muted/10">
              <span className="text-muted-foreground font-semibold block text-[10px] uppercase font-bold">{t('agentGoal')}</span>
              <p className="text-foreground leading-relaxed whitespace-pre-wrap">{selectedAgent.goal}</p>
            </div>

            <div className="space-y-2 border border-border rounded-lg p-4 bg-muted/10">
              <span className="text-muted-foreground font-semibold block text-[10px] uppercase font-bold">{t('agentBackstory')}</span>
              <p className="text-muted-foreground leading-relaxed whitespace-pre-wrap">{selectedAgent.backstory}</p>
            </div>

            {selectedAgent.stats && (
              <div className="border border-border rounded-lg p-4 bg-muted/30 space-y-2 mt-2">
                <span className="text-foreground font-bold block">📊 telemetry 性能统计</span>
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="bg-background p-2.5 rounded border border-border">
                    <span className="text-[10px] text-muted-foreground block">总运行次数</span>
                    <span className="text-sm font-bold text-foreground font-mono">{selectedAgent.stats.runs}</span>
                  </div>
                  <div className="bg-background p-2.5 rounded border border-border">
                    <span className="text-[10px] text-muted-foreground block">成功率</span>
                    <span className="text-sm font-bold text-emerald-400 font-mono">{selectedAgent.stats.successRate}%</span>
                  </div>
                  <div className="bg-background p-2.5 rounded border border-border">
                    <span className="text-[10px] text-muted-foreground block">平均 Token</span>
                    <span className="text-sm font-bold text-primary font-mono">{selectedAgent.stats.avgToken}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      );
    }

    return renderWorkspacePlaceholder('agents', t('agentsTab'), t('agentDrawerDesc'), () => handleOpenAgentDrawer());
  };

  const renderCrewWorkspace = () => {
    if (isCrewDrawerOpen) {
      return (
        <form onSubmit={handleSaveCrew} className="flex-1 flex flex-col overflow-hidden text-xs bg-card border border-border rounded-lg m-4">
          <div className="px-6 py-4 border-b border-border flex items-center justify-between flex-shrink-0 bg-muted/60">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-primary" />
              <span className="font-bold text-foreground">{selectedCrew ? t('editCrew') : t('createCrew')}</span>
            </div>
            <div className="flex items-center gap-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => setIsCrewDrawerOpen(false)} className="text-xs h-8 text-muted-foreground hover:text-foreground">
                {tCommon('cancel') || '取消'}
              </Button>
              <Button type="submit" size="sm" className="bg-primary hover:bg-primary/90 text-xs text-white h-8">
                {t('saveCrew') || '保存团队'}
              </Button>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-6 space-y-4 max-w-xl">
            <div className="space-y-1.5">
              <label className="text-foreground font-medium">{t('crewName')}</label>
              <Input
                value={crewForm.name}
                onChange={e => setCrewForm({ ...crewForm, name: e.target.value })}
                required
                placeholder="Regression testing crew"
                className="bg-background border-border text-foreground h-9 text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-foreground font-medium">{t('processTypeLabel')}</label>
              <Select
                value={crewForm.processType}
                onValueChange={val => setCrewForm({ ...crewForm, processType: val })}
              >
                <SelectTrigger className="bg-background border-border text-foreground h-9 text-xs">
                  <SelectValue placeholder="Select process mode" />
                </SelectTrigger>
                <SelectContent className="bg-muted border-border text-foreground">
                  <SelectItem value="sequential">{t('processSequential')}</SelectItem>
                  <SelectItem value="hierarchical">{t('processHierarchical')}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {crewForm.processType === 'hierarchical' && (
              <div className="space-y-1.5">
                <label className="text-foreground font-medium">{t('managerAgent')}</label>
                <Select
                  value={crewForm.managerAgentId}
                  onValueChange={val => setCrewForm({ ...crewForm, managerAgentId: val })}
                >
                  <SelectTrigger className="bg-background border-border text-foreground h-9 text-xs">
                    <SelectValue placeholder="Select manager" />
                  </SelectTrigger>
                  <SelectContent className="bg-muted border-border text-foreground">
                    {agents.map(a => (
                      <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="border border-border rounded-md p-4 bg-muted/40">
              <h4 className="font-semibold text-foreground mb-2">{t('orderedMembers')}</h4>
              <p className="text-[10px] text-muted-foreground mb-3">{t('orderedMembersDesc')}</p>
              <div className="space-y-2">
                {agents.map(agent => {
                  const isChecked = crewForm.agents.includes(agent.id)
                  return (
                    <div key={agent.id} className="flex items-center justify-between p-2.5 bg-background border border-border rounded-md">
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setCrewForm(prev => ({ ...prev, agents: [...prev.agents, agent.id] }))
                            } else {
                              setCrewForm(prev => ({ ...prev, agents: prev.agents.filter(id => id !== agent.id) }))
                            }
                          }}
                          className="rounded text-primary focus:ring-primary bg-muted border-border"
                        />
                        <span className="font-medium text-foreground text-[11px]">{agent.name}</span>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="border border-border rounded-md p-4 bg-muted/40">
              <h4 className="font-semibold text-foreground mb-2">{t('tasksSelector')}</h4>
              <p className="text-[10px] text-muted-foreground mb-3">{t('tasksSelectorDesc')}</p>
              <div className="space-y-2">
                {tasks.map(task => {
                  const isChecked = crewForm.tasks?.includes(task.id)
                  return (
                    <div key={task.id} className="flex items-center justify-between p-2.5 bg-background border border-border rounded-md">
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setCrewForm(prev => ({ ...prev, tasks: [...(prev.tasks || []), task.id] }))
                            } else {
                              setCrewForm(prev => ({ ...prev, tasks: (prev.tasks || []).filter(id => id !== task.id) }))
                            }
                          }}
                          className="rounded text-primary focus:ring-primary bg-muted border-border"
                        />
                        <span className="font-medium text-foreground text-[11px] truncate max-w-[240px]">{task.description}</span>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="flex items-center justify-between p-3 bg-muted/40 border border-border rounded-md">
              <div>
                <span className="font-semibold text-foreground block">{t('langfuseTracingLabel') || '自动连接 Langfuse'}</span>
                <span className="text-[11px] text-muted-foreground">{t('langfuseTracingDesc') || '开启以观测团队内部各个 Agent 细粒度的执行链条。'}</span>
              </div>
              <Switch
                checked={crewForm.tracing}
                onCheckedChange={checked => setCrewForm({ ...crewForm, tracing: checked })}
              />
            </div>
          </div>
        </form>
      );
    }

    if (selectedCrew) {
      return (
        <div className="flex-1 flex flex-col overflow-hidden text-xs bg-background">
          <div className="px-6 py-4 border-b border-border flex items-center justify-between flex-shrink-0 bg-card/40">
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-primary" />
              <span className="font-bold text-foreground text-sm">{selectedCrew.name}</span>
              <Badge className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 ml-2">{selectedCrew.status}</Badge>
            </div>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="outline" onClick={() => {
                setTrialTarget({ type: 'crew', name: selectedCrew.name, id: selectedCrew.id });
                setTrialInput(JSON.stringify({ targetApi: '/api/v1/checkout', method: 'POST', cartId: '123' }, null, 2));
                setTrialLogs([`⚡ 启动 ${selectedCrew.name} 团队协作试运行...`]);
                setTrialMetrics(null);
                setIsTrialConsoleOpen(true);
              }} className="text-xs text-amber-500 hover:bg-amber-500/10 hover:text-amber-400 border-amber-500/20 gap-1 h-8">
                <Play className="w-3.5 h-3.5" /> 团队协作试运行
              </Button>
              <Button size="sm" variant="ghost" onClick={() => handleOpenCrewDrawer(selectedCrew)} className="text-xs text-primary hover:text-primary/90 hover:bg-muted gap-1 h-8">
                <Edit3 className="w-3.5 h-3.5" /> {t('edit')}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => handleDeleteItem('crew', selectedCrew.id, selectedCrew.name)} className="text-xs text-rose-400 hover:text-rose-300 hover:bg-muted gap-1 h-8">
                <Trash2 className="w-3.5 h-3.5" /> {t('delete')}
              </Button>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-6 space-y-4 max-w-xl flex flex-col">
            <div className="grid grid-cols-2 gap-4 border border-border rounded-lg p-4 bg-muted/30">
              <div>
                <span className="text-muted-foreground block mb-0.5 text-[10px] uppercase font-bold">{t('processTypeLabel')}</span>
                <span className="font-semibold text-foreground capitalize">{selectedCrew.processType}</span>
              </div>
              <div>
                <span className="text-muted-foreground block mb-0.5 text-[10px] uppercase font-bold">{t('langfuseTracingLabel')}</span>
                <span className="font-semibold text-foreground">{selectedCrew.tracing ? 'Enabled' : 'Disabled'}</span>
              </div>
              <div>
                <span className="text-muted-foreground block mb-0.5 text-[10px] uppercase font-bold">{t('memory')}</span>
                <span className="font-semibold text-foreground">{selectedCrew.memoryEnabled ? 'Enabled' : 'Disabled'}</span>
              </div>
              <div>
                <span className="text-muted-foreground block mb-0.5 text-[10px] uppercase font-bold">{t('planning')}</span>
                <span className="font-semibold text-foreground">{selectedCrew.planningEnabled ? 'Enabled' : 'Disabled'}</span>
              </div>
            </div>

            <div className="space-y-2 border border-border rounded-lg p-4 bg-muted/10">
              <span className="text-muted-foreground font-semibold block text-[10px] uppercase font-bold">{t('orderedMembers')}</span>
              <div className="space-y-1.5 mt-1 font-mono text-[11px]">
                {selectedCrew.agents.map((agentId: string, idx: number) => {
                  const agentObj = agents.find(a => a.id === agentId);
                  return (
                    <div key={agentId} className="flex items-center gap-1.5 text-foreground">
                      <span className="text-primary font-bold">{idx + 1}.</span>
                      <span>{agentObj?.name || agentId}</span>
                      <span className="text-[10px] text-muted-foreground">({agentObj?.role || 'Agent'})</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2 border border-border rounded-lg p-4 bg-muted/10">
              <span className="text-muted-foreground font-semibold block text-[10px] uppercase font-bold">{t('tasksSelector')}</span>
              <div className="space-y-2 mt-1">
                {(selectedCrew.tasks || []).map((taskId: string, idx: number) => {
                  const taskObj = tasks.find(tItem => tItem.id === taskId);
                  return (
                    <div key={taskId} className="text-xs bg-muted/40 border border-border p-2.5 rounded flex items-start gap-2 text-foreground">
                      <span className="text-primary font-bold font-mono">{idx + 1}.</span>
                      <div className="flex-1">
                        <div className="font-medium text-foreground">{taskObj?.description || taskId}</div>
                        <div className="text-[10px] text-muted-foreground mt-1 font-sans">{t('taskExpectedOutput')}: {taskObj?.expectedOutput}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      );
    }

    return renderWorkspacePlaceholder('crews', t('crewsTab'), t('crewDrawerDesc'), () => handleOpenCrewDrawer());
  };

  const renderTaskWorkspace = () => {
    if (isTaskDrawerOpen) {
      return (
        <form onSubmit={handleSaveTask} className="flex-1 flex flex-col overflow-hidden text-xs bg-card border border-border rounded-lg m-4">
          <div className="px-6 py-4 border-b border-border flex items-center justify-between flex-shrink-0 bg-muted/60">
            <div className="flex items-center gap-2">
              <CheckSquare className="w-4 h-4 text-primary" />
              <span className="font-bold text-foreground">{selectedTask ? t('editTask') : t('createTask')}</span>
            </div>
            <div className="flex items-center gap-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => setIsTaskDrawerOpen(false)} className="text-xs h-8 text-muted-foreground hover:text-foreground">
                {tCommon('cancel') || '取消'}
              </Button>
              <Button type="submit" size="sm" className="bg-primary hover:bg-primary/90 text-xs text-white h-8">
                {t('saveTask') || '保存任务'}
              </Button>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-6 space-y-4 max-w-xl">
            <div className="space-y-1.5">
              <label className="text-foreground font-medium">{t('taskDescription')}</label>
              <Textarea
                value={taskForm.description}
                onChange={e => setTaskForm({ ...taskForm, description: e.target.value })}
                required
                rows={3}
                placeholder="接口业务流程生成测试用例校验规范"
                className="bg-background border-border text-foreground text-xs focus:ring-primary"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-foreground font-medium">{t('taskExpectedOutput')}</label>
              <Textarea
                value={taskForm.expectedOutput}
                onChange={e => setTaskForm({ ...taskForm, expectedOutput: e.target.value })}
                required
                rows={3}
                placeholder="成功生成 JSON 结构化的用例并输出大纲断言项"
                className="bg-background border-border text-foreground text-xs focus:ring-primary"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-foreground font-medium">{t('assignAgent')}</label>
              <Select
                value={taskForm.agentId}
                onValueChange={val => setTaskForm({ ...taskForm, agentId: val })}
              >
                <SelectTrigger className="bg-background border-border text-foreground h-9 text-xs">
                  <SelectValue placeholder="Select executing agent" />
                </SelectTrigger>
                <SelectContent className="bg-muted border-border text-foreground font-sans">
                  {agents.map(a => (
                    <SelectItem key={a.id} value={a.id}>{a.name} ({a.role})</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="border border-border rounded-md p-4 bg-muted/40">
              <h4 className="font-semibold text-foreground mb-2">{t('mcpTools')}</h4>
              <div className="space-y-2 max-h-40 overflow-y-auto scrollbar-thin">
                {(() => {
                  const allAvailableTools = [
                    ...tools.map(tl => ({ id: tl.name, name: tl.name, category: 'Built-in' })),
                    ...mcps.flatMap(m => m.tools.map((tl: any) => ({ id: tl.name, name: tl.name, category: m.name })))
                  ]
                  return allAvailableTools.map(tl => {
                    const isChecked = taskForm.tools?.includes(tl.id)
                    return (
                      <div key={tl.id} className="flex items-center gap-2 p-2 bg-background border border-border rounded-md">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setTaskForm(prev => ({ ...prev, tools: [...(prev.tools || []), tl.id] }))
                            } else {
                              setTaskForm(prev => ({ ...prev, tools: (prev.tools || []).filter(x => x !== tl.id) }))
                            }
                          }}
                          className="rounded text-primary focus:ring-primary bg-muted border-border"
                        />
                        <div className="flex flex-col text-[11px]">
                          <span className="font-mono text-foreground font-bold">{tl.name}</span>
                          <span className="text-[9px] text-muted-foreground">{tl.category}</span>
                        </div>
                      </div>
                    )
                  })
                })()}
              </div>
            </div>
          </div>
        </form>
      );
    }

    if (selectedTask) {
      const assignedAgent = agents.find(a => a.id === selectedTask.agentId);
      return (
        <div className="flex-1 flex flex-col overflow-hidden text-xs bg-background">
          <div className="px-6 py-4 border-b border-border flex items-center justify-between flex-shrink-0 bg-card/40">
            <div className="flex items-center gap-2">
              <CheckSquare className="w-5 h-5 text-primary" />
              <span className="font-bold text-foreground text-sm">Task Details</span>
              <Badge className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 ml-2">{selectedTask.status}</Badge>
            </div>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="ghost" onClick={() => handleOpenTaskDrawer(selectedTask)} className="text-xs text-primary hover:text-primary/90 hover:bg-muted gap-1 h-8">
                <Edit3 className="w-3.5 h-3.5" /> {t('edit')}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => handleDeleteItem('task', selectedTask.id, selectedTask.description)} className="text-xs text-rose-400 hover:text-rose-300 hover:bg-muted gap-1 h-8">
                <Trash2 className="w-3.5 h-3.5" /> {t('delete')}
              </Button>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-6 space-y-4 max-w-xl">
            <div className="space-y-2 border border-border rounded-lg p-4 bg-muted/10">
              <span className="text-muted-foreground block mb-0.5 text-[10px] uppercase font-bold">{t('taskDescription')}</span>
              <span className="font-semibold text-foreground text-sm leading-relaxed">{selectedTask.description}</span>
            </div>

            <div className="space-y-2 border border-border rounded-lg p-4 bg-muted/10">
              <span className="text-muted-foreground block mb-0.5 text-[10px] uppercase font-bold">{t('taskExpectedOutput')}</span>
              <p className="text-foreground leading-relaxed font-sans">{selectedTask.expectedOutput}</p>
            </div>

            <div className="grid grid-cols-2 gap-4 border border-border rounded-lg p-4 bg-muted/30">
              <div>
                <span className="text-muted-foreground block mb-0.5 text-[10px] uppercase font-bold">{t('assignAgent')}</span>
                <span className="font-semibold text-foreground">{assignedAgent?.name || 'Unassigned'}</span>
              </div>
              <div>
                <span className="text-muted-foreground block mb-0.5 text-[10px] uppercase font-bold">Execution Mode</span>
                <span className="font-semibold text-foreground">{selectedTask.asyncExecution ? 'Asynchronous' : 'Synchronous'}</span>
              </div>
            </div>

            {selectedTask.tools && selectedTask.tools.length > 0 && (
              <div className="space-y-2 border border-border rounded-lg p-4 bg-muted/10">
                <span className="text-muted-foreground font-semibold block text-[10px] uppercase font-bold">🛠️ Associated Tools / MCPs</span>
                <div className="flex flex-wrap gap-1.5 mt-1.5">
                  {selectedTask.tools.map((tl: string) => (
                    <Badge key={tl} className="bg-muted border border-border text-foreground font-mono text-[9px]">{tl}</Badge>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      );
    }

    return renderWorkspacePlaceholder('tasks', t('tasksTab'), t('taskDrawerDesc'), () => handleOpenTaskDrawer());
  };

  const renderSkillWorkspace = () => {
    if (isSkillEditorOpen) {
      return (
        <div className="flex-1 flex flex-col overflow-hidden text-xs bg-card border border-border rounded-lg m-4 h-[calc(100%-2rem)]">
          {/* Header */}
          <div className="px-6 py-4 border-b border-border flex items-center justify-between flex-shrink-0 bg-muted/60">
            <div className="flex items-center gap-2">
              <FileCode className="w-5 h-5 text-primary" />
              <span className="font-bold text-foreground text-sm">
                Skill Workspace: <span className="font-mono text-primary font-bold text-xs">{skillForm.name || 'new-skill'}</span> / {activeSkillFile}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => setIsSkillEditorOpen(false)} className="text-xs h-8 text-muted-foreground hover:text-foreground">
                {tCommon('cancel') || '取消'}
              </Button>
              <Button type="button" onClick={handleSaveSkill} size="sm" className="bg-primary hover:bg-primary/90 text-xs text-white h-8 gap-1">
                <Check className="w-3.5 h-3.5" /> 保存并关闭 (Save)
              </Button>
            </div>
          </div>

          <div className="flex-1 flex overflow-hidden">
            {/* 1. File Explorer sub-pane (20% width) */}
            <div className="w-[22%] border-r border-border bg-muted/40 flex flex-col overflow-hidden">
              <div className="p-3 text-[10px] uppercase font-bold text-muted-foreground border-b border-border flex items-center justify-between">
                <span>Workspace Explorer</span>
                <button
                  type="button"
                  onClick={() => setIsCreatingFile(true)}
                  className="text-primary hover:bg-primary/20 p-0.5 bg-muted rounded"
                  title="New File"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="p-3 flex-1 overflow-y-auto space-y-3">
                {/* Folder Header */}
                <div className="font-bold text-foreground flex items-center gap-1.5">
                  <span className="text-primary font-bold">📁</span>
                  <span className="truncate max-w-[140px] font-mono text-[11px]">{skillForm.name || 'new-skill'}</span>
                </div>
                
                {/* Inline file creation form */}
                {isCreatingFile && (
                  <form onSubmit={handleCreateFile} className="pl-3 py-1 flex items-center gap-1">
                    <Input
                      autoFocus
                      value={newFileName}
                      onChange={e => setNewFileName(e.target.value)}
                      placeholder="filename.yaml"
                      className="bg-background border-border text-foreground h-6 px-1.5 py-0.5 text-[9px] font-mono w-[80%] focus:ring-1 focus:ring-primary"
                    />
                    <div className="flex flex-col gap-0.5">
                      <button type="submit" className="text-emerald-400 hover:text-emerald-300">✓</button>
                      <button type="button" onClick={() => { setIsCreatingFile(false); setNewFileName(''); }} className="text-rose-400 hover:text-rose-300">✕</button>
                    </div>
                  </form>
                )}

                {/* Files list */}
                <div className="pl-4 space-y-1">
                  {Object.keys(skillFiles).map(fileName => {
                    const isActive = activeSkillFile === fileName;
                    const isSystemFile = ['config.yaml', 'prompts.yaml', 'README.md'].includes(fileName);
                    return (
                      <div
                        key={fileName}
                        className={`group flex items-center justify-between py-1.5 px-2 rounded font-mono text-[10px] transition-colors ${
                          isActive
                            ? 'bg-primary/10 text-primary font-semibold'
                            : 'text-muted-foreground hover:bg-muted/30 hover:text-foreground'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setActiveSkillFile(fileName)}
                          className="flex-1 text-left flex items-center gap-1.5 truncate"
                        >
                          <span>{fileName.endsWith('.py') ? '🐍' : fileName.endsWith('.md') ? '📝' : '⚙️'}</span>
                          <span className="truncate">{fileName}</span>
                        </button>
                        
                        {!isSystemFile && (
                          <button
                            type="button"
                            onClick={() => handleDeleteFile(fileName)}
                            className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-rose-400 transition-opacity p-0.5"
                            title="Delete file"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* 2. Code Editor sub-pane (48% width) */}
            <div className="flex-1 bg-slate-50 dark:bg-zinc-950 flex flex-col overflow-hidden border-r border-border">
              <div className="px-4 py-2 border-b border-border bg-slate-100 dark:bg-zinc-900 flex items-center justify-between flex-shrink-0 text-[10px] text-slate-600 dark:text-slate-400 font-mono">
                <div className="flex items-center gap-2">
                  <span>{skillForm.name || 'new-skill'} / {activeSkillFile}</span>
                  <span className="text-primary font-bold capitalize">
                    ({activeSkillFile.endsWith('.py') ? 'python' : activeSkillFile.endsWith('.yaml') ? 'yaml' : 'markdown'})
                  </span>
                </div>
                
                {/* Editor Mode Selector (only for markdown/text files) */}
                {!activeSkillFile.endsWith('.yaml') && !activeSkillFile.endsWith('.py') && (
                  <div className="flex border border-border/80 rounded overflow-hidden bg-white dark:bg-slate-800">
                    <button
                      type="button"
                      onClick={() => setEditorMode('code')}
                      className={`px-2 py-0.5 text-[9px] transition-colors ${
                        editorMode === 'code' ? 'bg-primary text-primary-foreground font-bold' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                      }`}
                    >
                      Code
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditorMode('visual')}
                      className={`px-2 py-0.5 text-[9px] transition-colors ${
                        editorMode === 'visual' ? 'bg-primary text-primary-foreground font-bold' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                      }`}
                    >
                      Visual (Tiptap)
                    </button>
                  </div>
                )}
              </div>

              {editorMode === 'code' ? (
                <textarea
                  value={skillFiles[activeSkillFile] || ''}
                  onChange={e => setSkillFiles(prev => ({ ...prev, [activeSkillFile]: e.target.value }))}
                  className="flex-1 w-full p-4 bg-transparent border-none font-mono text-xs text-slate-800 dark:text-emerald-400 focus:outline-none resize-none overflow-y-auto leading-relaxed scrollbar-thin focus:ring-0"
                  placeholder="# 在此编写文件内容..."
                />
              ) : (
                <div className="flex-1 flex flex-col overflow-hidden bg-background text-foreground">
                  {renderTiptapToolbar()}
                  <EditorContent 
                    editor={editor} 
                    className="flex-1 w-full p-6 focus:outline-none overflow-y-auto leading-relaxed prose prose-sm max-w-none dark:prose-invert focus:ring-0" 
                  />
                </div>
              )}
            </div>

            {/* 3. Properties settings Sidebar (30% width) */}
            <div className="w-[30%] border-l border-border bg-card overflow-y-auto p-4 space-y-4 flex-shrink-0">
              <div className="text-[10px] uppercase font-bold text-muted-foreground border-b border-border pb-2 mb-2">
                Properties Settings
              </div>
              
              <div className="space-y-1.5">
                <label className="text-foreground font-medium">{t('skillName') || '技能名称'}</label>
                <Input
                  value={skillForm.name}
                  onChange={e => setSkillForm({ ...skillForm, name: e.target.value })}
                  className="bg-background border-border text-foreground h-9 text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-foreground font-medium">版本 (Version)</label>
                <Input
                  value={skillForm.version}
                  onChange={e => setSkillForm({ ...skillForm, version: e.target.value })}
                  className="bg-background border-border text-foreground h-9 text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-foreground font-medium">{t('applicableAgent')}</label>
                <Input
                  value={skillForm.targetAgent}
                  onChange={e => setSkillForm({ ...skillForm, targetAgent: e.target.value })}
                  placeholder="Senior Business Analyst"
                  className="bg-background border-border text-foreground h-9 text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-foreground font-medium">描述 (Description)</label>
                <Textarea
                  value={skillForm.description}
                  onChange={e => setSkillForm({ ...skillForm, description: e.target.value })}
                  rows={4}
                  className="bg-background border-border text-foreground text-xs focus:ring-primary"
                />
              </div>
            </div>
          </div>
        </div>
      );
    }

    if (selectedSkill) {
      return (
        <div className="flex-1 flex flex-col overflow-hidden text-xs bg-background h-full">
          {/* Header */}
          <div className="px-6 py-4 border-b border-border flex items-center justify-between flex-shrink-0 bg-card/40">
            <div className="flex items-center gap-2">
              <FileCode className="w-5 h-5 text-primary" />
              <span className="font-bold text-foreground text-sm">{selectedSkill.name}</span>
              <Badge className="bg-muted border border-border text-muted-foreground text-[10px] ml-2">v{selectedSkill.version}</Badge>
              <Badge className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] ml-1">{selectedSkill.status}</Badge>
            </div>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="ghost" onClick={() => handleOpenSkillEditor(selectedSkill)} className="text-xs text-primary hover:text-primary/90 hover:bg-muted gap-1 h-8">
                <Edit3 className="w-3.5 h-3.5" /> 编写 / 编辑 (Edit)
              </Button>
              <Button size="sm" variant="ghost" onClick={() => handleDeleteItem('skill', selectedSkill.id, selectedSkill.name)} className="text-xs text-rose-400 hover:text-rose-300 hover:bg-muted gap-1 h-8">
                <Trash2 className="w-3.5 h-3.5" /> {t('delete')}
              </Button>
            </div>
          </div>
          
          <div className="flex-1 flex overflow-hidden">
            {/* Read-only File list (20% width) */}
            <div className="w-[22%] border-r border-border bg-muted/10 flex flex-col overflow-y-auto">
              <div className="p-3 text-[10px] uppercase font-bold text-muted-foreground border-b border-border">
                Folder Explorer
              </div>
              <div className="p-3 space-y-3">
                <div className="font-bold text-foreground flex items-center gap-1.5">
                  <span className="text-primary font-bold">📁</span>
                  <span className="truncate max-w-[140px] font-mono text-[11px]">{selectedSkill.name}</span>
                </div>
                <div className="pl-4 space-y-1">
                  {(() => {
                    const currentSkillFiles = selectedSkill.files || {
                      'config.yaml': `# Skill configuration\nname: ${selectedSkill.name}\ntype: boundary-check\ntarget_agent: ${selectedSkill.targetAgent || 'All'}\nversion: ${selectedSkill.version || '1.0.0'}\n`,
                      'prompts.yaml': selectedSkill.content || `# Prompts definitions\nsystem:\n  You are an expert design assistant.\n`,
                      'README.md': `# ${selectedSkill.name}\n\nSkill description: ${selectedSkill.description || ''}\n`
                    };
                    return Object.keys(currentSkillFiles).map(fileName => {
                      const isActive = activeSkillFile === fileName;
                      return (
                        <button
                          key={fileName}
                          type="button"
                          onClick={() => {
                            if (currentSkillFiles[fileName] !== undefined) {
                              setActiveSkillFile(fileName);
                            }
                          }}
                          className={`w-full text-left py-1.5 px-2 rounded font-mono text-[10px] flex items-center gap-1.5 transition-colors ${
                            isActive
                              ? 'bg-primary/10 text-primary font-semibold'
                              : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                          }`}
                        >
                          <span>{fileName.endsWith('.py') ? '🐍' : fileName.endsWith('.md') ? '📝' : '⚙️'}</span>
                          <span className="truncate">{fileName}</span>
                        </button>
                      );
                    });
                  })()}
                </div>
              </div>
            </div>

            {/* Read-only Editor viewport (78% width) */}
            <div className="flex-1 flex flex-col overflow-hidden bg-slate-50 dark:bg-zinc-950">
              <div className="px-4 py-2 border-b border-border bg-slate-100 dark:bg-zinc-900 text-[10px] text-slate-600 dark:text-slate-400 font-mono">
                {selectedSkill.name} / {activeSkillFile}
              </div>
              <pre className="flex-1 p-4 overflow-y-auto font-mono text-xs text-slate-800 dark:text-emerald-400/90 whitespace-pre-wrap leading-relaxed bg-slate-50 dark:bg-zinc-950 scrollbar-thin">
                {(() => {
                  const currentSkillFiles = selectedSkill.files || {
                    'config.yaml': `# Skill configuration\nname: ${selectedSkill.name}\ntype: boundary-check\ntarget_agent: ${selectedSkill.targetAgent || 'All'}\nversion: ${selectedSkill.version || '1.0.0'}\n`,
                    'prompts.yaml': selectedSkill.content || `# Prompts definitions\nsystem:\n  You are an expert design assistant.\n`,
                    'README.md': `# ${selectedSkill.name}\n\nSkill description: ${selectedSkill.description || ''}\n`
                  };
                  return currentSkillFiles[activeSkillFile] || currentSkillFiles['prompts.yaml'] || '# File empty';
                })()}
              </pre>
            </div>
          </div>
        </div>
      );
    }

    return renderWorkspacePlaceholder('skills', t('skillsTab'), 'Select or create a Skill folder workspace', () => handleOpenSkillEditor());
  };

  const renderToolWorkspace = () => {
    const selectedTool = tools.find(tl => tl.id === selectedToolId) || tools[0];
    if (!selectedTool) return null;

    return (
      <div className="flex-1 flex flex-col overflow-hidden text-xs bg-background">
        <div className="px-6 py-4 border-b border-border flex items-center justify-between flex-shrink-0 bg-card/40">
          <div className="flex items-center gap-2">
            <Cpu className="w-5 h-5 text-primary" />
            <span className="font-bold text-foreground text-sm">{selectedTool.name}</span>
            <Badge className="bg-primary/10 text-primary border border-primary/20 ml-2">{selectedTool.type}</Badge>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-6 space-y-4 max-w-xl">
          <div className="p-4 border border-border rounded-lg bg-muted/30">
            <span className="text-muted-foreground block mb-1.5 text-[10px] uppercase font-bold">Tool Description</span>
            <p className="text-foreground leading-relaxed text-sm font-sans">{selectedTool.description}</p>
          </div>
          
          <div className="border border-border rounded-lg p-4 bg-muted/10 space-y-3">
            <span className="text-foreground font-bold block">💡 System Playground & Usage</span>
            <p className="text-muted-foreground leading-relaxed">
              This is a platform built-in tool that runs directly on the local executor sandbox. High performance, zero delay, safe read-only operations.
            </p>
            <div className="space-y-1.5 font-mono text-[10px]">
              <div className="text-muted-foreground">Injected signature:</div>
              <pre className="bg-slate-50 dark:bg-zinc-950 p-3 rounded text-slate-800 dark:text-emerald-400 leading-4 overflow-x-auto border border-border font-mono text-[11px]">
                {selectedTool.id === 't1' ? 'def file_reader(filepath: str) -> str' : 
                 selectedTool.id === 't2' ? 'def http_request(method: str, url: str, headers: dict = None, body: str = None) -> dict' :
                 'def assertion_evaluator(response: dict, rules: list) -> bool'}
              </pre>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderMcpWorkspace = () => {
    const selectedMcp = mcps.find(m => m.id === selectedMcpId) || mcps[0];
    if (!selectedMcp) return null;

    return (
      <div className="flex-1 flex flex-col overflow-hidden text-xs bg-background">
        <div className="px-6 py-4 border-b border-border flex items-center justify-between flex-shrink-0 bg-card/40">
          <div className="flex items-center gap-2">
            <Compass className="w-5 h-5 text-primary" />
            <span className="font-bold text-foreground text-sm">{selectedMcp.name}</span>
            <Badge className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 ml-2">{selectedMcp.status}</Badge>
          </div>
          <span className="text-muted-foreground font-mono text-[11px]">Host: <span className="text-primary font-bold">{selectedMcp.host}</span></span>
        </div>
        
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          <div className="space-y-2">
            <span className="text-xs font-semibold text-foreground">{t('exposedTools')}</span>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-1.5">
              {selectedMcp.tools.map((tool: any) => (
                <div key={tool.name} className="p-3.5 bg-card border border-border rounded-lg text-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-primary font-bold text-[11px]">{tool.name}</span>
                    <Badge className={`text-[9px] px-1.5 ${
                      tool.risk === 'Safe' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                      tool.risk === 'Writable' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                      'bg-rose-500/10 text-rose-455 border border-rose-500/20'
                    }`}>{tool.risk}</Badge>
                  </div>
                  <p className="text-muted-foreground text-[11px] leading-relaxed">{tool.description}</p>
                  <div className="flex items-center justify-between pt-2 border-t border-border text-[10px]">
                    <span className="text-muted-foreground font-medium">需要手动确认授权</span>
                    <Switch
                      checked={!!tool.requireConfirmation}
                      onCheckedChange={() => toggleMcpToolConfirmation(selectedMcp.id, tool.name)}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderDocWorkspace = () => {
    const documents = [
      { id: 'doc1', name: 'Checkout API Swagger.json', size: '324 KB', date: '2026-05-26', type: 'JSON' },
      { id: 'doc2', name: t('knowledgePdf') || 'SparkleTest 使用规程.pdf', size: '1.2 MB', date: '2026-05-26', type: 'PDF' }
    ];
    const selectedDoc = documents.find(d => d.id === selectedDocId) || documents[0];

    const handleMockSearch = () => {
      if (!mcpSearchQuery.trim()) {
        setMcpSearchResult([]);
        return;
      }
      setMcpSearchResult([
        `🔍 相似度分值向量第 #12 分块 (匹配度: 0.94): "... 结算支付相关的所有 endpoints 接口在发起前，均要求 Authorization 头部附带加密 JWT 令牌..."`,
        `🔍 相似度分值向量第 #45 分块 (匹配度: 0.81): "... 订单校验场景断言规范: 请求成功状态码返回 200 OK 且响应体 cartId 与输入匹配..."`
      ]);
    };

    return (
      <div className="flex-1 flex flex-col overflow-hidden text-xs bg-background">
        <div className="px-6 py-4 border-b border-border flex items-center justify-between flex-shrink-0 bg-card/40">
          <div className="flex items-center gap-2">
            <Database className="w-5 h-5 text-primary" />
            <span className="font-bold text-foreground text-sm">{selectedDoc.name}</span>
            <Badge className="bg-primary/10 text-primary border border-primary/20 ml-2">{selectedDoc.type} Spec</Badge>
          </div>
          <span className="text-muted-foreground text-[10px] font-mono">{selectedDoc.size} • {selectedDoc.date}</span>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6 max-w-xl">
          <div className="p-4 border border-border rounded-lg bg-muted/30 text-muted-foreground leading-relaxed font-sans">
            {t('knowledgeDesc')}
            <div className="mt-3 text-[10px] text-foreground font-mono space-y-1">
              <div>• 语义分析状态: <span className="text-emerald-400 font-bold">已向量化 (Vectorized)</span></div>
              <div>• 物理分块: 142 个文本向量段</div>
            </div>
          </div>

          <div className="border border-border rounded-lg p-4 bg-muted/10 space-y-3">
            <span className="text-foreground font-bold block">本地 RAG 知识检索模拟器 (Playground)</span>
            <div className="flex gap-2">
              <Input
                value={mcpSearchQuery}
                onChange={e => setMcpSearchQuery(e.target.value)}
                placeholder="请输入查询（例如：支付令牌校验、CartId 断言）..."
                className="bg-background border-border h-8 text-xs flex-1"
              />
              <Button size="sm" onClick={handleMockSearch} className="h-8 bg-primary hover:bg-primary/90 text-xs text-white">
                检索
              </Button>
            </div>
            {mcpSearchResult.length > 0 && (
              <div className="space-y-2 mt-2 bg-slate-50 dark:bg-zinc-950 p-3 rounded font-mono text-[9px] text-slate-700 dark:text-emerald-400 max-h-36 overflow-y-auto border border-border leading-4">
                {mcpSearchResult.map((res, idx) => (
                  <div key={idx} className="text-slate-700 dark:text-emerald-400">{res}</div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderPermissionsWorkspace = () => {
    const selectedUser = userPermissions.find(u => u.id === selectedRoleId) || userPermissions[0];
    if (!selectedUser) return null;

    return (
      <div className="flex-1 flex flex-col overflow-hidden text-xs bg-background">
        <div className="px-6 py-4 border-b border-border flex items-center justify-between flex-shrink-0 bg-card/40">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-primary" />
            <span className="font-bold text-foreground text-sm">权限授权控制: {selectedUser.name}</span>
            <Badge className="bg-primary/10 text-primary border border-primary/20 ml-2">{selectedUser.role}</Badge>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4 max-w-lg">
          <div className="p-4 border border-border rounded-lg bg-muted/30 text-muted-foreground leading-relaxed font-sans">
            针对此组织角色/特定用户的细粒度 AI 控制台编辑与生成能力的准入权限变更策略。
          </div>

          <div className="border border-border rounded-lg p-4 bg-muted/10 divide-y divide-slate-800/60 space-y-3">
            <div className="flex items-center justify-between pt-1">
              <div>
                <span className="font-semibold text-foreground block text-xs">AI 用例自动生成</span>
                <span className="text-[10px] text-muted-foreground mt-0.5">允许通过 LLM 运行 AI Workflows 生成集成测试提案</span>
              </div>
              <Switch
                checked={selectedUser.gen}
                onCheckedChange={() => toggleUserPermission(selectedUser.id, 'gen')}
              />
            </div>

            <div className="flex items-center justify-between pt-3">
              <div>
                <span className="font-semibold text-foreground block text-xs">Agent 配置管理</span>
                <span className="text-[10px] text-muted-foreground mt-0.5">修改智能体的 Goal 目标、Backstory 系统提示词</span>
              </div>
              <Switch
                checked={selectedUser.agent}
                onCheckedChange={() => toggleUserPermission(selectedUser.id, 'agent')}
              />
            </div>

            <div className="flex items-center justify-between pt-3">
              <div>
                <span className="font-semibold text-foreground block text-xs">技能编写</span>
                <span className="text-[10px] text-muted-foreground mt-0.5">允许创建、修改或编辑多文件 Skill 文件夹及核心指令文件</span>
              </div>
              <Switch
                checked={selectedUser.skill}
                onCheckedChange={() => toggleUserPermission(selectedUser.id, 'skill')}
              />
            </div>

            <div className="flex items-center justify-between pt-3">
              <div>
                <span className="font-semibold text-foreground block text-xs">MCP 服务器连接</span>
                <span className="text-[10px] text-muted-foreground mt-0.5">添加、重设外部 MCP Servers 服务和设定确认提示机制</span>
              </div>
              <Switch
                checked={selectedUser.mcp}
                onCheckedChange={() => toggleUserPermission(selectedUser.id, 'mcp')}
              />
            </div>

            <div className="flex items-center justify-between pt-3">
              <div>
                <span className="font-semibold text-foreground block text-xs">监控费用分析</span>
                <span className="text-[10px] text-muted-foreground mt-0.5">查看并导出 AI 用例和任务运行的 token 与财务成本报表</span>
              </div>
              <Switch
                checked={selectedUser.cost}
                onCheckedChange={() => toggleUserPermission(selectedUser.id, 'cost')}
              />
            </div>

            <div className="flex items-center justify-between pt-3">
              <div>
                <span className="font-semibold text-foreground block text-xs">模型管理</span>
                <span className="text-[10px] text-muted-foreground mt-0.5">新建或编辑 LLM provider 模型密钥、温度参数预设</span>
              </div>
              <Switch
                checked={selectedUser.model}
                onCheckedChange={() => toggleUserPermission(selectedUser.id, 'model')}
              />
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderTrialConsole = () => {
    if (!trialTarget) return null;
    return (
      <div className="bg-slate-100 dark:bg-[#07090F] text-slate-800 dark:text-emerald-400 font-mono text-[10px] overflow-hidden flex flex-col h-[260px] w-full">
        {/* Terminal Header */}
        <div className="px-4 py-2 border-b border-border bg-slate-200/80 dark:bg-black/40 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-2">
            <span className="animate-ping w-1.5 h-1.5 rounded-full bg-emerald-600 dark:bg-emerald-500" />
            <span className="font-bold text-foreground text-[10px] uppercase">
              Sandbox execution console: {trialTarget.name} ({trialTarget.type})
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setIsTrialConsoleOpen(false);
              setTrialRunning(false);
            }}
            className="text-muted-foreground hover:text-foreground text-xs"
          >
            ✕
          </button>
        </div>

        {/* Console split view */}
        <div className="flex-1 flex overflow-hidden">
          {/* Left console input panel */}
          <div className="w-[30%] p-3 border-r border-border flex flex-col space-y-2">
            <span className="text-muted-foreground text-[9px] uppercase font-bold">Input parameters (JSON)</span>
            <textarea
              value={trialInput}
              onChange={e => setTrialInput(e.target.value)}
              disabled={trialRunning}
              className="flex-1 p-2 bg-white dark:bg-black/40 border border-border rounded font-mono text-[9px] text-slate-800 dark:text-foreground focus:outline-none resize-none focus:ring-1 focus:ring-primary"
            />
            <Button
              size="sm"
              onClick={() => handleStartTrialRun(trialTarget.type, trialTarget.id, trialTarget.name)}
              disabled={trialRunning}
              className="bg-emerald-600 hover:bg-emerald-500 text-[10px] h-7 text-white font-sans gap-1 flex-shrink-0"
            >
              <Play className="w-3 h-3" /> {trialRunning ? 'Running...' : 'Run sandbox trial'}
            </Button>
          </div>

          {/* Right logs panel */}
          <div className="flex-1 p-3 flex flex-col overflow-hidden bg-slate-50 dark:bg-black/20">
            <div className="flex-1 overflow-y-auto space-y-0.5 scrollbar-thin max-h-36 pr-1 leading-relaxed">
              {trialLogs.map((log, index) => (
                <div key={index} className="text-slate-700 dark:text-emerald-400/90">{log}</div>
              ))}
              {trialRunning && (
                <div className="flex items-center gap-2 text-muted-foreground animate-pulse mt-1">
                  <span>● Sandbox execution in progress...</span>
                </div>
              )}
            </div>

            {/* Metrics */}
            {trialMetrics && (
              <div className="mt-2 pt-2 border-t border-border grid grid-cols-2 gap-2 text-[9px] text-muted-foreground font-mono">
                <div>
                  <div>Duration: <span className="text-foreground font-bold">{trialMetrics.duration}</span></div>
                  <div>Tokens: <span className="text-primary font-bold">{trialMetrics.tokens}</span></div>
                </div>
                <div>
                  <div>Est. Cost: <span className="text-amber-500 font-bold">{trialMetrics.cost}</span></div>
                  <div className="flex gap-2 mt-1.5">
                    <Button
                      size="sm"
                      onClick={() => toast({ title: '快照已保存', description: '执行快照数据成功录入审计归档库。' })}
                      className="bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-[8px] h-5 px-1.5 text-slate-700 dark:text-foreground font-sans border border-border"
                    >
                      Save Snapshot
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => toast({ title: 'Trace 重定向', description: '即将跳转到自托管 Langfuse 链路。' })}
                      className="bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-[8px] h-5 px-1.5 text-primary gap-0.5 font-sans border border-border"
                    >
                      Trace <ExternalLink className="w-2 h-2" />
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="h-full flex flex-col bg-background text-foreground overflow-hidden font-sans">
      {/* 1. Header Banner */}
      <div className="px-6 py-4.5 border-b border-border bg-card/80 backdrop-blur-md sticky top-0 z-10 flex items-center justify-between flex-shrink-0">
        <div>
          <h1 className="text-lg font-bold flex items-center gap-2 text-primary">
            <Brain className="w-5.5 h-5.5" /> {t('title') || '智能体能力中心'}
            <span className="text-xs font-mono font-normal text-muted-foreground">({t('titleEn') || 'AI Capabilities'})</span>
          </h1>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            {t('subtitle')}
          </p>
        </div>
      </div>

      {/* 2. Tabs Horizontal Navigation */}
      <div className="border-b border-border bg-muted/30 backdrop-blur-sm sticky top-[69px] z-10 px-4 flex-shrink-0">
        <div className="flex items-center gap-1 overflow-x-auto py-2 scrollbar-none">
          {(['models', 'agents', 'tasks', 'crews', 'skills', 'tools', 'mcp', 'knowledge', 'permissions'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all whitespace-nowrap flex items-center gap-1.5 border ${
                activeTab === tab
                  ? 'bg-primary/10 text-primary border-primary/20'
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted/40 border-transparent'
              }`}
            >
              {tab === 'models' && <Sliders className="w-3.5 h-3.5" />}
              {tab === 'agents' && <Brain className="w-3.5 h-3.5" />}
              {tab === 'tasks' && <CheckSquare className="w-3.5 h-3.5" />}
              {tab === 'crews' && <Users className="w-3.5 h-3.5" />}
              {tab === 'skills' && <FileCode className="w-3.5 h-3.5" />}
              {tab === 'tools' && <Cpu className="w-3.5 h-3.5" />}
              {tab === 'mcp' && <Compass className="w-3.5 h-3.5" />}
              {tab === 'knowledge' && <Layers className="w-3.5 h-3.5" />}
              {tab === 'permissions' && <Shield className="w-3.5 h-3.5" />}
              {t(`${tab}Tab`) || tab.toUpperCase()}
              {tab === 'knowledge' && <span className="text-[8px] bg-primary/20 text-primary px-1 rounded-sm">P1</span>}
            </button>
          ))}
        </div>
      </div>

      {/* 3. Main Workspace Area (35% Left Sidebar / 65% Right Workspace) */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* Left List Pane (35% width) */}
        <div className="w-[35%] border-r border-border bg-muted/10 flex flex-col overflow-hidden flex-shrink-0">
          
          {/* List Search & Actions Header */}
          <div className="p-3 border-b border-border flex items-center justify-between gap-2 bg-muted/10 flex-shrink-0">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                type="search"
                placeholder="搜索名称或关联描述..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="pl-8.5 bg-background border-border h-8 text-[11px] focus:ring-primary"
              />
            </div>
            
            {/* Create Button (only visible for editable tabs) */}
            {activeTab === 'models' && (
              <Button onClick={() => handleOpenModelDrawer()} size="sm" className="bg-primary hover:bg-primary/90 text-white h-8 w-8 p-0 flex-shrink-0" title={t('newModel')}>
                <Plus className="w-4 h-4" />
              </Button>
            )}
            {activeTab === 'agents' && (
              <Button onClick={() => handleOpenAgentDrawer()} size="sm" className="bg-primary hover:bg-primary/90 text-white h-8 w-8 p-0 flex-shrink-0" title={t('newAgent')}>
                <Plus className="w-4 h-4" />
              </Button>
            )}
            {activeTab === 'tasks' && (
              <Button onClick={() => handleOpenTaskDrawer()} size="sm" className="bg-primary hover:bg-primary/90 text-white h-8 w-8 p-0 flex-shrink-0" title={t('newTask')}>
                <Plus className="w-4 h-4" />
              </Button>
            )}
            {activeTab === 'crews' && (
              <Button onClick={() => handleOpenCrewDrawer()} size="sm" className="bg-primary hover:bg-primary/90 text-white h-8 w-8 p-0 flex-shrink-0" title={t('newCrew')}>
                <Plus className="w-4 h-4" />
              </Button>
            )}
            {activeTab === 'skills' && (
              <Button onClick={() => handleOpenSkillEditor()} size="sm" className="bg-primary hover:bg-primary/90 text-white h-8 w-8 p-0 flex-shrink-0" title={t('newSkill')}>
                <Plus className="w-4 h-4" />
              </Button>
            )}
          </div>

          {/* List Content - Scrollable */}
          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            
            {activeTab === 'models' && models.filter(m => m.name.toLowerCase().includes(searchQuery.toLowerCase())).map(model => (
              <div
                key={model.id}
                onClick={() => {
                  setSelectedModel(model)
                  setIsModelDrawerOpen(false)
                }}
                className={`p-3 rounded-lg border cursor-pointer transition-all ${
                  selectedModel?.id === model.id && !isModelDrawerOpen
                    ? 'border-primary bg-primary/5 text-primary'
                    : 'border-border hover:border-muted-foreground/30 bg-muted/10'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <Badge className="bg-muted text-muted-foreground border border-border text-[9px] capitalize px-1">{model.provider}</Badge>
                  <Badge className="bg-emerald-500/10 text-emerald-450 border border-emerald-500/20 text-[9px] px-1">{model.status}</Badge>
                </div>
                <div className="font-bold text-foreground text-xs truncate">{model.name}</div>
                <div className="text-muted-foreground font-mono text-[9px] mt-0.5 truncate">{model.modelName}</div>
              </div>
            ))}

            {activeTab === 'agents' && agents.filter(a => a.name.toLowerCase().includes(searchQuery.toLowerCase()) || a.role.toLowerCase().includes(searchQuery.toLowerCase())).map(agent => (
              <div
                key={agent.id}
                onClick={() => {
                  setSelectedAgent(agent)
                  setIsAgentDrawerOpen(false)
                }}
                className={`p-3 rounded-lg border cursor-pointer transition-all ${
                  selectedAgent?.id === agent.id && !isAgentDrawerOpen
                    ? 'border-primary bg-primary/5 text-primary'
                    : 'border-border hover:border-muted-foreground/30 bg-muted/10'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-semibold text-[10px] text-primary font-mono truncate max-w-[140px]">{agent.role}</span>
                  <Badge className={`border text-[9px] px-1 ${
                    agent.status === 'Active' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-muted text-muted-foreground border-border'
                  }`}>{agent.status}</Badge>
                </div>
                <div className="font-bold text-foreground text-xs truncate">{agent.name}</div>
                <div className="text-muted-foreground text-[10px] mt-1.5 line-clamp-2 leading-relaxed">{agent.goal}</div>
              </div>
            ))}

            {activeTab === 'tasks' && tasks.filter(tItem => tItem.description.toLowerCase().includes(searchQuery.toLowerCase())).map(task => {
              const agentObj = agents.find(a => a.id === task.agentId)
              return (
                <div
                  key={task.id}
                  onClick={() => {
                    setSelectedTask(task)
                    setIsTaskDrawerOpen(false)
                  }}
                  className={`p-3 rounded-lg border cursor-pointer transition-all ${
                    selectedTask?.id === task.id && !isTaskDrawerOpen
                      ? 'border-primary bg-primary/5 text-primary'
                      : 'border-border hover:border-muted-foreground/30 bg-muted/10'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-muted-foreground text-[9px] font-mono">{task.id}</span>
                    <Badge className="bg-emerald-500/10 text-emerald-450 border border-emerald-500/20 text-[9px] px-1">{task.status || 'Active'}</Badge>
                  </div>
                  <div className="font-bold text-foreground text-xs line-clamp-2 leading-relaxed mb-1.5">{task.description}</div>
                  {agentObj && (
                    <Badge className="bg-primary/10 text-primary border border-primary/20 text-[9px] font-mono px-1 gap-1">
                      👤 {agentObj.name}
                    </Badge>
                  )}
                </div>
              );
            })}

            {activeTab === 'crews' && crews.filter(c => c.name.toLowerCase().includes(searchQuery.toLowerCase())).map(crew => (
              <div
                key={crew.id}
                onClick={() => {
                  setSelectedCrew(crew)
                  setIsCrewDrawerOpen(false)
                }}
                className={`p-3 rounded-lg border cursor-pointer transition-all ${
                  selectedCrew?.id === crew.id && !isCrewDrawerOpen
                    ? 'border-primary bg-primary/5 text-primary'
                    : 'border-border hover:border-muted-foreground/30 bg-muted/10'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-mono text-primary text-[9px] capitalize">{crew.processType}</span>
                  <Badge className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[9px] px-1">{crew.status}</Badge>
                </div>
                <div className="font-bold text-foreground text-xs truncate">{crew.name}</div>
                <div className="text-[10px] text-muted-foreground mt-1 font-mono">
                  {crew.agents?.length || 0} agents • {crew.tasks?.length || 0} tasks
                </div>
              </div>
            ))}

            {activeTab === 'skills' && skills.filter(s => s.name.toLowerCase().includes(searchQuery.toLowerCase())).map(skill => (
              <div
                key={skill.id}
                onClick={() => {
                  handleSelectSkill(skill)
                  setIsSkillEditorOpen(false)
                }}
                className={`p-3 rounded-lg border cursor-pointer transition-all ${
                  selectedSkill?.id === skill.id && !isSkillEditorOpen
                    ? 'border-primary bg-primary/5 text-primary'
                    : 'border-border hover:border-muted-foreground/30 bg-muted/10'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-mono text-primary text-[10px] font-bold truncate max-w-[140px]">{skill.name}</span>
                  <Badge className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[9px] px-1">{skill.status}</Badge>
                </div>
                <div className="text-muted-foreground text-[10px] line-clamp-2 leading-relaxed">{skill.description}</div>
              </div>
            ))}

            {activeTab === 'tools' && tools.filter(tItem => tItem.name.toLowerCase().includes(searchQuery.toLowerCase())).map(tool => (
              <div
                key={tool.id}
                onClick={() => setSelectedToolId(tool.id)}
                className={`p-3 rounded-lg border cursor-pointer transition-all ${
                  selectedToolId === tool.id
                    ? 'border-primary bg-primary/5 text-primary'
                    : 'border-border hover:border-muted-foreground/30 bg-muted/10'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-bold text-foreground text-xs">{tool.name}</span>
                  <Badge className="bg-primary/10 text-primary border border-primary/20 text-[9px] px-1">{tool.type}</Badge>
                </div>
                <div className="text-muted-foreground text-[10px] line-clamp-2">{tool.description}</div>
              </div>
            ))}

            {activeTab === 'mcp' && mcps.filter(m => m.name.toLowerCase().includes(searchQuery.toLowerCase())).map(mcp => (
              <div
                key={mcp.id}
                onClick={() => setSelectedMcpId(mcp.id)}
                className={`p-3 rounded-lg border cursor-pointer transition-all ${
                  selectedMcpId === mcp.id
                    ? 'border-primary bg-primary/5 text-primary'
                    : 'border-border hover:border-muted-foreground/30 bg-muted/10'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-bold text-foreground text-xs truncate max-w-[140px]">{mcp.name}</span>
                  <Badge className="bg-emerald-500/10 text-emerald-450 border border-emerald-500/20 text-[9px] px-1">{mcp.status}</Badge>
                </div>
                <div className="text-muted-foreground font-mono text-[9px] truncate">{mcp.host}</div>
              </div>
            ))}

            {activeTab === 'knowledge' && [
              { id: 'doc1', name: 'Checkout API Swagger.json', size: '324 KB', date: '2026-05-26', type: 'JSON' },
              { id: 'doc2', name: t('knowledgePdf') || 'SparkleTest 使用规程.pdf', size: '1.2 MB', date: '2026-05-26', type: 'PDF' }
            ].filter(d => d.name.toLowerCase().includes(searchQuery.toLowerCase())).map(doc => (
              <div
                key={doc.id}
                onClick={() => setSelectedDocId(doc.id)}
                className={`p-3 rounded-lg border cursor-pointer transition-all ${
                  selectedDocId === doc.id
                    ? 'border-primary bg-primary/5 text-primary'
                    : 'border-border hover:border-muted-foreground/30 bg-muted/10'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-bold text-foreground text-xs truncate max-w-[150px]">{doc.name}</span>
                  <Badge className="bg-primary/10 text-primary border border-primary/20 text-[9px] px-1">{doc.type}</Badge>
                </div>
                <div className="text-muted-foreground text-[10px]">{doc.size} • {doc.date}</div>
              </div>
            ))}

            {activeTab === 'permissions' && userPermissions.filter(u => u.name.toLowerCase().includes(searchQuery.toLowerCase())).map(user => (
              <div
                key={user.id}
                onClick={() => setSelectedRoleId(user.id)}
                className={`p-3 rounded-lg border cursor-pointer transition-all ${
                  selectedRoleId === user.id
                    ? 'border-primary bg-primary/5 text-primary'
                    : 'border-border hover:border-muted-foreground/30 bg-muted/10'
                }`}
              >
                <div className="font-bold text-foreground text-xs">{user.name}</div>
                <div className="text-muted-foreground text-[10px] mt-0.5">{user.role}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Workspace Pane (65% width) */}
        <div className="flex-1 flex flex-col overflow-hidden bg-background">
          <div className="flex-1 flex flex-col overflow-hidden">
            {activeTab === 'models' && renderModelWorkspace()}
            {activeTab === 'agents' && renderAgentWorkspace()}
            {activeTab === 'crews' && renderCrewWorkspace()}
            {activeTab === 'tasks' && renderTaskWorkspace()}
            {activeTab === 'skills' && renderSkillWorkspace()}
            {activeTab === 'tools' && renderToolWorkspace()}
            {activeTab === 'mcp' && renderMcpWorkspace()}
            {activeTab === 'knowledge' && renderDocWorkspace()}
            {activeTab === 'permissions' && renderPermissionsWorkspace()}
          </div>
          
          {/* Docked Trial Sandbox console */}
          {isTrialConsoleOpen && trialTarget && (
            <div className="border-t border-border flex-shrink-0 bg-slate-100 dark:bg-[#07090F] shadow-2xl">
              {renderTrialConsole()}
            </div>
          )}
        </div>

      </div>
    </div>
  )
}
