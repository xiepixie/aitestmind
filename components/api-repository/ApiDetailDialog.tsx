'use client';

import { useEffect, useState, useMemo } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { getStatusColor } from '@/lib/utils/api-helpers';
import { 
  Copy, 
  Clock, 
  Database,
  Star,
  Edit2,
  Trash2,
  Archive,
  Check,
  Terminal,
  Globe,
  FileText,
  Eye,
  Info,
  Layers,
  Sparkles
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useTranslations } from 'next-intl';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

interface ApiDetailDialogProps {
  apiId?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit?: (api: any) => void;
  onDelete?: (apiId: string) => void;
  onRefresh?: () => void;
}

export function ApiDetailDialog({
  apiId,
  open,
  onOpenChange,
  onEdit,
  onDelete,
  onRefresh,
}: ApiDetailDialogProps) {
  const { toast } = useToast();
  const t = useTranslations('apiRepository.apiDetailDialog');
  const tCommon = useTranslations('common');
  
  // UI & Data States
  const [api, setApi] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [editMode, setEditMode] = useState<{
    field: string | null;
    value: string;
  }>({ field: null, value: '' });
   const [saving, setSaving] = useState(false);
  const [rawHarLoaded, setRawHarLoaded] = useState(false);
  const [loadingRawHar, setLoadingRawHar] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    if (open && apiId) {
      fetchApiDetail();
      setRawHarLoaded(false); // 重置 rawHar 加载状态
    }
  }, [open, apiId]);

  const fetchApiDetail = async (includeRawHar = false) => {
    setLoading(true);
    try {
      const url = includeRawHar 
        ? `/api/api-library/apis/${apiId}?includeRawHar=true`
        : `/api/api-library/apis/${apiId}`;
      const response = await fetch(url);
      const result = await response.json();
      if (result.success) {
        setApi(result.data);
        if (includeRawHar) {
          setRawHarLoaded(true);
        }
      }
    } catch (error) {
      toast({
        title: t('loadFailed'),
        description: t('cannotLoadApiDetails'),
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  // 按需加载 rawHarEntry
  const loadRawHarIfNeeded = async () => {
    if (!rawHarLoaded && !loadingRawHar) {
      setLoadingRawHar(true);
      try {
        const response = await fetch(`/api/api-library/apis/${apiId}?includeRawHar=true`);
        const result = await response.json();
        if (result.success) {
          setApi((prev: any) => ({
            ...prev,
            rawHarEntry: result.data.rawHarEntry,
          }));
          setRawHarLoaded(true);
        }
      } catch (error) {
        toast({
          title: t('loadFailed'),
          description: t('cannotLoadRawData'),
          variant: 'destructive',
        });
      } finally {
        setLoadingRawHar(false);
      }
    }
  };

  // 统一复制处理器
  const handleCopy = (text: string, key: string, successMsg?: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text).then(() => {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
      if (successMsg) {
        toast({
          title: `✓ ${t('copySuccess')}`,
          description: successMsg,
        });
      }
    });
  };

  // cURL 命令生成
  const generateCurl = () => {
    if (!api) return "";
    let curl = `curl -X ${api.method} "${api.url}"`;
    
    if (api.requestHeaders && Object.keys(api.requestHeaders).length > 0) {
      Object.entries(api.requestHeaders).forEach(([key, value]) => {
        const escapedValue = String(value).replace(/"/g, '\\"');
        curl += ` \\\n  -H "${key}: ${escapedValue}"`;
      });
    }
    
    if (api.requestBody) {
      const bodyStr = typeof api.requestBody === "string" 
        ? api.requestBody 
        : JSON.stringify(api.requestBody);
      const escapedBody = bodyStr.replace(/'/g, "'\\''");
      curl += ` \\\n  --data-raw '${escapedBody}'`;
    }
    
    return curl;
  };

  const handleToggleStar = async () => {
    try {
      const response = await fetch(`/api/api-library/apis/${apiId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isStarred: !api.isStarred }),
      });
      const result = await response.json();
      if (result.success) {
        setApi((prev: any) => ({
          ...prev,
          ...result.data,
          rawHarEntry: rawHarLoaded ? (result.data.rawHarEntry || prev.rawHarEntry) : undefined,
        }));
        onRefresh?.();
        toast({
          title: api.isStarred ? t('unstarred') : t('starred'),
        });
      }
    } catch (error) {
      toast({
        title: t('operationFailed'),
        variant: 'destructive',
      });
    }
  };

  const handleToggleArchive = async () => {
    try {
      const response = await fetch(`/api/api-library/apis/${apiId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isArchived: !api.isArchived }),
      });
      const result = await response.json();
      if (result.success) {
        setApi((prev: any) => ({
          ...prev,
          ...result.data,
          rawHarEntry: rawHarLoaded ? (result.data.rawHarEntry || prev.rawHarEntry) : undefined,
        }));
        onRefresh?.();
        toast({
          title: api.isArchived ? t('unarchivedSuccess') : t('archivedSuccess'),
        });
      }
    } catch (error) {
      toast({
        title: t('operationFailed'),
        variant: 'destructive',
      });
    }
  };

  const handleStartEdit = (field: string, data: any) => {
    let value = '';
    try {
      if (typeof data === 'string') {
        try {
          const parsed = JSON.parse(data);
          value = JSON.stringify(parsed, null, 2);
        } catch {
          value = data;
        }
      } else if (typeof data === 'object' && data !== null) {
        value = JSON.stringify(data, null, 2);
      } else {
        value = String(data || '');
      }
    } catch {
      value = String(data || '');
    }
    setEditMode({ field, value });
  };

  const handleCancelEdit = () => {
    setEditMode({ field: null, value: '' });
  };

  const handleSaveEdit = async () => {
    if (!editMode.field || !apiId) return;

    try {
      setSaving(true);
      const updateData: any = {};
      
      if (editMode.field === 'path') {
        updateData.path = editMode.value;
      } else {
        const parsed = JSON.parse(editMode.value || '{}');
        const fieldMap: Record<string, string> = {
          'requestHeaders': 'requestHeaders',
          'requestQuery': 'requestQuery',
          'requestBody': 'requestBody',
          'responseHeaders': 'responseHeaders',
          'responseBody': 'responseBody',
        };
        
        const dbField = fieldMap[editMode.field];
        if (dbField) {
          updateData[dbField] = parsed;
        }
      }

      if (editMode.field !== 'path' && rawHarLoaded && api.rawHarEntry) {
        const parsed = JSON.parse(editMode.value || '{}');
        const updatedHarEntry = { ...api.rawHarEntry };
        
        if (editMode.field === 'requestHeaders' && updatedHarEntry.request) {
          updatedHarEntry.request.headers = parsed;
        } else if (editMode.field === 'requestQuery' && updatedHarEntry.request) {
          updatedHarEntry.request.queryString = parsed;
        } else if (editMode.field === 'requestBody' && updatedHarEntry.request) {
          updatedHarEntry.request.postData = { ...updatedHarEntry.request.postData, text: JSON.stringify(parsed) };
        } else if (editMode.field === 'responseHeaders' && updatedHarEntry.response) {
          updatedHarEntry.response.headers = parsed;
        } else if (editMode.field === 'responseBody' && updatedHarEntry.response) {
          updatedHarEntry.response.content = { ...updatedHarEntry.response.content, text: JSON.stringify(parsed) };
        }
        
        updateData.rawHarEntry = updatedHarEntry;
      }

      const response = await fetch(`/api/api-library/apis/${apiId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updateData),
      });

      const result = await response.json();
      
      if (result.success) {
        setApi((prev: any) => ({
          ...prev,
          ...result.data,
          rawHarEntry: rawHarLoaded ? (result.data.rawHarEntry || prev.rawHarEntry) : undefined,
        }));
        setEditMode({ field: null, value: '' });
        onRefresh?.();
        toast({
          title: t('saveSuccess'),
          description: t('dataUpdated'),
        });
      } else {
        throw new Error(result.error || t('saveFailed'));
      }
    } catch (error: any) {
      toast({
        title: error.message === 'Unexpected end of JSON input' || error.message.includes('JSON') 
          ? t('jsonFormatError') 
          : t('saveFailed'),
        description: error.message === 'Unexpected end of JSON input' || error.message.includes('JSON')
          ? t('pleaseEnterValidJson')
          : error.message,
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  // 渲染优雅的代码编辑器/查看器 (Semantic Theme Variables)
  const renderJson = (data: any, title?: string, field?: string, editable?: boolean) => {
    const isEditing = editMode.field === field;
    const canEdit = editable === true && !!field;
    
    if (isEditing) {
      return (
        <div className="space-y-3 bg-muted/10 border border-border p-4 rounded-lg animate-in fade-in duration-200">
          <div className="text-xs font-semibold text-muted-foreground mb-1">
            {title || t('jsonData')}
          </div>
          <textarea
            className="w-full min-h-[300px] p-4 rounded-lg bg-background text-foreground text-xs font-mono border border-border focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/60 transition-all duration-300 shadow-inner"
            value={editMode.value}
            onChange={(e) => setEditMode({ ...editMode, value: e.target.value })}
            placeholder={t('enterJsonPlaceholder')}
            style={{
              fontFamily: '"Fira Code", "Consolas", "Monaco", monospace',
              whiteSpace: 'pre',
              tabSize: 2,
            }}
          />
          <div className="flex gap-2 justify-end">
            <Button
              size="sm"
              variant="outline"
              onClick={handleCancelEdit}
              className="h-8 hover:bg-accent hover:text-accent-foreground hover:scale-105 active:scale-95 transition-all duration-200"
              disabled={saving}
            >
              {tCommon('cancel')}
            </Button>
            <Button
              size="sm"
              onClick={handleSaveEdit}
              className="h-8 hover:scale-105 active:scale-95 transition-all duration-200"
              disabled={saving}
            >
              {saving ? t('saving') : tCommon('save')}
            </Button>
          </div>
        </div>
      );
    }

    if (!data || (typeof data === 'object' && Object.keys(data).length === 0)) {
      return (
        <div className="border border-border rounded-lg bg-card overflow-hidden flex flex-col shadow-sm">
          <div className="flex-shrink-0 flex items-center justify-between px-4 py-2.5 bg-muted/50 border-b border-border">
            <div className="text-xs font-semibold text-muted-foreground">
              {title || t('jsonData')}
            </div>
            <div className="flex gap-2">
              {canEdit && (
                <Button
                  size="sm"
                  className="h-7 hover:scale-105 active:scale-95 transition-all duration-200"
                  onClick={() => field && handleStartEdit(field, {})}
                >
                  <Edit2 className="h-3 w-3 mr-1.5" />
                  {tCommon('edit')}
                </Button>
              )}
            </div>
          </div>
          <div className="text-center py-10 text-muted-foreground bg-muted/10 text-xs">
            <Info className="w-5 h-5 mx-auto mb-2 text-muted-foreground/60" />
            {t('noData')}
          </div>
        </div>
      );
    }
    
    let displayContent: string;
    let isJson = false;
    
    try {
      if (typeof data === 'string') {
        try {
          const parsed = JSON.parse(data);
          displayContent = JSON.stringify(parsed, null, 2);
          isJson = true;
        } catch {
          displayContent = data;
          isJson = false;
        }
      } else if (typeof data === 'object' && data !== null) {
        displayContent = JSON.stringify(data, null, 2);
        isJson = true;
      } else {
        displayContent = String(data);
        isJson = false;
      }
    } catch {
      displayContent = String(data);
      isJson = false;
    }

    const uniqueCopyKey = `raw-json-${field || 'key'}`;

    return (
      <div className="border border-border rounded-lg bg-card overflow-hidden flex flex-col shadow-sm">
        <div className="flex-shrink-0 flex items-center justify-between px-4 py-2 bg-muted/50 border-b border-border">
          <div className="text-xs font-semibold text-muted-foreground">
            {title || t('jsonData')}
          </div>
          <div className="flex gap-2">
            {canEdit && (
              <Button
                size="sm"
                className="h-7 hover:scale-105 active:scale-95 transition-all duration-200"
                onClick={() => field && handleStartEdit(field, data)}
              >
                <Edit2 className="h-3 w-3 mr-1.5" />
                {tCommon('edit')}
              </Button>
            )}
            <Button
              size="sm"
              variant="outline"
              className="h-7 hover:scale-105 active:scale-95 transition-all duration-200"
              onClick={() => handleCopy(displayContent, uniqueCopyKey, title ? `${title} ${t('copiedToClipboard')}` : t('contentCopiedToClipboard'))}
            >
              {copiedKey === uniqueCopyKey ? (
                <Check className="h-3 w-3 mr-1.5 text-green-500 animate-in fade-in duration-200" />
              ) : (
                <Copy className="h-3 w-3 mr-1.5" />
              )}
              {tCommon('copy')}
            </Button>
          </div>
        </div>
        
        <div 
          className="flex-1 text-xs p-4 max-h-[400px] overflow-auto bg-muted/60 text-foreground leading-relaxed font-mono select-all"
          style={{
            fontFamily: isJson ? '"Fira Code", "Consolas", "Monaco", monospace' : 'monospace',
            whiteSpace: 'pre',
          }}
        >
          {displayContent}
        </div>
      </div>
    );
  };

  const getMethodBadgeStyle = (method: string) => {
    switch (method?.toUpperCase()) {
      case "GET":
        return "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25";
      case "POST":
        return "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/25";
      case "PUT":
        return "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25";
      case "DELETE":
        return "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/25";
      case "PATCH":
        return "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/25";
      default:
        return "bg-muted text-muted-foreground border-border";
    }
  };

  if (loading) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-6xl w-[95vw] h-[85vh] overflow-hidden flex flex-col items-center justify-center bg-background border border-border rounded-xl">
          <DialogHeader className="sr-only">
            <DialogTitle>{t('loadingApiDetails')}</DialogTitle>
          </DialogHeader>
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-sm text-muted-foreground">{t('loadingApiDetails')}</p>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  if (!api) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl w-[95vw] h-[85vh] overflow-hidden flex flex-col p-0 gap-0 border border-border shadow-2xl rounded-xl bg-background text-foreground focus:outline-none">
        
        {/* Dynamic & Beautiful Custom Top Header (pr-16 reserved for absolute Close button spacing) */}
        <DialogHeader className="p-5 pr-16 border-b border-border bg-muted/20 backdrop-blur-md relative">
          <div className="flex flex-col gap-3">
            {/* Row 1: Method Badge + copiable API Name */}
            <div className="flex items-center gap-3">
              <Badge 
                variant="outline" 
                className={`text-xs px-3 py-1 font-bold font-mono border uppercase tracking-wider rounded-md ${getMethodBadgeStyle(api.method)}`}
              >
                {api.method}
              </Badge>
              <DialogTitle className="flex-1 text-sm font-semibold break-all text-foreground flex items-center gap-2 group">
                <span className="select-all line-clamp-1">{api.name || t('unnamedApi')}</span>
                {(api.createdByUser || api.updatedByUser) && (
                  <Badge variant="outline" className="text-[10px] opacity-70 ml-2 font-normal scale-95">
                    {api.createdByUser && <span>{tCommon('createdBy')}: {api.createdByUser.loginName}</span>}
                  </Badge>
                )}
              </DialogTitle>
            </div>

            {/* Row 1.5: URL & Editable Parameterized Path */}
            <div className="text-xs space-y-2 bg-muted/40 p-3 rounded-lg border border-border/60">
              <div className="flex items-start gap-2 min-w-0">
                <span className="font-semibold text-muted-foreground w-12 shrink-0 pt-0.5">URL:</span>
                <span className="font-mono text-muted-foreground break-all select-all flex-1">{api.url}</span>
                <button
                  onClick={() => handleCopy(api.url, "url-top")}
                  className="p-1 hover:bg-accent hover:text-accent-foreground rounded transition-all hover:scale-105 active:scale-95 cursor-pointer shrink-0"
                  title={tCommon("copy")}
                >
                  {copiedKey === "url-top" ? (
                    <Check className="w-3 h-3 text-green-500 animate-in fade-in duration-200" />
                  ) : (
                    <Copy className="w-3 h-3 text-muted-foreground hover:text-foreground" />
                  )}
                </button>
              </div>

              <div className="flex items-start gap-2 min-w-0">
                <span className="font-semibold text-muted-foreground w-12 shrink-0 pt-0.5">Path:</span>
                {editMode.field === 'path' ? (
                  <div className="flex flex-col gap-1.5 flex-1">
                    <div className="flex items-center gap-2">
                      <Input
                        value={editMode.value}
                        onChange={(e) => setEditMode({ ...editMode, value: e.target.value })}
                        className="h-8 text-xs font-mono flex-1 bg-background"
                        autoFocus
                        placeholder="/api/users/{id}"
                      />
                      <Button 
                        size="sm" 
                        className="h-8 px-3 hover:scale-105 active:scale-95 transition-transform" 
                        onClick={handleSaveEdit} 
                        disabled={saving}
                      >
                        {saving ? t('saving') : tCommon('save')}
                      </Button>
                      <Button 
                        size="sm" 
                        variant="ghost" 
                        className="h-8 px-3 hover:bg-accent" 
                        onClick={handleCancelEdit}
                      >
                        {tCommon('cancel')}
                      </Button>
                    </div>
                    <div className="text-[10px] space-y-0.5 text-muted-foreground">
                      <p>💡 {t('pathHint', { userId: '{userId}' })}</p>
                      <p className="text-amber-500 dark:text-amber-400">⚠️ {t('pathWarning', { id: '{id}' })}</p>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <span className="font-mono text-foreground break-all select-all font-semibold">{api.path}</span>
                    <button
                      onClick={() => handleStartEdit('path', api.path)}
                      className="p-1 hover:bg-accent hover:text-accent-foreground rounded transition-all hover:scale-105 active:scale-95 cursor-pointer shrink-0"
                      title={tCommon("edit")}
                    >
                      <Edit2 className="w-3 h-3 text-muted-foreground hover:text-foreground" />
                    </button>
                    <button
                      onClick={() => handleCopy(api.path, "path-top")}
                      className="p-1 hover:bg-accent hover:text-accent-foreground rounded transition-all hover:scale-105 active:scale-95 cursor-pointer shrink-0"
                      title={tCommon("copy")}
                    >
                      {copiedKey === "path-top" ? (
                        <Check className="w-3 h-3 text-green-500 animate-in fade-in duration-200" />
                      ) : (
                        <Copy className="w-3 h-3 text-muted-foreground hover:text-foreground" />
                      )}
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Row 2: HTTP Info & Status Ribbon */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted-foreground border-t border-border pt-2.5">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-border bg-card shadow-sm hover:border-border/85 transition-colors">
                <span className={`inline-block w-2.5 h-2.5 rounded-full animate-pulse bg-emerald-500`}></span>
                <span className="font-semibold">ID:</span>
                <span className="font-mono text-foreground">{api.id}</span>
              </span>
              
              {api.responseTime && (
                <span className="inline-flex items-center gap-1 hover:text-foreground transition-colors">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{t('responseTime')}:</span>
                  <span className="font-mono font-medium text-foreground">{api.responseTime}ms</span>
                </span>
              )}

              {api.responseSize && (
                <span className="inline-flex items-center gap-1 hover:text-foreground transition-colors">
                  <Database className="w-3.5 h-3.5" />
                  <span>{t('responseSize')}:</span>
                  <span className="font-mono font-medium text-foreground">{(api.responseSize / 1024).toFixed(2)} KB</span>
                </span>
              )}

              {api.responseMimeType && (
                <span className="inline-flex items-center gap-1 hover:scale-102 transition-transform">
                  <Layers className="w-3.5 h-3.5" />
                  <Badge variant="secondary" className="text-[10px] scale-95 font-semibold px-2 py-0">
                    {api.responseMimeType}
                  </Badge>
                </span>
              )}
            </div>
          </div>
        </DialogHeader>

        {/* Responsive Dual Column Split-Pane */}
        <div className="flex-1 overflow-hidden grid grid-cols-1 lg:grid-cols-12 bg-background">
          
          {/* Left Column: Insights Panel (col-span-4) */}
          <div className="lg:col-span-4 border-r border-border p-5 overflow-y-auto bg-muted/10 space-y-6">
            
            {/* Quick Actions Panel */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-primary" />
                {t('settingsAndActions')}
              </h4>
              
              {/* Star / Archive / Edit Details / Delete Action grid */}
              <div className="grid grid-cols-2 gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleToggleStar}
                  className="w-full text-xs hover:scale-105 active:scale-95 transition-all duration-200 border-border hover:bg-accent cursor-pointer"
                >
                  <Star className={`h-3.5 w-3.5 mr-1.5 ${api.isStarred ? 'fill-yellow-400 text-yellow-400' : 'text-muted-foreground'}`} />
                  {api.isStarred ? t('unstarred') : t('starred')}
                </Button>

                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleToggleArchive}
                  className="w-full text-xs hover:scale-105 active:scale-95 transition-all duration-200 border-border hover:bg-accent cursor-pointer"
                >
                  <Archive className={`h-3.5 w-3.5 mr-1.5 ${api.isArchived ? 'fill-current text-primary' : 'text-muted-foreground'}`} />
                  {api.isArchived ? t('unarchive') : t('archive')}
                </Button>

                {onEdit && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="w-full text-xs hover:scale-105 active:scale-95 transition-all duration-200 border-border hover:bg-accent cursor-pointer"
                    onClick={() => {
                      onEdit(api);
                      onOpenChange(false);
                    }}
                  >
                    <Edit2 className="h-3.5 w-3.5 mr-1.5 text-muted-foreground" />
                    {t('editMetadata')}
                  </Button>
                )}

                {onDelete && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="w-full text-xs hover:scale-105 active:scale-95 transition-all duration-200 text-destructive border-border hover:bg-destructive/10 cursor-pointer"
                    onClick={() => {
                      setDeleteConfirmOpen(true);
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5 mr-1.5" />
                    {tCommon('delete')}
                  </Button>
                )}
              </div>

              {/* URL & cURL copies */}
              <div className="grid grid-cols-1 gap-2 pt-2 border-t border-border/60">
                <button
                  onClick={() => handleCopy(api.url, "url-left", t('urlCopied'))}
                  className="flex items-center justify-between w-full px-3 py-2 text-xs font-medium text-left border rounded-lg bg-card text-foreground hover:bg-accent hover:text-accent-foreground border-border hover:border-border/80 shadow-sm hover:scale-[1.01] active:scale-[0.99] transition-all duration-200 group cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <Globe className="w-4 h-4 text-emerald-500 group-hover:animate-pulse" />
                    {t('copyUrl')}
                  </span>
                  {copiedKey === "url-left" ? (
                    <Check className="w-3.5 h-3.5 text-green-500 animate-in fade-in duration-200" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-muted-foreground group-hover:text-foreground transition-colors" />
                  )}
                </button>

                <button
                  onClick={() => handleCopy(generateCurl(), "curl", t('curlCopied'))}
                  className="flex items-center justify-between w-full px-3 py-2 text-xs font-medium text-left border rounded-lg bg-muted text-foreground hover:bg-accent border-border shadow-sm hover:scale-[1.01] active:scale-[0.99] transition-all duration-200 group font-mono cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <Terminal className="w-4 h-4 text-primary group-hover:translate-x-0.5 transition-transform" />
                    {t('copyCurl')}
                  </span>
                  {copiedKey === "curl" ? (
                    <Check className="w-3.5 h-3.5 text-green-500 animate-in fade-in duration-200" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-muted-foreground group-hover:text-foreground transition-colors" />
                  )}
                </button>
              </div>
            </div>

            {/* Classification Card */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-primary" />
                {t('category')}
              </h4>
              <div className="p-4 bg-card border border-border/80 rounded-lg shadow-sm">
                {(() => {
                  const classifications = [];
                  if (api.platform) classifications.push({ label: t("platform"), val: api.platform });
                  if (api.component) classifications.push({ label: t("component"), val: api.component });
                  if (api.feature) classifications.push({ label: t("feature"), val: api.feature });
                  if (api.subFeature) classifications.push({ label: t("subFeature"), val: api.subFeature });

                  return classifications.length > 0 ? (
                    <div className="space-y-2">
                      {classifications.map((item, idx) => (
                        <div key={idx} className="flex justify-between items-center text-xs pb-1 border-b border-border/40 last:border-b-0 last:pb-0">
                          <span className="text-muted-foreground text-[10px] uppercase font-bold">{item.label}</span>
                          <Badge variant="outline" className="font-mono text-[10px] py-0">{item.val}</Badge>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-2 text-xs text-muted-foreground">
                      {t('uncategorized')}
                    </div>
                  );
                })()}
              </div>
            </div>

            {/* Description & Tags Card */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-primary" />
                {t('description')} & {t('tags')}
              </h4>
              <div className="p-4 bg-card border border-border/80 rounded-lg shadow-sm space-y-3">
                <div>
                  <div className="text-[10px] font-bold text-muted-foreground uppercase">{t('tags')}</div>
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {api.tags?.length > 0 ? (
                      api.tags.map((apiTag: any) => (
                        <Badge key={apiTag.tag.id} variant="secondary" className="text-[10px] px-2 py-0">
                          {apiTag.tag.name}
                        </Badge>
                      ))
                    ) : (
                      <span className="text-xs text-muted-foreground">{t('noTags')}</span>
                    )}
                  </div>
                </div>

                {api.description && (
                  <div className="pt-2.5 border-t border-border/50">
                    <div className="text-[10px] font-bold text-muted-foreground uppercase">{t('description')}</div>
                    <p className="text-xs text-foreground/90 mt-1 font-sans leading-relaxed break-words">{api.description}</p>
                  </div>
                )}
              </div>
            </div>

          </div>

          {/* Right Column: Interactive Content Hub (col-span-8) */}
          <div className="lg:col-span-8 p-5 flex flex-col overflow-hidden">
            <Tabs defaultValue="request" className="flex-1 overflow-hidden flex flex-col" onValueChange={(value) => {
              if (value === 'raw') {
                loadRawHarIfNeeded();
              }
            }}>
              
              {/* Tab List */}
              <div className="flex items-center justify-between border-b border-border pb-3">
                <TabsList className="bg-muted p-1 rounded-lg">
                  <TabsTrigger 
                    value="request" 
                    className="data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm px-4 py-1.5 text-xs font-medium transition-all text-muted-foreground hover:text-foreground/80 cursor-pointer"
                  >
                    📤 {t('requestInfo')}
                  </TabsTrigger>
                  <TabsTrigger 
                    value="response" 
                    className="data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm px-4 py-1.5 text-xs font-medium transition-all text-muted-foreground hover:text-foreground/80 cursor-pointer"
                  >
                    📥 {t('responseInfo')}
                  </TabsTrigger>
                  <TabsTrigger 
                    value="raw" 
                    className="data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm px-4 py-1.5 text-xs font-medium transition-all text-muted-foreground hover:text-foreground/80 cursor-pointer"
                  >
                    📋 {t('rawData')}
                  </TabsTrigger>
                </TabsList>
              </div>

              {/* Tab Contents Container */}
              <div className="flex-1 overflow-y-auto mt-4 pr-1">
                
                {/* ------------------ TAB: Request Info ------------------ */}
                <TabsContent value="request" className="m-0 space-y-6 focus-visible:outline-none animate-in fade-in-30 duration-200">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between px-1">
                      <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">{t('requestHeaders')}</span>
                      <Badge variant="outline" className="font-mono text-[10px]">
                        {api.requestHeaders && typeof api.requestHeaders === 'object' ? Object.keys(api.requestHeaders).length : 0} {t('items')}
                      </Badge>
                    </div>
                    {renderJson(api.requestHeaders, t('requestHeaders'), 'requestHeaders', true)}
                  </div>
                  
                  <div className="space-y-1">
                    <div className="flex items-center justify-between px-1">
                      <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">{t('queryParameters')}</span>
                      <Badge variant="outline" className="font-mono text-[10px]">
                        {api.requestQuery && typeof api.requestQuery === 'object' ? Object.keys(api.requestQuery).length : 0} {t('items')}
                      </Badge>
                    </div>
                    {renderJson(api.requestQuery, t('queryParameters'), 'requestQuery', true)}
                  </div>
                  
                  <div className="space-y-1">
                    <div className="flex items-center justify-between px-1">
                      <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">{t('requestBody')}</span>
                      {api.requestMimeType && <Badge variant="secondary" className="font-mono text-[10px] py-0">{api.requestMimeType}</Badge>}
                    </div>
                    {renderJson(api.requestBody, t('requestBody'), 'requestBody', true)}
                  </div>
                </TabsContent>

                {/* ------------------ TAB: Response Info ------------------ */}
                <TabsContent value="response" className="m-0 space-y-6 focus-visible:outline-none animate-in fade-in-30 duration-200">
                  {/* Status Info Card */}
                  <div className="bg-card rounded-lg border border-border shadow-sm group/card hover:border-primary/25 hover:shadow-md transition-all duration-350 overflow-hidden">
                    <div className="p-4 border-b border-border bg-muted/20 flex items-center gap-2">
                      <div className="h-5 w-1 bg-primary rounded-full group-hover/card:scale-y-110 transition-transform" />
                      <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">{t('statusInfo')}</h4>
                    </div>
                    <div className="p-4 grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="bg-muted/10 rounded-lg p-3 border border-border shadow-inner">
                        <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1">{t('statusCode')}</div>
                        <Badge 
                          variant={api.responseStatus >= 200 && api.responseStatus < 300 ? "default" : "destructive"}
                          className="text-base px-2.5 py-0.5 font-bold font-mono"
                        >
                          {api.responseStatus}
                        </Badge>
                      </div>
                      
                      {api.responseTime && (
                        <div className="bg-muted/10 rounded-lg p-3 border border-border shadow-inner">
                          <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1">{t('responseTime')}</div>
                          <div className="text-sm font-bold font-mono text-foreground">{api.responseTime}ms</div>
                        </div>
                      )}

                      {api.responseSize && (
                        <div className="bg-muted/10 rounded-lg p-3 border border-border shadow-inner">
                          <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1">{t('responseSize')}</div>
                          <div className="text-sm font-bold font-mono text-foreground">{(api.responseSize / 1024).toFixed(2)}KB</div>
                        </div>
                      )}

                      {api.responseMimeType && (
                        <div className="bg-muted/10 rounded-lg p-3 border border-border shadow-inner col-span-2 md:col-span-1">
                          <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1">Content-Type</div>
                          <div className="font-mono text-xs text-foreground truncate" title={api.responseMimeType}>{api.responseMimeType}</div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Response Body Card */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between px-1">
                      <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">{t('responseBody')}</span>
                    </div>
                    {renderJson(api.responseBody, t('responseBody'), 'responseBody', true)}
                  </div>
                </TabsContent>

                {/* ------------------ TAB: Raw Data ------------------ */}
                <TabsContent value="raw" className="m-0 focus-visible:outline-none animate-in fade-in-30 duration-200">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between px-1">
                      <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">{t('fullHarEntryData')}</h4>
                      <Badge variant="outline" className="font-mono text-[10px] py-0">{t('rawFormat')}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground bg-muted/20 border border-border/50 p-3 rounded-lg leading-relaxed">
                      {t('harDescription')}
                    </p>
                    {loadingRawHar ? (
                      <div className="flex items-center justify-center py-12 border border-border rounded-lg bg-muted/10 shadow-inner animate-pulse">
                        <div className="text-center">
                          <div className="animate-spin rounded-full h-7 w-7 border-b-2 border-primary mx-auto mb-3"></div>
                          <p className="text-xs text-muted-foreground">{t('loadingRawData')}</p>
                        </div>
                      </div>
                    ) : (
                      renderJson(api.rawHarEntry, t('harData'))
                    )}
                  </div>
                </TabsContent>
              </div>
            </Tabs>
          </div>
        </div>
      </DialogContent>

      <AlertDialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <AlertDialogContent className="max-w-md border border-border bg-background text-foreground rounded-xl shadow-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base font-bold text-foreground">
              {tCommon('delete')}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs text-muted-foreground mt-1.5">
              {t('confirmDeleteApi')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 mt-4 flex justify-end">
            <AlertDialogCancel className="h-8.5 text-xs font-semibold cursor-pointer hover:bg-accent border-border">
              {tCommon('cancel')}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (onDelete && api) {
                  onDelete(api.id);
                  setDeleteConfirmOpen(false);
                  onOpenChange(false);
                }
              }}
              className="h-8.5 text-xs font-semibold bg-destructive text-destructive-foreground hover:bg-destructive/90 hover:scale-102 active:scale-98 transition-transform cursor-pointer"
            >
              {tCommon('delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Dialog>
  );
}
