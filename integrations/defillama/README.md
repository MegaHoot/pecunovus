# DeFiLlama Integration

Pecu Novus and HootDex report their liquidity, volume and fee metrics to
[DeFiLlama](https://defillama.com) through protocol adapters. Every figure an
adapter reports is read from Pecu Novus's own JSON-RPC node, or from HootDex's
public indexer where DeFiLlama allows it, and computed inside the adapter.
No pre-computed totals are submitted.

This folder is the **overview**: what is reported, how it is calculated, and
where the adapters are. Adapter development and submission happen in the
dedicated repository.

> **Dedicated repository:** _link to be added_

## What is reported

| Metric | DeFiLlama listing | Source | Adapter |
|---|---|---|---|
| **TVL** — HD Vault Liquidity | DefiLlama-Adapters (`projects/hootdex`) | Pecu Novus JSON-RPC | [adapters/index.js](adapters/index.js) |
| **Daily volume** | dimension-adapters (`dexs/hootdex`) | HootDex `markets.json` | [adapters/hootdex-volume.ts](adapters/hootdex-volume.ts) |
| **Fees** | — | — | Planned |

HootDex is a Central Limit Order Book (CLOB), not an AMM, so it has no pooled
per-token TVL. The TVL figure is HD Vault Liquidity: PECU held in the treasury
escrow wallets that supply the order book. See [methodology.md](methodology.md).

## Documentation

| Document | Covers |
|---|---|
| [methodology.md](methodology.md) | How TVL, liquidity, volume and fees are calculated |
| [data-definitions.md](data-definitions.md) | On-chain TVL, HootDex CLOB liquidity, volume and fee definitions |
| [adapters/](adapters/) | Adapter source |

## Running an adapter locally

From a fork of [DefiLlama-Adapters](https://github.com/DefiLlama/DefiLlama-Adapters),
with the adapter placed at `projects/hootdex/index.js`:

```bash
node test.js projects/hootdex/index.js
```

Set `PECU_RPC` to use a different Pecu Novus RPC endpoint (default:
`https://mainnet.pecunovus.net`).

## Related

- [LayerZero integration](../layerzero/README.md)
- [Root README](../../README.md)
