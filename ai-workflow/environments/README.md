# Environment Policy Overlays

This directory holds **environment policy** — layer 2 of the design layering in
the top-level `README.md` (Portable core → Environment policy → Harness adapters).

An overlay adapts a profile (`../profiles/professional.md` or
`../profiles/personal.md`) to one concrete organization/environment: its
authoritative catalogs, security obligations, data-access authority, delivery
rules, and mandated tooling.

## Rules

- **Overlays specialize; they never silently weaken the constitution.** An
  overlay may add stronger controls or assign authority. Any deviation from a
  constitution invariant uses the explicit exception mechanism in `../workflow.md`
  with attributable authority — it is not encoded as a quiet local relaxation.
- **Link, do not duplicate.** Reference existing service catalogs, contracts,
  verification commands, and policies rather than copying them. Copied policy
  goes stale and creates a competing authority (constitution §2/§4).
- **Environment-local, not portable.** Organization-specific overlay files are
  proprietary environment context and are **git-ignored** (see the repository
  `.gitignore`). Do not commit them or transfer them between environments
  (`../HANDOFF.md`). This `README.md` is the only committed file here.

## Files

- `README.md` — this file (committed, generic).
- `<org>.md` — per-environment overlay (git-ignored; environment-local).
