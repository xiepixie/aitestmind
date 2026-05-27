'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { useEffect, useState } from "react";
import type { PlatformSettings } from "@/types/platform-settings";
import { useTranslations } from "next-intl";
import { Eye, EyeOff, Copy, ChevronDown, ChevronRight } from "lucide-react";

export default function SettingsPage() {
  const { toast } = useToast();
  const t = useTranslations('settings');
  const tCommon = useTranslations('common');
  const [loading, setLoading] = useState(false);
  const [testingLogin, setTestingLogin] = useState(false);
  
  // 环境配置
  const [baseUrl, setBaseUrl] = useState('');
  
  // 认证Token配置
  const [authTokenEnabled, setAuthTokenEnabled] = useState(false);
  const [authTokenKey, setAuthTokenKey] = useState('Authorization');
  const [authTokenValue, setAuthTokenValue] = useState('');
  const [showTokenValue, setShowTokenValue] = useState(false);

  // Token 自动获取配置
  const [tokenLoginApiUrl, setTokenLoginApiUrl] = useState('');
  const [tokenLoginMethod, setTokenLoginMethod] = useState('POST');
  const [tokenLoginRequestHeaders, setTokenLoginRequestHeaders] = useState('{}');
  const [tokenLoginRequestBody, setTokenLoginRequestBody] = useState('{}');
  const [tokenResponsePath, setTokenResponsePath] = useState('');
  const [tokenUpdatedAt, setTokenUpdatedAt] = useState<string>('');
  const [testingTokenLogin, setTestingTokenLogin] = useState(false);
  const [showTokenAutoFetch, setShowTokenAutoFetch] = useState(false);

  // Session配置
  const [sessionEnabled, setSessionEnabled] = useState(false);
  const [loginApiUrl, setLoginApiUrl] = useState('');
  const [loginMethod, setLoginMethod] = useState('POST');
  const [loginRequestHeaders, setLoginRequestHeaders] = useState('{}');
  const [loginRequestBody, setLoginRequestBody] = useState('{}');
  const [sessionCookies, setSessionCookies] = useState('');
  const [sessionUpdatedAt, setSessionUpdatedAt] = useState<string>('');

  // 请求头过滤配置
  const [allowedHeaders, setAllowedHeaders] = useState('');

  // 加载设置
  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      // 使用新的 settings API
      const response = await fetch('/api/settings');
      const result = await response.json();
      
      if (result.success && result.settings) {
        const settings = result.settings;
        
        // 环境配置
        setBaseUrl(settings.baseUrl || '');
        setAuthTokenEnabled(settings.authTokenEnabled || false);
        setAuthTokenKey(settings.authTokenKey || 'Authorization');
        setAuthTokenValue(settings.authTokenValue || '');
        setTokenLoginApiUrl(settings.tokenLoginApiUrl || '');
        setTokenLoginMethod(settings.tokenLoginMethod || 'POST');
        setTokenLoginRequestHeaders(JSON.stringify(settings.tokenLoginRequestHeaders || {}, null, 2));
        setTokenLoginRequestBody(JSON.stringify(settings.tokenLoginRequestBody || {}, null, 2));
        setTokenResponsePath(settings.tokenResponsePath || '');
        setTokenUpdatedAt(settings.tokenUpdatedAt ? new Date(settings.tokenUpdatedAt).toLocaleString('zh-CN') : '');
        if (settings.tokenLoginApiUrl) setShowTokenAutoFetch(true);
        setSessionEnabled(settings.sessionEnabled || false);
        setLoginApiUrl(settings.loginApiUrl || '');
        setLoginMethod(settings.loginMethod || 'POST');
        setLoginRequestHeaders(JSON.stringify(settings.loginRequestHeaders || {}, null, 2));
        setLoginRequestBody(JSON.stringify(settings.loginRequestBody || {}, null, 2));
        setSessionCookies(settings.sessionCookies || '');
        setSessionUpdatedAt(settings.sessionUpdatedAt ? new Date(settings.sessionUpdatedAt).toLocaleString('zh-CN') : '');
        
        // 请求头过滤配置
        setAllowedHeaders(settings.allowedHeaders || '');
      }
    } catch (error) {
      console.error('Error loading settings:', error);
      toast({
        title: t('toast.loadFailed'),
        description: t('toast.loadFailedDesc'),
        variant: 'destructive',
      });
    }
  };

  const handleSave = async () => {
    try {
      setLoading(true);

      // 验证JSON格式
      let parsedHeaders = {};
      let parsedBody = {};
      let parsedTokenHeaders = {};
      let parsedTokenBody = {};
      
      try {
        parsedHeaders = JSON.parse(loginRequestHeaders);
      } catch (e) {
        toast({
          title: t('toast.jsonError'),
          description: t('toast.loginHeadersError'),
          variant: 'destructive',
          duration: 5000,
        });
        return;
      }
      
      try {
        parsedBody = JSON.parse(loginRequestBody);
      } catch (e) {
        toast({
          title: t('toast.jsonError'),
          description: t('toast.loginBodyError'),
          variant: 'destructive',
          duration: 5000,
        });
        return;
      }

      try {
        parsedTokenHeaders = JSON.parse(tokenLoginRequestHeaders);
      } catch (e) {
        toast({
          title: t('toast.jsonError'),
          description: t('toast.loginHeadersError'),
          variant: 'destructive',
          duration: 5000,
        });
        return;
      }

      try {
        parsedTokenBody = JSON.parse(tokenLoginRequestBody);
      } catch (e) {
        toast({
          title: t('toast.jsonError'),
          description: t('toast.loginBodyError'),
          variant: 'destructive',
          duration: 5000,
        });
        return;
      }

      const response = await fetch('/api/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          // 环境配置
          baseUrl,
          authTokenEnabled,
          authTokenKey,
          authTokenValue,
          tokenLoginApiUrl,
          tokenLoginMethod,
          tokenLoginRequestHeaders: parsedTokenHeaders,
          tokenLoginRequestBody: parsedTokenBody,
          tokenResponsePath,
          sessionEnabled,
          loginApiUrl,
          loginMethod,
          loginRequestHeaders: parsedHeaders,
          loginRequestBody: parsedBody,
          
          // 请求头过滤配置
          allowedHeaders,
        }),
      });

      const result = await response.json();

      if (result.success) {
        // 构建详细的保存信息
        const configDetails = [];
        
        if (baseUrl) {
          configDetails.push(t('toast.baseUrlSaved', { url: baseUrl }));
        }
        
        if (authTokenEnabled) {
          configDetails.push(t('toast.tokenEnabled'));
        }
        
        if (sessionEnabled) {
          configDetails.push(t('toast.sessionEnabled'));
          if (sessionCookies) {
            configDetails.push(t('toast.sessionSaved', { time: new Date(sessionUpdatedAt || '').toLocaleString() }));
          }
        }
        
        const description = configDetails.length > 0 
          ? configDetails.join('\n')
          : t('toast.settingsUpdated');
        
        toast({
          title: t('toast.saveSuccess'),
          description: description,
          variant: 'success',
          duration: 5000,
        });
      } else {
        throw new Error(result.error);
      }
    } catch (error) {
      console.error('Error saving settings:', error);
      toast({
        title: t('toast.saveFailed'),
        description: t('toast.saveFailedDesc', { error: error instanceof Error ? error.message : 'Unknown error' }),
        variant: 'destructive',
        duration: 5000,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleTestLogin = async () => {
    try {
      setTestingLogin(true);
      
      const response = await fetch('/api/platform-settings/test-login', {
        method: 'POST',
      });

      const result = await response.json();

      if (result.success) {
        const cookieInfo = result.data;
        
        // 构建Cookie摘要信息
        const cookieSummary = cookieInfo.cookies.map((cookie: string, idx: number) => {
          const [name] = cookie.split('=');
          return `  ${idx + 1}. ${name}`;
        }).join('\n');
        
        toast({
          title: t('toast.loginTestSuccess'),
          description: t('toast.loginTestSuccessDesc', { count: cookieInfo.cookieCount, summary: cookieSummary }),
          variant: 'success',
          duration: 6000,
        });
        
        // 重新加载设置以显示新的session信息
        await loadSettings();
      } else {
        // 显示详细的调试信息
        console.error('测试登录失败:', result);
        
        let errorMessage = result.error || 'Unknown error';
        
        if (result.debug) {
          console.log('调试信息:', result.debug);
          errorMessage += `\n\n${result.debug.hint}`;
        }
        
        toast({
          title: t('toast.loginTestFailed'),
          description: errorMessage,
          variant: 'destructive',
          duration: 8000,
        });
      }
    } catch (error) {
      console.error('Error testing login:', error);
      toast({
        title: t('toast.testException'),
        description: t('toast.testExceptionDesc', { error: error instanceof Error ? error.message : 'Unknown error' }),
        variant: 'destructive',
      });
    } finally {
      setTestingLogin(false);
    }
  };

  const handleTestTokenLogin = async () => {
    try {
      setTestingTokenLogin(true);
      
      const response = await fetch('/api/platform-settings/test-token-login', {
        method: 'POST',
      });

      const result = await response.json();

      if (result.success) {
        toast({
          title: t('toast.tokenLoginSuccess'),
          variant: 'success',
          duration: 3000,
        });
        
        await loadSettings();
      } else {
        console.error('Token登录失败:', result);
        let errorMessage = result.error || 'Unknown error';
        if (result.debug) {
          console.log('调试信息:', result.debug);
          errorMessage += `\n\n${result.debug.hint}`;
        }
        toast({
          title: t('toast.tokenLoginFailed'),
          description: errorMessage,
          variant: 'destructive',
          duration: 8000,
        });
      }
    } catch (error) {
      console.error('Error testing token login:', error);
      toast({
        title: t('toast.testException'),
        description: t('toast.testExceptionDesc', { error: error instanceof Error ? error.message : 'Unknown error' }),
        variant: 'destructive',
      });
    } finally {
      setTestingTokenLogin(false);
    }
  };

  const handleCopyToken = () => {
    if (!authTokenValue) return;
    try {
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(authTokenValue);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = authTokenValue;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      toast({
        title: t('authToken.copySuccess'),
        variant: 'success',
        duration: 2000,
      });
    } catch {
      toast({
        title: t('authToken.copySuccess'),
        variant: 'destructive',
        duration: 2000,
      });
    }
  };



  return (
    <div className="h-full w-full p-6 flex flex-col">
      <div className="flex-shrink-0 mb-4">
        <p className="text-sm text-muted-foreground">
          {t('pageDescription')}
        </p>
      </div>

      <div className="flex-1 overflow-y-auto pr-2 min-h-0">
        <div className="grid gap-4 pb-4">
        {/* 环境配置 */}
        <Card>
          <CardHeader>
            <CardTitle>{t('environment.title')}</CardTitle>
            <CardDescription>
              {t('environment.description')}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="base-url">{t('environment.baseUrl')}</Label>
              <Input
                id="base-url"
                placeholder={t('environment.baseUrlPlaceholder')}
                value={baseUrl}
                onChange={(e) => setBaseUrl(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                {t('environment.baseUrlHint')}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* 认证Token配置 */}
        <Card>
          <CardHeader>
            <CardTitle>{t('authToken.title')}</CardTitle>
            <CardDescription>
              {t('authToken.description')}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center space-x-2">
              <Checkbox
                id="auth-token-enabled"
                checked={authTokenEnabled}
                onCheckedChange={(checked) => setAuthTokenEnabled(checked as boolean)}
              />
              <Label htmlFor="auth-token-enabled" className="cursor-pointer">
                {t('authToken.enable')}
              </Label>
            </div>

            {authTokenEnabled && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="auth-token-key">{t('authToken.headerKey')}</Label>
                  <Input
                    id="auth-token-key"
                    placeholder={t('authToken.headerKeyPlaceholder')}
                    value={authTokenKey}
                    onChange={(e) => setAuthTokenKey(e.target.value)}
                  />
                  <p className="text-xs text-muted-foreground">
                    {t('authToken.headerKeyHint')}
                  </p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="auth-token-value">{t('authToken.tokenValue')}</Label>
                  <div className="flex items-center gap-1">
                    <Input
                      id="auth-token-value"
                      type={showTokenValue ? 'text' : 'password'}
                      placeholder={t('authToken.tokenValuePlaceholder')}
                      value={authTokenValue}
                      onChange={(e) => setAuthTokenValue(e.target.value)}
                      className="flex-1"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-9 w-9 shrink-0"
                      onClick={() => setShowTokenValue(!showTokenValue)}
                      title={showTokenValue ? t('authToken.hideToken') : t('authToken.showToken')}
                    >
                      {showTokenValue ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-9 w-9 shrink-0"
                      onClick={handleCopyToken}
                      disabled={!authTokenValue}
                      title={t('authToken.copyToken')}
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {t('authToken.tokenValueHint')}
                  </p>
                  {tokenUpdatedAt && (
                    <p className="text-xs text-muted-foreground">
                      {t('authToken.lastUpdated')}: {tokenUpdatedAt}
                    </p>
                  )}
                </div>

                {/* 自动获取Token配置（可折叠） */}
                <div className="space-y-3">
                  <button
                    type="button"
                    className="flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
                    onClick={() => setShowTokenAutoFetch(!showTokenAutoFetch)}
                  >
                    {showTokenAutoFetch ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                    {t('authToken.autoFetchTitle')}
                  </button>

                  {showTokenAutoFetch && (
                    <>
                      <div className="max-h-[400px] overflow-y-auto space-y-4 border border-[#e5e7eb] dark:border-[#4b5563] rounded-md p-4 bg-muted/20">
                        <div className="space-y-2">
                          <Label htmlFor="token-login-api-url">{t('authToken.loginApiUrl')}</Label>
                          <Input
                            id="token-login-api-url"
                            placeholder={t('authToken.loginApiUrlPlaceholder')}
                            value={tokenLoginApiUrl}
                            onChange={(e) => setTokenLoginApiUrl(e.target.value)}
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="token-login-method">{t('authToken.requestMethod')}</Label>
                          <select
                            id="token-login-method"
                            className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm"
                            value={tokenLoginMethod}
                            onChange={(e) => setTokenLoginMethod(e.target.value)}
                          >
                            <option value="GET">GET</option>
                            <option value="POST">POST</option>
                            <option value="PUT">PUT</option>
                          </select>
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="token-login-headers">{t('authToken.requestHeaders')}</Label>
                          <textarea
                            id="token-login-headers"
                            className="flex min-h-[80px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring font-mono"
                            placeholder='{"Content-Type": "application/json"}'
                            value={tokenLoginRequestHeaders}
                            onChange={(e) => setTokenLoginRequestHeaders(e.target.value)}
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="token-login-body">{t('authToken.requestBody')}</Label>
                          <textarea
                            id="token-login-body"
                            className="flex min-h-[100px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring font-mono"
                            placeholder='{"username": "admin", "password": "password"}'
                            value={tokenLoginRequestBody}
                            onChange={(e) => setTokenLoginRequestBody(e.target.value)}
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="token-response-path">{t('authToken.responsePath')}</Label>
                          <Input
                            id="token-response-path"
                            placeholder={t('authToken.responsePathPlaceholder')}
                            value={tokenResponsePath}
                            onChange={(e) => setTokenResponsePath(e.target.value)}
                          />
                          <p className="text-xs text-muted-foreground">
                            {t('authToken.responsePathHint')}
                          </p>
                        </div>
                      </div>

                      <Button
                        onClick={handleTestTokenLogin}
                        disabled={testingTokenLogin || !tokenLoginApiUrl || !tokenResponsePath}
                        variant="outline"
                        className="w-full"
                      >
                        {testingTokenLogin ? t('authToken.testingTokenLogin') : t('authToken.testTokenLogin')}
                      </Button>
                    </>
                  )}
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Session配置 */}
        <Card>
          <CardHeader>
            <CardTitle>{t('session.title')}</CardTitle>
            <CardDescription>
              {t('session.description')}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center space-x-2">
              <Checkbox
                id="session-enabled"
                checked={sessionEnabled}
                onCheckedChange={(checked) => setSessionEnabled(checked as boolean)}
              />
              <Label htmlFor="session-enabled" className="cursor-pointer">
                {t('session.enable')}
              </Label>
            </div>

            {sessionEnabled && (
              <>
                {/* 滚动配置区域 */}
                <div className="max-h-[400px] overflow-y-auto space-y-4 border border-[#e5e7eb] dark:border-[#4b5563] rounded-md p-4 bg-muted/20">
                  <div className="space-y-2">
                    <Label htmlFor="login-api-url">{t('session.loginApiUrl')}</Label>
                    <Input
                      id="login-api-url"
                      placeholder={t('session.loginApiUrlPlaceholder')}
                      value={loginApiUrl}
                      onChange={(e) => setLoginApiUrl(e.target.value)}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="login-method">{t('session.requestMethod')}</Label>
                    <select
                      id="login-method"
                      className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm"
                      value={loginMethod}
                      onChange={(e) => setLoginMethod(e.target.value)}
                    >
                      <option value="GET">GET</option>
                      <option value="POST">POST</option>
                      <option value="PUT">PUT</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="login-headers">{t('session.requestHeaders')}</Label>
                    <textarea
                      id="login-headers"
                      className="flex min-h-[80px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                      placeholder='{"Content-Type": "application/json"}'
                      value={loginRequestHeaders}
                      onChange={(e) => setLoginRequestHeaders(e.target.value)}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="login-body">{t('session.requestBody')}</Label>
                    <textarea
                      id="login-body"
                      className="flex min-h-[100px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                      placeholder='{"username": "admin", "password": "password"}'
                      value={loginRequestBody}
                      onChange={(e) => setLoginRequestBody(e.target.value)}
                    />
                  </div>

                  {sessionCookies && (
                    <div className="space-y-2">
                      <Label>{t('session.savedCookies')}</Label>
                      <div className="rounded-md border border-[#e5e7eb] dark:border-[#4b5563] p-3 bg-muted/50 max-h-[120px] overflow-y-auto">
                        <p className="text-sm font-mono break-all whitespace-pre-wrap">
                          {sessionCookies}
                        </p>
                        {sessionUpdatedAt && (
                          <p className="text-xs text-muted-foreground mt-2">
                            {t('session.lastUpdated')}: {sessionUpdatedAt}
                          </p>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {t('session.cookiesHint')}
                      </p>
                    </div>
                  )}
                </div>

                {/* 测试按钮 - 独立在滚动区域外 */}
                <Button 
                  onClick={handleTestLogin} 
                  disabled={testingLogin || !loginApiUrl}
                  variant="outline"
                  className="w-full"
                >
                  {testingLogin ? t('session.testing') : t('session.testLogin')}
                </Button>
              </>
            )}
          </CardContent>
        </Card>

        {/* 请求头过滤配置 */}
        <Card>
          <CardHeader>
            <CardTitle>{t('headerFilter.title')}</CardTitle>
            <CardDescription>
              {t('headerFilter.description')}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="allowed-headers">{t('headerFilter.allowedHeaders')}</Label>
              <Input
                id="allowed-headers"
                placeholder={t('headerFilter.allowedHeadersPlaceholder')}
                value={allowedHeaders}
                onChange={(e) => setAllowedHeaders(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                {t('headerFilter.allowedHeadersHint')}
              </p>
              <div className="mt-2 p-3 bg-muted/50 rounded-md">
                <p className="text-xs font-semibold mb-1">{t('headerFilter.exampleTitle')}</p>
                <code className="text-xs">Authorization, Content-Type, X-Api-Key, X-Request-Id</code>
              </div>
            </div>
          </CardContent>
        </Card>



          {/* 保存按钮 */}
          <div className="flex justify-end">
            <Button onClick={handleSave} disabled={loading} size="lg">
              {loading ? t('saving') : t('save')}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

