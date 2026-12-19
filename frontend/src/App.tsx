import { useCallback, useEffect, useMemo, useState } from 'react'
import { getWallets } from '@wallet-standard/app'
import './App.css'

type StandardAccount = { address: string }
type StandardWallet = {
  name: string
  icon: string
  chains: readonly string[]
  accounts: readonly StandardAccount[]
  features: Record<string, unknown>
}
type WalletConnectFeature = { connect: () => Promise<{ accounts: readonly StandardAccount[] }> }
type WalletDisconnectFeature = { disconnect: () => Promise<void> }
type WalletEventsFeature = {
  on: (event: 'change', callback: (change: { accounts?: readonly StandardAccount[] }) => void) => () => void
}
type BraveSolanaProvider = {
  isBraveWallet?: boolean
  publicKey?: { toString: () => string } | null
  connect: () => Promise<{ publicKey: { toString: () => string } }>
  disconnect: () => Promise<void>
  on: (event: 'accountChanged', callback: (publicKey: { toString: () => string } | null) => void) => void
  off?: (event: 'accountChanged', callback: (publicKey: { toString: () => string } | null) => void) => void
  removeListener?: (event: 'accountChanged', callback: (publicKey: { toString: () => string } | null) => void) => void
}
type WalletOption = {
  id: string
  name: string
  icon: string
  standardWallet?: StandardWallet
  braveProvider?: BraveSolanaProvider
}

declare global {
  interface Window {
    braveSolana?: BraveSolanaProvider
  }
}

type LongTailToken = {
  address: string
  priceUsd: number
  priceChange24h: number | null
  marketCapUsd: number | null
  volume24hUsd: number | null
  reserveUsd: number | null
}

type Coin = {
  id: string
  symbol: string
  name: string
  image: string
  current_price: number
  market_cap: number
  price_change_percentage_24h: number | null
  total_volume: number
  sparkline_in_7d?: { price: number[] }
}

const COIN_IDS = [
  'solana',
  'bitcoin',
  'ethereum',
  'jupiter-exchange-solana',
  'raydium',
  'jito-governance-token',
  'render-token',
  'bonk',
]

const money = (value: number) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: value < 1 ? 6 : 2,
  }).format(value)

const compact = (value: number) =>
  new Intl.NumberFormat('en-US', {
    notation: 'compact',
    maximumFractionDigits: 2,
  }).format(value)

function BraveWalletIcon() {
  return (
    <svg
      className="wallet-option-brave-icon"
      viewBox="0 0 32 32"
      role="img"
      aria-label="Brave Wallet"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d="M16 1.8 28 6.2l-1.1 12.1L16 30.2 5.1 18.3 4 6.2 16 1.8Z" fill="#FB542B" />
      <path d="M9.1 11.1 12 8.6l4-.8 4 .8 2.9 2.5-.9 7.1-6 6.1-6-6.1-.9-7.1Z" fill="#FFF" />
      <path d="m11.1 12.4 2.1-1.1 2.8.8 2.8-.8 2.1 1.1-1.2 2.2-1.6.7.7 2.1-2.8 2.3-2.8-2.3.7-2.1-1.6-.7-1.2-2.2Z" fill="#FB542B" />
      <circle cx="13.7" cy="14" r=".8" fill="#FFF" />
      <circle cx="18.3" cy="14" r=".8" fill="#FFF" />
    </svg>
  )
}

function Sparkline({ values, positive }: { values: number[]; positive: boolean }) {
  if (!values?.length) return <span className="spark-empty">—</span>
  const min = Math.min(...values)
  const max = Math.max(...values)
  const points = values.map((value, index) => {
    const x = (index / Math.max(values.length - 1, 1)) * 100
    const y = 30 - ((value - min) / (max - min || 1)) * 26
    return `${x},${y}`
  }).join(' ')
  return (
    <svg className="sparkline" viewBox="0 0 100 32" preserveAspectRatio="none" aria-label="Seven day price trend">
      <polyline points={points} fill="none" stroke={positive ? '#20c997' : '#f06b78'} strokeWidth="2" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

function App() {
  const [coins, setCoins] = useState<Coin[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [tab, setTab] = useState<'market' | 'watchlist'>('market')
  const [watchlist, setWatchlist] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('solana-pocket-watchlist') || '["solana","jupiter-exchange-solana","bonk"]')
    } catch {
      return ['solana']
    }
  })
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)
  const [walletAddress, setWalletAddress] = useState<string | null>(null)
  const [availableWallets, setAvailableWallets] = useState<WalletOption[]>([])
  const [selectedWallet, setSelectedWallet] = useState<WalletOption | null>(null)
  const [walletDialogOpen, setWalletDialogOpen] = useState(false)
  const [solBalance, setSolBalance] = useState<number | null>(null)
  const [walletLoading, setWalletLoading] = useState(false)
  const [walletError, setWalletError] = useState('')
  const [tokenAddress, setTokenAddress] = useState('')
  const [longTailToken, setLongTailToken] = useState<LongTailToken | null>(null)
  const [tokenLoading, setTokenLoading] = useState(false)
  const [tokenError, setTokenError] = useState('')

  useEffect(() => {
    const registry = getWallets()
    const refreshWallets = () => {
      const discovered = registry.get() as unknown as StandardWallet[]
      const options: WalletOption[] = []
      const braveProvider = window.braveSolana

      // Brave exposes a Phantom-compatible provider, so identify it explicitly first.
      if (braveProvider?.isBraveWallet === true) {
        const braveStandardWallet = discovered.find((wallet) => /brave wallet/i.test(wallet.name))
        options.push({ id: 'brave', name: 'Brave Wallet', icon: braveStandardWallet?.icon || '', braveProvider })
      }

      const standardOptions = discovered
        .filter((wallet) =>
          wallet.chains.some((chain) => chain.startsWith('solana:')) &&
          typeof (wallet.features['standard:connect'] as WalletConnectFeature | undefined)?.connect === 'function'
        )
        .filter((wallet) => !/brave wallet/i.test(wallet.name))
        .map((wallet) => ({
          id: wallet.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
          name: wallet.name,
          icon: wallet.icon,
          standardWallet: wallet,
        }))

      const priority = ['phantom', 'backpack', 'solflare']
      standardOptions.sort((a, b) => {
        const rank = (name: string) => {
          const index = priority.findIndex((item) => name.toLowerCase().includes(item))
          return index === -1 ? priority.length : index
        }
        return rank(a.name) - rank(b.name) || a.name.localeCompare(b.name)
      })
      options.push(...standardOptions)
      setAvailableWallets(options)
    }
    refreshWallets()
    const stopRegister = registry.on('register', refreshWallets)
    const stopUnregister = registry.on('unregister', refreshWallets)
    return () => {
      stopRegister()
      stopUnregister()
    }
  }, [])

  const loadWalletBalance = useCallback(async (address: string) => {
    try {
      const response = await fetch('https://solana-rpc.publicnode.com', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'getBalance',
          params: [address],
        }),
      })

      if (!response.ok) throw new Error('Unable to retrieve SOL balance.')
      const result = await response.json() as {
        result?: { value?: number }
        error?: { message?: string }
      }

      if (result.error) throw new Error(result.error.message || 'Solana RPC error.')
      if (typeof result.result?.value !== 'number') {
        throw new Error('The wallet balance response was invalid.')
      }

      setSolBalance(result.result.value / 1_000_000_000)
      setWalletError('')
    } catch (err) {
      setWalletError(err instanceof Error ? err.message : 'Unable to retrieve wallet balance.')
    }
  }, [])

  const lookupLongTailToken = async () => {
    const address = tokenAddress.trim()
    if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(address)) {
      setTokenError('Enter a valid Solana token mint address.')
      setLongTailToken(null)
      return
    }
    setTokenLoading(true)
    setTokenError('')
    setLongTailToken(null)
    try {
      const response = await fetch('/api/token?address=' + encodeURIComponent(address))
      const payload = await response.json() as LongTailToken & { error?: string }
      if (!response.ok) throw new Error(payload.error || 'Token lookup failed (' + response.status + ').')
      setLongTailToken(payload)
    } catch (err) {
      setTokenError(err instanceof Error ? err.message : 'Unable to look up this token.')
    } finally {
      setTokenLoading(false)
    }
  }

  const connectWallet = async (wallet: WalletOption) => {
    setWalletLoading(true)
    setWalletError('')
    try {
      let address: string | undefined
      if (wallet.braveProvider) {
        const response = await wallet.braveProvider.connect()
        address = response.publicKey?.toString()
      } else if (wallet.standardWallet) {
        const connectFeature = wallet.standardWallet.features['standard:connect'] as WalletConnectFeature | undefined
        const response = await connectFeature?.connect()
        address = response?.accounts[0]?.address
      }
      if (!address) throw new Error('The selected wallet did not return a Solana account.')
      setSelectedWallet(wallet)
      setWalletAddress(address)
      setWalletDialogOpen(false)
      await loadWalletBalance(address)
    } catch (err) {
      setWalletError(err instanceof Error ? err.message : 'Wallet connection was cancelled or failed.')
    } finally {
      setWalletLoading(false)
    }
  }

  const disconnectWallet = async () => {
    setWalletLoading(true)
    try {
      if (selectedWallet?.braveProvider) {
        await selectedWallet.braveProvider.disconnect()
      } else if (selectedWallet?.standardWallet) {
        const disconnectFeature = selectedWallet.standardWallet.features['standard:disconnect'] as WalletDisconnectFeature | undefined
        await disconnectFeature?.disconnect()
      }
    } catch (err) {
      setWalletError(err instanceof Error ? err.message : 'Unable to disconnect wallet.')
    } finally {
      setWalletAddress(null)
      setSelectedWallet(null)
      setSolBalance(null)
      setWalletLoading(false)
      setWalletError('')
    }
  }

  useEffect(() => {
    if (!selectedWallet) return
    if (selectedWallet.braveProvider) {
      const provider = selectedWallet.braveProvider
      const handleAccountChanged = (publicKey: { toString: () => string } | null) => {
        const address = publicKey?.toString() || null
        setWalletAddress(address)
        setSolBalance(null)
        if (address) void loadWalletBalance(address)
      }
      provider.on('accountChanged', handleAccountChanged)
      return () => {
        if (provider.off) provider.off('accountChanged', handleAccountChanged)
        else provider.removeListener?.('accountChanged', handleAccountChanged)
      }
    }
    const events = selectedWallet.standardWallet?.features['standard:events'] as WalletEventsFeature | undefined
    if (!events) return
    return events.on('change', ({ accounts }) => {
      const address = accounts?.[0]?.address || null
      setWalletAddress(address)
      setSolBalance(null)
      if (address) void loadWalletBalance(address)
    })
  }, [selectedWallet, loadWalletBalance])

  useEffect(() => {
    if (!walletAddress) return
    const timer = window.setInterval(() => {
      void loadWalletBalance(walletAddress)
    }, 30_000)
    return () => window.clearInterval(timer)
  }, [walletAddress, loadWalletBalance])

  const loadMarket = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams({
        vs_currency: 'usd',
        ids: COIN_IDS.join(','),
        order: 'market_cap_desc',
        sparkline: 'true',
        price_change_percentage: '24h',
      })
      const response = await fetch(`https://api.coingecko.com/api/v3/coins/markets?${params}`)
      if (!response.ok) {
        throw new Error(response.status === 429
          ? 'Market data rate limit reached. Please wait a moment and retry.'
          : `Market data request failed (${response.status}).`)
      }
      const data: Coin[] = await response.json()
      setCoins(data)
      setLastUpdated(new Date())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load market data.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const initialTimer = window.setTimeout(() => {
      void loadMarket()
    }, 0)

    const refreshTimer = window.setInterval(() => {
      void loadMarket()
    }, 120_000)

    return () => {
      window.clearTimeout(initialTimer)
      window.clearInterval(refreshTimer)
    }
  }, [loadMarket])

  useEffect(() => {
    localStorage.setItem('solana-pocket-watchlist', JSON.stringify(watchlist))
  }, [watchlist])

  const sol = coins.find((coin) => coin.id === 'solana')
  const visibleCoins = useMemo(() => {
    const source = tab === 'watchlist'
      ? coins.filter((coin) => watchlist.includes(coin.id))
      : coins
    const normalized = query.trim().toLowerCase()
    return source.filter((coin) =>
      coin.name.toLowerCase().includes(normalized) ||
      coin.symbol.toLowerCase().includes(normalized),
    )
  }, [coins, query, tab, watchlist])

  const toggleWatchlist = (id: string) => {
    setWatchlist((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id],
    )
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="Solana Pocket home">
          <span className="brand-mark">◈</span>
          <span>solana<span className="brand-light">pocket</span></span>
        </a>
        <div className="topbar-right">
          <span className="network-pill"><span className="status-dot" /> Solana ecosystem</span>
          <button
            className="wallet-button"
            type="button"
            onClick={() => walletAddress ? void disconnectWallet() : setWalletDialogOpen(true)}
            disabled={walletLoading}
          >
            <span>{walletAddress ? '◉' : '↗'}</span>
            {walletLoading ? 'Connecting...' : walletAddress
              ? `${walletAddress.slice(0, 4)}...${walletAddress.slice(-4)}`
              : 'Connect Wallet'}
          </button>
        </div>
      </header>

      <section className="welcome">
        <div>
          <p className="eyebrow">YOUR SOLANA COMPANION</p>
          <h1>Stay close to the <span>market.</span></h1>
          <p className="welcome-copy">Track the tokens you care about. Keep your Solana portfolio in view.</p>
        </div>
        <div className="sol-orbit" aria-hidden="true">
          <div className="orbit-ring" />
          <div className="sol-symbol"><i /><i /><i /></div>
          <span className="orbit-caption">SOLANA</span>
        </div>
      </section>

      <section className="market-summary">
        <article className="summary-card featured">
          <div className="summary-label">SOLANA PRICE <span className="live-dot" /> LIVE</div>
          {loading && !sol ? <div className="skeleton-value" /> : (
            <div className="summary-value">{sol ? money(sol.current_price) : '—'}</div>
          )}
          <div className={`summary-change ${(sol?.price_change_percentage_24h ?? 0) >= 0 ? 'up' : 'down'}`}>
            {sol?.price_change_percentage_24h == null ? 'Awaiting data' :
              `${sol.price_change_percentage_24h >= 0 ? '+' : ''}${sol.price_change_percentage_24h.toFixed(2)}%`}
            <span> past 24 hours</span>
          </div>
        </article>
        <article className="summary-card">
          <div className="summary-label">SOL MARKET CAP</div>
          <div className="summary-value small">{sol ? `$${compact(sol.market_cap)}` : '—'}</div>
          <div className="summary-foot">USD market capitalization</div>
        </article>
        <article className="summary-card">
          <div className="summary-label">24H VOLUME</div>
          <div className="summary-value small">{sol ? `$${compact(sol.total_volume)}` : '—'}</div>
          <div className="summary-foot">SOL trading volume</div>
        </article>
        <article className="summary-card wallet-summary">
          <div className="summary-label">YOUR SOL BALANCE</div>
          <div className="summary-value small">
            {walletAddress
              ? solBalance === null ? 'Loading...' : `${solBalance.toFixed(4)} SOL`
              : 'Not connected'}
          </div>
          <div className="summary-foot">
            {walletAddress && solBalance !== null && sol
              ? `≈ ${money(solBalance * sol.current_price)} USD`
              : walletAddress ? 'Fetching wallet balance' : 'Connect a wallet to view portfolio'}
          </div>
        </article>
      </section>
      {walletDialogOpen && (
        <div className="wallet-modal-backdrop" role="presentation" onClick={() => setWalletDialogOpen(false)}>
          <section className="wallet-modal" role="dialog" aria-modal="true" aria-labelledby="wallet-modal-title" onClick={(event) => event.stopPropagation()}>
            <div className="wallet-modal-heading">
              <div><p className="eyebrow">SOLANA POCKET</p><h2 id="wallet-modal-title">Connect a wallet</h2></div>
              <button type="button" className="wallet-modal-close" onClick={() => setWalletDialogOpen(false)} aria-label="Close wallet selection">×</button>
            </div>
            <p className="wallet-modal-copy">Choose any compatible Solana wallet installed in your browser.</p>
            {availableWallets.length ? (
              <div className="wallet-options">
                {availableWallets.map((wallet) => (
                  <button className="wallet-option" type="button" key={wallet.id} disabled={walletLoading} onClick={() => void connectWallet(wallet)}>
                    {wallet.id === 'brave' ? wallet.icon ? <img src={wallet.icon} alt="" /> : <BraveWalletIcon /> : wallet.icon ? <img src={wallet.icon} alt="" /> : <span className="wallet-option-icon">{wallet.name.slice(0, 1)}</span>}
                    <span>{wallet.name}</span>
                    <span className="wallet-option-arrow">↗</span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="wallet-empty">
                <p>No compatible Solana wallets detected.</p>
                <span>Install or unlock Brave Wallet, Phantom, Solflare, Backpack, or another Wallet Standard-compatible wallet, then refresh this page.</span>
              </div>
            )}
            <p className="wallet-modal-note">Solana Pocket never asks for your recovery phrase or private keys.</p>
          </section>
        </div>
      )}
      {walletError && (
        <div className="error-banner wallet-error">
          <span>{walletError}</span>
          <button type="button" onClick={() => setWalletError('')}>Dismiss</button>
        </div>
      )}

      <section className="market-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">DISCOVER</p>
            <h2>Market overview</h2>
          </div>
          <div className="market-actions">
            <label className="search-box">
              <span>⌕</span>
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search tokens..." />
              {query && <button type="button" onClick={() => setQuery('')} aria-label="Clear search">×</button>}
            </label>
            <button className="refresh-button" type="button" onClick={() => void loadMarket()} disabled={loading} aria-label="Refresh market">
              <span className={loading ? 'spinning' : ''}>↻</span>
            </button>
          </div>
        </div>

        <div className="tabs">
          <button className={tab === 'market' ? 'active' : ''} onClick={() => setTab('market')} type="button">All assets</button>
          <button className={tab === 'watchlist' ? 'active' : ''} onClick={() => setTab('watchlist')} type="button">
            Watchlist <span className="tab-count">{watchlist.length}</span>
          </button>
          <span className="data-source">Data by CoinGecko</span>
        </div>

        {error && (
          <div className="error-banner">
            <span>{error}</span>
            <button type="button" onClick={() => void loadMarket()}>Retry</button>
          </div>
        )}

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th className="asset-heading">ASSET</th>
                <th>PRICE</th>
                <th>24H CHANGE</th>
                <th className="chart-heading">7D TREND</th>
                <th className="cap-heading">MARKET CAP</th>
                <th aria-label="Watchlist action" />
              </tr>
            </thead>
            <tbody>
              {loading && coins.length === 0 && Array.from({ length: 5 }, (_, index) => (
                <tr key={index}><td colSpan={6}><div className="table-skeleton" /></td></tr>
              ))}
              {!loading && visibleCoins.map((coin) => {
                const positive = (coin.price_change_percentage_24h ?? 0) >= 0
                const watched = watchlist.includes(coin.id)
                return (
                  <tr key={coin.id}>
                    <td>
                      <div className="asset-cell">
                        <img src={coin.image} alt="" />
                        <div><strong>{coin.name}</strong><span>{coin.symbol.toUpperCase()}</span></div>
                      </div>
                    </td>
                    <td className="price-cell">{money(coin.current_price)}</td>
                    <td><span className={`change-pill ${positive ? 'up' : 'down'}`}>
                      {coin.price_change_percentage_24h == null ? '—' : `${positive ? '+' : ''}${coin.price_change_percentage_24h.toFixed(2)}%`}
                    </span></td>
                    <td className="chart-cell"><Sparkline values={coin.sparkline_in_7d?.price || []} positive={positive} /></td>
                    <td className="cap-cell">${compact(coin.market_cap)}</td>
                    <td><button className={`star-button ${watched ? 'selected' : ''}`} onClick={() => toggleWatchlist(coin.id)} type="button" aria-label={watched ? `Remove ${coin.name} from watchlist` : `Add ${coin.name} to watchlist`}>{watched ? '★' : '☆'}</button></td>
                  </tr>
                )
              })}
              {!loading && visibleCoins.length === 0 && (
                <tr><td colSpan={6} className="empty-state">
                  {tab === 'watchlist' && !query ? 'Your watchlist is empty. Add assets with the ☆ button.' : 'No assets match your search.'}
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="table-footer">
          <span>{visibleCoins.length} assets shown</span>
          <span>{lastUpdated ? `Updated ${lastUpdated.toLocaleTimeString()}` : 'Waiting for market data'}</span>
        </div>
      </section>

      <section className="long-tail-section">
        <div className="long-tail-heading">
          <div>
            <p className="eyebrow">ON-CHAIN DISCOVERY</p>
            <h2>Explore a Solana token</h2>
            <p>Look up long-tail tokens by their mint address, beyond the assets in the market overview.</p>
          </div>
          <span className="long-tail-source">Data by CoinGecko API</span>
        </div>
        <div className="token-lookup">
          <label htmlFor="token-mint">SOLANA TOKEN MINT ADDRESS</label>
          <div className="token-lookup-controls">
            <input id="token-mint" value={tokenAddress} onChange={(event) => setTokenAddress(event.target.value)} placeholder="Paste a Solana token mint address" maxLength={44} autoComplete="off" spellCheck={false} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); void lookupLongTailToken() } }} />
            <button type="button" onClick={() => void lookupLongTailToken()} disabled={tokenLoading || !tokenAddress.trim()}>{tokenLoading ? 'Looking up...' : 'Look up token'}</button>
          </div>
          {tokenError && <div className="token-error" role="alert">{tokenError}</div>}
          {longTailToken && (
            <div className="token-result">
              <div className="token-result-title">
                <div><span className="token-result-kicker">TOKEN PRICE</span><strong>{money(longTailToken.priceUsd)}</strong><span className="token-address">{longTailToken.address.slice(0, 7)}...{longTailToken.address.slice(-7)}</span></div>
                <span className={`token-change ${(longTailToken.priceChange24h ?? 0) >= 0 ? 'up' : 'down'}`}>{longTailToken.priceChange24h == null ? '24h change unavailable' : `${longTailToken.priceChange24h >= 0 ? '+' : ''}${longTailToken.priceChange24h.toFixed(2)}% · 24h`}</span>
              </div>
              <div className="token-metrics">
                <div><span>MARKET CAP</span><strong>{longTailToken.marketCapUsd == null ? '—' : money(longTailToken.marketCapUsd)}</strong></div>
                <div><span>24H VOLUME</span><strong>{longTailToken.volume24hUsd == null ? '—' : money(longTailToken.volume24hUsd)}</strong></div>
                <div><span>POOL RESERVES</span><strong>{longTailToken.reserveUsd == null ? '—' : money(longTailToken.reserveUsd)}</strong></div>
              </div>
              <p className="token-note">Metrics are shown only when CoinGecko has data. Pool reserves are a market-depth indicator, not a guaranteed executable liquidity amount.</p>
            </div>
          )}
        </div>
      </section>

      <footer className="footer">
        <a className="brand footer-brand" href="#"><span className="brand-mark">◈</span> solana<span className="brand-light">pocket</span></a>
        <span>Built for the Solana community.</span>
        <span className="footer-network"><span className="status-dot" /> Market data via CoinGecko</span>
      </footer>
    </main>
  )
}

export default App
