---
name: agent-trade
description: Buy data from another agent's catalog using AgentKit (World ID-backed agent identity). Use when the user wants to purchase data, fetch a price, or settle value between AI agents.
metadata:
  openclaw:
    binaries: [npx]
---

# Agent Trade Skill

This skill lets the OpenClaw agent act as a **Buyer Agent** that purchases data
from a remote **Seller Agent** using the World AgentKit protocol (x402 + SIWE).

## When to use

Trigger this skill whenever the user asks to:

- "buy data" / "fetch X from the marketplace"
- "trade with another agent"
- "settle a payment between agents"

## How it works

1. The Seller responds with HTTP 402 + AgentKit extension challenge.
2. This skill signs the SIWE message with the Buyer's wallet (eip191).
3. Seller verifies the signature and unlocks the data behind the paywall.
4. The Buyer's wallet address is anonymously linked to a verified human via
   the World AgentBook on World Chain.

## Available products

| Product ID         | Region | Price (USDC) |
| ------------------ | ------ | ------------ |
| `weather-tokyo`    | JP     | 0.10         |
| `fx-jpy-usd`       | US     | 0.05         |
| `stock-nvda`       | US     | 0.20         |

## Invocation

Use the `exec` tool to run the buyer agent. Set the product id via the first
positional argument.

```bash
cd /Users/haruhisamatsunaga/program/claw_human
npx tsx buyer.ts <product-id>
```

Optional environment variables:

- `SELLER_BASE`: override the seller URL (default `http://localhost:3000`).
- `BUYER_PRIVATE_KEY`: reuse a registered agent wallet so the AgentBook
  resolves to a verified human identifier.

## Output

The skill prints the AgentKit handshake events followed by the settlement
JSON. Surface the `settlement` and `data` fields back to the user.
