# Architecture

How the Pecu Novus Bridge uses LayerZero V2 to move value and messages
between Pecu Novus and other chains.

## Components

```
   Source chain                                   Destination chain
┌──────────────────┐                           ┌──────────────────┐
│  OApp / OFT      │                           │  OApp / OFT      │
│  (application)   │                           │  (application)   │
└────────┬─────────┘                           └────────▲─────────┘
         │ _lzSend()                                    │ _lzReceive()
┌────────▼─────────┐                           ┌────────┴─────────┐
│  EndpointV2      │                           │  EndpointV2      │
│  + Send library  │                           │  + Receive lib   │
└────────┬─────────┘                           └────────▲─────────┘
         │  packet                                      │ verified packet
         └──────►  DVNs (verify)  ──►  Executor (deliver) ┘
```

| Component | Role |
|---|---|
| **EndpointV2** | The immutable LayerZero entry point on each chain. Deployed on Pecu Novus. Assigns nonces, emits packets, and accepts verified packets for delivery. |
| **OApp** | Any contract that sends or receives LayerZero messages. |
| **OFT** | An OApp for fungible tokens. The PECU OFT on Pecu Novus is paired with OFT contracts on each connected chain. |
| **Send / Receive libraries** | Encode outgoing packets and check incoming ones against the configured security settings. |
| **DVNs** | Decentralized Verifier Networks. They independently confirm a packet exists on the source chain. The receiving side only accepts a packet once the required DVNs agree. |
| **Executor** | Delivers a verified packet to the destination OApp and pays its gas there. |

## Message lifecycle

1. An application on the source chain calls the OApp (for PECU, the OFT `send`).
2. The OApp calls EndpointV2, which assigns a nonce and emits the packet.
3. The configured DVNs verify the packet against source-chain finality.
4. Once the required DVNs have verified it, the packet is committed on the
   destination EndpointV2.
5. The Executor calls `lzReceive` on the destination OApp. For an OFT transfer
   this mints or releases the tokens to the recipient.

## Security model

Each pathway (source chain → destination chain) has its own configuration:
which DVNs must verify, how many block confirmations to wait for, and which
Executor delivers. Pathway settings are listed in [endpoints.md](endpoints.md);
the configuration itself is maintained in the dedicated repository.

## Related

- [endpoints.md](endpoints.md)
- [messaging.md](messaging.md)
- [LayerZero V2 documentation](https://docs.layerzero.network/v2)
