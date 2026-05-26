"use client";

import { useState, useMemo } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { 
  Trash2, 
  Save, 
  Check, 
  Search, 
  Eye, 
  X, 
  Clock, 
  Database, 
  Layers, 
  Sparkles,
  CheckSquare,
  Square
} from "lucide-react";
import { CapturedApi } from "@/types/har";
import { formatTime, formatSize, getMethodVariant, isStaticResource } from "@/lib/utils/api-helpers";
import { useTranslations } from "next-intl";
import { useToast } from "@/hooks/use-toast";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface ApiListProps {
  apis: CapturedApi[];
  onDelete: (index: number) => void;
  onDeleteSelected?: (apiIds: string[]) => void;
  onClearAll?: () => void;
  onViewDetail?: (api: CapturedApi, index: number) => void;
  onBatchSave?: (apis: CapturedApi[]) => void;
}

type FilterType = "all" | "xhr";

export function ApiList({ 
  apis, 
  onDelete, 
  onDeleteSelected, 
  onClearAll, 
  onViewDetail, 
  onBatchSave 
}: ApiListProps) {
  const t = useTranslations('apiCapture');
  const tCommon = useTranslations('common');
  const { toast } = useToast();
  const [filterType, setFilterType] = useState<FilterType>("xhr");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [searchKeyword, setSearchKeyword] = useState<string>("");

  // AlertDialog State Mappings
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmType, setConfirmType] = useState<"single" | "batch" | "clearAll">("single");
  const [targetIndex, setTargetIndex] = useState<number | null>(null);

  // 过滤和排序API列表
  const filteredApis = useMemo(() => {
    let filtered = apis;
    
    // 过滤类型
    if (filterType !== "all") {
      // 只显示 fetch/XHR 类型的请求
      filtered = filtered.filter(api => {
        const type = api.resourceType?.toLowerCase();
        return type === "xhr" || type === "fetch";
      });
    }
    
    // 关键字过滤
    if (searchKeyword.trim()) {
      const keyword = searchKeyword.toLowerCase().trim();
      filtered = filtered.filter(api => {
        return (
          api.path.toLowerCase().includes(keyword) ||
          api.method.toLowerCase().includes(keyword) ||
          api.status.toString().includes(keyword) ||
          api.statusText.toLowerCase().includes(keyword)
        );
      });
    }
    
    // 按时间倒序排序（最新的在最上面）
    return [...filtered].sort((a, b) => {
      return new Date(b.startedDateTime).getTime() - new Date(a.startedDateTime).getTime();
    });
  }, [apis, filterType, searchKeyword]);

  // 选中的API列表
  const selectedApis = useMemo(() => {
    return apis.filter(api => selectedIds.has(api.id));
  }, [apis, selectedIds]);

  // 全选/取消全选
  const handleSelectAll = () => {
    if (selectedIds.size === filteredApis.length && filteredApis.length > 0) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredApis.map(api => api.id)));
    }
  };

  // 切换单个选择
  const handleToggleSelect = (apiId: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(apiId)) {
      newSelected.delete(apiId);
    } else {
      newSelected.add(apiId);
    }
    setSelectedIds(newSelected);
  };

  // 批量保存（支持保存选中或保存全部）
  const handleBatchSave = () => {
    if (!onBatchSave) return;
    if (selectedApis.length > 0) {
      onBatchSave(selectedApis);
    } else {
      // 如果没有选择任何项，默认保存当前过滤后的所有 API
      onBatchSave(filteredApis);
    }
  };

  // 快捷保存单条 API 到仓库
  const handleSaveSingle = (api: CapturedApi) => {
    if (onBatchSave) {
      onBatchSave([api]);
    }
  };

  // 单个删除点击触发
  const handleDeleteSingleClick = (index: number) => {
    setConfirmType("single");
    setTargetIndex(index);
    setConfirmOpen(true);
  };

  // 批量删除选中的 API 点击触发
  const handleDeleteSelectedClick = () => {
    if (!onDeleteSelected || selectedIds.size === 0) return;
    setConfirmType("batch");
    setConfirmOpen(true);
  };

  // 清空全部点击触发
  const handleClearAllClick = () => {
    if (!onClearAll) return;
    setConfirmType("clearAll");
    setConfirmOpen(true);
  };

  // 统一确认动作执行器
  const handleConfirmAction = () => {
    if (confirmType === "batch" && onDeleteSelected) {
      onDeleteSelected(Array.from(selectedIds));
      setSelectedIds(new Set());
      toast({
        variant: "success",
        title: t('deleteSuccess'),
        description: t('itemsDeleted'),
      });
    } else if (confirmType === "single" && targetIndex !== null) {
      onDelete(targetIndex);
      toast({
        variant: "success",
        title: t('deleteSuccess'),
        description: t('itemDeleted'),
      });
    } else if (confirmType === "clearAll" && onClearAll) {
      onClearAll();
      toast({
        variant: "success",
        title: t('clearAllSuccess'),
        description: t('allCleared'),
      });
    }
    setConfirmOpen(false);
    setTargetIndex(null);
  };

  // 是否全选
  const isAllSelected = filteredApis.length > 0 && filteredApis.every(api => selectedIds.has(api.id));

  return (
    <Card className="border-border shadow-md rounded-xl overflow-hidden bg-background text-foreground">
      
      {/* 头部：标题与主筛选栏 */}
      <CardHeader className="p-5 border-b border-border bg-muted/20">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <CardTitle className="text-lg font-bold flex items-center gap-2">
              <span>{t('recordedAPIs')}</span>
              <Badge variant="secondary" className="font-mono text-xs px-2 py-0.5 rounded-full">
                {filteredApis.length} / {apis.length}
              </Badge>
            </CardTitle>
            <CardDescription className="text-xs mt-1 text-muted-foreground">
              {t('capturedRequests')}
            </CardDescription>
          </div>

          {/* 右侧筛选 tabs 及搜索栏 */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Smooth Tab Pills */}
            <div className="bg-muted p-1 rounded-lg flex items-center gap-0.5 border border-border/50">
              <button
                type="button"
                onClick={() => setFilterType("xhr")}
                className={`
                  px-3.5 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer
                  ${filterType === "xhr"
                    ? 'bg-background text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground/80'
                  }
                `}
              >
                Fetch/XHR
              </button>
              <button
                type="button"
                onClick={() => setFilterType("all")}
                className={`
                  px-3.5 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer
                  ${filterType === "all"
                    ? 'bg-background text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground/80'
                  }
                `}
              >
                {tCommon('all')}
              </button>
            </div>

            {/* Keyword Search */}
            <div className="relative min-w-[200px] flex-1 md:flex-initial">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground/80" />
              <Input
                type="text"
                placeholder={tCommon('search')}
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
                className="pl-8.5 pr-8 h-8.5 text-xs bg-background border-border rounded-lg focus:ring-primary/20 focus:border-primary/60 placeholder:text-muted-foreground/60 transition-all duration-300 font-sans"
              />
              {searchKeyword && (
                <button
                  onClick={() => setSearchKeyword("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* 智能变形批量工具栏 (Morphing Toolbar) */}
        {filteredApis.length > 0 && (
          <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 bg-muted/40 rounded-xl border border-border/50 animate-in fade-in duration-300">
            
            {/* 左侧：多选控制状态 */}
            <div className="flex items-center gap-3">
              <button
                onClick={handleSelectAll}
                className="flex items-center gap-2 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              >
                {isAllSelected ? (
                  <CheckSquare className="h-4.5 w-4.5 text-primary" />
                ) : (
                  <Square className="h-4.5 w-4.5" />
                )}
                <span>{t('selectAll')}</span>
              </button>

              {selectedIds.size > 0 && (
                <span className="text-xs text-primary font-semibold">
                  · {t('selected')} {selectedIds.size} {t('items')}
                </span>
              )}
            </div>

            {/* 右侧：功能按钮组（按多选状态自动变形展示，绝不隐藏入口！） */}
            <div className="flex items-center gap-2">
              {selectedIds.size > 0 ? (
                <>
                  <Button
                    size="sm"
                    onClick={handleBatchSave}
                    className="h-8 text-xs hover:scale-103 active:scale-97 transition-all cursor-pointer font-semibold shadow"
                    disabled={!onBatchSave}
                  >
                    <Save className="h-3.5 w-3.5 mr-1.5" />
                    {t('saveSelectedToRepository', { count: selectedIds.size })}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setSelectedIds(new Set())}
                    className="h-8 text-xs hover:bg-accent border-border cursor-pointer"
                  >
                    {t('deselectAll')}
                  </Button>
                  {onDeleteSelected && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={handleDeleteSelectedClick}
                      className="h-8 text-xs text-destructive border-border hover:bg-destructive/10 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5 mr-1.5" />
                      {t('clearSelected')}
                    </Button>
                  )}
                </>
              ) : (
                <>
                  <Button
                    size="sm"
                    onClick={handleBatchSave}
                    className="h-8 text-xs hover:scale-103 active:scale-97 transition-all cursor-pointer font-semibold shadow"
                    disabled={!onBatchSave}
                  >
                    <Save className="h-3.5 w-3.5 mr-1.5" />
                    {t('saveAllToRepository')} ({filteredApis.length})
                  </Button>
                  {/* 全部清理按钮 */}
                  {apis.length > 0 && onClearAll && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={handleClearAllClick}
                      className="h-7 px-3 text-xs text-destructive border-border hover:bg-destructive/10 cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3 mr-1" />
                      {t('clearAll')}
                    </Button>
                  )}
                </>
              )}
            </div>
          </div>
        )}
      </CardHeader>

      {/* 内容区域：Sleek Chrome-DevTools-Style Compact Table List */}
      <CardContent className="p-0 max-h-[600px] overflow-y-auto">
        {filteredApis.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-muted-foreground bg-muted/5">
            <Layers className="h-10 w-10 mb-3 stroke-[1.2] text-muted-foreground/60" />
            <p className="text-xs font-medium">
              {apis.length === 0 
                ? t('startRecordingTip') 
                : t('noFilteredApis')}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-border/60">
            {filteredApis.map((api, index) => {
              const originalIndex = apis.indexOf(api);
              const isSelected = selectedIds.has(api.id);
              
              return (
                <div 
                  key={api.id || index} 
                  className={`
                    group relative flex items-center justify-between p-3.5 pl-4 hover:bg-accent/40 transition-colors
                    ${isSelected ? 'bg-primary/5 hover:bg-primary/8 bg-opacity-30' : ''}
                  `}
                >
                  
                  {/* Left Section: Checkbox + HTTP Info + Endpoint Path */}
                  <div className="flex items-center gap-3.5 min-w-0 flex-1 pr-4">
                    {/* Checkbox */}
                    <div className="flex items-center shrink-0">
                      <Checkbox
                        checked={isSelected}
                        onCheckedChange={() => handleToggleSelect(api.id)}
                        className="data-[state=checked]:bg-primary"
                      />
                    </div>

                    {/* Method Badge */}
                    <div className="shrink-0 w-16">
                      <Badge 
                        variant={getMethodVariant(api.method)}
                        className="text-[10px] scale-95 font-bold font-mono tracking-wider w-full text-center block"
                      >
                        {api.method}
                      </Badge>
                    </div>

                    {/* Status Dot */}
                    <div className="shrink-0 flex items-center">
                      <span className={`inline-block w-2.5 h-2.5 rounded-full ${
                        api.status >= 200 && api.status < 300 ? 'bg-emerald-500' :
                        api.status >= 300 && api.status < 400 ? 'bg-blue-500' :
                        api.status >= 400 && api.status < 500 ? 'bg-amber-500' :
                        api.status >= 500 ? 'bg-destructive' : 'bg-muted-foreground'
                      }`} title={`${api.status} ${api.statusText}`}></span>
                    </div>

                    {/* Path Name (DevTools Compact Font style) */}
                    <div className="flex-1 min-w-0">
                      <div className="font-mono text-xs font-semibold text-foreground select-all truncate break-all leading-normal">
                        {api.path}
                      </div>
                      
                      {/* Sub row with details (Time, Size, Date, Labels) */}
                      <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 mt-1 text-[10px] text-muted-foreground font-sans">
                        <span className="font-medium text-foreground/80">{api.status} {api.statusText}</span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3 text-muted-foreground/60" />
                          {api.time.toFixed(0)}ms
                        </span>
                        <span className="flex items-center gap-1">
                          <Database className="w-3 h-3 text-muted-foreground/60" />
                          {formatSize(api.size)}
                        </span>
                        <span>{formatTime(api.startedDateTime)}</span>
                        {api.resourceType && api.resourceType !== 'other' && (
                          <Badge variant="outline" className="text-[9px] px-1 py-0 scale-95 uppercase text-muted-foreground font-semibold">
                            {api.resourceType}
                          </Badge>
                        )}
                        {isStaticResource(api) && (
                          <Badge variant="secondary" className="text-[9px] px-1 py-0 scale-95 font-semibold text-muted-foreground bg-muted/60">
                            {t('staticResource')}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right Section: Compact Icon Buttons on Hover */}
                  <div className="flex items-center gap-1 shrink-0 ml-4 opacity-0 group-hover:opacity-100 pointer-events-none group-hover:pointer-events-auto transition-opacity duration-200">
                    {onBatchSave && (
                      <Button 
                        size="icon" 
                        variant="ghost"
                        onClick={() => handleSaveSingle(api)}
                        className="h-8 w-8 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors cursor-pointer animate-in fade-in zoom-in-95 duration-150"
                        title={t('saveSingleToRepository')}
                      >
                        <Save className="h-4 w-4" />
                      </Button>
                    )}
                    
                    {onViewDetail && (
                      <Button 
                        size="icon" 
                        variant="ghost"
                        onClick={() => onViewDetail(api, originalIndex)}
                        className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer animate-in fade-in zoom-in-95 duration-150"
                        title={t('viewDetails')}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                    )}

                    <Button 
                      size="icon" 
                      variant="ghost"
                      onClick={() => handleDeleteSingleClick(originalIndex)}
                      className="h-8 w-8 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors cursor-pointer animate-in fade-in zoom-in-95 duration-150"
                      title={t('delete')}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>

                </div>
              );
            })}
          </div>
        )}
      </CardContent>

      {/* Unified, Premium Confirmation Modal */}
      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent className="max-w-md border border-border bg-background text-foreground rounded-xl shadow-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base font-bold text-foreground">
              {confirmType === "batch" 
                ? t('clearSelected') 
                : confirmType === "clearAll" 
                ? t('clearAll') 
                : tCommon('delete')}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs text-muted-foreground mt-1.5">
              {confirmType === "batch"
                ? t('batchDeleteConfirm', { count: selectedIds.size })
                : confirmType === "clearAll"
                ? t('clearConfirm')
                : t('deleteConfirm')
              }
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 mt-4 flex justify-end">
            <AlertDialogCancel className="h-8.5 text-xs font-semibold cursor-pointer hover:bg-accent border-border">
              {tCommon('cancel')}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmAction}
              className="h-8.5 text-xs font-semibold bg-destructive text-destructive-foreground hover:bg-destructive/90 hover:scale-102 active:scale-98 transition-transform cursor-pointer"
            >
              {tCommon('delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

    </Card>
  );
}
