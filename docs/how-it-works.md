# 仕組み解説 — AgentKit Marketplace はどう動くか

このドキュメントは、本リポジトリで実装した **AgentKit Marketplace** が
何を解決していて、内部でどんな暗号学的・プロトコル的なやり取りが起きているかを
順を追って説明します。

---

## 1. 解こうとしている問題

> **AI エージェントが Web を叩いてくる時代、「裏に人間がいる」ことを Web 側はどう確認するのか？**

これまでの Web は「ログインしているユーザ＝人間」を前提にしてきました。
しかし AI エージェントが自律的にリクエストを送り、決済まで完結させる時代では、
このモデルが崩れます。

- bot や脚本だらけの spam リクエストと、
- 本物の人間が裏についた legit なエージェントを、
- **API レベルで自動的に区別したい**。

これに対する World の答えが **AgentKit** です。

---

## 2. 技術スタックを 3 行で

| レイヤー | 役割 | 採用技術 |
|---|---|---|
| **支払いプロトコル** | API ごとの有料化と決済 | [x402](https://x402.org/) (HTTP 402 を活かしたペイメント標準) |
| **エージェント認証拡張** | 「人間裏付け」をx402に乗せる | [World AgentKit](https://docs.world.org/agents/agent-kit) |
| **本人性レジストリ** | エージェント鍵 ↔ 匿名ヒューマンID | [AgentBook](https://agentbook.world/) on World Chain |

加えてエージェント側の **署名は SIWE (Sign-In with Ethereum, EIP-4361)** 形式の
メッセージに対する **eip191** 署名を使います。

---

## 3. プロトコルの流れ（自作マーケット側）

`buyer.ts` ↔ `seller.ts` の往復を時系列で。

```
Buyer Agent                                 Seller Agent
(buyer.ts)                                  (seller.ts, Hono :3000)
     │
     │  ① GET /api/data/weather-tokyo
     │ ──────────────────────────────────────────▶
     │
     │                                ┌── header に "agentkit" が無い
     │                                ▼
     │                         ② HTTP 402 を返す
     │                            body に：
     │                              - x402 の price/network 要件
     │                              - extensions.agentkit に
     │                                  domain / uri / nonce /
     │                                  issuedAt / supportedChains
     │                                  を含むチャレンジ
     │ ◀──────────────────────────────────────────
     │
     │ ③ 自動でチャレンジを検出（agentkit_detected）
     │    SIWE 形式メッセージを組み立てる
     │      "localhost wants you to sign in with your Ethereum
     │       account: 0x...
     │       URI: http://localhost:3000/api/data/weather-tokyo
     │       Version: 1
     │       Chain ID: 8453
     │       Nonce: <16byte hex>
     │       Issued At: <ISO8601>"
     │
     │ ④ ethers.Wallet で eip191 署名
     │    payload + signature を JSON 化 → base64 エンコード
     │
     │ ⑤ GET /api/data/weather-tokyo
     │    Header: agentkit: <base64-encoded payload>
     │ ──────────────────────────────────────────▶
     │
     │                                ⑥ サーバ側で:
     │                                   - parseAgentkitHeader (base64→JSON)
     │                                   - validateAgentkitMessage
     │                                       (domain/uri/nonce/期限チェック)
     │                                   - verifyAgentkitSignature
     │                                       (eip191 で公開鍵復元、address一致確認)
     │
     │                                ⑦ 検証 OK → 200 を返す
     │                                   body に：
     │                                     - 商品情報
     │                                     - settlement レコード
     │                                       (buyer / chainId /
     │                                        priceUSDC / signedAt)
     │                                     - 実データ (forecast配列など)
     │ ◀──────────────────────────────────────────
     ▼
  レスポンス JSON を表示
```

ポイントは **「リクエストヘッダ 1 個だけ」** で本人性証明が完結すること。
署名対象に `nonce` と `issuedAt` が含まれるので **リプレイできない**、
`uri` と `domain` も入るので **他のエンドポイント宛の署名を流用できない**。

---

## 4. AgentBook が「人間裏付け」をどう保証するか

上の検証フローは「鍵の持ち主＝署名者」を確認するだけで、
**「その鍵が人間に紐づいているか」** はまだ証明されていません。

ここで登場するのが **AgentBook**（World Chain上の公式コントラクト）：

```
エージェント鍵を登録するとき
─────────────────────────────────
1. ローカルで `npx @worldcoin/agentkit-cli register <wallet>` 実行
2. CLI が QR コードを出す
3. World App で QR をスキャン
4. World App が「あなたの World ID をこの鍵に紐付けますか？」と聞く
5. オーブ認証（または Device 認証）で確認
6. ZK 証明とともに AgentBook コントラクトへトランザクション
7. オンチェーンに「<wallet> -> <匿名humanId>」のマッピングが書き込まれる
```

その後、サーバ側はこう確認できます：

```ts
import { createAgentBookVerifier } from '@worldcoin/agentkit-core'

const agentBook = createAgentBookVerifier()
const humanId = await agentBook.lookupHuman(parsedHeader.address)
// humanId が null なら未登録 → 拒否
// humanId が返ってくれば「鍵 ↔ 人間」紐付けが World Chain 上で証明済み
```

`humanId` はアプリごとに異なる匿名識別子（リプレイ・トラッキング不可能）なので、
**プライバシーは保たれたまま** 「同一人間」の判定だけが可能になります。

これが World が掲げる **proof of human** の核心です。

---

## 5. リポジトリのファイル別役割

```
clawthon_world/
├── seller.ts                   ← Hono サーバ。402 チャレンジと検証ロジック
├── buyer.ts                    ← AgentKit クライアント。SIWE 署名で取引
├── skills/agent-trade.md       ← OpenClaw 用スキル。exec で buyer.ts を呼ぶ
├── docs/
│   ├── world-references.md     ← 公式ドキュメントリンク集
│   ├── hat-challenge-plan.md   ← Hat 獲得チャレンジ手順
│   └── how-it-works.md         ← このドキュメント
├── pitch.md                    ← Marp ピッチデッキ
└── package.json / tsconfig.json
```

### `seller.ts` でやっていること

```ts
// 1. 商品カタログを定義（cross-borderの演出: JP / US）
const CATALOG = {
  'weather-tokyo': { region: 'JP', priceUSDC: '0.10', ... },
  'fx-jpy-usd':    { region: 'US', priceUSDC: '0.05', ... },
  'stock-nvda':    { region: 'US', priceUSDC: '0.20', ... },
}

// 2. agentkit ヘッダがなければ 402 を返す（チャレンジ）
if (!rawHeader) return c.json({
  x402Version: 1,
  accepts: [{ scheme: 'agentkit', maxAmountRequired: priceUSDC, ... }],
  extensions: {
    agentkit: {
      info: { domain, uri, nonce, issuedAt, ... },
      supportedChains: [{ chainId: 'eip155:8453', type: 'eip191' }],
      schema: buildAgentkitSchema(),
    },
  },
}, 402)

// 3. ヘッダがあれば検証
const parsed = parseAgentkitHeader(rawHeader)        // base64 → JSON
const v = await validateAgentkitMessage(parsed, RESOURCE)  // 期限・domain・uri
const s = await verifyAgentkitSignature(parsed)            // eip191 で公開鍵復元
```

### `buyer.ts` でやっていること

```ts
// AgentKit クライアントを作る
const agentkit = createAgentkitClient({
  signer: {
    address: buyerWallet.address,
    chainId: 'eip155:8453',
    type: 'eip191',
    signMessage: msg => buyerWallet.signMessage(msg),
  },
  onEvent: e => log(...),  // agentkit_detected/signed/retry_completed
})

// 1 回叩くだけ — 402 検出 → 署名 → リトライまで全自動
const res = await agentkit.fetch(`${SELLER_BASE}/api/data/${productId}`)
```

### `skills/agent-trade.md`

OpenClaw のスキルは Claude Code と同じく **YAML frontmatter + Markdown** 形式：

```markdown
---
name: agent-trade
description: Buy data from another agent's catalog using AgentKit ...
metadata:
  openclaw:
    binaries: [npx]
---

# Agent Trade Skill

## Invocation
cd /path/to/repo
npx tsx buyer.ts <product-id>
```

OpenClaw が「マーケットで天気買って」と言われたらこのスキルを起動 →
`exec` ツールで `buyer.ts` を叩く、という流れ。

---

## 6. Hat 購入チャレンジが証明していること

公式の `humanrequired.shop/products/human-in-the-loop-hat` は
**「Agents only」** ガード付きで、ブラウザの普通のチェックアウトボタンが出ません。

代わりに次の 4 ステップが必要：

```
1. エージェント鍵を生成
2. AgentBook に登録（World App でオーブ認証）
3. World の割引 API に SIWE 署名でリクエスト
   POST https://discount-app.worldcoin.org/api/verify
   Header: agentkit: <base64 payload>
   Body:   { "product_url": "..." }
   ← 100% 割引コード "WORLD-ID-xxxxxxxx" が返る
4. /cart/<variant_id>:1?discount=<code> で agents-only チェックアウト
```

つまり Hat の購入動線は、
**まさに `seller.ts` で我々が実装したのと同じプロトコル** を本番で使っています。

このリポジトリで動く自作 Seller と、World 公式の Hat 配布 API は
**完全に同じ仕様** なので、Buyer は両方を相手に動きます。

---

## 7. Cross-border の意味

Clawathon のテーマの一つ「**Cross-border Agent Ops**」に対応するのは、
seller.ts のカタログが **異なるリージョン** の資産を扱っていることです：

| Product     | Region | 想定通貨 | 想定リージョン規制 |
|-------------|--------|---------|-----------------|
| 天気予報東京  | JP     | JPY → USDC | 国内データ提供 |
| JPY/USD為替  | US     | USD → USDC | 越境送金が必要 |
| NVDA 株価    | US     | USD → USDC | 米国市場データ |

ここで **AgentKit + USDC on Base/World Chain** を使えば、
1 つの API ヘッダ + 1 つの送金で **国境を越えた決済** が完結します。
これが「AI Reasoning × Blockchain Execution」を体現するアーキテクチャです。

---

## 8. なぜ「両側を作った」ことが意義深いか

公式デモ `worldcoin/agentkit-shopify-demo` は **クライアント側のみ**：
「エージェントが Shopify で買う」ユースケースだけをカバーしています。

我々は **サーバ側も実装** したことで、

- **エージェントが市場に参加する** 側だけでなく、
- **エージェントが市場を立てる** 側のリファレンス実装も提供しました。

将来 AgentKit が普及すると、

- データプロバイダ
- AI推論サービス
- IoT センサー
- 国境を越えたマーケット

が全部「402 + agentkit」で相互運用可能になります。
そのとき、**サーバ側を作るパターン**を示したことの価値は大きい、と考えています。

---

## 9. 参考リンク

- [World AgentKit Integrate](https://docs.world.org/agents/agent-kit/integrate)
- [World IDKit Integrate](https://docs.world.org/world-id/idkit/integrate)
- [Build with LLMs](https://docs.world.org/world-id/idkit/build-with-llms)
- [x402 仕様](https://x402.org/)
- [SIWE / EIP-4361](https://eips.ethereum.org/EIPS/eip-4361)
- [agentkit-shopify-demo (公式)](https://github.com/worldcoin/agentkit-shopify-demo)
