# SOL OHLCV data-source investigation

**Date:** 2026-12-28  
**Status:** Initial provider review; no data collected or benchmark run.

## First provider to validate: CoinGecko Onchain

This is the lowest-friction first candidate because Solana Pocket already integrates CoinGecko and keeps its API key server-side. Reusing the provider for a separate research collector does not require changing the existing `/api/token` feature or its contract.

Official references:
- [CoinGecko API endpoint overview](https://docs.coingecko.com/reference/endpoint-overview)
- [CoinGecko guide to DEX prices](https://www.coingecko.com/learn/how-to-pull-crypto-prices-from-dexs)
- [CoinGecko OHLC data product](https://www.coingecko.com/en/api/ohlc-data)

Relevant Onchain API routes:
- `/onchain/networks/{network}/pools/{pool_address}/ohlcv/{timeframe}`
- `/onchain/networks/{network}/tokens/{token_address}/ohlcv/{timeframe}`

The token route selects the most liquid pool automatically; the pool route lets us explicitly pin the market instrument. Token-level OHLCV is documented as paid-plan-only. Granularity, historical depth, rate limits and access depend on plan entitlements and must be confirmed against the actual API account.

## Proposed data collection protocol

1. Discover candidate SOL quote pools on Solana.
2. Select one pool with documented DEX, quote asset, address and sufficient history.
3. Fetch pool OHLCV through a server-side research collector.
4. Save the raw response locally with provider, endpoint parameters, collection timestamp and checksum.
5. Normalize timestamps and document volume denomination.
6. Validate ordering, duplicate timestamps, gaps, non-positive values and OHLC consistency.
7. Do not silently fill missing candles or combine venues without an explicit aggregation policy.
8. Compare against an independent market reference where available.

A single, fixed SOL/USDC or SOL/USD pool is preferable for the first controlled experiment. A multi-pool consolidated series can be a later, separate experiment.

## Other providers

Birdeye, Helius, Jupiter and direct Solana RPC remain candidates only if the CoinGecko audit reveals a concrete shortfall in historical depth, granularity, latency, coverage, cost or provenance. We should avoid adding multiple providers before we have a measurable reason.

## Current conclusion

CoinGecko Onchain OHLCV is the first source to validate, not yet an approved dependency. No data has been downloaded, no data quality audit has run, and no forecasting result exists.
