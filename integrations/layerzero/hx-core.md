# HX-Core and PECU EVM

How the Pecu Novus Bridge connects HX-Core with the PECU EVM layer.

## PECU EVM

Pecu Novus exposes an EVM-compatible JSON-RPC interface at
`https://mainnet.pecunovus.net` (chain ID `27272727`). Wallets such as
MetaMask and EVM tooling connect to it directly, and the LayerZero contracts
(EndpointV2, OFT) are deployed on it.

## HX-Core

_Overview to be added: what HX-Core is, how it connects to the PECU EVM, and
which assets or messages flow between them through the bridge._

## Related

- [README.md](README.md)
- [architecture.md](architecture.md)
