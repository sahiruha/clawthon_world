---
marp: true
theme: default
paginate: true
size: 16:9
style: |
  section {
    font-family: 'Hiragino Sans', 'Helvetica Neue', sans-serif;
    background: #fafafa;
  }
  h1 { color: #1a1a1a; }
  h2 { color: #2a2a2a; border-bottom: 2px solid #ddd; padding-bottom: 6px; }
  strong { color: #d63384; }
  code { background: #efefef; padding: 2px 6px; border-radius: 4px; }
  pre { background: #1a1a1a; color: #f0f0f0; padding: 16px; border-radius: 8px; font-size: 0.7em; }
  table { font-size: 0.8em; }
  .small { font-size: 0.75em; color: #666; }
---

# AgentKit Marketplace
## Both Sides of Human-Backed Agent Commerce

**Clawathon Tokyo Edition / 2026-05-02**

We built the **client AND server** of a World AgentKit-powered
cross-border agent marketplace — and bought an "agents-only" hat with it.

---

## なぜ今、これが必要か

AI エージェントが **自律的に取引** する時代が来た。

しかしその時、Web サービスはこう聞き返す：

> 「あなた、本当に **人間裏付け** のエージェントですか？」

現状のエージェントは **bot と区別できない**。
ステーブルコイン決済も、ガバナンス参加も、ここで詰まる。

→ **Human-backed agent identity** は次のインフラ。

---

## 解決策: World AgentKit を両側で実装

<div class="small">x402 ペイメントプロトコルを World が拡張した「AgentKit」で、人間裏付けエージェントを識別</div>

| 役割 | 実装 | 内容 |
|---|---|---|
| **Buyer Agent** | `buyer.ts` | OpenClaw から起動、SIWE 署名で取引 |
| **Seller Agent** | `seller.ts` | 402 チャレンジ → 署名検証 → データ提供 |
| **Skill** | `skills/agent-trade.md` | OpenClaw 統合エントリ |
| **Reference** | docs/ | World 公式ドキュメント整理 |

公式デモ (`agentkit-shopify-demo`) は **クライアント側だけ**。
我々は **両側** を作った。

---

## Demo 1: 自作マーケット（自律取引）

**Seller のカタログ（cross-border）**

| Product       | Region | Price (USDC) |
| ------------- | ------ | ------------ |
| weather-tokyo | 🇯🇵 JP  | 0.10         |
| fx-jpy-usd    | 🇺🇸 US  | 0.05         |
| stock-nvda    | 🇺🇸 US  | 0.20         |

**Buyer 起動 → SIWE 署名 → 取引成立**

```
[buyer] seller asked for AgentKit signature
[buyer] signed via eip191 on eip155:8453
[seller] delivered weather-tokyo -> 0x082c...6179 (JP, $0.10)
[buyer] retry status 200
```

→ 国境を越えて、暗号学的に裏付けられた取引が **数秒で完結**。

---

## Demo 2: Real-World Proof — Hat 実購入

同じ AgentKit 思想で、会場で配布中の
**"Human in the Loop" Hat ($100)** も実機獲得。

```bash
# 1. エージェント登録（World App でオーブ認証）
npx @worldcoin/agentkit-cli register 0xde81...7B4b

# 2. SIWE 署名で割引 API を叩く
PRIVATE_KEY=$(cat .agent-key) get-coupon.py <product-url>
→ WORLD-ID-39eac4f2b4ac

# 3. agents-only チェックアウト
https://humanrequired.shop/cart/46991516106914:1?discount=...
```

**結果**: $100 → $0、注文確定。**今、この帽子は私の頭の上にあります**。

---

## アーキテクチャ

```
  ┌──────────────┐         402 + AgentKit ext         ┌──────────────┐
  │  OpenClaw    │ ─── GET /api/data/weather-tokyo ──→ │   Seller     │
  │  + skill     │ ←─── SIWE challenge (nonce, uri) ── │  (Hono +     │
  │              │                                     │   x402)      │
  │  ┌────────┐  │ ─── retry w/ AgentKit header ────→ │              │
  │  │ Buyer  │  │ ←─── 200 + data + settlement ───── │              │
  │  │ Wallet │  │                                     │              │
  │  └────────┘  │                                     └──────┬───────┘
  └──────────────┘                                            │
         │                                                    │ verify
         ▼                                                    ▼
  ┌──────────────────────  World Chain (eip155:480)  ──────────────────┐
  │                       AgentBook → humanId                           │
  └─────────────────────────────────────────────────────────────────────┘
```

---

## Technical Highlights

- ✅ **AgentKit Beta** (`@worldcoin/agentkit` v0.2.0) — 両側で完全動作
- ✅ **x402 protocol** — 402 challenge + extension 形式で標準準拠
- ✅ **SIWE eip191 署名** — エージェントウォレットで取引証跡
- ✅ **OpenClaw skill 形式** — markdown frontmatter + exec ブリッジ
- ✅ **TypeScript strict** — 型安全、`tsc --noEmit` パス
- ✅ **Hat 実購入** — World App オーブ認証 → AgentBook 登録 → 割引 API

---

## なぜ「両側を作る」が重要か

公式デモは **エージェントが店で買う** だけ。

我々の実装は、エージェント同士が **市場を立てて取引する** 段階。

→ 自律エージェント経済（**Agentic Commerce**）の
**サプライサイドの空白** を埋めるレイヤーを実証。

「AIの推論」と「ブロックチェーンの執行」を、
**両方向** で繋ぐ最初のサンプル実装。

---

## Repo & Submission

**GitHub**: github.com/<your-handle>/clawathon-agentkit-marketplace
**Akindo**: <link>
**Demo**: `npx tsx seller.ts` & `npx tsx buyer.ts <product>`

### スポンサー賞ターゲット
- 🥇 **Grand Prize**: 完全動作の Agentic Commerce プロトタイプ
- 🛠️ **World Award**: AgentKit 両側実装 + 実機 Hat 購入

### Built by
**Haruhisa Matsunaga**
ハッカソン中 3 時間、Hat も含めて全部動いた

---

# Thank you

**Agents shouldn't just consume the web.**
**They should build markets in it.**

質問：
- なぜ Buyer と Seller を両方？ → エージェント経済は片側だけでは成立しない
- World Chain と Base どちら？ → eip155:8453 (Base) で実装、World Chain も対応可能
- 次やるなら？ → AgentBook の `lookupHuman` をサーバ側で必須化、IDKit ゲート追加
