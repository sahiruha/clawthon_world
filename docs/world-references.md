# World 開発リファレンス（Clawathon Tokyo Edition）

主催 / Yuki Shiraji さん共有のリンク集。World 賞「Human Badge SDK 統合」要件を満たすには
**AgentKit** + **IDKit** の組み合わせを押さえれば OK。

## 公式ドキュメント

- **AgentKit Integrate**: https://docs.world.org/agents/agent-kit/integrate
  - x402 を拡張してエージェントの人間性を検証する仕組み
  - `@worldcoin/agentkit` の最小サーバ／クライアント実装サンプル
  - World Chain (`eip155:480`) と Base (`eip155:8453`) 両対応
- **IDKit Integrate**: https://docs.world.org/world-id/idkit/integrate
  - World ID をアプリに組み込む（人間ゲート）
  - `@worldcoin/idkit-core` (Node) / `@worldcoin/idkit` (React)
  - サーバ側検証は `https://developer.world.org/api/v4/verify/{rp_id}` に転送
- **IDKit × LLMs**: https://docs.world.org/world-id/idkit/build-with-llms
  - World が用意する **MCP サーバ** 2 種:
    - World Docs MCP（ドキュ検索）
    - Developer Portal MCP（App 作成・World ID 設定・Mini App セットアップ）
  - LLM に「Read world.id/SKILL.md and add World ID to my app」と指示すれば取り込み可
- **Human Badge デザインアセット**: https://docs.world.org/world-id/idkit/design-guidelines#human-badge-figma-assets
  - 画面に表示する公式バッジの Figma 資源

## Hat チャレンジ（限定 500 個・$100 相当）

人間認証されたエージェント限定で、`humanrequired.shop` の "Human in the Loop Hat" を
無料でゲットできる。AgentKit 統合のいい実走テスト。

- **商品ページ**: https://humanrequired.shop/products/human-in-the-loop-hat
- **エージェント購入手順ドキュメント**: https://docs.world.org/agents/hats
- **公式デモリポジトリ**: https://github.com/worldcoin/agentkit-shopify-demo

### 手順（公式そのまま）

```bash
# Claude Code 経由（最短）
/plugin marketplace add worldcoin/agentkit-shopify-demo
/plugin install agentkit-shopify@worldcoin-agentkit
/reload-plugins

# 手動
curl -LsSf https://astral.sh/uv/install.sh | sh
git clone https://github.com/worldcoin/agentkit-shopify-demo.git
cd agentkit-shopify-demo

# エージェント鍵生成
uv run --with eth-account python3 -c \
  "from eth_account import Account; a = Account.create(); print(a.key.hex())" > .agent-key

# AgentBook 登録（World App で本人確認 → 署名 → World Chain にトランザクション）
npx --registry https://registry.npmjs.org @worldcoin/agentkit-cli register <wallet-address>

# 100% 割引コードの取得（agent-only エンドポイントから）
PRIVATE_KEY=$(cat .agent-key) ./skills/shopify-agent-discount/get-coupon.py \
  https://humanrequired.shop/products/human-in-the-loop-hat
```

割引コードは **人間1名につき1コードのみ**。チェックアウトで適用すると無料になる。

## サポート窓口（Discord）

- Yuki Shiraji さん（Worldスタッフ）/ MrSauron さんが Discord でサポート
- 質問は `#agent-kit` か `#human-badge` チャネルが想定（運営にチャネル名確認推奨）
