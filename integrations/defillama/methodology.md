# Methodology

How each metric reported to DeFiLlama is calculated.

## Principles

- **Read from the chain.** Balances come from Pecu Novus JSON-RPC
  (`mainnet.pecunovus.net`), not from a REST endpoint that returns a finished
  total.
- **Only count what can be verified.** Anything whose backing can't be
  checked independently is left out rather than estimated.
- **Fail loudly.** A missing, malformed or negative value stops the run with
  an error. It is never skipped or treated as zero, because a quietly
  understated number still looks plausible.

## TVL — HD Vault Liquidity (HDVL)

HootDex's liquidity has three layers. Only the third is reported as TVL.

| Layer | What it is | Reported to DeFiLlama |
|---|---|---|
| 1. Order Book Depth (OBD) | Per market: the sum of all live bids and asks | No |
| 2. Platform order-book total | The sum of OBD across all markets (HootDex calls this "Open Interest") | No |
| 3. HD Vault Liquidity (HDVL) | PECU held in the treasury escrow wallets that supply the order book | **Yes, as TVL** |

Layer 2 is not DeFiLlama's "Open Interest" (the notional value of open
derivative positions) and is never reported under that name.

**Calculation**

1. Call `eth_getTreasuryAddresses` on the Pecu Novus RPC to get every treasury
   escrow address and its PECU amount.
2. Drop duplicate addresses and reject any malformed record.
3. Sum the PECU amounts.
4. Convert to USD using PECU's live price from the `pecu-usxm` market in
   HootDex's public `markets.json`.
5. Report the USD value as `coingecko:tether` with
   `misrepresentedTokens: true`.

PECU has no CoinGecko listing, so DeFiLlama can't price it natively. Reporting
the converted USD value under a stablecoin key, flagged as misrepresented, is
the substitution DeFiLlama documents for this case. The PECU quantity itself
comes from the chain.

**Excluded:** HootDex's synthetic and tokenized catalog (hETH, hBNB, hBTC,
hXRP, DBTs, Hybrid, Venture, Wrap and XMG tokens). These are collateralized in
PECU or USXM inside the Pecu-native treasury, with no assets locked in a bridge
on their source chains, so their backing can't be verified the way DeFiLlama
requires.

## Volume

Daily volume is the 24-hour traded volume from HootDex's public
`markets.json`, counting only markets whose volume is derived from recorded
trades:

- the native **PECU** market, and
- **DBT** markets.

All other market types are excluded until their volume is traced to recorded
trades. HootDex matches orders off-chain, so this follows DeFiLlama's precedent
for off-chain order books (for example, Hyperliquid), which reads the
exchange's own indexer.

## Fees

Not reported yet. The methodology will be added here before a fees adapter is
submitted.

## Related

- [data-definitions.md](data-definitions.md)
