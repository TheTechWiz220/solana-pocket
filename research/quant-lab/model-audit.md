# Model audit — first candidate set

**Date:** 2026-12-28  
**Scope:** Repository-level review of upstream documentation and source metadata. This is not a benchmark and does not establish trading performance.

## Kronos

- Upstream: https://github.com/shiyu-coder/Kronos
- Paper: https://arxiv.org/abs/2508.02739
- Repository license: MIT (LICENSE file reviewed).
- Runtime requirements in upstream `requirements.txt`: NumPy, pandas, PyTorch >=2.0, einops 0.8.1, Hugging Face Hub 0.33.1, matplotlib 3.9.3, pandas 2.2.2, tqdm 4.67.1, safetensors 0.6.2.
- README model table: mini 4.1M params / context 2048; small 24.7M / 512; base 102.3M / 512; large 499.2M / 512 (large is not listed as an open checkpoint).
- Predictor accepts timestamped OHLCV DataFrame input; volume and amount are optional in its documented examples.
- It emits future OHLCV sequences. Forecasts are stochastic/sampling-configurable; a single predicted path should not be mistaken for calibrated confidence.
- The upstream fine-tuning example uses multi-GPU `torchrun`; we should not assume fine-tuning is feasible or necessary for the first test.
- The README itself cautions that its simple backtest is a demonstration, not a production-ready quant system, and explicitly calls out costs, slippage, market impact and risk/portfolio controls.

**Initial choice:** investigate Kronos-mini first for the smallest footprint, then Kronos-small as the likely primary comparator. Verify checkpoint download size, device compatibility, runtime and model artefact licence independently. MIT repository code does not automatically settle every third-party dataset or model-weight condition.

## Chronos

- Upstream: https://github.com/amazon-science/chronos-forecasting
- Latest upstream README reviewed: Chronos-3 announced 6 Dec 2026; SageMaker JumpStart deployment announcement 18 Dec 2026.
- Model family in README: tiny 25M / 49.5MB, mini 46M / 92.9MB, small 156M / 311MB, base 473M / 947MB, large 1.5B / 3.02GB.
- Supports univariate, multivariate and covariate-informed forecasting, up to 32K context, with probabilistic quantiles.
- Quickstart uses the `chronos-forecasting>=3.0` package and `Chronos3Pipeline`.
- Unlike Kronos, Chronos-3 is a general time-series forecaster rather than a K-line-specific OHLCV model. It is useful as a deliberately different model family, but the mapping from OHLCV bars to its target/covariates must be specified carefully.
- Confirm the exact code and checkpoint licences before use in any commercial distribution; this audit has not yet reviewed the model card licence files.

**Initial choice:** keep Chronos-3 tiny/mini as a later comparison candidate. Do not install it until the data and baseline pipeline are ready.

## TimesFM

- Upstream: https://github.com/google-research/timesfm
- TimesFM 3.0 adds native multivariate forecasting and covariates.
- Important licensing split in the current upstream README: repository code and weights through 2.5 are Apache-2.0; TimesFM 3.0 self-hosted pretrained weights use a separate non-commercial, non-production licence. Commercial/production use is described as permitted through authorized Google Cloud services such as BigQuery ML, governed by Google Cloud terms.
- This is a material product constraint. Do not download or integrate TimesFM 3.0 weights for a commercial Solana Pocket deployment without legal/licensing review.

**Initial choice:** not part of the first local benchmark. Revisit TimesFM 2.5 (Apache-2.0 weights, per upstream notice) if a general forecasting comparator is needed, or TimesFM 3.0 only through a permitted managed service and after cost review.

## Research decision

Do not run a model bake-off yet. The data source and evaluation protocol are the bottlenecks. First obtain a clean, reproducible SOL candle dataset and implement naïve baselines. Then run Kronos-mini and compare on identical chronological forecast origins. Add Chronos only after the pipeline can reproduce the baseline result.

## Primary upstream references

- Kronos README: https://github.com/shiyu-coder/Kronos/blob/master/README.md
- Kronos requirements: https://github.com/shiyu-coder/Kronos/blob/master/requirements.txt
- Kronos MIT license: https://github.com/shiyu-coder/Kronos/blob/master/LICENSE
- Chronos-3 README and model table: https://github.com/amazon-science/chronos-forecasting
- TimesFM licensing notice: https://github.com/google-research/timesfm#license-notice-for-pretrained-weights
