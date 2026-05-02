import { createAgentkitClient } from '@worldcoin/agentkit'
import { Wallet } from 'ethers'

const SELLER_BASE = process.env.SELLER_BASE ?? 'http://localhost:3000'
const productId = process.argv[2] ?? 'weather-tokyo'

const buyerKey = process.env.BUYER_PRIVATE_KEY
const buyerWallet = buyerKey ? new Wallet(buyerKey) : Wallet.createRandom()

const log = (label: string, payload?: unknown) => {
  if (payload === undefined) console.log(`[buyer] ${label}`)
  else console.log(`[buyer] ${label}`, payload)
}

log('agent address:', buyerWallet.address)
log('seller base:  ', SELLER_BASE)
log('product:      ', productId)
console.log()

const agentkit = createAgentkitClient({
  signer: {
    address: buyerWallet.address,
    chainId: 'eip155:8453',
    type: 'eip191',
    signMessage: (msg) => buyerWallet.signMessage(msg),
  },
  onEvent: (e) => {
    if (e.type === 'agentkit_detected') log('seller asked for AgentKit signature')
    if (e.type === 'agentkit_signed') log(`signed via ${e.signatureType} on ${e.chainId}`)
    if (e.type === 'agentkit_retry_completed') log(`retry status ${e.status}`)
    if (e.type === 'agentkit_skipped') log(`skipped: ${e.reason}`)
  },
})

const url = `${SELLER_BASE}/api/data/${productId}`
const res = await agentkit.fetch(url)
const json = (await res.json()) as Record<string, unknown>

console.log()
if (res.status !== 200) {
  log(`purchase failed (HTTP ${res.status})`, json)
  process.exit(1)
}

log('purchase complete')
console.log(JSON.stringify(json, null, 2))
