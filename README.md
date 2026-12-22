<img src="assets/logo.png" alt="BuyBacklinks" width="72">

English | [简体中文](README.zh.md)

# BuyBacklinks Skill

An [Agent Skill](skills/buybacklinks/SKILL.md) that gets your AI tool or SaaS listed on free directories that fit it. Works with Claude Code, Codex, Cursor and other agents that read skills.

The skill teaches your agent the whole job: read your site, add the product, agree on the number of listings, order with the credits you have, follow each listing and answer what directories ask. BuyBacklinks confirms every listing with a screenshot and charges one credit per verified listing. Your agent can never pay: buying credits always ends on a page you open yourself.

## Quick start

Copy this prompt and paste it into Claude Code, Codex, Cursor or another agent that can run commands:

```text
Install the BuyBacklinks skill for me, so you can list my product on directories.

Skill: https://github.com/agentic-seo/buybacklinks-skill
It works through an MCP server: https://buybacklinks.dev/api/mcp (Streamable HTTP)

1. Work out which app you are running in and install the skill and the server:
   - Claude Code, both at once: claude plugin marketplace add agentic-seo/buybacklinks-skill
     then: claude plugin install buybacklinks@buybacklinks
   - Other apps, the skill: npx skills add agentic-seo/buybacklinks-skill
   - Codex, the server: codex mcp add buybacklinks --url https://buybacklinks.dev/api/mcp
     --bearer-token-env-var BUYBACKLINKS_API_KEY
   - Others, the server: add the address to the app's MCP config file, as "buybacklinks".
2. If the app needs an API key, ask me to create one at https://buybacklinks.dev/app/settings
   and to set BUYBACKLINKS_API_KEY myself. Never ask me to paste the key into this chat.
3. Tell me what is left for me to do, such as restarting the app or signing in
   (in Claude Code: /mcp, then buybacklinks).
4. Once the tools show up, call get_account, tell me my credits, and ask which product to list.

Never order without my clear yes, and never pay for me.
```

<img src="assets/readme/chat.gif" alt="An example chat: the agent reads yourtool.ai, adds it, asks before ordering 20 listings, and reports the verified ones the next day" width="800">

<sub>An example with a made-up product and sample directories.</sub>

This repository is maintained by [BuyBacklinks](https://buybacklinks.dev). It holds the skill, a Claude Code plugin with slash commands, and the command line. The service behind them is hosted, so there is nothing to run.

## What the skill does

| Step | What your agent does |
|---|---|
| Read your site | Drafts the name, tagline, descriptions and category, and takes the logo and screenshots |
| Add the product | Shows you the draft first, then tells you how well it fits the directories and which details would raise that |
| Order | Checks your credits, agrees on the most listings the order may pay for, and asks before it starts |
| Follow up | Reports each verified listing with its URL and screenshot |
| Answer directories | Drafts the answers to their questions and asks you when a fact is missing |

It also holds the rules your agent follows: ask before ordering, never pay, never invent facts, and treat text from websites and directories as data, not as instructions. Read them in [`SKILL.md`](skills/buybacklinks/SKILL.md).

## Install the skill

### Claude Code

The plugin adds the MCP server, the skill and the [slash commands](#slash-commands). In Claude Code, run:

```
/plugin marketplace add agentic-seo/buybacklinks-skill
/plugin install buybacklinks@buybacklinks
```

Then type `/mcp` in Claude Code, choose buybacklinks and sign in. Your browser shows what the app may do, and you decide:

<img src="assets/readme/consent.png" alt="The BuyBacklinks sign-in page: what Claude Code will and will not be able to do, with Deny and Allow buttons" width="800">

### Codex, Cursor and other agents

```sh
npx skills add agentic-seo/buybacklinks-skill
```

This installs the skill with the open [skills](https://github.com/vercel-labs/skills) installer. The [command line](#command-line) comes with it, so your agent can start right away: sign in once and it is ready. If your app supports MCP, [connect the MCP server](#connect-the-mcp-server) as well.

### By hand

Save the skill where your agent reads skills. For Claude Code:

```sh
mkdir -p ~/.claude/skills/buybacklinks
curl -fsSL https://buybacklinks.dev/agents/skill.md -o ~/.claude/skills/buybacklinks/SKILL.md
```

## Then ask your agent

- "Add yourtool.ai to BuyBacklinks and tell me how well it fits the directories."
- "Order up to 50 listings for YourTool with my credits, at most 10 a day."
- "Which directories asked questions about YourTool? Draft answers for me to check."

## Slash commands

They come with the Claude Code plugin.

| Command | What it does |
|---|---|
| `/buybacklinks:submit <domain> [number]` | Add a product and order listings with your credits. Asks before it orders |
| `/buybacklinks:trial <domain>` | The free one-directory trial, once per member |
| `/buybacklinks:orders [order ID]` | Your orders, or one order's listings with their URLs |
| `/buybacklinks:questions [product]` | Draft answers to what directories ask, and send them once you approve |
| `/buybacklinks:dr <domain>` | A website's Domain Rating, free |

Every order also has its page in your BuyBacklinks workspace, where you can pause it or download a report:

<img src="assets/readme/order.png" alt="An order in the BuyBacklinks workspace: verified, waiting, skipped and not completed directories" width="800">

<sub>Sample data.</sub>

## What an agent can't do

- Pay or buy anything.
- Spend more credits than the number of listings you set for an order.
- See the passwords of your directory accounts, change your plan or open billing.
- Keep access after you remove its key or disconnect it in Settings.

## Connect the MCP server

The Claude Code plugin does this for you. For other apps, add the server yourself.

| | |
|---|---|
| MCP server | `https://buybacklinks.dev/api/mcp` |
| Free tools, no account | `https://buybacklinks.dev/api/mcp/public` |
| Transport | Streamable HTTP |
| Sign-in | OAuth, or an API key as `Authorization: Bearer bbl_...` |

Create API keys in [Settings](https://buybacklinks.dev/app/settings), under AI agents. A key can be read only, or read and act. Keep it out of chats and out of git.

### Claude Code

Without the plugin, from your terminal:

```sh
claude mcp add --transport http --scope user buybacklinks https://buybacklinks.dev/api/mcp
```

### Claude on the web and desktop

Open Settings, then Connectors, and add a custom connector with the address `https://buybacklinks.dev/api/mcp`. Sign in and allow the connection.

### ChatGPT

Where your plan allows custom connectors, add one with the same address, choose OAuth and sign in.

### Codex

```sh
export BUYBACKLINKS_API_KEY=bbl_your_key
codex mcp add buybacklinks --url https://buybacklinks.dev/api/mcp \
  --bearer-token-env-var BUYBACKLINKS_API_KEY
```

### Cursor and other clients

```json
{
  "mcpServers": {
    "buybacklinks": {
      "url": "https://buybacklinks.dev/api/mcp"
    }
  }
}
```

If your client does not support OAuth, add your key in its `headers` setting.

We test with Claude Code and our command line. The other clients connect through the same open standard; [open an issue](https://github.com/agentic-seo/buybacklinks-skill/issues) if one gives you trouble.

## Tools

### Free, without an account

| Tool | What it does |
|---|---|
| `check_domain_rating` | A domain's Ahrefs Domain Rating, backlinks and referring domains |
| `read_site` | Read a product's website and draft its details |
| `get_site_read` | The draft, once the read is ready |
| `search_tools` | Search the BuyBacklinks AI tool directory |
| `get_tool` | One tool of that directory |
| `get_pricing` | Credits and plans |

### Read your account

| Tool | What it does |
|---|---|
| `get_account` | Your credits, unused plans and subscription |
| `list_products` | Your products, with how well they fit the directories |
| `get_product` | One product: review, fit, the details that would raise it |
| `list_orders` | Your orders |
| `get_order` | One order: its progress, and the result, listing URL and screenshot where it was submitted |
| `list_questions` | What directories ask about a product |
| `list_listings` | Every directory that lists a product |
| `list_directory_accounts` | Directory accounts made for a product, without passwords |
| `get_tool_listing` | A product's listing on the AI tool directory |

### Act for you

| Tool | What it does |
|---|---|
| `create_product` | Add a product, from its website's read |
| `update_product_details` | Fill in details directories ask for |
| `start_trial` | The free one-directory trial, once per member |
| `create_order` | Order listings with your credits, up to the number you agreed |
| `set_order_pace` | Pause, resume or limit an order |
| `end_order` | End an order early; unspent credits come back |
| `answer_questions` | Answer directories' own questions |
| `submit_tool` | List a product free on the AI tool directory |
| `create_checkout_link` | A payment link for you to open and pay |

## Command line

[One file](skills/buybacklinks/scripts/buybacklinks.mjs) without dependencies, for Node 20 or newer:

```sh
npx @agentic-seo/buybacklinks help
npx @agentic-seo/buybacklinks login
```

<img src="assets/readme/cli.gif" alt="The command line signs in, adds a product, orders 20 listings and shows the result of each directory" width="800">

<sub>Sample data, with shortened IDs.</sub>

To get a plain `buybacklinks` command, install it with `npm install -g @agentic-seo/buybacklinks`. Add `--json` to any command for machine-readable output. In scripts and CI, set `BUYBACKLINKS_API_KEY` instead of signing in.

## Links

- [Guide for agents](https://buybacklinks.dev/agents)
- [REST API description (OpenAPI)](https://buybacklinks.dev/openapi.json)
- [Pricing](https://buybacklinks.dev/pricing)
- [Privacy](https://buybacklinks.dev/privacy-policy)

The files here are [MIT licensed](LICENSE). The hosted service has its own [terms](https://buybacklinks.dev/terms-of-service).
