# 🎨 可视化编排指南

> **完整工作流第二步**：采集 API → **编排流程** → AI 生成 → 执行测试

---

## 📋 目录

- [概述](#概述)
- [5 分钟上手](#5-分钟上手)
- [节点类型详解](#节点类型详解)
- [变量系统](#变量系统)
- [断言配置](#断言配置)
- [流程控制](#流程控制)
- [定时执行](#定时执行)
- [独立环境配置](#独立环境配置)
- [最佳实践](#最佳实践)
- [实战案例](#实战案例)

---

## 📖 概述

可视化编排是 SparkleTest 的核心功能之一。通过拖拽的方式，你可以快速构建复杂的测试流程，无需编写任何代码。

### ✨ 核心优势

| 特性 | 传统方式 | SparkleTest | 优势 |
|------|---------|-------------|------|
| 📝 **编写方式** | 编码脚本 | 拖拽节点 | **20x 效率** |
| 🔍 **调试** | 打印日志 | 可视化状态 | **实时查看** |
| 🔄 **维护** | 修改代码 | 修改配置 | **零编码** |
| 👥 **协作** | 代码审查 | 直观流程图 | **易理解** |

---

## 🚀 5 分钟上手

### 步骤 1: 创建测试用例

```
1. 进入"测试用例"页面
2. 点击"+ 新建用例"
3. 输入用例名称："用户登录流程测试"
4. 选择分类："用户管理"
5. 点击"创建"
```

### 步骤 2: 添加节点

```
从左侧 API 仓库拖拽"用户登录"API 到画布
```

画布上会出现一个 API 节点：

```
┌─────────────────┐
│   start (开始)   │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  用户登录 (API)  │
│  POST /login    │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│    end (结束)    │
└─────────────────┘
```

### 步骤 3: 配置参数

点击"用户登录"节点，右侧出现配置面板：

```json
{
  "requestBody": {
    "username": "testuser",
    "password": "123456"
  }
}
```

### 步骤 4: 添加断言

在配置面板中添加断言：

```json
{
  "assertions": [
    {
      "type": "status",
      "expected": 200
    },
    {
      "type": "jsonpath",
      "path": "$.data.token",
      "operator": "exists"
    }
  ]
}
```

### 步骤 5: 保存并执行

```
1. 点击右上角"保存"
2. 点击"执行"
3. 实时查看执行状态
```

🎉 恭喜！你已经创建了第一个测试用例！

---

## 🧩 节点类型详解

编排画布通过左侧节点面板添加节点。面板支持点击添加和拖拽添加两种方式，折叠后仍可通过图标添加节点。

### 节点总览

| 节点 | 用途 | 添加方式 | 是否可配置 | 常见业务场景 | 上限/约束 |
|------|------|----------|------------|--------------|-----------|
| 开始节点 `start` | 流程入口 | 新建用例时自动生成 | 否 | 所有编排流程的起点 | 正常路径固定 1 个，不允许删除 |
| API 节点 `api` | 执行单个 API 请求 | 点击/拖拽后选择 API | 是 | 登录、创建订单、查询库存、提交审批、状态轮询 | 可多个 |
| 并行节点 `parallel` | 并发执行多个 API | 点击/拖拽直接创建；也可拖 API 到节点内 | 是 | 批量准备数据、并发查询、后置清理、独立依赖并行化 | 可多个，内部 API 数量建议控制在业务可读范围内 |
| 等待节点 `wait` | 延迟或等待条件满足 | 点击/拖拽直接创建 | 是 | 异步任务等待、订单状态流转、消息投递等待 | 可多个 |
| 断言节点 `assertion` | 独立校验变量或响应结果 | 点击/拖拽直接创建 | 是 | 跨步骤业务校验、变量存在性校验、最终状态校验 | 可多个 |
| 结束节点 `end` | 流程终点 | 点击/拖拽直接创建 | 否 | 标识流程结束 | 一张图只允许 1 个 |

### 1. API 节点 🌐

API 节点用于执行单个 HTTP 请求，是最常见的业务步骤。

**添加逻辑：**

1. 从左侧面板点击或拖拽“API请求”。
2. 系统打开 API 选择弹窗。
3. 用户选择 API 仓库中的接口。
4. 画布创建 API 节点，并写入接口名称、方法、路径和请求配置。

**基础配置：**

```json
{
  "type": "api",
  "apiId": "api_xxx",
  "name": "用户登录",
  "method": "POST",
  "url": "/api/login",
  "requestConfig": {
    "pathParams": {},
    "queryParams": {},
    "headers": {
      "Content-Type": {
        "valueType": "fixed",
        "value": "application/json"
      }
    },
    "body": {
      "username": {
        "valueType": "fixed",
        "value": "testuser"
      },
      "password": {
        "valueType": "fixed",
        "value": "123456"
      }
    },
    "contentType": "json"
  },
  "responseExtract": [
    {
      "path": "data.token",
      "variable": "loginToken"
    }
  ],
  "assertions": [],
  "assertionFailureStrategy": "stopOnFailure"
}
```

**常见业务模块示例：**

- **登录鉴权**：登录接口提取 `token`，后续 API 通过变量引用。
- **订单链路**：创建订单 → 支付 → 查询订单状态。
- **数据准备**：创建用户、创建商品、初始化库存。
- **状态推进**：调用审批、发货、确认收货等业务动作。
- **后置清理**：删除测试数据或恢复业务状态。

### 2. 并行节点 ⚡

并行节点用于把多个互不依赖的 API 放在同一个节点内并发执行。它不是把画布上的多个节点连成分支，而是在并行节点的 `apis` 列表中维护多个 API 配置。

**添加逻辑：**

- 点击或拖拽“并行执行”会创建一个空并行节点。
- 从左侧面板拖拽“API请求”到并行节点上，会打开 API 选择弹窗。
- 选择 API 后，该 API 会被追加到并行节点内部的 `apis` 列表。
- 非 API 节点拖到并行节点上不会加入并行节点。

**配置示例：**

```json
{
  "type": "parallel",
  "name": "并发查询",
  "description": "同时查询用户、订单和库存",
  "apis": [
    {
      "id": "api_1",
      "apiId": "query_user_api",
      "name": "查询用户",
      "method": "GET",
      "url": "/api/users/{id}",
      "requestConfig": {
        "pathParams": {
          "id": {
            "valueType": "variable",
            "variable": "userId"
          }
        }
      },
      "assertions": []
    },
    {
      "id": "api_2",
      "apiId": "query_order_api",
      "name": "查询订单",
      "method": "GET",
      "url": "/api/orders",
      "requestConfig": {}
    }
  ],
  "failureStrategy": "stopAll"
}
```

**失败策略：**

- `stopAll`：任一内部 API 失败时，整体并行节点失败。
- `continueAll`：尽可能执行完所有内部 API，再汇总结果。

**适合使用并行节点的场景：**

- **并发查询**：用户信息、订单列表、优惠券、库存互不依赖。
- **批量准备数据**：同时创建多个互不依赖的测试对象。
- **后置清理**：同时删除多个测试数据。
- **健康检查**：同时检查多个服务接口是否可用。

**不建议使用并行节点的场景：**

- 后一个 API 依赖前一个 API 的响应变量。
- 业务必须按严格顺序推进。
- 需要用户清楚观察每一步独立节点状态。

### 3. 等待节点 ⏰

等待节点用于延迟执行或等待条件满足。

**固定时间等待：**

```json
{
  "type": "wait",
  "wait": {
    "type": "time",
    "value": 3000
  }
}
```

**条件等待：**

```json
{
  "type": "wait",
  "wait": {
    "type": "condition",
    "timeout": 30000,
    "checkInterval": 2000,
    "condition": {
      "variable": "orderStatus",
      "operator": "equals",
      "expected": "PAID"
    }
  }
}
```

**常见业务模块示例：**

- **异步任务**：提交任务后等待任务完成。
- **支付回调**：支付后等待订单状态刷新。
- **消息系统**：发送消息后等待消费结果。
- **审批流**：提交审批后等待状态变化。

### 4. 断言节点 ✅

断言节点用于在流程中单独执行校验，适合做跨步骤或最终状态校验。

```json
{
  "type": "assertion",
  "assertions": [
    {
      "field": "orderStatus",
      "operator": "equals",
      "expected": "PAID",
      "expectedType": "string"
    },
    {
      "field": "loginToken",
      "operator": "exists"
    }
  ]
}
```

**常见业务模块示例：**

- **流程终态校验**：订单必须变为已支付、工单必须变为已关闭。
- **变量存在性校验**：确认上游提取到了 `token`、`userId`、`orderId`。
- **业务字段校验**：金额、状态、数量、权限等字段符合预期。

### 5. 结束节点 🏁

结束节点用于标识流程终点。当前产品规则是：**一张流程图只允许一个结束节点**。

当画布中已经存在结束节点时：

- 左侧节点面板中的结束节点会置灰。
- 禁止再次点击添加。
- 禁止再次拖拽添加。
- 如果通过异常路径触发添加，也会被页面逻辑拦截并提示。

结束节点不需要配置，也不会写入执行步骤。

### 节点通用操作

- **点击节点**：API、等待、断言、并行节点会打开右侧配置面板。
- **拖动节点**：调整节点在画布中的位置。
- **连接节点**：从 source 连接点拖到 target 连接点形成执行顺序。
- **删除节点**：悬停节点后点击删除按钮，或使用画布删除能力；开始节点不可删除。
- **删除连线**：选中或双击连线后删除。
- **撤销/重做**：节点新增、删除、移动、连线变化会进入历史；执行状态变化不进入历史。

### 当前流程上限说明

当前编排主要保证常见业务流程可用，包括登录鉴权、数据准备、主流程动作、异步等待、并发查询、断言校验和后置清理。

暂不强制实现更复杂的流程校验，例如每个节点必须有唯一入边/出边、所有节点必须可达、历史数据中多个结束节点自动清洗等。保存时已具备基础环形依赖检查；更严格的图校验可以在后续根据用户实际编排习惯再补充。

---

## 🔗 变量系统

变量系统是流程编排的核心，用于在节点之间传递数据。

### 变量提取

从响应中提取数据：

**JSONPath 提取:**

```json
{
  "extract": [
    {
      "name": "userId",
      "type": "jsonpath",
      "path": "$.data.id"
    },
    {
      "name": "token",
      "type": "jsonpath",
      "path": "$.data.token"
    }
  ]
}
```

**正则提取:**

```json
{
  "extract": [
    {
      "name": "orderId",
      "type": "regex",
      "pattern": "order_id=(\\d+)",
      "group": 1
    }
  ]
}
```

**Header 提取:**

```json
{
  "extract": [
    {
      "name": "setCookie",
      "type": "header",
      "key": "Set-Cookie"
    }
  ]
}
```

### 变量引用

在后续节点中使用变量：

**基础引用:**

```json
{
  "pathParams": {
    "id": "{{userId}}"  // 引用之前提取的 userId
  }
}
```

**嵌套引用:**

```json
{
  "headers": {
    "Authorization": "Bearer {{token}}"
  }
}
```

**默认值:**

```json
{
  "queryParams": {
    "page": "{{page:1}}",  // 如果 page 不存在，使用默认值 1
    "size": "{{size:10}}"
  }
}
```

### 运行时函数

内置的运行时函数：

```json
{
  "body": {
    "name": "测试用户${{random(8)}}",      // 生成 8 位随机数
    "email": "test${{random(6)}}@example.com",
    "timestamp": "${{timestamp()}}",       // 当前时间戳
    "uuid": "${{uuid()}}",                 // 生成 UUID
    "date": "${{date('YYYY-MM-DD')}}",     // 格式化日期
    "time": "${{time('HH:mm:ss')}}"        // 格式化时间
  }
}
```

**自定义函数:**

```typescript
// 在设置页面添加自定义函数
{
  "encodeBase64": (str) => btoa(str),
  "md5": (str) => md5Hash(str),
  "hmacSha256": (str, key) => hmacSha256(str, key)
}
```

使用：

```json
{
  "headers": {
    "Authorization": "${{encodeBase64(username + ':' + password)}}"
  }
}
```

---

## ✅ 断言配置

断言用于验证 API 响应是否符合预期。

### 状态码断言

```json
{
  "assertions": [
    {
      "type": "status",
      "operator": "equals",
      "expected": 200
    }
  ]
}
```

### JSONPath 断言

```json
{
  "assertions": [
    // 检查字段存在
    {
      "type": "jsonpath",
      "path": "$.data.id",
      "operator": "exists"
    },
    
    // 检查字段值
    {
      "type": "jsonpath",
      "path": "$.code",
      "operator": "equals",
      "expected": 0
    },
    
    // 检查数组长度
    {
      "type": "jsonpath",
      "path": "$.data.items",
      "operator": "lengthEquals",
      "expected": 10
    },
    
    // 检查字段包含
    {
      "type": "jsonpath",
      "path": "$.message",
      "operator": "contains",
      "expected": "success"
    }
  ]
}
```

### 响应时间断言

```json
{
  "assertions": [
    {
      "type": "responseTime",
      "operator": "lessThan",
      "expected": 1000  // 响应时间小于 1 秒
    }
  ]
}
```

### 正则断言

```json
{
  "assertions": [
    {
      "type": "regex",
      "source": "body",
      "pattern": "^\\d{10}$",
      "description": "手机号格式验证"
    }
  ]
}
```

### 自定义脚本断言

```javascript
{
  "assertions": [
    {
      "type": "script",
      "script": `
        // response 是响应对象
        const data = response.data;
        
        // 自定义验证逻辑
        if (data.items.length > 0) {
          const firstItem = data.items[0];
          return firstItem.price > 0 && firstItem.stock >= 0;
        }
        
        return false;
      `,
      "message": "商品数据验证失败"
    }
  ]
}
```

---

## 🔀 流程控制

### 串行执行

节点按顺序依次执行（默认）：

```
A → B → C → D
```

### 并行执行

多个节点同时执行：

```
    ┌─→ B ─┐
A ──┼─→ C ─┼─→ E
    └─→ D ─┘
```

### 错误处理

配置错误时的行为：

```json
{
  "errorHandling": {
    // continue: 继续执行
    // stop: 停止执行
    // retry: 重试
    "mode": "retry",
    
    // 重试配置
    "retry": {
      "times": 3,
      "interval": 1000,
      "backoff": "exponential"  // linear / exponential
    },
    
    // 失败后执行的节点
    "onError": "step_cleanup"
  }
}
```

---

## ⏰ 定时执行

测试套件支持定时和周期性自动执行，无需手动触发。

### 执行模式

| 模式 | 说明 | 适用场景 |
|-----|------|---------|
| **manual** | 手动执行 | 开发调试阶段、临时测试 |
| **scheduled** | 定时执行 | 定期回归测试、监控测试 |

### 定时配置

在测试套件页面配置定时任务：

```json
{
  "executionMode": "scheduled",
  "scheduleConfig": {
    "type": "cron",
    "expression": "0 2 * * *",
    "timezone": "Asia/Shanghai"
  },
  "scheduleStatus": "active"
}
```

### 调度类型

#### 1. Cron 表达式

使用标准 Cron 表达式定义复杂的执行计划：

```
格式: 分 时 日 月 星期

示例:
"0 2 * * *"      - 每天凌晨 2:00 执行
"0 */6 * * *"    - 每 6 小时执行一次
"0 9,18 * * *"   - 每天 9:00 和 18:00 执行
"0 9 * * 1-5"    - 周一到周五每天 9:00 执行
"0 0 1 * *"      - 每月 1 号凌晨执行
```

**配置示例:**

```json
{
  "type": "cron",
  "expression": "0 */2 * * *",
  "timezone": "Asia/Shanghai",
  "description": "每 2 小时执行一次"
}
```

#### 2. 固定间隔

按固定时间间隔重复执行：

```json
{
  "type": "interval",
  "interval": 3600,
  "unit": "seconds",
  "description": "每小时执行一次"
}
```

**单位选项:**
- `seconds` - 秒
- `minutes` - 分钟
- `hours` - 小时
- `days` - 天

#### 3. 单次执行

在指定时间执行一次：

```json
{
  "type": "date",
  "runDate": "2025-12-25 10:00:00",
  "timezone": "Asia/Shanghai",
  "description": "圣诞节执行一次"
}
```

### 调度状态管理

| 状态 | 说明 | 行为 |
|-----|------|------|
| **active** | 激活 | 按计划自动执行 |
| **paused** | 暂停 | 暂时停止执行，保留配置 |
| **disabled** | 禁用 | 停止执行并清除调度 |

### 实时监控

```
测试套件详情页显示:
- 📅 下次执行时间: 2025-12-01 14:00:00
- 🕐 上次执行时间: 2025-12-01 12:00:00
- 📊 执行状态: 成功 / 失败
- 📈 成功率: 95%
```

### 配置示例

**案例 1: 每日回归测试**

```json
{
  "name": "每日回归测试",
  "executionMode": "scheduled",
  "scheduleConfig": {
    "type": "cron",
    "expression": "0 2 * * *",
    "timezone": "Asia/Shanghai",
    "description": "每天凌晨 2:00 执行完整回归测试"
  },
  "scheduleStatus": "active"
}
```

**案例 2: 工作日接口监控**

```json
{
  "name": "工作日接口健康检查",
  "executionMode": "scheduled",
  "scheduleConfig": {
    "type": "cron",
    "expression": "0 */4 * * 1-5",
    "timezone": "Asia/Shanghai",
    "description": "周一到周五，每 4 小时检查一次"
  },
  "scheduleStatus": "active"
}
```

**案例 3: 高频性能测试**

```json
{
  "name": "API 性能基准测试",
  "executionMode": "scheduled",
  "scheduleConfig": {
    "type": "interval",
    "interval": 30,
    "unit": "minutes",
    "description": "每 30 分钟执行性能测试"
  },
  "scheduleStatus": "active"
}
```

### 调度 API 同步

当在前端修改调度配置后，需要同步到执行器：

```bash
# 自动同步（推荐）
POST /api/test-suites/{id}
# 保存测试套件时自动同步调度配置

# 手动同步
POST /api/executor/sync-schedule
{
  "suite_id": "suite_xxx"
}
```

### 调度器架构

```
┌─────────────────────────────────────┐
│        前端（Next.js）               │
│  - 配置调度规则                      │
│  - 显示下次执行时间                  │
└──────────┬──────────────────────────┘
           │ HTTP API
           ▼
┌─────────────────────────────────────┐
│      执行器（Python FastAPI）        │
│  - APScheduler 调度引擎              │
│  - 加载并执行测试套件                │
└─────────────────────────────────────┘
```

### 最佳实践

```
✅ 合理的执行时间：
  - 避开业务高峰期
  - 凌晨执行大型回归测试
  - 工作时间执行监控测试

✅ 错误通知：
  - 配置执行失败通知
  - 关注调度日志
  - 定期检查调度状态

✅ 性能考虑：
  - 避免过于频繁的调度
  - 大型测试套件建议每日执行
  - 轻量监控可每小时执行

❌ 避免：
  - 多个大型套件同时执行
  - 过于频繁的调度（如每分钟）
  - 生产环境高峰期执行压力测试
```

---

## 🎨 独立环境配置

测试套件支持使用独立的环境配置，不依赖全局平台设置。

### 功能说明

每个测试套件可以选择：
1. **使用全局配置** - 使用平台设置中的全局配置
2. **使用独立配置** - 使用套件专属的环境配置

### 配置选项

```json
{
  "useGlobalSettings": false,
  "environmentConfig": {
    "baseUrl": "https://dev-api.example.com",
    "authTokenEnabled": true,
    "authTokenKey": "Authorization",
    "authTokenValue": "Bearer dev_token_xxx",
    "sessionEnabled": false,
    "otherConfig": {}
  }
}
```

### 配置项说明

| 配置项 | 类型 | 说明 | 示例 |
|-------|------|------|------|
| **useGlobalSettings** | boolean | 是否使用全局配置 | `true` / `false` |
| **environmentConfig** | object | 独立环境配置 | 见下表 |

### 环境配置结构

与平台设置保持一致的配置结构：

```typescript
interface EnvironmentConfig {
  // 环境配置
  baseUrl?: string;
  
  // Token 认证
  authTokenEnabled: boolean;
  authTokenKey?: string;
  authTokenValue?: string;
  
  // Session 认证
  sessionEnabled: boolean;
  loginApiUrl?: string;
  loginMethod?: string;
  loginRequestHeaders?: Record<string, string>;
  loginRequestBody?: Record<string, any>;
  sessionCookies?: string;
  
  // 其他配置
  otherConfig?: Record<string, any>;
}
```

### 使用场景

#### 场景 1: 多环境测试

```
测试套件 A - 开发环境:
  useGlobalSettings: false
  baseUrl: https://dev-api.example.com

测试套件 B - 测试环境:
  useGlobalSettings: false
  baseUrl: https://test-api.example.com

测试套件 C - 生产环境:
  useGlobalSettings: false
  baseUrl: https://api.example.com
```

#### 场景 2: 不同认证方式

```
测试套件 A - Token 认证:
  useGlobalSettings: false
  authTokenEnabled: true
  sessionEnabled: false

测试套件 B - Session 认证:
  useGlobalSettings: false
  authTokenEnabled: false
  sessionEnabled: true
```

#### 场景 3: 临时测试

```
测试套件 - 临时功能验证:
  useGlobalSettings: false
  baseUrl: https://feature-branch.example.com
  authTokenValue: "temporary_test_token"
```

### 配置优先级

```
执行时的配置优先级（从高到低）:

1. 节点级配置（最高）
   └─ 单个 API 节点的配置覆盖

2. 测试套件独立配置
   └─ useGlobalSettings = false 时生效

3. 平台全局设置（最低）
   └─ useGlobalSettings = true 时使用
```

### 配置示例

**开发环境测试套件:**

```json
{
  "name": "开发环境 - 用户模块测试",
  "useGlobalSettings": false,
  "environmentConfig": {
    "baseUrl": "https://dev-api.example.com",
    "authTokenEnabled": true,
    "authTokenKey": "Authorization",
    "authTokenValue": "Bearer dev_token_abc123",
    "sessionEnabled": false
  }
}
```

**生产环境监控套件:**

```json
{
  "name": "生产环境 - 核心接口监控",
  "useGlobalSettings": false,
  "environmentConfig": {
    "baseUrl": "https://api.example.com",
    "authTokenEnabled": false,
    "sessionEnabled": true,
    "loginApiUrl": "https://api.example.com/auth/login",
    "loginMethod": "POST",
    "loginRequestBody": {
      "username": "monitor_user",
      "password": "secure_password_xxx"
    }
  }
}
```

### 在测试套件中配置

**步骤 1: 创建或编辑测试套件**

```
1. 进入"测试套件"页面
2. 点击"新建套件"或"编辑"
3. 展开"环境配置"区域
```

**步骤 2: 选择配置方式**

```
□ 使用全局平台设置
  └─ 勾选后，使用平台设置中的配置

☑ 使用独立环境配置
  └─ 勾选后，显示配置表单
```

**步骤 3: 填写独立配置**

```json
{
  "baseUrl": "https://your-env-api.com",
  "authTokenEnabled": true,
  "authTokenKey": "X-API-Key",
  "authTokenValue": "your_api_key_here"
}
```

**步骤 4: 保存并测试**

```
1. 点击"保存"
2. 执行测试套件验证配置
3. 检查执行日志确认使用了正确的配置
```

### 配置验证

执行日志中会显示使用的配置来源：

```
✅ 配置来源: 测试套件独立配置
   Base URL: https://dev-api.example.com
   认证方式: Token (Authorization)
   
开始执行测试套件...
```

### 最佳实践

```
✅ 推荐使用独立配置：
  - 多环境测试（开发/测试/生产）
  - 不同项目的测试套件
  - 临时功能验证
  - 需要特殊认证的测试

✅ 推荐使用全局配置：
  - 单一环境测试
  - 配置完全相同的套件
  - 快速原型验证
  - 配置统一管理

✅ 配置管理：
  - 记录各环境的配置参数
  - 使用描述性的套件名称
  - 定期检查配置有效性
  - 敏感信息（Token/密码）妥善保管

❌ 避免：
  - 在生产环境套件中使用测试环境配置
  - 配置参数硬编码在测试用例中
  - 多个套件使用相同的临时配置
```

---

## 💡 最佳实践

### 1. 命名规范

```
✅ 好的命名：
- step_login: 用户登录
- step_create_order: 创建订单
- step_cleanup: 清理数据

❌ 不好的命名：
- step_1
- api_node
- test
```

### 2. 变量命名

```
✅ 清晰的变量名：
- userId
- orderToken
- productList

❌ 模糊的变量名：
- var1
- data
- temp
```

### 3. 断言策略

```
✅ 多层断言：
1. 状态码断言
2. 响应结构断言
3. 业务逻辑断言

❌ 只检查状态码：
- 状态码 200 不代表业务成功
```

### 4. 错误处理

```
✅ 完善的错误处理：
- 设置合理的超时时间
- 配置重试策略
- 添加失败清理步骤

❌ 不处理错误：
- 没有超时配置
- 失败后不清理脏数据
```

### 5. 性能优化

```
✅ 使用并发节点：
- 独立的查询可以并发执行
- 减少总执行时间

❌ 全部串行：
- 浪费等待时间
```

---

## 🎯 实战案例

### 案例 1: 用户注册流程

```
1. 注册新用户
   ↓
2. 提取 userId
   ↓
3. 发送验证邮件
   ↓
4. 激活账号
   ↓
5. 清理测试数据
```

**完整配置:**

```json
{
  "name": "用户注册流程测试",
  "nodes": [
    {
      "id": "step_register",
      "type": "api",
      "apiId": "register_api",
      "params": {
        "body": {
          "username": "testuser${{random(8)}}",
          "email": "test${{random(6)}}@example.com",
          "password": "Test123456"
        }
      },
      "extract": [
        {
          "name": "userId",
          "type": "jsonpath",
          "path": "$.data.id"
        }
      ],
      "assertions": [
        {
          "type": "status",
          "expected": 201
        },
        {
          "type": "jsonpath",
          "path": "$.data.id",
          "operator": "exists"
        }
      ]
    },
    {
      "id": "step_send_email",
      "type": "api",
      "apiId": "send_verification_api",
      "params": {
        "body": {
          "userId": "{{userId}}"
        }
      }
    },
    {
      "id": "step_activate",
      "type": "api",
      "apiId": "activate_api",
      "params": {
        "pathParams": {
          "id": "{{userId}}"
        }
      }
    },
    {
      "id": "step_cleanup",
      "type": "api",
      "apiId": "delete_user_api",
      "params": {
        "pathParams": {
          "id": "{{userId}}"
        }
      },
      "isCleanup": true
    }
  ],
  "edges": [
    { "from": "start", "to": "step_register" },
    { "from": "step_register", "to": "step_send_email" },
    { "from": "step_send_email", "to": "step_activate" },
    { "from": "step_activate", "to": "step_cleanup" },
    { "from": "step_cleanup", "to": "end" }
  ]
}
```

### 案例 2: 订单创建流程（含并发）

```
1. 用户登录
   ↓
2. 并发查询
   ├→ 查询商品列表
   ├→ 查询库存
   └→ 查询优惠券
   ↓
3. 创建订单
   ↓
4. 支付订单
   ↓
5. 清理订单
```

---

## 📚 相关文档

- [平台设置配置](07_PLATFORM_SETTINGS.md) - 了解全局配置和独立配置
- [API 智能采集](05_API_CAPTURE.md) - 了解如何采集 API
- [AI 生成指南](03_AI_GENERATION.md) - 了解 AI 智能生成功能
- [执行与监控](06_EXECUTION.md) - 了解测试执行过程

---

<div align="center">

**准备好了吗？**

[查看 AI 生成指南 →](03_AI_GENERATION.md)

[⬅️ 返回文档首页](../README.md)

</div>



