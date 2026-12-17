/**
 * DefiLlama dimension-adapters submission for Hootdex - dailyVolume.
 *
 * Destination: fork DefiLlama/dimension-adapters, add this file at
 * dexs/hootdex.ts.
 *
 * WHY THIS CALLS HOOTDEX'S OWN INDEXER (markets.json) DIRECTLY:
 * Unlike DefiLlama-Adapters (the TVL repo, where the PECU treasury adapter
 * lives), dimension-adapters has real, merged precedent for calling a
 * project's own indexer/API for dailyVolume/dailyFees, when trades are
 * matched off-chain and there's no on-chain event log to derive volume
 * from otherwise - see fees/hyperliquid-hlp.ts, which calls
 * queryHypurrscanApi/queryHyperliquidIndexer (Hyperliquid's own explorer
 * API), not raw on-chain logs. Hootdex's order matching is the same shape:
 * off-chain (MySQL/MongoDB), no on-chain settlement to read events from.
 *
 * WHY THIS ONLY COUNTS PECU + dbt-type MARKETS, NOT EVERY MARKET IN
 * markets.json:
 * Traced volume24h's real source for every token type in hootdex_apis:
 *   - PECU: real, from getPecuVolume24h() - sums TransactionPersonal /
 *     UserTransaction, the two Mongo collections with a confirmed real
 *     write path (matched limit-order fills / instant market swaps).
 *   - dbt-type tokens: real, from the `dbt` MySQL table's own `volume`
 *     column - confirmed write path via tradeCommons.js's updateVolume()
 *     (`UPDATE dbt SET volume=? WHERE identitySymbol=?`).
 *   - EVERY OTHER TYPE (synthcrypto, hybrid, "xmg token", venture, wrap,
 *     dcn - i.e. most of the catalog, hETH/hBNB/hXRP/hBTC/etc.): computed
 *     via insertTokenVolume() -> calculateVolume(symbol) -> aggregates
 *     `Transaction` imported from BlockChain/models/schema.js - the exact
 *     `blockTransaction` collection already confirmed (during the TVL
 *     adapter's own research) to have NO real write path anywhere in
 *     pecuNovus-Backend. It's called live at real trade-match time, but
 *     aggregates a permanently-empty collection - so it's not stale, it's
 *     structurally always zero.
 * Summing every market's volume24h indiscriminately would report a large
 * amount of confidently-wrong zero/near-zero data as if it were real
 * trading volume. This adapter only counts the two categories with a
 * traced, confirmed-real source.
 *
 * PRE-SUBMISSION CHECKLIST (see also the TVL adapter's NOTES.md):
 *   - Add a Pecu Novus entry to dimension-adapters' own helpers/chains.ts
 *     CHAIN enum (it has none today) - self-service, same pattern as
 *     chains.json in DefiLlama-Adapters, just a different file/repo.
 *   - Confirm the live markets.json response shape against a real call
 *     (this session's sandbox could not reach api.hootdex.org for a POST/
 *     deep-path GET reliably - confirm field names below match reality).
 *   - Decide whether PECU's dailyVolume needs pricing (dimension-adapters'
 *     createBalances().add() expects a priceable coin/address) - same open
 *     "PECU has no CoinGecko listing" question flagged for the TVL PR.
 */

import { FetchOptions, SimpleAdapter } from '../adapters/types';
import { CHAIN } from '../helpers/chains';
import axios from 'axios';

// hootdex_apis' own public indexer - confirmed live at api.hootdex.org
// (the same domain the OBL/order-book-liquidity indexer is served from).
const MARKETS_JSON_URL =
  process.env.HOOTDEX_MARKETS_JSON_URL ||
  'https://api.hootdex.org/markets.json';

interface HootdexMarket {
  marketId: string;
  base: string;
  quote: string;
  type: string;
  volume24h?: number;
}

// Only these two categories have a traced, confirmed-real volume source -
// see header note. Every other `type` value in markets.json is excluded on
// purpose, not by omission.
function isVerifiedVolumeMarket(market: HootdexMarket): boolean {
  if (market.type === 'native' && market.base === 'PECU') return true;
  if (market.type === 'dbt') return true;
  return false;
}

const fetch = async (options: FetchOptions) => {
  const dailyVolume = options.createBalances();

  const { data } = await axios.get(MARKETS_JSON_URL, { timeout: 15000 });
  const markets: HootdexMarket[] = Array.isArray(data?.markets)
    ? data.markets
    : [];

  if (!markets.length) {
    throw new Error(
      `markets.json at ${MARKETS_JSON_URL} returned no markets array - response shape may have ` +
        `changed, check before treating this as genuinely zero volume.`
    );
  }

  for (const market of markets) {
    if (!isVerifiedVolumeMarket(market)) continue;
    const vol = Number(market.volume24h) || 0;
    if (vol <= 0) continue;
    // TODO: confirm the right coin/address to attribute this to once
    // PECU's pricing question (see header note) is resolved with DefiLlama.
    // Placeholder key - do not submit until this is confirmed correct.
    dailyVolume.add(`${CHAIN.HYPERLIQUID}:PLACEHOLDER_PECU_KEY`, vol);
  }

  return { dailyVolume };
};

const methodology = {
  Volume:
    'Sum of 24h trading volume across only the Hootdex markets with a confirmed, trade-derived ' +
    'volume source: the native PECU market (from real matched-order/instant-swap trade logs) and ' +
    "dbt-type markets (from the dbt table's own confirmed-write volume column). All other market " +
    "types in Hootdex's public markets.json are excluded because their volume24h field traces to " +
    'an aggregation over a MongoDB collection with no confirmed real write path anywhere in the ' +
    'backend, and would misrepresent structurally-zero data as real volume.'
};

const adapter: SimpleAdapter = {
  methodology,
  fetch,
  chains: [CHAIN.HYPERLIQUID], // PLACEHOLDER - swap for the real Pecu Novus chain entry once added to helpers/chains.ts
  start: '2024-01-01' // TODO: confirm Hootdex's actual launch date
};

export default adapter;
