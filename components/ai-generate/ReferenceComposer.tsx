/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars */
'use client';

import React, { useEffect, useRef } from 'react';
import { useEditor, EditorContent, ReactRenderer } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Mention from '@tiptap/extension-mention';
import Placeholder from '@tiptap/extension-placeholder';
import tippy, { Instance as TippyInstance } from 'tippy.js';
import 'tippy.js/dist/tippy.css';
import { MentionList, MentionListItem } from './MentionList';
import { ConversationReference } from '@/types/ai-chat';

// MOCK DATABASES FOR INTEGRATION
export const AGENT_MENTIONS: MentionListItem[] = [
  { id: 'agent_case_designer', label: '用例生成专家 (@agent:case-designer)', type: 'agent', description: '生成接口与 E2E 测试用例', resourceId: 'agent_case_designer' },
  { id: 'agent_triage', label: '异常诊断专家 (@agent:triage)', type: 'agent', description: '解析运行异常日志寻找根因', resourceId: 'agent_triage' },
  { id: 'crew_orchestration', label: '用例编排团队 (@crew:orchestration)', type: 'crew', description: '协同多智能体完成全链路覆盖', resourceId: 'crew_orchestration' },
  { id: 'skill_api_test_design', label: 'api-test-design (@skill:api-test-design)', type: 'skill', description: '根据规格自动划分用例边界', resourceId: 'api-test-design' },
  { id: 'mcp_github', label: 'GitHub MCP (@mcp:github)', type: 'mcp_server', description: '读取仓库代码与创建分支', resourceId: 'mcp1', riskLevel: 'read' },
  { id: 'mcp_database', label: 'Database MCP (@mcp:db)', type: 'mcp_server', description: '只读查询或执行数据表变更', resourceId: 'mcp3', riskLevel: 'high' },
  { id: 'model_gpt4o', label: 'gpt-4o-default (@model:gpt-4o)', type: 'model_profile', description: 'OpenAI 旗舰智能大模型', resourceId: 'm1' }
];

export const ASSET_MENTIONS: MentionListItem[] = [
  { id: 'api_checkout_get', label: 'GET /api/v1/checkout (#api:checkout-get)', type: 'api_contract', description: '购物车结算详情查询接口', resourceId: 'api_checkout_get', versionId: 'v1.2.0' },
  { id: 'api_checkout_post', label: 'POST /api/v1/checkout (#api:checkout-post)', type: 'api_contract', description: '购物车结算下单提交接口', resourceId: 'api_checkout_post', versionId: 'v1.2.0' },
  { id: 'case_smoke_checkout', label: 'TC-101 (购物车结算烟雾测试) (#test-case:smoke)', type: 'test_case', description: '测试购物车常规结算全步骤成功链路', resourceId: 'tc_101' },
  { id: 'suite_regression', label: 'TS-201 (核心回归测试套件) (#test-suite:regression)', type: 'test_suite', description: '包含结算、支付与库存核心回归流', resourceId: 'ts_201' },
  { id: 'run_nightly', label: 'TR-301 (Nightly 自动化执行记录) (#test-run:nightly)', type: 'test_run', description: '最近一次夜间全量回归报告', resourceId: 'tr_301' }
];

export const COMMAND_MENTIONS: MentionListItem[] = [
  { id: 'cmd_gen_test', label: '/generate-test-cases', type: 'command', description: '触发 AI 自动生成测试用例提案', resourceId: 'generate_test_cases' },
  { id: 'cmd_analyze_fail', label: '/analyze-failure', type: 'command', description: '分析运行日志并定位归因故障', resourceId: 'analyze_failure' },
  { id: 'cmd_create_proposal', label: '/create-proposal', type: 'command', description: '针对所引用的 API 建立提案草稿', resourceId: 'create_proposal' },
  { id: 'cmd_trial_run', label: '/trial-run', type: 'command', description: '发起轻量测试沙盒执行检验用例', resourceId: 'trial_run' }
];

interface ReferenceComposerProps {
  onSend: (text: string, references: ConversationReference[], command?: string) => void;
  placeholder?: string;
  disabled?: boolean;
}

export function ReferenceComposer({ onSend, placeholder, disabled }: ReferenceComposerProps) {
  const handleSubmitRef = useRef<() => void>(() => {});

  // Helper to create Suggestion Config
  const createSuggestionConfig = (trigger: string, itemsList: MentionListItem[]) => {
    return {
      char: trigger,
      items: ({ query }: { query: string }) => {
        return itemsList
          .filter(item =>
            item.label.toLowerCase().includes(query.toLowerCase()) ||
            (item.description && item.description.toLowerCase().includes(query.toLowerCase()))
          )
          .slice(0, 8);
      },
      render: () => {
        let component: ReactRenderer<any> | null = null;
        let popup: TippyInstance[] | null = null;

        return {
          onStart: (props: any) => {
            component = new ReactRenderer(MentionList, {
              props,
              editor: props.editor,
            });

            if (!props.clientRect) {
              return;
            }

            popup = tippy('body', {
              getReferenceClientRect: props.clientRect,
              appendTo: () => document.body,
              content: component.element,
              showOnCreate: true,
              interactive: true,
              trigger: 'manual',
              placement: 'bottom-start',
              theme: 'mention',
            });
          },

          onUpdate: (props: any) => {
            component?.updateProps(props);

            if (!props.clientRect || !popup) {
              return;
            }

            popup[0].setProps({
              getReferenceClientRect: props.clientRect,
            });
          },

          onKeyDown: (props: any) => {
            if (props.event.key === 'Escape') {
              popup?.[0].hide();
              return true;
            }

            return (component?.ref as any)?.onKeyDown(props);
          },

          onExit: () => {
            popup?.[0].destroy();
            component?.destroy();
          },
        };
      },
    };
  };

  // Extensions
  const editor = useEditor({
    extensions: [
      StarterKit,
      Placeholder.configure({
        placeholder: placeholder || 'Ask AI anything...',
      }),
      // Trigger @ for agents/skills
      Mention.extend({ name: 'agentMention' }).configure({
        HTMLAttributes: {
          class: 'mention-agent bg-primary/10 text-primary border border-primary/20 px-1.5 py-0.5 rounded font-mono font-medium text-xs',
        },
        suggestion: createSuggestionConfig('@', AGENT_MENTIONS),
      }),
      // Trigger # for assets
      Mention.extend({ name: 'assetMention' }).configure({
        HTMLAttributes: {
          class: 'mention-asset bg-purple-500/10 text-purple-400 border border-purple-500/20 px-1.5 py-0.5 rounded font-mono font-medium text-xs',
        },
        suggestion: createSuggestionConfig('#', ASSET_MENTIONS),
      }),
      // Trigger / for commands
      Mention.extend({ name: 'commandMention' }).configure({
        HTMLAttributes: {
          class: 'mention-command bg-amber-500/10 text-amber-400 border border-amber-500/20 px-1.5 py-0.5 rounded font-mono font-medium text-xs',
        },
        suggestion: createSuggestionConfig('/', COMMAND_MENTIONS),
      }),
    ],
    editorProps: {
      attributes: {
        class: 'tiptap ProseMirror min-h-[120px] max-h-[200px] overflow-y-auto px-4 py-3 bg-background border border-border/80 rounded-md text-sm text-foreground focus:border-primary/80 focus:ring-1 focus:ring-primary/80 outline-none transition-all',
      },
      handleKeyDown: (view, event) => {
        if (event.key === 'Enter' && !event.shiftKey) {
          const tippyPopups = document.querySelectorAll('[data-tippy-root]');
          const isDropdownOpen = Array.from(tippyPopups).some(popup => {
            const el = popup as HTMLElement;
            return el.style.visibility !== 'hidden';
          });
          
          if (!isDropdownOpen) {
            event.preventDefault();
            handleSubmitRef.current();
            return true;
          }
        }
        return false;
      }
    },
    editable: !disabled,
  });

  // Sync ref callback inside useEffect to avoid updating during render
  useEffect(() => {
    handleSubmitRef.current = () => {
      if (!editor || disabled) return;
      const text = editor.getText();
      if (!text.trim()) return;

      // Traverse the editor JSON tree to find references and commands
      const json = editor.getJSON();
      const references: ConversationReference[] = [];
      let command: string | undefined;

      const traverse = (node: any) => {
        if (!node) return;
        
        if (node.type === 'agentMention' || node.type === 'assetMention' || node.type === 'commandMention') {
          const id = node.attrs?.id;
          
          // Look up item metadata
          const found = 
            AGENT_MENTIONS.find(x => x.id === id) ||
            ASSET_MENTIONS.find(x => x.id === id) ||
            COMMAND_MENTIONS.find(x => x.id === id);

          if (found) {
            if (found.type === 'command') {
              command = found.resourceId;
            } else {
              references.push({
                id: found.id,
                type: found.type as any,
                label: found.label.split(' (')[0], // Extract clean title
                resourceId: found.resourceId,
                versionId: found.versionId,
                riskLevel: found.riskLevel,
              });
            }
          }
        }

        if (node.content) {
          node.content.forEach((child: any) => traverse(child));
        }
      };

      traverse(json);

      onSend(text, references, command);
      editor.commands.clearContent();
    };
  }, [editor, disabled, onSend]);

  return (
    <div className="relative w-full">
      <style>{`
        .tiptap.ProseMirror p {
          margin: 0;
          line-height: 1.5;
        }
        .tiptap.ProseMirror .mention-agent {
          background-color: hsla(var(--primary), 0.12);
          color: hsl(var(--primary));
          border: 1px solid hsla(var(--primary), 0.3);
          font-weight: 500;
        }
        .tiptap.ProseMirror .mention-asset {
          background-color: rgba(168, 85, 247, 0.12);
          color: rgb(192, 132, 252);
          border: 1px solid rgba(168, 85, 247, 0.25);
          font-weight: 500;
        }
        .tiptap.ProseMirror .mention-command {
          background-color: rgba(245, 158, 11, 0.12);
          color: rgb(251, 191, 36);
          border: 1px solid rgba(245, 158, 11, 0.25);
          font-weight: 500;
        }
        .tiptap.ProseMirror p.is-editor-empty:first-child::before {
          content: attr(data-placeholder);
          float: left;
          color: hsl(var(--muted-foreground));
          pointer-events: none;
          height: 0;
        }
      `}</style>
      <EditorContent editor={editor} />
      <button
        onClick={() => handleSubmitRef.current()}
        disabled={disabled || !editor?.getText().trim()}
        className="absolute right-3.5 bottom-3 p-1.5 rounded-full bg-primary hover:bg-primary/95 text-primary-foreground disabled:opacity-40 disabled:hover:bg-primary transition-colors flex items-center justify-center cursor-pointer shadow-md"
        title="Send message"
        type="button"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={2}
          stroke="currentColor"
          className="w-4 h-4"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5"
          />
        </svg>
      </button>
    </div>
  );
}
