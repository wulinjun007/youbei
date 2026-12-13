# 11 自动化工作台 20 个：选型、证据与试跑

> 检索日期：2026-12-14（北京时间）。检索方式：GitHub 官方 API（`gh api search/repositories` 与仓库元数据），README 逐个人工阅读。星标只作同分参考。
> 统一样题：**把一条脱敏预警短信改写成“3 条行动 + 求助入口 + 来源标注”，经过起草、审阅、人工批准、发布；模型超时或人工退回后可恢复，且不重复执行。**
> 通过标准：不新增事实；含 110/120/119 中至少一个入口；含来源（发布单位/时间）；出现“保证安全”等绝对化表述即失败；中断恢复后不重复调用起草模型；所有步骤有执行记录。

## 11.1 检索与纳入

- 主要查询词（中英）：`multi-agent orchestration`、`local LLM gateway`、`model router fallback`、`agent observability`、`human-in-the-loop workflow`、`durable execution`、`workflow engine self-hosted`、`agent checkpoint resume`、`LLM eval CI`、`本地 大模型 工作流`、`智能体 编排`。
- 纳入范围：能承接“模型管理 / 任务编排 / 执行追踪 / 人工审核 / 失败恢复”中至少两步；有公开源码与文档；最近 12 个月有提交（归档项目单列说明）。
- 排除：纯模型推理框架（除非承担路由/管理）、纯聊天 UI、无源码的 SaaS、归档项目（Flowise 2026-08 归档、AutoGen 2026-11 归档）。
- 合并重复：n8n/n8n-io 同一仓库；LangGraph 与 LangChain 分开计，只取 LangGraph；OpenAI Agents SDK 只取 Python 版。
- 结果：合格 20 个；不足 20 的领域（中文开源编排）没有合格项目。

## 11.2 排名总表（业务适配 40% + 本地/远程 30% + 追踪恢复 20% + 维护许可 10%）

| # | 项目 | 业务 40 | 本地/远程 30 | 追踪恢复 20 | 维护许可 10 | 总分 | 一句话定位 |
|---|---|---|---|---|---|---|---|
| 1 | [Dify](https://github.com/langgenius/dify) | 5 | 5 | 4 | 5 | **4.8** | LLM 应用/工作流一体化平台 |
| 2 | [n8n](https://github.com/n8n-io/n8n) | 5 | 5 | 4 | 5 | **4.8** | 通用自动化 + AI 工作流 |
| 3 | [LangGraph](https://github.com/langchain-ai/langgraph) | 4 | 5 | 5 | 5 | **4.6** | 有状态多智能体编排库 |
| 4 | [Temporal](https://github.com/temporalio/temporal) | 3 | 5 | 5 | 5 | **4.2** | 持久化执行引擎 |
| 5 | [Windmill](https://github.com/windmill-labs/windmill) | 4 | 5 | 3 | 4 | **4.1** | 代码优先的工作流/审批 |
| 6 | [Activepieces](https://github.com/activepieces/activepieces) | 4 | 4 | 4 | 4 | **4.0** | 无代码自动化 + 人工审批 |
| 7 | [Prefect](https://github.com/PrefectHQ/prefect) | 3 | 5 | 4 | 5 | **4.0** | Python 工作流编排 |
| 8 | [LiteLLM](https://github.com/BerriAI/litellm) | 3 | 5 | 3 | 5 | **3.8** | 多模型网关与降级 |
| 9 | [Langfuse](https://github.com/langfuse/langfuse) | 2 | 5 | 5 | 5 | **3.8** | LLM 追踪与评测 |
| 10 | [OpenAI Agents SDK](https://github.com/openai/openai-agents-python) | 3 | 4 | 4 | 5 | **3.7** | 轻量多智能体 SDK |
| 11 | [Phoenix](https://github.com/Arize-ai/phoenix) | 2 | 5 | 5 | 4 | **3.7** | OpenTelemetry 追踪/评测 |
| 12 | [Langflow](https://github.com/langflow-ai/langflow) | 4 | 4 | 2 | 4 | **3.6** | 可视化 flow 构建器 |
| 13 | [Promptfoo](https://github.com/promptfoo/promptfoo) | 2 | 5 | 4 | 5 | **3.6** | 提示评测与红队 CLI |
| 14 | [CrewAI](https://github.com/crewAIInc/crewAI) | 3 | 4 | 3 | 5 | **3.5** | 角色化多智能体框架 |
| 15 | [DeepEval](https://github.com/confident-ai/deepeval) | 2 | 5 | 3 | 5 | **3.4** | LLM 单元测试框架 |
| 16 | [OpenHands](https://github.com/OpenHands/OpenHands) | 2 | 4 | 4 | 5 | **3.3** | 沙箱内自主编码智能体 |
| 17 | [Open WebUI](https://github.com/open-webui/open-webui) | 2 | 5 | 2 | 5 | **3.2** | 本地模型聊天/管理界面 |
| 18 | [Ollama](https://github.com/ollama/ollama) | 2 | 5 | 1 | 5 | **3.0** | 本地模型运行时 |
| 19 | [vLLM](https://github.com/vllm-project/vllm) | 1 | 5 | 1 | 5 | **2.6** | 高吞吐推理服务 |
| 20 | [LocalAI](https://github.com/mudler/LocalAI) | 1 | 5 | 1 | 4 | **2.5** | OpenAI 兼容本地推理 |

**为什么通用工具排名不低**：它们在“能承接哪一步”上得分。LiteLLM 只做路由，但它是“本地/远程模型管理”的核心一层；Ollama/vLLM 只做推理，但决定了本地能力上限。

## 11.3 逐项图解与证据

> 证据级别：**实测通过**（本机跑过）/ **实测受限**（装了但缺环境）/ **官方演示可见**（README/官网有截图或演示）/ **源码或文档可见**（只读文档）/ **待核验**。
> 客户端 = 人在哪操作；推理 = 模型在哪跑；交接 = 智能体/步骤怎么传递；数据 = 原始输入与产物存哪。

### 1. Dify — 4.8
- 机制：可视化画布把 LLM 节点、知识库、工具、条件分支串成工作流；模型供应商集中管理；运行日志可看每步输入输出。README 明确“AI workflow、RAG、agent、model management、observability”。
- 客户端：浏览器（Web）；推理：任意外部 API 或自托管模型；交接：工作流节点/Agent 策略；数据：Postgres + Redis + 向量库，本地部署。
- 可借用：**模型供应商与工作流解耦**；每个节点可单独调试；发布前用“草稿/发布”两态。
- 证据：README + 官方文档；**实测受限**：本机 Docker 守护进程未启动，未跑。
- 试跑：`git clone https://github.com/langgenius/dify && cd dify/docker && cp .env.example .env && docker compose up -d`；输入统一样题；通过：工作流日志能看到模型、耗时、每步输出。

```
[浏览器画布] → [LLM 节点] → [条件/工具] → [输出]
       ↓             ↓
  [模型供应商]   [运行日志/标注]
```

### 2. n8n — 4.8
- 机制：节点式自动化；官方 README 写“multi-step AI workflows with logic, tool use, human approvals, and full observability”“self-host”。执行记录含每节点输入输出、耗时、重试。
- 客户端：Web UI/桌面应用；推理：HTTP/Ollama/任意 API；交接：节点与子工作流；数据：SQLite/Postgres，执行记录在库中。
- 可借用：**错误分支 + 重试 + 人工确认**都在同一张图里；执行记录天然是审计线索。
- 证据：**实测通过**（2.50.9，Node 24）：本地模型节点 4050 ms 返回；故意断开的 URL 触发 2 次尝试后进入降级分支（1057 ms），输出“降级：模型不可用”。
- 试跑：`npx n8n start`（Node ≥24）；导入工作流 JSON；通过：执行记录里能看到重试与降级节点。

```
[Webhook/手动] → [提示词] → [HTTP/Ollama] ─成功→ [规范化]
                                   └─失败→ [重试×2] → [降级]
```

### 3. LangGraph — 4.6
- 机制：状态图；节点是函数，边是控制流；checkpointer 持久化；`interrupt_before` 做人工审核；README 写“durable execution”。
- 客户端：代码库（无 UI）；推理：任意 provider；交接：图边/Command；数据：SQLite/Postgres checkpointer。
- 可借用：**中断点与恢复点显式化**；状态里保留“为什么退回”；恢复不重跑已完成节点。
- 证据：**实测通过**（1.3.3 + qwen2.5-coder:7b）：起草 8.13 s；审阅抓出“缺少求助入口；缺少来源”；批准恢复 0.01 s 且未重复起草；退回后重起草并再次停在人工点；超时降级后仍产出最终稿。
- 试跑：`pip install langgraph langgraph-checkpoint-sqlite`；运行 `research/workflows/trials/langgraph_trial.py`；通过：`no_redraft=true`、`redrafted=true`、`uses_fallback=true`。

```
[起草] → [规则审阅] → ⏸ 人工
   ↑                    ├─批准→ [发布]
   └────退回────────────┘
```

### 4. Temporal — 4.2
- 机制：持久化执行；Workflow/Activity；自动重试、定时器、信号；Web UI 看执行历史。README 写“durable execution platform…automatically handles intermittent failures, and retries failed operations”。
- 客户端：SDK + Web UI；推理：Activity 内调用任意模型；交接：Workflow 信号/子工作流；数据：Temporal 持久化。
- 可借用：**把“模型调用”包成可重试 Activity**；工作流状态与模型调用解耦。
- 证据：README + 官方文档；**官方演示可见**（Web UI 示例）。
- 试跑：`brew install temporal && temporal server start-dev`；用任意 SDK 写 Workflow；通过：杀掉 worker 后恢复，执行历史不重复 Activity。

```
[Workflow] → [Activity: 调模型] → [Activity: 审阅]
     ↑              └─失败重试─┘
 [信号/定时器] ← [人工批准]
```

### 5. Windmill — 4.1
- 机制：代码优先（20+ 语言）脚本/flow；脚本自动变成 UI/API/cron；审批步骤与队列。README 写“code-first platform for workflows, apps and AI agents”“approval、queue”。
- 客户端：Web UI；推理：脚本内任意调用；交接：flow 步骤；数据：Postgres。
- 可借用：**脚本即工作流**，适合工程团队；审批作为一等步骤。
- 证据：README + 文档；**源码或文档可见**。
- 试跑：`docker run -p 8000:8000 windmilllabs/windmill`；通过：flow 里加入 approval 步骤，执行记录可查。

```
[脚本 A] → [审批步骤] → [脚本 B]
     ↓          ↓
 [队列]     [审计日志]
```

### 6. Activepieces — 4.0
- 机制：无代码 pieces；README 明确“Human in the Loop: Delay execution… or require approval”“Form/Chat Interface”。
- 客户端：Web UI；推理：AI pieces/自定义；交接：flow 分支；数据：Postgres。
- 可借用：**审批链接/表单**让非技术审阅者参与。
- 证据：README；**源码或文档可见**。
- 试跑：`docker compose up`（官方 compose）；通过：flow 中加入 approval piece，邮件/表单确认后继续。

```
[触发] → [AI 步骤] → [等待审批] → [发布]
                          ↓
                     [表单/聊天]
```

### 7. Prefect — 4.0
- 机制：Python 装饰器定义 flow/task；重试、缓存、部署、UI。README 写“workflow orchestration framework…elevate a script into a production workflow”。
- 客户端：Python + UI；推理：task 内调用；交接：task 依赖；数据：Prefect API/DB。
- 可借用：**把现有脚本最小改造**成可观测工作流。
- 证据：README + 文档；**源码或文档可见**。
- 试跑：`pip install prefect && prefect server start`；通过：失败 task 重试，UI 看到状态。

```
[@flow] → [@task 起草] → [@task 审阅]
              └─retry─┘
```

### 8. LiteLLM — 3.8
- 机制：OpenAI 兼容网关；虚拟密钥、预算、负载均衡、fallback；README 写“virtual keys, spend tracking, guardrails, load balancing”。
- 客户端：API/Proxy；推理：本地/远程 provider；交接：不负责（纯路由层）；数据：可选日志/DB。
- 可借用：**统一模型名 + fallback 链 + 预算**；调用方不关心后端。
- 证据：**实测通过**（1.113.4）：本地 2.08 s；故意断掉的远程模型 0.95 s 降级到本地（响应 model=ollama/qwen2.5-coder:7b）；无密钥 401。
- 试跑：`pip install 'litellm[proxy]' && litellm --config config.yaml --port 4001`；通过：`remote-broken` 请求返回本地模型结果，日志有 fallback。

```
[客户端] → [LiteLLM 网关] ─本地→ [Ollama]
                    └─远程失败→ [fallback 本地]
```

### 9. Langfuse — 3.8
- 机制：追踪、评测、提示管理、数据集；自托管；README 写“agent evals and observability”“self-hosting”。
- 客户端：Web UI；推理：被追踪应用；交接：trace/span；数据：Postgres + ClickHouse。
- 可借用：**每次模型调用留 trace_id**，把“为什么这么答”变成可查记录。
- 证据：README + 文档；**源码或文档可见**。
- 试跑：官方 docker compose；通过：应用接入 SDK 后，UI 看到完整 trace 与耗时。

```
[应用] → [SDK/OTel] → [Langfuse]
                          ↓
                    [trace/评分]
```

### 10. OpenAI Agents SDK — 3.7
- 机制：Agent = 指令 + 工具 + guardrails + handoffs；provider-agnostic；tracing 内置。
- 客户端：Python/JS SDK；推理：任意 provider；交接：handoff；数据：session/外部。
- 可借用：**handoff 与 guardrail 是一等概念**；适合“分诊→专家”结构。
- 证据：README；**源码或文档可见**。
- 试跑：`pip install openai-agents`；定义两个 agent 与 handoff；通过：trace 显示交接。

```
[分诊 Agent] ─handoff→ [专家 Agent]
       ↓                  ↓
   [guardrail]        [工具调用]
```

### 11. Phoenix — 3.7
- 机制：OpenTelemetry 追踪、评测、Playground、重放；可本地跑。
- 客户端：Web UI；推理：被追踪应用；交接：span；数据：SQLite/Postgres。
- 可借用：**本地可跑的 trace + 重放**，适合开发期调试。
- 证据：README；**源码或文档可见**。
- 试跑：`pip install arize-phoenix && phoenix serve`；通过：应用上报 trace，UI 可重放。

```
[应用] → [OTel] → [Phoenix UI]
                      ↓
                [重放/对比]
```

### 12. Langflow — 3.6
- 机制：可视化 flow；任意 API/模型；可导出为 API。README 强调可视化构建。
- 客户端：Web UI；推理：任意；交接：节点；数据：本地 DB。
- 可借用：**非工程同事也能改流程**；适合做评审演示。
- 证据：README；**源码或文档可见**。
- 试跑：`pip install langflow && langflow run`；通过：拖出“模型→审阅→输出”并运行。

```
[画布节点] → [模型] → [审阅] → [输出]
```

### 13. Promptfoo — 3.6
- 机制：CLI/库；评测、红队、CI；支持本地模型。README 写“evaluating and red-teaming LLM-based apps”。
- 客户端：CLI；推理：任意；交接：无；数据：本地 YAML/JSON。
- 可借用：**把“什么算对”写成测试用例**，进 CI。
- 证据：README；**源码或文档可见**。
- 试跑：`npx promptfoo@latest eval`；通过：20 条用例有通过率与失败明细。

```
[用例 YAML] → [批量跑模型] → [评分/红队报告]
```

### 14. CrewAI — 3.5
- 机制：Crews（角色协作）+ Flows（事件驱动）；memory、human input、observability；支持 Ollama。
- 客户端：Python；推理：本地/远程；交接：任务/角色；数据：外部。
- 可借用：**角色分工**适合“起草/事实核查/风险审阅”三角色。
- 证据：README；**源码或文档可见**。
- 试跑：`pip install crewai && crewai create crew demo`；通过：三角色输出与交接记录。

```
[研究员] → [起草] → [审阅]
              ↓
          [memory]
```

### 15. DeepEval — 3.4
- 机制：Pytest 风格 LLM 测试；指标、轨迹评估、CI；README 写“unit testing LLM app”。
- 客户端：Python/CLI；推理：任意；交接：轨迹；数据：本地。
- 可借用：**把每个失败案例变成回归测试**。
- 证据：README；**源码或文档可见**。
- 试跑：`pip install deepeval && deepeval test run`；通过：失败用例可复现。

```
[测试用例] → [模型] → [指标] → [CI 门禁]
```

### 16. OpenHands — 3.3
- 机制：沙箱内自主编码；浏览器/终端/文件；轨迹可回放。README 强调 sandbox/runtime。
- 客户端：Web/CLI；推理：任意；交接：agent runtime；数据：workspace/轨迹。
- 可借用：**沙箱 + 轨迹**，适合“执行后审查”的模式。
- 证据：README；**官方演示可见**。
- 试跑：官方 Docker 镜像；通过：完成一个小任务并回放轨迹。

```
[任务] → [沙箱 Agent] → [文件/终端]
              ↓
          [轨迹回放]
```

### 17. Open WebUI — 3.2
- 机制：本地模型聊天/管理；支持 Ollama 与 OpenAI API；多用户/RBAC（企业版）。
- 客户端：Web；推理：本地/远程；交接：无；数据：SQLite/Postgres。
- 可借用：**给非技术用户一个统一入口**；模型切换可见。
- 证据：README；**源码或文档可见**。
- 试跑：`docker run -p 3000:8080 -e OLLAMA_BASE_URL=http://host.docker.internal:11434 openwebui/open-webui`；通过：能在 UI 切换本地/远程模型。

```
[浏览器] → [Open WebUI] → [Ollama/远程 API]
```

### 18. Ollama — 3.0
- 机制：本地模型运行时；REST API；模型管理。README 写“REST API for running and managing models”。
- 客户端：CLI/API；推理：本机；交接：无；数据：本机模型目录。
- 可借用：**本地基线**与隐私边界；所有试验先跑本地。
- 证据：**实测通过**（qwen2.5-coder:7b，8.13 s 起草；qwen3:4b 因思考模式默认输出被截断，需换模型或加 `think:false`）。
- 试跑：`ollama run qwen2.5-coder:7b`；通过：`/api/chat` 返回内容。

```
[客户端] → [Ollama API] → [本机模型]
```

### 19. vLLM — 2.6
- 机制：高吞吐推理；OpenAI 兼容 API；PagedAttention。
- 客户端：API；推理：本机 GPU；交接：无；数据：模型目录。
- 可借用：**本地高并发**时替代 Ollama。
- 证据：README；**源码或文档可见**。
- 试跑：`pip install vllm && vllm serve <model>`；通过：`/v1/chat/completions` 返回。

```
[客户端] → [vLLM server] → [GPU 模型]
```

### 20. LocalAI — 2.5
- 机制：OpenAI 兼容本地推理，支持多后端；Docker 友好。
- 客户端：API；推理：本机；交接：无；数据：模型目录。
- 可借用：**无 GPU 时的本地兜底**。
- 证据：README；**源码或文档可见**。
- 试跑：`docker run -p 8080:8080 localai/localai`；通过：OpenAI 兼容调用成功。

```
[客户端] → [LocalAI] → [本地后端]
```

## 11.4 三条路径演示（正常 / 超时 / 人工退回）

```
正常：
[输入] → [起草: 本地模型] → [规则审阅] → [人工批准] → [发布] → [trace/执行记录]

超时：
[输入] → [起草: 本地模型] ─超时→ [降级模板] → [审阅] → [人工批准] → [发布]
                                   └→ 记录 degraded=true，不重试风暴

人工退回：
[输入] → [起草] → [审阅] → ⏸ 人工退回（附理由）
                              ↓
                        [重新起草] → [审阅] → ⏸ 人工
                              ↑
                        已完成节点不重跑
```

## 11.5 实测记录（本机，2026-12-14）

| 项目 | 版本 | 结果 | 关键数据 |
|---|---|---|---|
| LangGraph | 1.3.3 | 实测通过 | 起草 8.13 s；批准恢复 0.01 s 且不重复起草；退回重起草；超时降级后仍有终稿 |
| LiteLLM | 1.113.4 | 实测通过 | 本地 2.08 s；远程断开 0.95 s 降级；无密钥 401 |
| n8n | 2.50.9 | 实测通过 | 本地节点 4050 ms；断开 URL 1057 ms 内重试并降级 |
| Dify | — | 实测受限 | 本机 Docker 守护进程未启动；给出 compose 复现 |
| Ollama | 0.34.2 | 实测通过 | qwen2.5-coder:7b 可用；qwen3:4b 默认思考模式会吃满 token |

原始结果：`research/workflows/trials/langgraph_results.json`、`litellm_results.json`、`n8n/ok_out.json`、`n8n/fail_out.json`。

## 11.6 最值得移植的一项机制

**“起草 → 审阅 → 人工批准”三段式 + 可恢复检查点 + 模型降级**，而不是某个具体工具。

- 用 LangGraph 定义状态与中断点（恢复不重跑）。
- 用 LiteLLM 做本地/远程路由与降级（模型挂了不影响流程）。
- 用 n8n 做外围自动化与人工通知（执行记录即审计）。
- 用 Promptfoo/DeepEval 把每次失败变成回归测试。

这套组合的价值：**模型可以换、工具可以换，但“谁批准、在哪停、失败怎么办”不变。**

## 11.7 局限

- 20 个项目只核对了 README/文档与少量实测；没有逐个部署，代码质量、安全性、性能未评估。
- 星标、推送时间会变；许可证以仓库声明为准（n8n 为 Sustainable Use License，Dify/LiteLLM/Langfuse 为“开源核心 + 企业条款”，商用前需读原文）。
- 没有真实远程模型凭证，远程路径只用“故意断开的端点”验证降级，没有验证真实远程延迟与配额。
- 截图：为避免转载版权，报告只保留官方链接与自绘流程图；需要真实界面时按试跑命令启动后自取。
