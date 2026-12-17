# Outbound messaging

How applications on Pecu Novus send messages and tokens to other chains
through the Pecu Novus Bridge.

## Token transfers (OFT)

Moving PECU off Pecu Novus is an OFT `send`:

1. **Quote** the fee with `quoteSend` — it returns the native fee to pay on
   Pecu Novus for verification and delivery on the destination chain.
2. **Send** with `send`, passing the destination EID, the recipient (as
   `bytes32`), the amount, a minimum amount after dust removal, and any
   execution options.
3. **Track** the transfer on [LayerZero Scan](https://layerzeroscan.com) using
   the source transaction hash.

Supply stays constant across chains: tokens leave circulation on the source
chain before the matching amount is issued on the destination.

## Arbitrary messages (OApp)

Any Pecu Novus contract that extends `OApp` can send its own payloads:

- `_lzSend(dstEid, message, options, fee, refundAddress)` sends.
- `_lzReceive(origin, guid, message, executor, extraData)` handles incoming
  messages on the destination.
- A peer must be set for each destination (`setPeer`) before messages are
  accepted from it.

## Execution options

Options tell the Executor how much gas to provide on the destination
(`lzReceive` gas, and optionally native drops or compose calls). Too little
gas makes delivery fail on the destination, where it can be retried.

## SDK

The TypeScript SDK (`@pecunovus/sdk`) wraps quoting and sending for Pecu
Novus. Usage and examples are in the SDK package and the dedicated
repository.

## Related

- [architecture.md](architecture.md)
- [endpoints.md](endpoints.md)
- [LayerZero OFT standard](https://docs.layerzero.network/v2/developers/evm/oft/quickstart)
