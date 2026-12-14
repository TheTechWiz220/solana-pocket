# Solana Pocket

**Your Solana essentials, in your pocket.**

Solana Pocket is a lightweight, mobile-first market and wallet companion built by **TheTechWiz**. It brings everyday Solana market visibility, token discovery, and basic wallet information into one simple interface, with a focus on practical access for users in The Gambia and across Africa.

## Live project

- **Source code:** https://github.com/TheTechWiz220/solana-pocket

## Features

- **Solana market dashboard:** View prices and 24-hour movements for selected crypto assets.
- **Token watchlist:** Search supported assets and save favorites locally.
- **7-day market trends:** View price sparklines for supported market assets.
- **Long-tail Solana token lookup:** Discover a token by its Solana mint address, including assets outside the default market overview.
- **On-chain token metrics:** View available USD price, 24-hour price change, market cap, 24-hour volume, and pool reserves.
- **Phantom wallet connection:** Connect and disconnect a Phantom-compatible Solana wallet.
- **SOL balance:** View the connected wallet's SOL balance and estimated USD value.
- **Automatic refresh:** Periodically refresh market information and wallet balance.
- **Responsive interface:** Designed for desktop and mobile screens.

## Technology

- React
- TypeScript
- Vite
- CSS
- CoinGecko API for market data and on-chain token metrics
- Vercel serverless function for secure CoinGecko API requests
- Solana JSON-RPC for wallet balance queries
- Phantom browser wallet provider

## Getting started

### Requirements

- Node.js 20.19+ or 22.12+
- npm
- A modern browser
- Phantom wallet (optional, for wallet features)

### Installation

Clone the repository and enter the frontend directory:

```bash
git clone https://github.com/TheTechWiz220/solana-pocket.git
cd solana-pocket/frontend
npm ci
```

Start the Vite development server:

```bash
npm run dev
```

### Checks

Build the frontend:

```bash
npm run build
```

Run lint checks:

```bash
npm run lint
```

Preview the production frontend build:

```bash
npm run preview
```

## CoinGecko API configuration

The long-tail token lookup uses the CoinGecko Onchain API through the Vercel serverless function at `/api/token`.

Set the following environment variable in the Vercel project settings:

```text
COINGECKO_API_KEY
```

Keep the key server-side. Do not expose it through a `VITE_`-prefixed variable, commit it to source control, or place it in frontend code.

The token lookup accepts a Solana mint address and returns available metrics. Some metrics may be unavailable for individual tokens. Pool reserves are a market-depth indicator, not a guarantee of executable liquidity.

**Market data attribution:** Data by CoinGecko API.

## Wallet and network

Wallet connectivity uses the Phantom browser provider. SOL balance information is queried through a Solana mainnet RPC endpoint. Wallet connection requires Phantom to be installed and available in the browser.

## Project status

Solana Pocket is a hackathon MVP. The current implementation focuses on market visibility, token watchlists, long-tail Solana token discovery, Phantom connectivity, and SOL balance information.

Potential future improvements include:

- Local currency estimates, including GMD.
- Clearer explanations of crypto market activity.
- Expanded wallet activity and transaction insights.
- An optional AI-powered intelligence layer.

These are roadmap ideas, not features currently claimed as implemented.

## Vision

Built by **TheTechWiz** with a focus on practical blockchain tools for The Gambia and Africa.

**Solana Pocket — Your Solana essentials, in your pocket.**
