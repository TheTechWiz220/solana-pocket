interface ApiRequest {
  method?: string
  query?: Record<string, string | string[] | undefined>
}

interface ApiResponse {
  status: (code: number) => ApiResponse
  setHeader?: (name: string, value: string) => void
  json: (body: unknown) => void
}

type CoinGeckoAttributes = {
  token_prices?: Record<string, string | number | null>
  h24_price_change_percentage?: Record<string, string | number | null>
  market_cap_usd?: Record<string, string | number | null>
  h24_volume_usd?: Record<string, string | number | null>
  total_reserve_in_usd?: Record<string, string | number | null>
}

const numericValue = (values: Record<string, string | number | null> | undefined, address: string) => {
  const value = values?.[address] ?? values?.['solana:' + address]
  if (value === null || value === undefined || value === '') return null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'GET') {
    res.setHeader?.('Allow', 'GET')
    return res.status(405).json({ error: 'Method not allowed.' })
  }

  const rawAddress = req.query?.address
  const address = Array.isArray(rawAddress) ? rawAddress[0] : rawAddress
  if (!address || !/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(address)) {
    return res.status(400).json({ error: 'Enter a valid Solana token mint address.' })
  }

  const apiKey = process.env.COINGECKO_API_KEY
  if (!apiKey) {
    return res.status(503).json({ error: 'Token lookup is not configured yet. Please try again later.' })
  }

  const endpoint = new URL('https://pro-api.coingecko.com/api/v3/onchain/simple/networks/solana/token_price/' + encodeURIComponent(address))
  endpoint.searchParams.set('include_24hr_price_change', 'true')
  endpoint.searchParams.set('include_market_cap', 'true')
  endpoint.searchParams.set('include_24hr_vol', 'true')
  endpoint.searchParams.set('include_total_reserve_in_usd', 'true')

  try {
    const upstream = await fetch(endpoint, {
      headers: { 'x-cg-pro-api-key': apiKey, accept: 'application/json' },
      signal: AbortSignal.timeout(10000),
    })

    if (!upstream.ok) {
      if (upstream.status === 404) return res.status(404).json({ error: 'CoinGecko has no on-chain market data for this token.' })
      if (upstream.status === 429) return res.status(429).json({ error: 'CoinGecko rate limit reached. Please wait and try again.' })
      console.error('CoinGecko token lookup failed:', upstream.status)
      return res.status(502).json({ error: 'CoinGecko could not complete the token lookup. Please try again.' })
    }

    const payload = await upstream.json() as { data?: { attributes?: CoinGeckoAttributes } }
    const attributes = payload.data?.attributes
    const priceUsd = numericValue(attributes?.token_prices, address)
    if (priceUsd === null) {
      return res.status(404).json({ error: 'No price data was found for this token address.' })
    }

    res.setHeader?.('Cache-Control', 's-maxage=30, stale-while-revalidate=60')
    return res.status(200).json({
      address,
      priceUsd,
      priceChange24h: numericValue(attributes?.h24_price_change_percentage, address),
      marketCapUsd: numericValue(attributes?.market_cap_usd, address),
      volume24hUsd: numericValue(attributes?.h24_volume_usd, address),
      reserveUsd: numericValue(attributes?.total_reserve_in_usd, address),
    })
  } catch (error) {
    console.error('CoinGecko token lookup request error:', error)
    return res.status(504).json({ error: 'The token lookup timed out. Please try again.' })
  }
}
