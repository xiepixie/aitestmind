'use client';

import { useState } from 'react';
import { Loader2, Workflow, Code2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTranslations } from 'next-intl';
import { ReferenceComposer } from './ReferenceComposer';
import { ConversationReference } from '@/types/ai-chat';

export type TestType = 'api' | 'e2e';

interface MessageInputProps {
  onSend: (content: string, testType: TestType, references: ConversationReference[], command?: string) => void;
  loading?: boolean;
  placeholder?: string;
  onStop?: () => void;
}

export function MessageInput({
  onSend,
  loading,
  placeholder,
  onStop,
}: MessageInputProps) {
  const t = useTranslations('aiGenerate');
  const [testType, setTestType] = useState<TestType>('api');
  
  // 根据测试类型动态获取placeholder
  const getPlaceholder = () => {
    if (placeholder) return placeholder;
    return testType === 'api' ? t('placeholderApi') : t('placeholderE2e');
  };

  const handleStop = () => {
    if (onStop) {
      onStop();
    }
  };

  return (
    <div className="border-t border-border bg-card p-4">
      <div className="max-w-4xl mx-auto space-y-3">
        {/* 测试类型选择器 - 单行紧凑布局 */}
        <div className="flex items-center gap-3 flex-wrap">
          <span className="text-sm font-medium text-muted-foreground shrink-0">{t('generateType')}:</span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setTestType('api')}
              disabled={loading}
              className={`
                flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all
                ${testType === 'api' 
                  ? 'bg-primary text-primary-foreground shadow-sm' 
                  : 'bg-secondary text-secondary-foreground hover:bg-secondary/80'
                }
                ${loading ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
              `}
            >
              <Code2 className="w-4 h-4" />
              <span>{t('generateApiTest')}</span>
            </button>
            <button
              type="button"
              onClick={() => setTestType('e2e')}
              disabled={loading}
              className={`
                flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all
                ${testType === 'e2e' 
                  ? 'bg-primary text-primary-foreground shadow-sm' 
                  : 'bg-secondary text-secondary-foreground hover:bg-secondary/80'
                }
                ${loading ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
              `}
            >
              <Workflow className="w-4 h-4" />
              <span>{t('generateE2eTest')}</span>
            </button>
          </div>
        </div>

        <div className="relative">
          {loading ? (
            <div className="relative bg-muted/20 border border-border/80 rounded-md min-h-[120px] flex items-center justify-center p-4">
              <Button
                onClick={handleStop}
                variant="destructive"
                className="gap-2 px-6 h-10 rounded-full shadow-lg animate-pulse z-10"
                title={t('stopGenerating')}
              >
                <Loader2 className="w-5 h-5 animate-spin" />
                <span className="font-semibold">{t('stopGenerating')}</span>
              </Button>
            </div>
          ) : (
            <ReferenceComposer
              onSend={(text, refs, cmd) => onSend(text, testType, refs, cmd)}
              placeholder={getPlaceholder()}
              disabled={loading}
            />
          )}
        </div>
        <div className="flex items-center justify-between text-[11px] text-muted-foreground">
          <div className="hidden sm:flex items-center gap-4 flex-wrap">
            <div className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 bg-primary/10 text-primary border border-primary/20 rounded font-mono text-[10px] font-bold">@</kbd>
              <span>{t('refAbility')}</span>
            </div>
            <div className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 bg-purple-500/10 text-purple-400 border border-purple-500/20 rounded font-mono text-[10px] font-bold">#</kbd>
              <span>{t('refAsset')}</span>
            </div>
            <div className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded font-mono text-[10px] font-bold">/</kbd>
              <span>{t('triggerCommand')}</span>
            </div>
          </div>
          <span className="sm:hidden">Type @, #, or / to refer workspace context</span>
          <span>Powered by TestMind</span>
        </div>
      </div>
    </div>
  );
}

