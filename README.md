<img src="assets/logo.png" alt="BuyBacklinks" width="72">

English | [简体中文](README.zh.md)

# BuyBacklinks MCP server

Get your AI tool or SaaS listed on free directories that fit it, from Claude, ChatGPT, Cursor, Codex or any other MCP client.

Your agent reads your site, adds the product, orders listings with the credits you have, follows each one and answers what directories ask. BuyBacklinks confirms every listing with a screenshot and charges one credit per verified listing. Your agent can never pay: buying credits always ends on a page you open yourself.

## Quick start

Copy this prompt and paste it into Claude Code, Codex, Cursor or another agent that can run commands:

```text
Connect BuyBacklinks to this app for me, so you can list my product on directories.

MCP server: https://buybacklinks.dev/api/mcp (Streamable HTTP, name it "buybacklinks")

1. Work out which app you are running in and add the server the way it expects:
   - Claude Code: claude plugin marketplace add agentic-seo/buybacklinks-mcp
     then: claude plugin install buybacklinks@buybacklinks
   - Codex: codex mcp add buybacklinks --url https://buybacklinks.dev/api/mcp
     --bearer-token-env-var BUYBACKLINKS_API_KEY
   - Others: add the address to the app's MCP config file.
2. If the app needs an API key, ask me to create one at https://buybacklinks.dev/app/settings
   and to set BUYBACKLINKS_API_KEY myself. Never ask me to paste the key into this chat.
3. Tell me what is left for me to do, such as restarting the app or signing in
   (in Claude Code: /mcp, then buybacklinks).
4. Once the tools show up, call get_account, tell me my credits, and ask which product to list.

Never order without my clear yes, and never pay for me.
```

<img src="assets/readme/chat.gif" alt="An example chat: the agent reads yourtool.ai, adds it, asks before ordering 20 listings, and reports the verified ones the next day" width="800">

<sub>An example with a made-up product and sample directories.</sub>

This repository is maintained by [BuyBacklinks](https://buybacklinks.dev). The server is hosted, so there is nothing to run. Here you find the setup instructions, a Claude Code plugin with slash commands, the Agent Skill and the command line.

| | |
|---|---|
| MCP server | `https://buybacklinks.dev/api/mcp` |
| Free tools, no account | `https://buybacklinks.dev/api/mcp/public` |
| Transport | Streamable HTTP |
| Sign-in | OAuth, or an API key as `Authorization: Bearer bbl_...` |

## Connect

Create API keys in [Settings](https://buybacklinks.dev/app/settings), under AI agents. A key can be read only, or read and act. Keep it out of chats and out of git.

### Claude Code

The plugin adds the MCP server, the skill and the [slash commands](#slash-commands). In Claude Code, run:

```
/plugin marketplace add agentic-seo/buybacklinks-mcp
/plugin install buybacklinks@buybacklinks
```

Or add only the MCP server, from your terminal:

```sh
claude mcp add --transport http --scope user buybacklinks https://buybacklinks.dev/api/mcp
```

Either way, type `/mcp` in Claude Code, choose buybacklinks and sign in. Your browser shows what the app may do, and you decide:

<img src="assets/readme/consent.png" alt="The BuyBacklinks sign-in page: what Claude Code will and will not be able to do, with Deny and Allow buttons" width="800">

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

We test with Claude Code and our command line. The other clients connect through the same open standard; [open an issue](https://github.com/agentic-seo/buybacklinks-mcp/issues) if one gives you trouble.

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
| `get_order` | One order: each directory's result, listing URL and screenshot |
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

## What an agent can't do

- Pay or buy anything.
- Spend more credits than the number of listings you set for an order.
- See the passwords of your directory accounts, change your plan or open billing.
- Keep access after you remove its key or disconnect it in Settings.

## Agent Skill

[`skills/buybacklinks/SKILL.md`](skills/buybacklinks/SKILL.md) tells an agent when to use BuyBacklinks, the usual flow and the rules about money. The Claude Code plugin includes it. To install the skill alone:

```sh
mkdir -p ~/.claude/skills/buybacklinks
curl -fsSL https://buybacklinks.dev/agents/skill.md -o ~/.claude/skills/buybacklinks/SKILL.md
```

## Command line

[One file](cli/buybacklinks.mjs) without dependencies, for Node 20 or newer:

```sh
npx github:agentic-seo/buybacklinks-mcp help
npx github:agentic-seo/buybacklinks-mcp login
```

<img src="assets/readme/cli.gif" alt="The command line signs in, adds a product, orders 20 listings and shows the result of each directory" width="800">

<sub>Sample data, with shortened IDs.</sub>

Add `--json` to any command for machine-readable output. In scripts and CI, set `BUYBACKLINKS_API_KEY` instead of signing in.

## Links

- [Guide for agents](https://buybacklinks.dev/agents)
- [REST API description (OpenAPI)](https://buybacklinks.dev/openapi.json)
- [Pricing](https://buybacklinks.dev/pricing)
- [Privacy](https://buybacklinks.dev/privacy-policy)

The files here are [MIT licensed](LICENSE). The hosted service has its own [terms](https://buybacklinks.dev/terms-of-service).
