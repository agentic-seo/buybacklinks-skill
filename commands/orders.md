---
description: See your BuyBacklinks orders, or one order's listings
argument-hint: "[order ID]"
---

Show BuyBacklinks orders. The user typed: $ARGUMENTS

- With an order ID, call `get_order`. Give the progress, then each verified listing with its URL, then the directories where it failed and why, and how many wait or were skipped. Mention any open questions and point to `/buybacklinks:questions`.
- Without one, call `list_orders` and show a short table: product, status, verified listings, order ID.

Only read. Do not pause, limit or end an order unless the user asks for it.
