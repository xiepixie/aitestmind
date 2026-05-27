export type ConversationReferenceType =
  | 'agent'
  | 'crew'
  | 'skill'
  | 'mcp_server'
  | 'mcp_tool'
  | 'tool'
  | 'model_profile'
  | 'knowledge'
  | 'requirement_model'
  | 'test_point'
  | 'test_case'
  | 'test_flow'
  | 'test_suite'
  | 'api_contract'
  | 'test_run'
  | 'trial_execution_run'
  | 'failure_analysis'
  | 'evaluation_target'
  | 'scenario_set'
  | 'file_attachment';

export interface ConversationReference {
  id: string;
  type: ConversationReferenceType;

  // 展示
  label: string;
  description?: string;
  icon?: string;

  // 真实资源
  resourceId: string;
  versionId?: string;
  workspaceId?: string;
  projectId?: string;

  // 解析快照
  displayText?: string;
  resolvedAt?: string;
  resolverVersion?: string;

  // 风险与权限
  riskLevel?: 'read' | 'write' | 'high';
  permissionState?: 'allowed' | 'requires_confirmation' | 'denied';

  // 额外上下文
  metadata?: Record<string, unknown>;
}

export type ProposalItemAction = 'create' | 'update' | 'deprecate' | 'archive' | 'link' | 'unlink';
export type ProposalItemState = 'Proposed' | 'Accepted' | 'Rejected' | 'Applied';

export interface ProposalItem {
  id: string;
  action: ProposalItemAction;
  targetAssetType: 'TestCase' | 'RequirementModel' | 'TestPointSet' | 'TraceLink' | 'TestDataTemplate' | 'MockRule';
  state: ProposalItemState;
  title: string;
  confidenceScore: number; // e.g. 94
  schemaVersion: string; // e.g. "TestCase@v1"
  reasons?: string[]; // e.g. ["Targeting boundary cartId = -1"]
  validationErrors?: string[]; // e.g. ["Missing status assertion"]
  
  // Payload details
  payload: {
    name?: string;
    preconditions?: string[];
    steps?: { order: number; action: string; expected: string }[];
    assertionRules?: string[];
    source?: string;
    target?: string;
    relationType?: string;
    [key: string]: any; // fallback
  };
  
  // Historical versions for diff (if action is UPDATE)
  originalPayload?: {
    name?: string;
    preconditions?: string[];
    steps?: { order: number; action: string; expected: string }[];
    assertionRules?: string[];
    source?: string;
    target?: string;
    relationType?: string;
    [key: string]: any;
  };
}

export interface ResolvedReference {
  id: string;
  type: ConversationReferenceType;
  label: string;
  resourceId: string;
  versionId?: string;
  projectId?: string;
  resolvedAt: string;
  resolverVersion: string;
  permissionState: 'allowed' | 'requires_confirmation' | 'denied';
  metadata?: Record<string, unknown>;
}

export interface ReferenceSnapshot {
  id: string;
  type: ConversationReferenceType;
  label: string;
  resourceId: string;
  versionId: string;
  resolvedAt: string;
  snapshotContent: string; // JSON string of exact resolved state
}

export interface ChangeProposal {
  id: string;
  state: 'Draft' | 'Adopted' | 'Rejected';
  intent: string;
  source: 'AI_CONTRIBUTOR' | 'USER_DIRECT';
  qualityScore: number; // 0 - 100
  items: ProposalItem[];
  createdAt: string;
}

export interface AIWorkflowRun {
  id: string;
  agentVersion?: string;
  crewVersion?: string;
  skillVersions?: string[];
  mcpServers?: string[];
  knowledgeVersion?: string;
  modelProfile?: string;
  promptTemplate?: string;
  userInput: string;
  output?: string;
  traceReferenceId?: string; // Langfuse trace ID
  tokenUsage?: {
    input: number;
    output: number;
    total: number;
  };
  costEstimate?: number;
  creatorId?: string;
  createdAt: string;
  referenceSnapshots?: ReferenceSnapshot[];
}

export interface ModelProfile {
  id: string;
  name: string;
  provider: string;
  modelName: string;
  defaultTemperature: number;
  maxTokens: number;
  riskLevel?: 'safe' | 'warning' | 'high';
}
