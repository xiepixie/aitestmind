"use client";

import { useState, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useTranslations } from 'next-intl';
import { useToast } from '@/hooks/use-toast';
import { Eye, EyeOff, Copy, ChevronDown, ChevronRight } from 'lucide-react';
import { PlatformSettingsFormData } from '@/types/platform-settings';

interface PlatformSettingsFormProps {
  value: PlatformSettingsFormData;
  onChange: (value: PlatformSettingsFormData) => void;
  disabled?: boolean;
}

export function PlatformSettingsForm({
  value,
  onChange,
  disabled = false,
}: PlatformSettingsFormProps) {
  const t = useTranslations('testSuites');
  const { toast } = useToast();
  const [headers, setHeaders] = useState<string>('{}');
  const [body, setBody] = useState<string>('{}');
  const [headersError, setHeadersError] = useState<string>('');
  const [bodyError, setBodyError] = useState<string>('');
  const [showTokenValue, setShowTokenValue] = useState(false);
  const [showTokenAutoFetch, setShowTokenAutoFetch] = useState(false);
  const [tokenHeaders, setTokenHeaders] = useState<string>('');
  const [tokenBody, setTokenBody] = useState<string>('');
  const [tokenHeadersError, setTokenHeadersError] = useState<string>('');
  const [tokenBodyError, setTokenBodyError] = useState<string>('');

  // 初始化JSON字符串
  useEffect(() => {
    try {
      setHeaders(
        JSON.stringify(value.loginRequestHeaders || {}, null, 2)
      );
      setBody(
        JSON.stringify(value.loginRequestBody || {}, null, 2)
      );
      setTokenHeaders(
        JSON.stringify(value.tokenLoginRequestHeaders || {}, null, 2)
      );
      setTokenBody(
        JSON.stringify(value.tokenLoginRequestBody || {}, null, 2)
      );
    } catch (error) {
      console.error('Error initializing JSON:', error);
    }
  }, [value.loginRequestHeaders, value.loginRequestBody, value.tokenLoginRequestHeaders, value.tokenLoginRequestBody]);

  const updateField = (field: keyof PlatformSettingsFormData, fieldValue: any) => {
    onChange({ ...value, [field]: fieldValue });
  };

  const handleHeadersChange = (jsonStr: string) => {
    setHeaders(jsonStr);
    try {
      const parsed = JSON.parse(jsonStr);
      setHeadersError('');
      updateField('loginRequestHeaders', parsed);
    } catch (error) {
      setHeadersError(t('jsonFormatError'));
    }
  };

  const handleBodyChange = (jsonStr: string) => {
    setBody(jsonStr);
    try {
      const parsed = JSON.parse(jsonStr);
      setBodyError('');
      updateField('loginRequestBody', parsed);
    } catch (error) {
      setBodyError(t('jsonFormatError'));
    }
  };

  const handleTokenHeadersChange = (jsonStr: string) => {
    setTokenHeaders(jsonStr);
    try {
      const parsed = JSON.parse(jsonStr);
      setTokenHeadersError('');
      updateField('tokenLoginRequestHeaders', parsed);
    } catch (error) {
      setTokenHeadersError(t('jsonFormatError'));
    }
  };

  const handleTokenBodyChange = (jsonStr: string) => {
    setTokenBody(jsonStr);
    try {
      const parsed = JSON.parse(jsonStr);
      setTokenBodyError('');
      updateField('tokenLoginRequestBody', parsed);
    } catch (error) {
      setTokenBodyError(t('jsonFormatError'));
    }
  };

  const handleCopyToken = () => {
    if (!value.authTokenValue) return;
    try {
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(value.authTokenValue);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = value.authTokenValue;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      toast({
        title: t('tokenCopySuccess'),
        variant: 'success',
        duration: 2000,
      });
    } catch {
      toast({
        title: t('tokenCopySuccess'),
        variant: 'destructive',
        duration: 2000,
      });
    }
  };

  return (
    <div className="space-y-4">
      {/* 基础配置 */}
      <Card>
        <CardHeader>
          <CardTitle>{t('basicConfigTitle')}</CardTitle>
          <CardDescription>{t('basicConfigDesc')}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="baseUrl">Base URL</Label>
            <Input
              id="baseUrl"
              placeholder="https://api.example.com"
              value={value.baseUrl}
              onChange={(e) => updateField('baseUrl', e.target.value)}
              disabled={disabled}
            />
            <p className="text-sm text-muted-foreground">
              {t('baseUrlHelp')}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Token认证配置 */}
      <Card>
        <CardHeader>
          <CardTitle>{t('authTokenConfigTitle')}</CardTitle>
          <CardDescription>
            {t('authTokenConfigDesc')}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center space-x-2">
            <Checkbox
              id="auth-token-enabled"
              checked={value.authTokenEnabled}
              onCheckedChange={(checked) =>
                updateField('authTokenEnabled', checked as boolean)
              }
              disabled={disabled}
            />
            <Label htmlFor="auth-token-enabled" className="cursor-pointer">
              {t('enableAuthToken')}
            </Label>
          </div>

          {value.authTokenEnabled && (
            <>
              <div className="space-y-2">
                <Label htmlFor="tokenKey">{t('tokenHeaderKey')}</Label>
                <Input
                  id="tokenKey"
                  placeholder="Authorization"
                  value={value.authTokenKey}
                  onChange={(e) =>
                    updateField('authTokenKey', e.target.value)
                  }
                  disabled={disabled}
                />
                <p className="text-xs text-muted-foreground">
                  {t('tokenHeaderKeyHelp')}
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="tokenValue">{t('tokenValue')}</Label>
                <div className="flex items-center gap-1">
                  <Input
                    id="tokenValue"
                    type={showTokenValue ? 'text' : 'password'}
                    placeholder="Bearer your-token-here"
                    value={value.authTokenValue}
                    onChange={(e) =>
                      updateField('authTokenValue', e.target.value)
                    }
                    disabled={disabled}
                    className="flex-1"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-9 w-9 shrink-0"
                    onClick={() => setShowTokenValue(!showTokenValue)}
                    disabled={disabled}
                    title={showTokenValue ? t('hideToken') : t('showToken')}
                  >
                    {showTokenValue ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-9 w-9 shrink-0"
                    onClick={handleCopyToken}
                    disabled={disabled || !value.authTokenValue}
                    title={t('copyToken')}
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  {t('tokenValueHelp')}
                </p>
              </div>

              {/* 自动获取Token配置（可折叠） */}
              <div className="space-y-3">
                <button
                  type="button"
                  className="flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
                  onClick={() => setShowTokenAutoFetch(!showTokenAutoFetch)}
                >
                  {showTokenAutoFetch ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                  Token Auto Fetch
                </button>

                {showTokenAutoFetch && (
                  <>
                    <div className="max-h-[400px] overflow-y-auto space-y-4 border border-[#e5e7eb] dark:border-[#4b5563] rounded-md p-4 bg-muted/20">
                      <div className="space-y-2">
                        <Label htmlFor="token-login-api-url">Login API URL</Label>
                        <Input
                          id="token-login-api-url"
                          placeholder="https://api.example.com/auth/login"
                          value={value.tokenLoginApiUrl}
                          onChange={(e) => updateField('tokenLoginApiUrl', e.target.value)}
                          disabled={disabled}
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="token-login-method">Method</Label>
                        <select
                          id="token-login-method"
                          className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm"
                          value={value.tokenLoginMethod}
                          onChange={(e) => updateField('tokenLoginMethod', e.target.value)}
                          disabled={disabled}
                        >
                          <option value="GET">GET</option>
                          <option value="POST">POST</option>
                          <option value="PUT">PUT</option>
                        </select>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="token-login-headers">Request Headers (JSON)</Label>
                        <textarea
                          id="token-login-headers"
                          className={`flex min-h-[80px] w-full rounded-md border ${
                            tokenHeadersError ? 'border-red-500' : 'border-input'
                          } bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring font-mono`}
                          placeholder='{"Content-Type": "application/json"}'
                          value={tokenHeaders}
                          onChange={(e) => handleTokenHeadersChange(e.target.value)}
                          disabled={disabled}
                        />
                        {tokenHeadersError && (
                          <p className="text-sm text-red-500">{tokenHeadersError}</p>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="token-login-body">Request Body (JSON)</Label>
                        <textarea
                          id="token-login-body"
                          className={`flex min-h-[100px] w-full rounded-md border ${
                            tokenBodyError ? 'border-red-500' : 'border-input'
                          } bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring font-mono`}
                          placeholder='{"username": "admin", "password": "password"}'
                          value={tokenBody}
                          onChange={(e) => handleTokenBodyChange(e.target.value)}
                          disabled={disabled}
                        />
                        {tokenBodyError && (
                          <p className="text-sm text-red-500">{tokenBodyError}</p>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="token-response-path">Token Response Path</Label>
                        <Input
                          id="token-response-path"
                          placeholder="data.token"
                          value={value.tokenResponsePath}
                          onChange={(e) => updateField('tokenResponsePath', e.target.value)}
                          disabled={disabled}
                        />
                        <p className="text-xs text-muted-foreground">
                          JSON path to extract token from response (e.g., data.token, result.access_token)
                        </p>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Session认证配置 */}
      <Card>
        <CardHeader>
          <CardTitle>{t('sessionConfigTitle')}</CardTitle>
          <CardDescription>
            {t('sessionConfigDesc')}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center space-x-2">
            <Checkbox
              id="session-enabled"
              checked={value.sessionEnabled}
              onCheckedChange={(checked) =>
                updateField('sessionEnabled', checked as boolean)
              }
              disabled={disabled}
            />
            <Label htmlFor="session-enabled" className="cursor-pointer">
              {t('enableSession')}
            </Label>
          </div>

          {value.sessionEnabled && (
            <div className="max-h-[400px] overflow-y-auto space-y-4 border border-[#e5e7eb] dark:border-[#4b5563] rounded-md p-4 bg-muted/20">
              <div className="space-y-2">
                <Label htmlFor="loginApiUrl">{t('loginApiUrl')}</Label>
                <Input
                  id="loginApiUrl"
                  placeholder="https://api.example.com/auth/login"
                  value={value.loginApiUrl}
                  onChange={(e) =>
                    updateField('loginApiUrl', e.target.value)
                  }
                  disabled={disabled}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="loginMethod">{t('requestMethod')}</Label>
                <select
                  id="loginMethod"
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm"
                  value={value.loginMethod}
                  onChange={(e) =>
                    updateField('loginMethod', e.target.value)
                  }
                  disabled={disabled}
                >
                  <option value="GET">GET</option>
                  <option value="POST">POST</option>
                  <option value="PUT">PUT</option>
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="loginHeaders">{t('requestHeadersJson')}</Label>
                <textarea
                  id="loginHeaders"
                  className={`flex min-h-[80px] w-full rounded-md border ${
                    headersError ? 'border-red-500' : 'border-input'
                  } bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring font-mono`}
                  placeholder='{"Content-Type": "application/json"}'
                  value={headers}
                  onChange={(e) => handleHeadersChange(e.target.value)}
                  disabled={disabled}
                />
                {headersError && (
                  <p className="text-sm text-red-500">{headersError}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="loginBody">{t('requestBodyJson')}</Label>
                <textarea
                  id="loginBody"
                  className={`flex min-h-[100px] w-full rounded-md border ${
                    bodyError ? 'border-red-500' : 'border-input'
                  } bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring font-mono`}
                  placeholder='{"username": "admin", "password": "password"}'
                  value={body}
                  onChange={(e) => handleBodyChange(e.target.value)}
                  disabled={disabled}
                />
                {bodyError && (
                  <p className="text-sm text-red-500">{bodyError}</p>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

