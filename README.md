# Solana Pocket

**A mobile-first market and wallet companion for everyday Solana users.**

Solana Pocket brings essential crypto market information and basic wallet visibility into one simple interface. The project is focused on making Solana easier to follow and use, with a practical, lightweight experience for mobile users.

## Features

- **Market dashboard:** View market prices and 24-hour market movements for selected cryptocurrencies.
- **Token watchlist:** Search for supported tokens and save favorites locally.
- **Market charts:** View 7-day price trends.
- **Phantom wallet connection:** Connect or disconnect a Phantom-compatible Solana wallet.
- **SOL balance:** View your connected wallet's SOL balance and estimated USD value.
- **Automatic refresh:** Refresh market data and wallet balance periodically.
- **Responsive interface:** Designed for desktop and mobile screens.

## Technology

- React
- TypeScript
- Vite
- CSS
- CoinGecko API for market data
- Solana JSON-RPC for wallet balance queries
- Phantom browser wallet provider

## Getting Started

### Requirements

- Node.js (20.19+ or 22.12+)
- npm
- A modern browser
- Phantom wallet for wallet connection

### Installation

Clone the repository and enter the frontend directory:

```bash
git clone <REPOSITORY_URL>
cd solana-pocket/frontend
```

Install dependencies:

```bash
npm ci
```

Start the development server:

```bash
npm run dev
```

### Production Build

```bash
npm run build
```

Preview the production build:

```bash
npm run preview
```

Run lint checks:

```bash
npm run lint
```

## Wallet and Market Data

Market information is retrieved from CoinGecko.

Wallet connectivity uses the Phantom browser provider. SOL balance information is queried through a Solana mainnet RPC endpoint.

Wallet connection requires Phantom to be installed and available in the browser.

## Project Status

Solana Pocket is currently a hackathon MVP.

The current focus is a useful, lightweight Solana companion: market visibility, token watchlists, Phantom connectivity, and SOL balance information.

Potential future improvements include:
- Local currency estimates, including GMD.
- Clearer explanations of crypto market activity.
- Expanded wallet activity and transaction insights.
- An optional AI-powered intelligence layer.

These are future roadmap items, not claims about existing functionality.

## Vision

Built by **TheTechWiz** with a focus on practical blockchain tools for The Gambia and Africa.

**Solana Pocket — Your Solana essentials, in your pocket.**
