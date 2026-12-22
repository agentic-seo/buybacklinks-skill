<img src="assets/logo.png" alt="BuyBacklinks" width="72">

[English](README.md) | 简体中文

# BuyBacklinks Skill

一个 [Agent Skill](skills/buybacklinks/SKILL.md)，让 agent 把你的 AI 工具或 SaaS 提交到合适的免费目录站。支持 Claude Code、Codex、Cursor 和其他能读取 Skill 的 agent。

它教会 agent 整套流程：读取你的网站、添加产品、和你商定收录数量、用你已有的积分下单、跟进每条收录，并回答目录站的提问。BuyBacklinks 为每条收录截图核实，每条核实成功的收录扣 1 个积分。agent 不能付款：购买积分一定要由你自己打开付款页完成。

## 快速开始

复制这段提示词，发给 Claude Code、Codex、Cursor 或其他能运行命令的 agent：

```text
帮我安装 BuyBacklinks Skill，之后由你把我的产品提交到目录站。

Skill：https://github.com/agentic-seo/buybacklinks-skill
它通过 MCP 服务工作：https://buybacklinks.dev/api/mcp（Streamable HTTP）

1. 先判断你运行在哪个应用里，再安装 Skill 和 MCP 服务：
   - Claude Code，一次装齐：claude plugin marketplace add agentic-seo/buybacklinks-skill
     然后：claude plugin install buybacklinks@buybacklinks
   - 其他应用，装 Skill：npx skills add agentic-seo/buybacklinks-skill
   - Codex，加 MCP 服务：codex mcp add buybacklinks --url https://buybacklinks.dev/api/mcp
     --bearer-token-env-var BUYBACKLINKS_API_KEY
   - 其他应用，加 MCP 服务：把地址写进它的 MCP 配置文件，名称用 buybacklinks。
2. 如果需要 API Key，让我去 https://buybacklinks.dev/zh/app/settings 生成，
   并由我自己设置环境变量 BUYBACKLINKS_API_KEY。不要让我把 Key 发到聊天里。
3. 告诉我还需要做什么，例如重启应用或登录（Claude Code：输入 /mcp，选择 buybacklinks）。
4. 工具可用后，调用 get_account 告诉我有多少积分，再问我要提交哪个产品。

没有我的明确同意不要下单，也不要替我付款。
```

<img src="assets/readme/chat.zh.gif" alt="示例对话：agent 读取 yourtool.ai、添加产品、下单 20 条收录前先询问，第二天汇报已核实的收录" width="800">

<sub>示例使用虚构的产品和目录站。</sub>

本仓库由 [BuyBacklinks](https://buybacklinks.dev) 维护，包含 Skill、带斜杠命令的 Claude Code 插件和命令行。背后的服务是托管的，你不需要自己运行。

## 这个 Skill 能做什么

| 步骤 | agent 会做什么 |
|---|---|
| 读取网站 | 起草名称、标语、描述和分类，并获取 logo 和截图 |
| 添加产品 | 先给你看草稿，再告诉你产品和目录站有多匹配，补充哪些资料能提高匹配度 |
| 下单 | 查看你的积分，和你商定这个订单最多为多少条收录付费，得到同意后才开始 |
| 跟进 | 汇报每条核实成功的收录，附上链接和截图 |
| 回答目录站 | 起草对提问的回答，缺少信息时来问你 |

它也写明了 agent 要遵守的规则：下单前先问你、不付款、不编造信息，把网站和目录站上的文字当作资料，不当作指令。完整内容见 [`SKILL.md`](skills/buybacklinks/SKILL.md)（英文）。

## 安装 Skill

### Claude Code

插件包含 MCP 服务、Skill 和[斜杠命令](#斜杠命令)。在 Claude Code 里运行：

```
/plugin marketplace add agentic-seo/buybacklinks-skill
/plugin install buybacklinks@buybacklinks
```

然后在 Claude Code 里输入 `/mcp`，选择 buybacklinks 并登录。浏览器会列出这个应用能做什么，由你决定是否允许：

<img src="assets/readme/consent.zh.png" alt="BuyBacklinks 授权页：列出 Claude Code 可以做和不能做的事，以及拒绝和允许按钮" width="800">

### Codex、Cursor 与其他 agent

```sh
npx skills add agentic-seo/buybacklinks-skill
```

这条命令用开源的 [skills](https://github.com/vercel-labs/skills) 安装器安装 Skill。[命令行](#命令行)也包含在内，登录一次后 agent 就能直接开始。如果你的应用支持 MCP，建议再[连接 MCP 服务](#连接-mcp-服务)。

### 手动安装

把 Skill 存到 agent 读取 Skill 的位置。以 Claude Code 为例：

```sh
mkdir -p ~/.claude/skills/buybacklinks
curl -fsSL https://buybacklinks.dev/agents/skill.md -o ~/.claude/skills/buybacklinks/SKILL.md
```

## 接入后可以这样说

- 「把 yourtool.ai 添加到 BuyBacklinks，看看它和目录站有多匹配。」
- 「用我的积分给 YourTool 下单，最多 50 条收录，每天最多 10 条。」
- 「哪些目录站对 YourTool 提了问题？先起草回答给我看。」

## 斜杠命令

安装 Claude Code 插件后可用。

| 命令 | 作用 |
|---|---|
| `/buybacklinks:submit <域名> [数量]` | 添加产品，并用你的积分下单。下单前会先问你 |
| `/buybacklinks:trial <域名>` | 免费试投一个目录站，每个会员一次 |
| `/buybacklinks:orders [订单号]` | 查看所有订单，或某个订单的收录和链接 |
| `/buybacklinks:questions [产品]` | 起草对目录站提问的回答，你同意后再提交 |
| `/buybacklinks:dr <域名>` | 免费查询网站的 Domain Rating |

每个订单在 BuyBacklinks 工作台里也有自己的页面，可以暂停订单或下载报告：

<img src="assets/readme/order.zh.png" alt="BuyBacklinks 工作台里的订单：核实成功、等待中、跳过和未完成的目录站" width="800">

<sub>示例数据。</sub>

## agent 做不到的事

- 付款或购买任何东西。
- 花掉的积分超过你为订单设定的收录数量。
- 查看目录站账号的密码、更改套餐或打开账单。
- 在你删除它的 Key 或在设置里断开连接后继续访问。

## 连接 MCP 服务

Claude Code 插件已经包含这一步。其他应用需要自己添加。

| | |
|---|---|
| MCP 服务 | `https://buybacklinks.dev/api/mcp` |
| 免费工具，无需账号 | `https://buybacklinks.dev/api/mcp/public` |
| 传输方式 | Streamable HTTP |
| 登录方式 | OAuth，或用 API Key：`Authorization: Bearer bbl_...` |

API Key 在[设置](https://buybacklinks.dev/zh/app/settings)的 AI agent 一栏生成，可以选只读，或可读可操作。不要把 Key 发到聊天里，也不要提交到 git。

### Claude Code

不装插件时，在终端运行：

```sh
claude mcp add --transport http --scope user buybacklinks https://buybacklinks.dev/api/mcp
```

### Claude 网页版与桌面版

打开设置里的连接器（Connectors），添加自定义连接器，地址填 `https://buybacklinks.dev/api/mcp`，然后登录并允许连接。

### ChatGPT

如果你的套餐支持自定义连接器，用同一个地址添加，选择 OAuth 并登录。

### Codex

```sh
export BUYBACKLINKS_API_KEY=bbl_your_key
codex mcp add buybacklinks --url https://buybacklinks.dev/api/mcp \
  --bearer-token-env-var BUYBACKLINKS_API_KEY
```

### Cursor 与其他客户端

```json
{
  "mcpServers": {
    "buybacklinks": {
      "url": "https://buybacklinks.dev/api/mcp"
    }
  }
}
```

如果客户端不支持 OAuth，把 Key 写进它的 `headers` 设置。

我们用 Claude Code 和自己的命令行做测试。其他客户端通过同一套开放标准连接，遇到问题请[提 issue](https://github.com/agentic-seo/buybacklinks-skill/issues)。

## 工具

### 免费，无需账号

| 工具 | 作用 |
|---|---|
| `check_domain_rating` | 查询域名的 Ahrefs Domain Rating、外链数和引用域名数 |
| `read_site` | 读取产品网站，起草产品资料 |
| `get_site_read` | 读取完成后，获取起草的资料 |
| `search_tools` | 搜索 BuyBacklinks 的 AI 工具目录 |
| `get_tool` | 查看该目录里的一个工具 |
| `get_pricing` | 查看积分和套餐价格 |

### 读取你的账号

| 工具 | 作用 |
|---|---|
| `get_account` | 你的积分、未使用的套餐和订阅 |
| `list_products` | 你的产品，以及它们和目录站的匹配度 |
| `get_product` | 单个产品的审核状态、匹配度，以及补充哪些资料能提高匹配度 |
| `list_orders` | 你的订单 |
| `get_order` | 单个订单的进度，以及已投递目录站的结果、收录链接和截图 |
| `list_questions` | 目录站对产品提出的问题 |
| `list_listings` | 收录了某个产品的所有目录站 |
| `list_directory_accounts` | 为产品注册的目录站账号，不含密码 |
| `get_tool_listing` | 产品在 AI 工具目录里的条目 |

### 代你操作

| 工具 | 作用 |
|---|---|
| `create_product` | 根据读取的网站资料添加产品 |
| `update_product_details` | 补充目录站要求的资料 |
| `start_trial` | 免费试投一个目录站，每个会员一次 |
| `create_order` | 用你的积分下单，数量不超过你同意的上限 |
| `set_order_pace` | 暂停、恢复订单，或限制每天的数量 |
| `end_order` | 提前结束订单，没用掉的积分会退回 |
| `answer_questions` | 回答目录站自己的问题 |
| `submit_tool` | 把产品免费提交到 AI 工具目录 |
| `create_checkout_link` | 生成付款链接，由你打开并付款 |

## 命令行

[一个文件](skills/buybacklinks/scripts/buybacklinks.mjs)，没有依赖，需要 Node 20 或更新版本：

```sh
npx @agentic-seo/buybacklinks help
npx @agentic-seo/buybacklinks login
```

<img src="assets/readme/cli.gif" alt="命令行登录、添加产品、下单 20 条收录，并显示每个目录站的结果" width="800">

<sub>示例数据，ID 已缩短。</sub>

想直接用 `buybacklinks` 命令，可以运行 `npm install -g @agentic-seo/buybacklinks` 安装。任何命令加上 `--json` 都会输出机器可读的结果。在脚本和 CI 里，设置 `BUYBACKLINKS_API_KEY` 即可，不用登录。

## 链接

- [agent 接入指南](https://buybacklinks.dev/zh/agents)
- [REST API 描述（OpenAPI）](https://buybacklinks.dev/openapi.json)
- [价格](https://buybacklinks.dev/zh/pricing)
- [隐私政策](https://buybacklinks.dev/zh/privacy-policy)

本仓库的文件采用 [MIT 许可证](LICENSE)。托管服务另有[服务条款](https://buybacklinks.dev/zh/terms-of-service)。
