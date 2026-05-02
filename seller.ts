import { Hono } from 'hono'
import { serve } from '@hono/node-server'
import { randomBytes } from 'crypto'
import {
  AGENTKIT,
  buildAgentkitSchema,
  parseAgentkitHeader,
  validateAgentkitMessage,
  verifyAgentkitSignature,
} from '@worldcoin/agentkit-core'

type Product = {
  id: string
  name: string
  region: string
  priceUSDC: string
  payload: () => Record<string, unknown>
}

const PORT = 3000
const DOMAIN = 'localhost'

const CATALOG: Record<string, Product> = {
  'weather-tokyo': {
    id: 'weather-tokyo',
    name: 'Tokyo weather forecast (next 24h)',
    region: 'JP',
    priceUSDC: '0.10',
    payload: () => ({
      city: 'Tokyo',
      forecast: [
        { hour: '+0h', tempC: 22, sky: 'clear' },
        { hour: '+6h', tempC: 19, sky: 'cloudy' },
        { hour: '+12h', tempC: 17, sky: 'rain' },
      ],
    }),
  },
  'fx-jpy-usd': {
    id: 'fx-jpy-usd',
    name: 'JPY/USD spot rate',
    region: 'US',
    priceUSDC: '0.05',
    payload: () => ({ pair: 'JPY/USD', rate: 0.0067, asOf: new Date().toISOString() }),
  },
  'stock-nvda': {
    id: 'stock-nvda',
    name: 'NVDA latest tick',
    region: 'US',
    priceUSDC: '0.20',
    payload: () => ({ ticker: 'NVDA', price: 187.42, change: '+2.1%' }),
  },
}

function resourceUri(id: string) {
  return `http://localhost:${PORT}/api/data/${id}`
}

const app = new Hono()

app.get('/', (c) =>
  c.json({
    seller: 'Clawathon Seller Agent',
    catalog: Object.values(CATALOG).map(({ payload, ...meta }) => meta),
  }),
)

app.get('/api/data/:id', async (c) => {
  const id = c.req.param('id')
  const product = CATALOG[id]
  if (!product) return c.json({ error: 'product not found' }, 404)

  const rawHeader = c.req.header(AGENTKIT)
  const RESOURCE = resourceUri(id)

  if (!rawHeader) {
    const body = {
      x402Version: 1,
      accepts: [
        {
          scheme: 'agentkit',
          network: 'eip155:8453',
          maxAmountRequired: product.priceUSDC,
          resource: RESOURCE,
          description: `Clawathon: ${product.name}`,
          mimeType: 'application/json',
          payTo: '0x0000000000000000000000000000000000000000',
          maxTimeoutSeconds: 60,
          asset: 'USDC',
          extra: { region: product.region },
        },
      ],
      extensions: {
        [AGENTKIT]: {
          info: {
            domain: DOMAIN,
            uri: RESOURCE,
            version: '1',
            nonce: randomBytes(16).toString('hex'),
            issuedAt: new Date().toISOString(),
            resources: [RESOURCE],
            statement: `Confirm AgentKit purchase: ${product.name}`,
          },
          supportedChains: [{ chainId: 'eip155:8453', type: 'eip191' }],
          schema: buildAgentkitSchema(),
        },
      },
    }
    return c.json(body, 402)
  }

  const parsed = parseAgentkitHeader(rawHeader)

  const validation = await validateAgentkitMessage(parsed, RESOURCE)
  if (!validation.valid) {
    return c.json({ error: 'Validation failed', detail: validation.error }, 400)
  }

  const verify = await verifyAgentkitSignature(parsed)
  if (!verify.valid) {
    return c.json({ error: 'Signature verification failed', detail: verify.error }, 401)
  }

  console.log(
    `[seller] delivered ${product.id} -> buyer ${parsed.address} (${product.region}, $${product.priceUSDC} USDC)`,
  )

  return c.json({
    product: { id: product.id, name: product.name, region: product.region },
    settlement: {
      buyer: parsed.address,
      chainId: parsed.chainId,
      priceUSDC: product.priceUSDC,
      signedAt: parsed.issuedAt,
    },
    data: product.payload(),
  })
})

console.log(`[seller] listening on http://localhost:${PORT}`)
serve({ fetch: app.fetch, port: PORT })
