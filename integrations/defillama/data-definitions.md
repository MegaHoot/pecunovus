# Data definitions

Definitions of every figure used by the DeFiLlama adapters.

## Sources

| Source | Type | Used for |
|---|---|---|
| `https://mainnet.pecunovus.net` | Pecu Novus JSON-RPC 2.0 | Treasury addresses and balances (TVL) |
| `https://api.hootdex.org/markets.json` | HootDex public indexer | PECU/USD price, 24h volume |

## RPC methods

| Method | Params | Returns |
|---|---|---|
| `eth_getTreasuryAddresses` | `[]` | Array of treasury records. Each has `real_treasury_address` (the escrow public key) and `amount` (PECU held). |
| `pecu_getEscrowBalance` | `[publicKey, symbol]` | Total of `symbol` held in escrow under `publicKey`, as a plain decimal. |

## On-chain TVL

| Term | Definition |
|---|---|
| **Treasury escrow wallet** | A wallet that holds PECU to supply the HootDex order book. Only wallets returned by `eth_getTreasuryAddresses` count. |
| **HD Vault Liquidity (HDVL)** | The sum of PECU across all treasury escrow wallets at the time of the read. Changes with trading; it is not a fixed figure. |
| **TVL (as reported)** | HDVL × PECU/USD price, reported as `coingecko:tether` with `misrepresentedTokens: true`. |

## HootDex CLOB liquidity

| Term | Definition |
|---|---|
| **Order Book Depth (OBD)** | For one market, the sum of all resting bids and asks. Published per market in `markets.json` as `orderBookDepth`. |
| **Platform order-book total** | OBD summed over all markets. Published as `platformOpenInterest` in HootDex's `obl.json`. Not reported to DeFiLlama. |

## Volume

| Term | Definition |
|---|---|
| **24h volume** | `volume24h` per market in `markets.json`. |
| **Counted markets** | The native PECU market and `dbt`-type markets. Other types are excluded (see [methodology.md](methodology.md)). |

## Fees

| Term | Definition |
|---|---|
| **Fees** | _To be defined when the fees adapter is added._ |

## PECU price

| Term | Definition |
|---|---|
| **PECU/USD** | `price` of the `pecu-usxm` market in `markets.json`. The run fails if it is missing, zero or malformed. |
