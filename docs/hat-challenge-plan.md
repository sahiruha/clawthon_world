# Human-in-the-Loop Hat 獲得作戦

## 目的
World ブースの限定 500 個 Hat を、いま作っている AgentKit 統合プロジェクトの
**実走テスト**として実際に獲得する。

## 必要なもの
- World App でのオーブ（または Device）認証済みアカウント
- エージェント用ウォレット（新規生成可）
- Node/Python 実行環境（Node 22+ / `uv`）

## 最短手順
1. **エージェント鍵生成**（このプロジェクトでは `Wallet.createRandom()` で OK）
2. **AgentBook に登録**: `npx @worldcoin/agentkit-cli register <address>`
   - World App が立ち上がり、本人確認を要求
   - 承認するとオンチェーン登録 → `lookupHuman(address)` で humanId が解決可能に
3. **公式デモリポをクローン**: `git clone https://github.com/worldcoin/agentkit-shopify-demo`
4. **クーポン取得スクリプトを叩く**:
   ```bash
   PRIVATE_KEY=<hex> ./skills/shopify-agent-discount/get-coupon.py \
     https://humanrequired.shop/products/human-in-the-loop-hat
   ```
5. **チェックアウト** で割引コードを入力 → 0 円購入

## このプロジェクトとの統合ネタ
Buyer エージェント（`buyer.ts`）の Seller URL を `humanrequired.shop` 用エンドポイントに
向けて、**「OpenClaw が Hat を自律購入する」フロー** を作るとピッチで強い。

```bash
# 例: Hat 購入用エンドポイントを叩くようにする
SELLER_BASE=https://humanrequired.shop \
BUYER_PRIVATE_KEY=<registered-agent-key> \
npx tsx buyer.ts checkout-hat
```

これが動けば「OpenClaw × AgentKit でリアルに国境を越えて商品を購入した」事例になる。
World 賞 + Grand Prize 両狙いの最強デモ。

## 注意
- 割引コードは **人間1名1コード** → ハッカソン中の検証は1回限り
- 鍵は `.agent-key` のように **絶対に Git に commit しない**
- World App でのオーブ認証が必要（Device 認証だと AgentBook 登録は通るが、賞条件で Orb 限定の可能性あり → 当日確認）
