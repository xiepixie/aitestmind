"use client";

import React, { useState, useMemo } from "react";
import { CapturedApi } from "@/types/har";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { getMethodVariant, getStatusColor } from "@/lib/utils/api-helpers";
import { useTranslations } from "next-intl";
import {
  Copy,
  Check,
  Search,
  Terminal,
  Globe,
  Clock,
  Database,
  FileText,
  Eye,
  Info,
  Layers,
  Sparkles,
} from "lucide-react";

interface ApiDetailDialogProps {
  api: CapturedApi | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ApiDetailDialog({ api, open, onOpenChange }: ApiDetailDialogProps) {
  const t = useTranslations("apiCapture");
  const tCommon = useTranslations("common");
  
  // UI States
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [headerSearch, setHeaderSearch] = useState("");
  const [requestPretty, setRequestPretty] = useState(true);
  const [responsePretty, setResponsePretty] = useState(true);

  // 过滤并记忆化 Header / 参数数据
  const filteredQueryParams = useMemo(() => {
    if (!api || !api.queryParams) return [];
    return Object.entries(api.queryParams).filter(
      ([key, value]) =>
        key.toLowerCase().includes(headerSearch.toLowerCase()) ||
        value.toLowerCase().includes(headerSearch.toLowerCase())
    );
  }, [api?.queryParams, headerSearch]);

  const filteredRequestHeaders = useMemo(() => {
    if (!api || !api.headers) return [];
    return Object.entries(api.headers).filter(
      ([key, value]) =>
        key.toLowerCase().includes(headerSearch.toLowerCase()) ||
        value.toLowerCase().includes(headerSearch.toLowerCase())
    );
  }, [api?.headers, headerSearch]);

  const filteredResponseHeaders = useMemo(() => {
    if (!api || !api.responseHeaders) return [];
    return Object.entries(api.responseHeaders).filter(
      ([key, value]) =>
        key.toLowerCase().includes(headerSearch.toLowerCase()) ||
        value.toLowerCase().includes(headerSearch.toLowerCase())
    );
  }, [api?.responseHeaders, headerSearch]);

  // Early return after all hooks are defined
  if (!api) return null;

  // cURL 命令生成
  const generateCurl = () => {
    let curl = `curl -X ${api.method} "${api.url}"`;
    
    if (api.headers && Object.keys(api.headers).length > 0) {
      Object.entries(api.headers).forEach(([key, value]) => {
        const escapedValue = value.replace(/"/g, '\\"');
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

  // 统一复制处理器
  const handleCopy = (text: string, key: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text).then(() => {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    });
  };

  // 格式化 JSON 显示
  const formatJson = (data: any, pretty: boolean) => {
    try {
      if (!pretty) {
        return typeof data === "string" ? data : JSON.stringify(data);
      }
      if (typeof data === "string") {
        return JSON.stringify(JSON.parse(data), null, 2);
      }
      return JSON.stringify(data, null, 2);
    } catch {
      return typeof data === "string" ? data : JSON.stringify(data);
    }
  };

  // 渲染过滤后的键值对列表（支持行级悬浮复制）
  const renderKeyValueList = (entries: [string, string][], emptyText: string, sectionKey: string) => {
    if (entries.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center py-6 text-muted-foreground">
          <Info className="w-5 h-5 mb-2 stroke-[1.5]" />
          <p className="text-xs">{emptyText}</p>
        </div>
      );
    }
    return (
      <div className="border border-border rounded-lg overflow-hidden bg-card text-card-foreground">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="bg-muted/50 border-b border-border text-muted-foreground">
              <th className="p-3 font-semibold w-1/3">{t('key')}</th>
              <th className="p-3 font-semibold w-2/3">{t('value')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {entries.map(([key, value]) => {
              const uniqueCopyKey = `${sectionKey}-${key}`;
              return (
                <tr key={key} className="hover:bg-accent/40 transition-colors group/row relative">
                  <td className="p-3 break-all font-medium text-foreground select-all border-r border-border font-mono">
                    {key}
                  </td>
                  <td className="p-3 break-all text-muted-foreground font-mono whitespace-pre-wrap select-all relative pr-12">
                    {value}
                    <button
                      onClick={() => handleCopy(value, uniqueCopyKey)}
                      className="opacity-0 group-hover/row:opacity-100 transition-all duration-200 absolute right-3 top-1/2 -translate-y-1/2 bg-background border border-border p-1.5 rounded hover:bg-accent hover:text-accent-foreground hover:scale-105 active:scale-95 shadow-sm cursor-pointer"
                      title={tCommon("copy")}
                    >
                      {copiedKey === uniqueCopyKey ? (
                        <Check className="w-3 h-3 text-green-500 animate-in fade-in zoom-in-50 duration-200" />
                      ) : (
                        <Copy className="w-3 h-3 text-muted-foreground" />
                      )}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  };

  // 获取特定 HTTP 方法的高保定样式颜色
  const getMethodBadgeStyle = (method: string) => {
    switch (method.toUpperCase()) {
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

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl w-[95vw] h-[85vh] overflow-hidden flex flex-col p-0 gap-0 border border-border shadow-2xl rounded-xl bg-background text-foreground focus:outline-none">
        
        {/* Dynamic & Beautiful Custom Top Header (pr-16 reserved for absolute Close button spacing) */}
        <DialogHeader className="p-5 pr-16 border-b border-border bg-muted/20 backdrop-blur-md relative">
          <div className="flex flex-col gap-3">
            {/* Row 1: Method Badge + Dynamic Copiable URL Title */}
            <div className="flex items-center gap-3">
              <Badge 
                variant="outline" 
                className={`text-xs px-3 py-1 font-bold font-mono border uppercase tracking-wider rounded-md ${getMethodBadgeStyle(api.method)}`}
              >
                {api.method}
              </Badge>
              <DialogTitle className="flex-1 font-mono text-sm font-semibold break-all text-foreground flex items-center gap-2 group">
                <span className="select-all line-clamp-1">{api.url}</span>
                <button
                  onClick={() => handleCopy(api.url, "url")}
                  className="p-1 hover:bg-accent hover:text-accent-foreground rounded transition-all hover:scale-105 active:scale-95 cursor-pointer"
                  title={t("copyUrl")}
                >
                  {copiedKey === "url" ? (
                    <Check className="w-3.5 h-3.5 text-green-500 animate-in fade-in zoom-in-50 duration-200" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-muted-foreground hover:text-foreground" />
                  )}
                </button>
              </DialogTitle>
            </div>

            {/* Row 2: HTTP Info & Status Ribbon */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted-foreground border-t border-border pt-2.5">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-border bg-card shadow-sm hover:border-border/85 transition-colors">
                <span className={`inline-block w-2.5 h-2.5 rounded-full animate-pulse ${getStatusColor(api.status)}`}></span>
                <span className="font-semibold">{t("statusCode")}:</span>
                <span className="font-mono text-foreground">{api.status} {api.statusText}</span>
              </span>
              
              <span className="inline-flex items-center gap-1 hover:text-foreground transition-colors">
                <Clock className="w-3.5 h-3.5" />
                <span>{t("duration")}:</span>
                <span className="font-mono font-medium text-foreground">{api.time.toFixed(0)}ms</span>
              </span>

              <span className="inline-flex items-center gap-1 hover:text-foreground transition-colors">
                <Database className="w-3.5 h-3.5" />
                <span>{t("size")}:</span>
                <span className="font-mono font-medium text-foreground">{(api.size / 1024).toFixed(2)} KB</span>
              </span>

              {api.resourceType && (
                <span className="inline-flex items-center gap-1 hover:scale-102 transition-transform">
                  <Layers className="w-3.5 h-3.5" />
                  <Badge variant="secondary" className="text-[10px] scale-95 font-semibold px-2 py-0">
                    {api.resourceType}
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
                {t("quickTools")}
              </h4>
              <div className="grid grid-cols-1 gap-2.5">
                <button
                  onClick={() => handleCopy(api.url, "url-left")}
                  className="flex items-center justify-between w-full px-3 py-2.5 text-xs font-medium text-left border rounded-lg bg-card text-foreground hover:bg-accent hover:text-accent-foreground border-border hover:border-border/80 hover:shadow-md hover:scale-[1.01] active:scale-[0.99] transition-all duration-200 group cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <Globe className="w-4 h-4 text-emerald-500 group-hover:animate-pulse" />
                    {t("copyUrl")}
                  </span>
                  {copiedKey === "url-left" ? (
                    <Check className="w-3.5 h-3.5 text-green-500 animate-in fade-in zoom-in-50 duration-200" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-muted-foreground group-hover:text-foreground transition-colors" />
                  )}
                </button>

                <button
                  onClick={() => handleCopy(generateCurl(), "curl")}
                  className="flex items-center justify-between w-full px-3 py-2.5 text-xs font-medium text-left border rounded-lg bg-muted text-foreground hover:bg-accent border-border hover:shadow-sm hover:scale-[1.01] active:scale-[0.99] transition-all duration-200 group font-mono cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <Terminal className="w-4 h-4 text-primary group-hover:translate-x-0.5 transition-transform" />
                    {t("copyCurl")}
                  </span>
                  {copiedKey === "curl" ? (
                    <Check className="w-3.5 h-3.5 text-green-500 animate-in fade-in zoom-in-50 duration-200" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-muted-foreground group-hover:text-foreground transition-colors" />
                  )}
                </button>
              </div>
            </div>

            {/* Request Health Metrics Grid */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-primary" />
                {t("insights")}
              </h4>
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-card border border-border/80 hover:border-primary/25 rounded-lg shadow-sm hover:shadow-md transition-all duration-350 text-card-foreground group/card">
                  <div className="text-[10px] font-bold text-muted-foreground uppercase group-hover/card:text-primary/70 transition-colors">{t("method")}</div>
                  <div className="text-sm font-mono font-semibold text-foreground mt-0.5">{api.method}</div>
                </div>
                
                <div className="p-3 bg-card border border-border/80 hover:border-primary/25 rounded-lg shadow-sm hover:shadow-md transition-all duration-350 text-card-foreground group/card">
                  <div className="text-[10px] font-bold text-muted-foreground uppercase group-hover/card:text-primary/70 transition-colors">{t("status")}</div>
                  <div className="text-sm font-mono font-semibold text-foreground mt-0.5">{api.status}</div>
                </div>

                <div className="p-3 bg-card border border-border/80 hover:border-primary/25 rounded-lg shadow-sm hover:shadow-md transition-all duration-350 text-card-foreground group/card">
                  <div className="text-[10px] font-bold text-muted-foreground uppercase group-hover/card:text-primary/70 transition-colors">{t("latency")}</div>
                  <div className="text-sm font-mono font-semibold text-foreground mt-0.5">{api.time.toFixed(0)} ms</div>
                </div>

                <div className="p-3 bg-card border border-border/80 hover:border-primary/25 rounded-lg shadow-sm hover:shadow-md transition-all duration-350 text-card-foreground group/card">
                  <div className="text-[10px] font-bold text-muted-foreground uppercase group-hover/card:text-primary/70 transition-colors">{t("size")}</div>
                  <div className="text-sm font-mono font-semibold text-foreground mt-0.5">{(api.size / 1024).toFixed(2)} KB</div>
                </div>

                <div className="col-span-2 p-3 bg-card border border-border/80 hover:border-primary/25 rounded-lg shadow-sm hover:shadow-md transition-all duration-350 text-card-foreground group/card">
                  <div className="text-[10px] font-bold text-muted-foreground uppercase group-hover/card:text-primary/70 transition-colors">
                    {t("contentTypeLabel").replace(":", "")}
                  </div>
                  <div className="text-xs font-mono font-medium text-foreground mt-1 truncate" title={api.mimeType}>
                    {api.mimeType || "N/A"}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Interactive Content Hub (col-span-8) */}
          <div className="lg:col-span-8 p-5 flex flex-col overflow-hidden">
            <Tabs defaultValue="headers" className="flex-1 overflow-hidden flex flex-col">
              
              {/* Sleek & Premium Custom Tab Bar */}
              <div className="flex items-center justify-between border-b border-border pb-3">
                <TabsList className="bg-muted p-1 rounded-lg">
                  <TabsTrigger 
                    value="headers" 
                    className="data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm px-4 py-1.5 text-xs font-medium transition-all text-muted-foreground hover:text-foreground/80 cursor-pointer"
                  >
                    {t("headers")}
                  </TabsTrigger>
                  <TabsTrigger 
                    value="request" 
                    className="data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm px-4 py-1.5 text-xs font-medium transition-all text-muted-foreground hover:text-foreground/80 cursor-pointer"
                  >
                    {t("requestBody")}
                  </TabsTrigger>
                  <TabsTrigger 
                    value="response" 
                    className="data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm px-4 py-1.5 text-xs font-medium transition-all text-muted-foreground hover:text-foreground/80 cursor-pointer"
                  >
                    {t("responseBody")}
                  </TabsTrigger>
                  <TabsTrigger 
                    value="preview" 
                    className="data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm px-4 py-1.5 text-xs font-medium transition-all text-muted-foreground hover:text-foreground/80 cursor-pointer"
                  >
                    {t("livePreview")}
                  </TabsTrigger>
                </TabsList>
              </div>

              {/* Scrollable Content Container */}
              <div className="flex-1 overflow-y-auto mt-4 pr-1">
                
                {/* ------------------ TAB: Headers ------------------ */}
                <TabsContent value="headers" className="space-y-6 mt-0 focus-visible:outline-none animate-in fade-in-30 duration-200">
                  
                  {/* Real-time Search Box inside Headers */}
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/80" />
                    <input
                      type="text"
                      placeholder={t("searchPlaceholder")}
                      value={headerSearch}
                      onChange={(e) => setHeaderSearch(e.target.value)}
                      className="w-full pl-9 pr-10 py-2 text-xs bg-background text-foreground border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/60 placeholder:text-muted-foreground/60 transition-all duration-300 font-sans"
                    />
                    {headerSearch && (
                      <button
                        onClick={() => setHeaderSearch("")}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                      >
                        {t("clear")}
                      </button>
                    )}
                  </div>

                  {/* Block 1: General Info (Always present, unaffected by search for reliability) */}
                  {!headerSearch && (
                    <div className="space-y-2 animate-in fade-in-30 duration-300">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        {t("general")}
                      </h3>
                      <div className="space-y-2 bg-muted/20 border border-border/50 p-4 rounded-lg">
                        <div className="grid grid-cols-4 gap-4 text-xs hover:bg-muted/10 transition-colors p-1 rounded">
                          <div className="font-semibold text-muted-foreground">{t("requestUrl")}</div>
                          <div className="col-span-3 break-all font-mono text-foreground select-all">{api.url}</div>
                        </div>
                        <div className="grid grid-cols-4 gap-4 text-xs hover:bg-muted/10 transition-colors p-1 rounded">
                          <div className="font-semibold text-muted-foreground">{t("requestMethod")}</div>
                          <div className="col-span-3 font-mono text-foreground">{api.method}</div>
                        </div>
                        <div className="grid grid-cols-4 gap-4 text-xs hover:bg-muted/10 transition-colors p-1 rounded">
                          <div className="font-semibold text-muted-foreground">{t("statusCode")}</div>
                          <div className="col-span-3 font-mono text-foreground">{api.status} {api.statusText}</div>
                        </div>
                        <div className="grid grid-cols-4 gap-4 text-xs hover:bg-muted/10 transition-colors p-1 rounded">
                          <div className="font-semibold text-muted-foreground">{t("contentTypeLabel")}</div>
                          <div className="col-span-3 font-mono text-foreground">{api.mimeType || "N/A"}</div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Block 2: Query Parameters */}
                  {(Object.keys(api.queryParams || {}).length > 0 || headerSearch) && (
                    <div className="space-y-2">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center justify-between">
                        <span>{t("queryParams")}</span>
                        {headerSearch && (
                          <span className="text-[10px] normal-case bg-muted text-muted-foreground px-2 py-0.5 rounded">
                            {filteredQueryParams.length} {t("matches")}
                          </span>
                        )}
                      </h3>
                      {renderKeyValueList(filteredQueryParams, t("noMatchingParams"), "query")}
                    </div>
                  )}

                  {/* Block 3: Request Headers */}
                  <div className="space-y-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center justify-between">
                      <span>{t("requestHeaders")}</span>
                      {headerSearch && (
                        <span className="text-[10px] normal-case bg-muted text-muted-foreground px-2 py-0.5 rounded">
                          {filteredRequestHeaders.length} {t("matches")}
                        </span>
                      )}
                    </h3>
                    {renderKeyValueList(filteredRequestHeaders, t("noMatchingRequestHeaders"), "req-header")}
                  </div>

                  {/* Block 4: Response Headers */}
                  {(api.responseHeaders && Object.keys(api.responseHeaders).length > 0) && (
                    <div className="space-y-2">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center justify-between">
                        <span>{t("responseHeaders")}</span>
                        {headerSearch && (
                          <span className="text-[10px] normal-case bg-muted text-muted-foreground px-2 py-0.5 rounded">
                            {filteredResponseHeaders.length} {t("matches")}
                          </span>
                        )}
                      </h3>
                      {renderKeyValueList(filteredResponseHeaders, t("noMatchingResponseHeaders"), "res-header")}
                    </div>
                  )}
                </TabsContent>

                {/* ------------------ TAB: Request Body ------------------ */}
                <TabsContent value="request" className="mt-0 focus-visible:outline-none animate-in fade-in-30 duration-200">
                  {api.requestBody ? (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                          {t("requestBody")}
                        </h3>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setRequestPretty(!requestPretty)}
                            className="px-2.5 py-1 text-[10px] font-semibold border rounded bg-card border-border hover:bg-accent hover:text-accent-foreground hover:scale-105 active:scale-95 transition-all duration-200 shadow-sm text-foreground cursor-pointer"
                          >
                            {requestPretty ? t("raw") : t("pretty")}
                          </button>
                          
                          <button
                            onClick={() => handleCopy(formatJson(api.requestBody, requestPretty), "requestBody")}
                            className="p-1.5 border rounded bg-card border-border hover:bg-accent hover:text-accent-foreground hover:scale-105 active:scale-95 transition-all duration-200 shadow-sm cursor-pointer"
                            title={t('copyBody')}
                          >
                            {copiedKey === "requestBody" ? (
                              <Check className="w-3.5 h-3.5 text-green-500 animate-in fade-in zoom-in-50 duration-200" />
                            ) : (
                              <Copy className="w-3.5 h-3.5 text-muted-foreground" />
                            )}
                          </button>
                        </div>
                      </div>

                      <div className="relative group">
                        <pre className="p-4 bg-muted/60 text-foreground border border-border rounded-lg text-xs overflow-auto max-h-[48vh] font-mono leading-relaxed shadow-inner select-all">
                          {formatJson(api.requestBody, requestPretty)}
                        </pre>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center py-20 text-muted-foreground border border-dashed border-border rounded-lg bg-muted/10">
                      <Terminal className="w-10 h-10 mb-3 stroke-[1.2] text-muted-foreground/60" />
                      <p className="text-xs font-medium">{t("noRequestPayload")}</p>
                    </div>
                  )}
                </TabsContent>

                {/* ------------------ TAB: Response Body ------------------ */}
                <TabsContent value="response" className="mt-0 focus-visible:outline-none animate-in fade-in-30 duration-200">
                  {api.responseBody ? (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                          {t("responseBody")}
                        </h3>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setResponsePretty(!responsePretty)}
                            className="px-2.5 py-1 text-[10px] font-semibold border rounded bg-card border-border hover:bg-accent hover:text-accent-foreground hover:scale-105 active:scale-95 transition-all duration-200 shadow-sm text-foreground cursor-pointer"
                          >
                            {responsePretty ? t("raw") : t("pretty")}
                          </button>
                          
                          <button
                            onClick={() => handleCopy(formatJson(api.responseBody, responsePretty), "responseBody")}
                            className="p-1.5 border rounded bg-card border-border hover:bg-accent hover:text-accent-foreground hover:scale-105 active:scale-95 transition-all duration-200 shadow-sm cursor-pointer"
                            title={t('copyBody')}
                          >
                            {copiedKey === "responseBody" ? (
                              <Check className="w-3.5 h-3.5 text-green-500 animate-in fade-in zoom-in-50 duration-200" />
                            ) : (
                              <Copy className="w-3.5 h-3.5 text-muted-foreground" />
                            )}
                          </button>
                        </div>
                      </div>

                      <div className="relative group">
                        <pre className="p-4 bg-muted/60 text-foreground border border-border rounded-lg text-xs overflow-auto max-h-[48vh] font-mono leading-relaxed shadow-inner select-all">
                          {formatJson(api.responseBody, responsePretty)}
                        </pre>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center py-20 text-muted-foreground border border-dashed border-border rounded-lg bg-muted/10">
                      <Terminal className="w-10 h-10 mb-3 stroke-[1.2] text-muted-foreground/60" />
                      <p className="text-xs font-medium">{t("noResponsePayload")}</p>
                    </div>
                  )}
                </TabsContent>

                {/* ------------------ TAB: Preview ------------------ */}
                <TabsContent value="preview" className="mt-0 focus-visible:outline-none animate-in fade-in-30 duration-200">
                  {api.responseBody ? (
                    <div className="space-y-3">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        {t("livePreview")}
                      </h3>
                      <div className="border border-border rounded-lg overflow-hidden bg-card shadow-sm">
                        {api.mimeType?.includes("json") ? (
                          <pre className="p-4 text-xs font-mono text-foreground overflow-auto max-h-[48vh] leading-relaxed bg-muted/10 select-all">
                            {formatJson(api.responseBody, true)}
                          </pre>
                        ) : api.mimeType?.includes("html") ? (
                          <iframe
                            srcDoc={typeof api.responseBody === "string" ? api.responseBody : JSON.stringify(api.responseBody)}
                            className="w-full h-[45vh] bg-background border-0"
                            title={t('htmlPreview')}
                            sandbox="allow-same-origin"
                          />
                        ) : (
                          <pre className="p-4 text-xs font-mono text-foreground overflow-auto max-h-[48vh] leading-relaxed bg-muted/10 select-all">
                            {typeof api.responseBody === "string" 
                              ? api.responseBody 
                              : JSON.stringify(api.responseBody)}
                          </pre>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center py-20 text-muted-foreground border border-dashed border-border rounded-lg bg-muted/10">
                      <Eye className="w-10 h-10 mb-3 stroke-[1.2] text-muted-foreground/60" />
                      <p className="text-xs font-medium">{t("noPreviewableContent")}</p>
                    </div>
                  )}
                </TabsContent>
              </div>
            </Tabs>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
