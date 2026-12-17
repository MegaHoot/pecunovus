# Pecu Novus Bridge — LayerZero Integration

The Pecu Novus Bridge connects the Pecu Novus L1 to other chains through
[LayerZero V2](https://docs.layerzero.network/v2). It lets PECU and Pecu-native
assets move between Pecu Novus and supported EVM chains, and lets applications
send verified cross-chain messages to and from Pecu Novus.

This folder is the **overview**: what the integration is, how it fits together
and what it supports. Endpoint configuration, contract code and the messaging
implementation live in the dedicated repository.

> **Dedicated repository:** _link to be added_

## At a glance

| | |
|---|---|
| Protocol | LayerZero V2 |
| Pecu Novus contracts | EndpointV2, OFT (Omnichain Fungible Token) |
| Pecu Novus EVM chain ID | `27272727` |
| Public RPC | `https://mainnet.pecunovus.net` |
| SDK support | TypeScript SDK (`@pecunovus/sdk`) |

## Supported functionality

- **Omnichain PECU (OFT)** — PECU moves between chains as one token with a
  single global supply: burned or locked on the source chain, minted or
  released on the destination.
- **Outbound cross-chain messaging** — Pecu Novus contracts and applications
  can send arbitrary messages to OApps on other chains.
- **HX-Core and PECU EVM interoperability** — the bridge connects Pecu
  Novus's EVM-compatible layer to the HX-Core system.

## Documentation

| Document | Covers |
|---|---|
| [architecture.md](architecture.md) | How LayerZero V2 is wired into Pecu Novus |
| [endpoints.md](endpoints.md) | Endpoint configuration and supported chain connectivity |
| [messaging.md](messaging.md) | Outbound messaging and interoperability specifications |
| [hx-core.md](hx-core.md) | HX-Core and PECU EVM integration |

## Related

- [DeFiLlama integration](../defillama/README.md)
- [Root README](../../README.md)
