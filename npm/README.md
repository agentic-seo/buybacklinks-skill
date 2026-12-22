# BuyBacklinks CLI

Get your AI tool or SaaS listed on free directories that fit it, from the terminal, a script or an AI agent. [BuyBacklinks](https://buybacklinks.dev) confirms every listing with a screenshot and charges one credit per verified listing.

```sh
npx @agentic-seo/buybacklinks login
npx @agentic-seo/buybacklinks add yourtool.ai
npx @agentic-seo/buybacklinks order <productId> --quantity 20 --daily 10
npx @agentic-seo/buybacklinks orders <orderId>
```

One file without dependencies, for Node 20 or newer. `npx @agentic-seo/buybacklinks help` lists every command.

- **Free, without an account:** `dr <domain>` checks a Domain Rating, `read <domain>` drafts a product's details, `pricing` shows what it costs.
- **It never pays.** An order uses credits you already have, up to the quantity you give, and asks before it starts. Buying credits always happens on a page you open.
- **Scripts and CI:** set `BUYBACKLINKS_API_KEY` to a key from [Settings](https://buybacklinks.dev/app/settings), and add `--json` for machine-readable output and `--yes` to skip the questions.

Using Claude Code, Codex or Cursor? Install the [BuyBacklinks skill](https://github.com/agentic-seo/buybacklinks-skill) and let your agent do it.
