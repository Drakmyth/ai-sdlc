# Enforcement Map

Record only hard invariants and mandatory controls. Prefer generation from actual tooling configuration; do not duplicate configuration manually when it can be referenced.

| Invariant or control | Trigger/scope | Mechanism | Strength | Required evidence | Gap behavior |
|---|---|---|---|---|---|
| <e.g. public contract compatibility> | <contract change> | <command/config/reference> | preventive \| detective \| advisory \| human-authorized | <result/artifact> | block \| warn \| require acceptance |

## Strength definitions

- **Preventive:** Blocks a prohibited action before it takes effect.
- **Detective:** Finds a violation or regression and blocks acceptance according to policy.
- **Advisory:** Relies on AI or reviewer judgment; it is not a guarantee.
- **Human-authorized:** Requires an attributable accountable decision.

The harness uses this map to construct verification plans, expose missing protection, explain confidence, and confirm equivalent controls across harness adapters. A prompt instruction is advisory unless backed by another mechanism.
