# Clawathon World — AgentKit Marketplace

> Both sides of human-backed agent commerce.
> Submission for **Clawathon Tokyo Edition** (2026-05-02).

We implemented **both** the **Buyer** and the **Seller** side of an AgentKit-powered
marketplace, then proved the same identity flow against the public
`humanrequired.shop` to redeem the limited "Human in the Loop" hat.

## What's in this repo

```
clawathon_world/
├── seller.ts                 # Hono server with x402 + AgentKit extension
├── buyer.ts                  # OpenClaw-invokable buyer agent
├── skills/agent-trade.md     # OpenClaw skill that drives buyer.ts via exec
├── docs/
│   ├── how-it-works.md       # 仕組み解説（プロトコル・暗号フロー・設計意図）
│   ├── world-references.md   # World docs / SDK / MCP / Hat challenge links
│   └── hat-challenge-plan.md # Step-by-step Hat acquisition plan
├── pitch.md                  # Marp pitch deck (10 slides)
└── package.json
```

## Architecture

```
  ┌──────────────┐     402 + AgentKit ext       ┌──────────────┐
  │  OpenClaw    │ ─── GET /api/data/...  ────→ │   Seller     │
  │  + skill     │ ←── SIWE challenge   ─────── │  (Hono+x402) │
  │   ┌──────┐   │ ─── retry w/ AgentKit hdr ─→ │              │
  │   │Buyer │   │ ←── 200 + data + settlement  │              │
  │   └──────┘   │                              └──────┬───────┘
  └──────────────┘                                     │ verify
                                                        ▼
        World Chain (eip155:480)  ──  AgentBook → humanId
```

## Quick start

```bash
npm install

# Terminal 1
npx tsx seller.ts

# Terminal 2
npx tsx buyer.ts weather-tokyo
npx tsx buyer.ts stock-nvda
npx tsx buyer.ts fx-jpy-usd
```

You should see the AgentKit handshake events and a settlement record:

```
[buyer] seller asked for AgentKit signature
[buyer] signed via eip191 on eip155:8453
[seller] delivered weather-tokyo -> 0x082c...6179 (JP, $0.10 USDC)
[buyer] retry status 200
```

## Catalog (cross-border)

| Product ID    | Region | Price (USDC) |
| ------------- | ------ | ------------ |
| weather-tokyo | 🇯🇵 JP | 0.10         |
| fx-jpy-usd    | 🇺🇸 US | 0.05         |
| stock-nvda    | 🇺🇸 US | 0.20         |

## Hat challenge — proof of real-world flow

Same AgentKit identity flow successfully redeemed the limited
`Human in the Loop` hat (`$100` → `$0`) at `humanrequired.shop`:

1. Generated agent wallet
2. `npx @worldcoin/agentkit-cli register <addr>` (World App orb verification)
3. SIWE-signed call to `discount-app.worldcoin.org/api/verify`
4. Cart + checkout via `/cart/<variant>:1?discount=WORLD-ID-<code>`

See `docs/hat-challenge-plan.md` for the full step-by-step.

## Stack

- `@worldcoin/agentkit` v0.2.0 + `@worldcoin/agentkit-core`
- `@x402/core` v2 (payment protocol)
- `hono` + `@hono/node-server`
- `ethers` v6 for SIWE eip191 signing
- TypeScript strict, Node 22+

## Why "both sides"?

The official `worldcoin/agentkit-shopify-demo` only ships the **client** side.
This project ships **both** — so agents don't just consume the web,
they can **build markets in it**.

## License

MIT
