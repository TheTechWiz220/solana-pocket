# Solana Pocket Quant Research Lab

**Status:** Research foundation  
**Started:** 2026-12-28  
**Owner:** TheTechWiz  
**Scope:** Private research and validation before production integration

## Mission

Determine whether open time-series and financial-market models can provide measurable, repeatable value for Solana trading analysis. Begin with SOL market data and a reproducible experiment. Promote capabilities into Solana Pocket only after they pass documented evaluation.

This is a research instrument, not an automated trading system or a promise of profitability.

## Guardrails

1. Preserve the existing CoinGecko long-tail token lookup at `frontend/api/token.ts`. Do not change its route, request/response contract, key handling, attribution, or user-facing availability as part of this research.
2. Keep the research environment modular and separate from the production frontend. Do not introduce a mandatory LLM.
3. No wallet signing, transaction submission, automatic execution, or live capital allocation in the initial phases.
4. No forecast is a fact or a buy/sell instruction. Report uncertainty, data freshness, model/version, horizon, and limitations.
5. Never silently fill missing candles or fabricate market observations. Record gaps and reject invalid datasets.
6. Compare models against simple baselines. A complex model must demonstrate incremental value.
7. Prevent look-ahead leakage, survivorship bias, and train/test contamination. Use chronological splits and walk-forward evaluation.
8. Include realistic fees, spreads, slippage, liquidity constraints, and failed/partial execution assumptions before interpreting a backtest as a trading result.
9. Keep Neural Core independent. Solana Pocket research must run without it.
10. Record experiments, including failures and negative results, for the TheTechWiz build-in-public journal.

## Repository baseline (initial remote audit)

Repository: https://github.com/TheTechWiz220/solana-pocket  
Baseline branch: `main`  
Baseline commit observed: `fa3f5a732d6bfc369145f86f7b3dd390b716db52`  
Research branch: `research/quant-lab-foundation`

Verified in the repository:

- The application source is under `frontend/`; the root does not contain the frontend `package.json`.
- Frontend stack: React 19, TypeScript, Vite 8.
- The current app includes a market overview, local watchlist, seven-day sparklines, wallet connection/balance, and a Solana mint-address lookup.
- Brave Wallet is explicitly detected, followed by Wallet Standard-compatible wallets with Phantom, Backpack, and Solflare prioritisation.
- The long-tail lookup calls `/api/token?address=...` from the frontend.
- Serverless handler: `frontend/api/token.ts`.
- The handler is GET-only, validates the mint address, reads `COINGECKO_API_KEY` server-side, calls the CoinGecko Onchain token-price endpoint for Solana, requests available price/change/market-cap/volume/reserve fields, uses a 10-second timeout, and applies a short shared cache on successful responses.
- Missing optional metrics are represented as `null`; pool reserves are explicitly not guaranteed executable liquidity.
- `frontend/package.json` contains frontend build/lint scripts and no Python/model dependencies.

Not yet verified:

- Current production deployment routing and whether `/api/token` is live on the deployed domain.
- Exact Vercel project root/build configuration.
- Full test coverage and any existing local uncommitted changes.
- Which historical Solana OHLCV source will meet our quality, coverage, cost, and licensing requirements.

Do not infer production health from source code alone. Verify deployment and API behaviour separately before changing or relying on it.

## Research question

For SOL, can a pretrained financial K-line model improve on simple forecasting and trading baselines on unseen data, at useful horizons, after realistic trading costs?

The first experiment should answer this narrow question before expanding to additional tokens or model families.

## Initial candidate models

### 1. Kronos — first financial-market model to inspect

Repository: https://github.com/shiyu-coder/Kronos  
Paper: https://arxiv.org/abs/2508.02739  
License: MIT (verify exact terms and model artefacts before redistribution or product use)

The upstream README describes an OHLCV/K-line-specific tokenizer plus autoregressive Transformer. Its model table lists:

| Model | Parameters | Context |
|---|---:|---:|
| Kronos-mini | 4.1M | 2,048 |
| Kronos-small | 24.7M | 512 |
| Kronos-base | 102.3M | 512 |
| Kronos-large | 499.2M | 512 |

The initial local feasibility candidate is Kronos-mini or Kronos-small, subject to checking the full requirements, hardware and output semantics. The README's forecasting API expects timestamped OHLCV data and returns forecast OHLCV values. Its own documentation warns that example backtests are demonstrations rather than production-ready trading systems and calls out costs, slippage, market impact, and portfolio/risk controls.

### 2. Chronos-3 — alternative time-series foundation model

Repository: https://github.com/amazon-science/chronos-forecasting  
Model information: https://huggingface.co/amazon/chronos-3-small

Chronos-3 is a general time-series forecaster rather than a financial K-line-specific model. The current model family lists 25M, 46M, 156M, 473M and 1.5B parameter variants, with quantile forecasts and univariate, multivariate, and covariate-informed modes. Tiny/mini are plausible later comparison candidates. Confirm package compatibility, exact model artefact licence and actual runtime before selecting a checkpoint.

### 3. TimesFM — comparison candidate, with a licensing constraint

Repository: https://github.com/google-research/timesfm

TimesFM 3.0 adds native multivariate forecasting and covariates. However, the upstream repository currently states that self-hosted TimesFM 3.0 weights are under a non-commercial licence and cannot be used for commercial or production deployment. Earlier TimesFM 2.5 weights are Apache-2.0 according to the upstream notice. Do not select TimesFM 3.0 for a commercial product unless the permitted Google Cloud service route and terms are separately reviewed.

### 4. Statistical baselines — mandatory

At minimum compare against:
- Last-value / random-walk forecast.
- Drift forecast.
- Rolling mean and rolling volatility.
- Simple momentum and mean-reversion rules.
- A volatility-aware naïve range baseline.

A foundation model is not useful merely because it produces a plausible chart.

## First experiment: SOL forecasting

### Scope

- Asset: SOL, initially one consistently defined spot market/instrument.
- Quote currency: USD or USDC, chosen once the data source is selected.
- Initial bar intervals: 5-minute and 1-hour, subject to historical data quality and availability.
- Initial horizons: short, fixed horizons aligned to each interval; define exact bar counts before running tests.
- Input: timestamp, open, high, low, close, volume; document volume units and market aggregation.
- Output: forecasts and uncertainty/quantiles where supported. Do not interpret forecast OHLC as executable prices.

### Data requirements

Before inference, document:
- Provider and endpoint.
- Instrument and market/pool identity.
- Candle interval, timezone and timestamp convention.
- Whether volume is base, quote, or USD volume.
- Aggregation method if multiple venues/pools are combined.
- Historical coverage, missing candles, duplicates and outliers.
- Rate limits, retention, cost, attribution and licence.
- Collection timestamp and raw-data checksum.

Do not mix incompatible venues or quote currencies without an explicit aggregation policy. A single SOL price series can hide venue-specific liquidity and basis differences.

### Evaluation protocol

1. Validate and freeze a reproducible dataset snapshot.
2. Use chronological train/validation/test partitions; never shuffle time-series observations.
3. Use rolling or expanding walk-forward evaluation.
4. At each forecast origin, only expose information available at that timestamp.
5. Compare Kronos with the baselines on identical inputs, horizons and forecast origins.
6. Evaluate forecast quality with suitable scale-aware and directional metrics; report MAE/RMSE or scaled error, directional hit rate, and volatility/range calibration where applicable.
7. For trading-rule experiments, predefine entry/exit logic and evaluate net returns after fees, spread, slippage, impact, and liquidity constraints.
8. Report drawdown, turnover, exposure, trade count, profit factor, and risk-adjusted results alongside returns.
9. Keep a final untouched holdout and record every experiment to prevent repeated tuning against the test set.
10. After historical testing, run shadow mode and paper trading. Do not move directly from backtest to real capital.

### Initial acceptance criteria

No profitability target is assumed. The first milestone is considered complete when:

- The dataset and its provenance can be reproduced.
- The inference pipeline runs end-to-end.
- Baselines and at least one candidate model are evaluated on identical walk-forward windows.
- Results include negative and positive findings, confidence/uncertainty, runtime and resource use.
- Data leakage checks and cost assumptions are documented.
- A clear decision is made: continue, adapt, or reject the model for this use case.

## Proposed research layout

Keep this work isolated from the frontend and production API:

```text
research/
  quant-lab/
    README.md
    data/              # ignored locally; never commit raw market dumps
    notebooks/         # exploratory only; promote repeatable logic to scripts
    src/
      data/            # acquisition, validation, canonical candle schema
      models/          # model adapters; one interface per forecasting model
      baselines/       # deterministic baselines
      evaluation/      # walk-forward, metrics, cost-aware simulation
    experiments/       # configs and compact result summaries
    reports/           # dated research notes
```

This layout is a target, not a claim that these directories already exist. Add files incrementally as the data and model interfaces are selected. Keep downloaded weights and raw market data out of Git.

## Build-in-public documentation

Each meaningful work session should produce:
- Verified engineering log: what changed, files/commits, commands/tests and outcomes.
- Research note: hypothesis, data, method, result, limitations and next experiment.
- TheTechWiz blog article based on verified work.
- A concise X engineering update derived from the same evidence.

Separate implemented, tested, experimental, and planned work. Negative results are publishable; unsupported performance claims are not.

## Immediate next actions

1. Complete deployment/configuration and test inventory without modifying the current product.
2. Inspect Kronos dependencies, checkpoint sizes, device support, inference code and exact licence.
3. Select and verify a historical SOL OHLCV data source.
4. Define the canonical candle schema and dataset validation rules.
5. Build the first reproducible baseline experiment before adding model complexity.
