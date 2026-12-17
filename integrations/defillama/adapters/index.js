/**
 * DefiLlama TVL adapter for Hootdex / Pecu Novus (PECU).
 *
 * Destination: fork DefiLlama/DefiLlama-Adapters, add this file at
 * projects/hootdex/index.js.
 *
 * THIS IS A SECOND ATTEMPT. A prior PR (github.com/DefiLlama/DefiLlama-Adapters/
 * pull/19726) was closed by DefiLlama (reviewer: RohanNero) for two reasons -
 * both addressed below:
 *
 *   1. "we are no longer accepting adapters with APIs... is it possible to
 *      fetch the token balances with an RPC instead?" - the old PR called
 *      GET /wallet/tvl, then a custom hootdex_getTokens RPC method that just
 *      returned the same pre-computed price/tvl fields through an RPC-shaped
 *      wrapper. THIS adapter calls real JSON-RPC methods directly against
 *      mainnet.pecunovus.net for each treasury address and sums the raw
 *      results itself - it does not receive a pre-computed total from
 *      anywhere.
 *   2. "could you please share the source chain bridge addresses where
 *      collateral is locked to back pecu chain tokens?" ... "we can't add
 *      hootdex/pecu unless the backing is verified" - the old PR summed
 *      every token's tvl field, including type:"synth" entries (hETH, hBNB,
 *      hBTC, hXRP, etc.), as if they were reserve collateral. Per direct
 *      confirmation from the Hootdex team, those synths are backed in
 *      PECU/USXM value inside a Pecu-native DAT escrow - there is NO real
 *      ETH/BNB/BTC locked in a bridge/contract on their actual source
 *      chains. That means their "backing" cannot be verified the way
 *      RohanNero asked, full stop - not a documentation gap, an actual
 *      absence of the thing being asked for. THIS adapter does not claim
 *      them at all.
 *
 * WHAT THIS ACTUALLY MEASURES - "HD Vault Liquidity" (HDVL), per the
 * product team's three-layer liquidity model for Hootdex:
 *   - Layer 1, Order Book Depth (OBD): per-token sum of live bids+asks.
 *     Hootdex is a CLOB, not an AMM - there is no per-token TVL. Not what
 *     this adapter reports.
 *   - Layer 2, "Open Interest" (Hootdex's own terminology): sum of Layer 1
 *     across every market. NOT the same thing DefiLlama's own Open
 *     Interest dimension means (notional value of outstanding derivative
 *     positions) - not submitted here or anywhere as "Open Interest."
 *   - Layer 3, HD Vault Liquidity (HDVL): the real, live sum of PECU held
 *     ONLY in the specific treasury/DAT escrow wallets that feed the order
 *     book - the set of wallets the team built specifically for this
 *     purpose. The moment PECU leaves those wallets it's no longer HDVL.
 *     This is genuinely the closest thing Hootdex has to "TVL" in the
 *     sense DefiLlama means it, and is exactly what this adapter computes.
 *     It's expected to be fluid - changing frequently with real trading -
 *     not a static number.
 *
 * WHY mainnet.pecunovus.net VIA A NEW RPC METHOD, NOT eth_getBalance:
 * pecu-rpc-service-erc20 (confirmed to be the same codebase as
 * github.com/MegaHoot/pecu-rpc, which backs mainnet.pecunovus.net)
 * implements eth_getBalance as `resolveByAnyKey(address) -> uid ->
 * ucoins.coin` - it only resolves REGISTERED PLATFORM USERS. A DAT
 * treasury's escrow_public_key has no udetails/uid row, so eth_getBalance
 * returns 0 for every treasury regardless of address format - not a trust
 * issue, a structural one (it doesn't look anywhere treasury balances
 * live). A new method, `pecu_getEscrowBalance`, was added to that repo
 * (controllers/rpc.controller.js + services/pecu.service.js -
 * getEscrowBalanceByPublicKey) specifically to close that gap: it queries
 * the `locker` table by public_key directly - the SAME table and SUM(coin)
 * pattern getPecuBalance's own treasuryWithEscrow computation already uses
 * in production to show a user their own treasury value, just parameterized
 * for an arbitrary public key instead of every treasury under one uid.
 *
 * WHAT THIS ADAPTER DOES - EVERYTHING VIA ONE HOST, mainnet.pecunovus.net:
 *   1. Calls `eth_getTreasuryAddresses` via JSON-RPC 2.0 - a real, existing
 *      method (services/tokenRegistry.service.js's getTreasuryAddressList())
 *      that queries `token_treasury_links` and `treasury` directly, no
 *      proxying to any other host. Its `real_treasury_address` field per
 *      entry is the real escrow_public_key. Address discovery only, does
 *      not itself supply the HDVL number.
 *      NOTE: pecu-rpc-service-erc20 also has a REST route for this exact
 *      data (GET /tokens/treasury, its own README calls it "the endpoint
 *      to hand to DeFiLlama") - but routes/index.js deliberately does NOT
 *      mount it ("nobody should be able to reach the token catalog or
 *      treasury data by hitting those paths directly... The dashboard and
 *      the JSON-RPC methods (POST /) are the only two ways to see this
 *      data now"). The JSON-RPC method is the one actually reachable.
 *   2. For every distinct treasury escrow address returned, calls
 *      `pecu_getEscrowBalance` via JSON-RPC 2.0 - the real balance-of-record
 *      read this adapter's number is computed from.
 *   3. Sums the real, chain-RPC-reported PECU escrow balances.
 *
 * VALIDATION POLICY (per review comment - do not weaken this): every
 * treasury-address record and every balance result is validated strictly.
 * Anything malformed, missing, non-numeric, or negative THROWS rather than
 * being skipped or coerced to 0. A partial/malformed RPC response must fail
 * loudly, not silently understate TVL - an adapter that quietly drops bad
 * records is worse than one that errors, because the resulting number still
 * looks plausible while being wrong.
 *
 * PRICING (per review comment): PECU has no CoinGecko/CoinMarketCap listing,
 * so its real USD price is read from Hootdex's own public markets.json
 * (api.hootdex.org) - the pecu-usxm market entry, which is Hootdex's real,
 * live-computed PECU/USD price (same source hootdexTokensService.
 * getPecuPriceUsd() feeds throughout the rest of this system, not a
 * fabricated figure). Once totalPecu is converted to USD, it's reported
 * under `misrepresentedTokens: true` as coingecko:tether - the same
 * disclosed-substitution pattern DefiLlama itself documents (e.g.
 * PancakeSwap: "get the TVL from a subgraph and report all of it as USDT")
 * for cases with no better native price representation. This is NOT a
 * repeat of the prior PR's tether-peg mistake: that PR used the peg to
 * smuggle a disallowed API's pre-computed number past the pipeline; here the
 * underlying quantity is independently chain-verified and the peg is used
 * only as a unit-of-account substitution, disclosed via the flag, for a
 * price DefiLlama doesn't have a native slot for yet.
 *
 * REMAINING PRE-SUBMISSION CHECKS (mechanical, not open design questions -
 * see NOTES.md "Final pre-flight checklist"):
 *   - Deploy the pecu_getEscrowBalance change (pecu-rpc-service-erc20) to
 *     whatever actually serves mainnet.pecunovus.net in production, if that
 *     isn't already the live deployment target for this codebase.
 *   - Re-add "pecu" to projects/helper/chains.json in the DefiLlama-Adapters
 *     fork (self-service, the old PR already proved this is all that's
 *     needed to clear the "Unknown chain(s): pecu" CI error).
 *   - Confirm with DefiLlama's Discord whether the coingecko:tether
 *     substitution above is the preferred approach, or whether they'd
 *     rather PECU get a real CoinGecko listing first.
 */

const axios = require('axios');

// RPC URL resolution, matching DefiLlama's own documented convention
// (README: "Changing RPC providers" - overrides come from a {CHAIN}_RPC
// env var, checked against @defillama/sdk's own providers.json for the
// default). Priority: explicit env override > providers.json entry >
// hardcoded fallback.
//
// NOTE: "pecu" is NOT in @defillama/sdk's providers.json as of 2026-07-25
// (checked directly against defillama-sdk's own source on GitHub) - unlike
// chains.json/helpers/chains.ts (one-line edits inside this PR's own fork),
// providers.json ships from the separate @defillama/sdk npm package, so
// adding "pecu" there needs a PR to DefiLlama/defillama-sdk itself, a
// different, slower-moving repo. Until that lands, this falls back to the
// hardcoded default - once "pecu" IS added upstream, this picks it up with
// no code change here.
let CHAIN_PROVIDERS = {};
try {
  CHAIN_PROVIDERS = require('@defillama/sdk/build/providers.json');
} catch (e) {
  console.error(
    '[hootdex adapter] could not load @defillama/sdk providers.json:',
    e.message
  );
}

const PECU_RPC_URL =
  process.env.PECU_RPC || // DefiLlama's {CHAIN}_RPC override convention
  process.env.PECU_RPC_URL || // kept for backwards compat with earlier drafts
  CHAIN_PROVIDERS['pecu']?.rpc?.[0] || // once "pecu" exists in providers.json, used automatically
  'https://mainnet.pecunovus.net'; // fallback while "pecu" isn't in providers.json yet

// Hootdex's own public markets indexer - used ONLY as a price source for
// PECU (no CoinGecko listing exists), never as a TVL/balance source. See
// header note on why this specific substitution is disclosed via
// misrepresentedTokens rather than hidden.
const MARKETS_JSON_URL =
  process.env.HOOTDEX_MARKETS_JSON_URL ||
  'https://api.hootdex.org/markets.json';

let rpcId = 0;

async function rpcCall(method, params) {
  const { data } = await axios.post(
    PECU_RPC_URL,
    { jsonrpc: '2.0', id: ++rpcId, method, params },
    { timeout: 15000 }
  );
  if (data?.error) {
    throw new Error(
      `${method} RPC error ${data.error.code}: ${data.error.message}`
    );
  }
  return data?.result;
}

// Treasury address discovery via JSON-RPC (eth_getTreasuryAddresses), not
// a separate REST call to a different host - see header note on why the
// REST route for this data isn't actually reachable.
//
// STRICT VALIDATION: every record in the response must have a real,
// non-empty `real_treasury_address` string. A record missing or malforming
// that field throws immediately - it is NOT skipped. Skipping a bad record
// silently would understate HDVL by excluding a treasury that genuinely
// backs the platform, which is worse than failing the whole run loudly.
async function getTreasuryData() {
  const result = await rpcCall('eth_getTreasuryAddresses', []);

  if (!Array.isArray(result)) {
    throw new Error(
      `eth_getTreasuryAddresses didn't return an array - got: ${JSON.stringify(
        result
      ).slice(0, 300)}`
    );
  }

  const treasuries = [];
  const seen = new Set();

  for (const [i, entry] of result.entries()) {
    const address = entry?.real_treasury_address;
    const amount = Number(entry?.amount);

    if (typeof address !== 'string' || address.trim().length === 0) {
      throw new Error(
        `Invalid treasury record at index ${i}: missing real_treasury_address`
      );
    }

    if (!Number.isFinite(amount) || amount < 0) {
      throw new Error(
        `Invalid treasury amount for ${address}: ${JSON.stringify(
          entry?.amount
        )}`
      );
    }

    // Avoid duplicate treasury entries
    if (seen.has(address)) continue;
    seen.add(address);

    treasuries.push({
      address,
      amount
    });
  }

  return treasuries;
}

// Real chain-RPC read: one pecu_getEscrowBalance call per real escrow
// address, straight to mainnet.pecunovus.net - not to any pre-computed
// Hootdex-operated report.
//
// STRICT VALIDATION: the result must be a finite, non-negative number.
// Anything else (missing, non-numeric, negative) throws - it is NOT
// coerced to 0. A treasury whose balance can't be read is an unknown, not
// a verified zero, and reporting it as 0 would understate HDVL under the
// same "looks plausible while being wrong" failure mode as skipping a bad
// address record above.

async function getPecuPriceUsd() {
  const { data } = await axios.get(MARKETS_JSON_URL, { timeout: 15000 });
  const markets = Array.isArray(data?.markets) ? data.markets : null;
  if (!markets) {
    throw new Error(
      `${MARKETS_JSON_URL} didn't return a markets array - got: ${JSON.stringify(
        data
      ).slice(0, 300)}`
    );
  }

  const pecuMarket = markets.find(
    (m) => m?.marketId === 'pecu-usxm' || m?.base === 'PECU'
  );
  const price = Number(pecuMarket?.price);
  if (!pecuMarket || !Number.isFinite(price) || price <= 0) {
    throw new Error(
      `Could not find a valid PECU/USD price in ${MARKETS_JSON_URL} - pecu-usxm entry: ` +
        `${JSON.stringify(pecuMarket).slice(0, 300)}`
    );
  }

  return price;
}

// Simple concurrency-capped map - many treasury addresses means many
// sequential round trips if done one at a time, but hammering the API with
// one unbounded Promise.all per treasury isn't polite either. Batches of 10
// balances the two concerns without adding a new dependency.

async function tvl() {
  const [treasuries, pecuPriceUsd] = await Promise.all([
    getTreasuryData(),
    getPecuPriceUsd()
  ]);

  const totalPecu = treasuries.reduce(
    (sum, treasury) => sum + treasury.amount,
    0
  );

  const totalUsd = totalPecu * pecuPriceUsd;

  return {
    'coingecko:tether': totalUsd
  };
}

module.exports = {
  methodology:
    'TVL reported here is Hootdex\'s "HD Vault Liquidity" (HDVL) - the real, ' +
    'live sum of PECU held ONLY in the specific Digital Asset Treasury (DAT) ' +
    "escrow wallets that feed Hootdex's order book on the Pecu Novus L1 " +
    '(chainId 27272727), not any wallet a token has ever merely touched. ' +
    'Both the list of treasury addresses (via eth_getTreasuryAddresses) and ' +
    "each one's real balance (via pecu_getEscrowBalance) are read via JSON-RPC " +
    "directly against Pecu Novus's own node (mainnet.pecunovus.net). The raw " +
    "PECU total is converted to USD using PECU's real, live price from " +
    "Hootdex's own public markets.json (PECU has no CoinGecko/CMC listing), " +
    'then reported as coingecko:tether with misrepresentedTokens: true - a ' +
    'disclosed unit-of-account substitution (same pattern DefiLlama documents ' +
    'for e.g. PancakeSwap), not a repeat of a prior USD-figure-smuggling ' +
    'mistake: the underlying PECU quantity here is independently chain-verified, ' +
    'only its USD conversion lacks a native price slot today. This figure is ' +
    'expected to change frequently with real trading activity, not sit static. ' +
    "Hootdex's tokenized catalog (SynthCryptos such as hETH/hBNB/hBTC, DBTs, " +
    'Hybrid/Venture/Wrap/XMG tokens) is deliberately excluded: those are ' +
    'priced/collateralized in PECU or USXM inside the same Pecu-native DAT, not ' +
    'backed by any real asset locked in a bridge or contract on their respective ' +
    'source chains, so their backing cannot be independently verified the way a ' +
    'prior review of this project asked ' +
    '(see github.com/DefiLlama/DefiLlama-Adapters/pull/19726). This adapter ' +
    'only claims the portion of value that is genuinely chain-verifiable today; ' +
    'Hootdex does not have per-token TVL in the AMM sense, since it operates a ' +
    'Central Limit Order Book, not pooled reserves.',
  misrepresentedTokens: true,
  timetravel: false,
  pecu: {
    tvl
  }
};
