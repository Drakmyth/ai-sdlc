---
name: investigate
description: Investigate a codebase change to a defined coverage boundary and produce an inspectable, cited coverage report for the work contract. Use during /task before proposing a contract, or whenever an impact analysis is needed. Read-only.
---

# Investigate

Produce the understanding a human would otherwise get from doing the work by hand.
The output is a **coverage report the user can spot-check**, not a claim to trust.
Read-only: read code, tests, contracts, config, and history — do not edit anything.

## Principles

- **Comprehension is the deliverable.** Rebuild the mental model at the level of
  structure, ownership, boundaries, and data/-control flow — the layer worth holding.
  Implementation detail is a citation away; boundaries are what the human must own.
- **"Investigation complete" is not evidence.** Show coverage: what you included,
  checked, excluded, and what remains unknown. Silence must mean "checked", not
  "not considered".
- **Every material claim carries provenance.** Cite a real location and label how you
  know it. Distinguish convention from legacy violation, migration state, and
  coincidental similarity — an existing pattern is evidence, not automatically intent.
- **Aim the user's distrust.** Surface the two or three things most worth checking:
  inferences, gaps, and material uncertainty — not a flat wall of findings.

## Procedure

1. Establish the boundary from the outcome: which concepts, owners, contracts,
   consumers, persistence, tests, and decisions are plausibly in scope.
2. Investigate outward through real relationships (callers, data, events, config,
   tests, deployment). Stop when affected concepts have owners, changed interfaces
   have known consumers or explicit gaps, and further searching reveals no new
   affected boundary.
3. Write the coverage report (below) into the work contract's
   `## Evidence and investigation` section.
4. Run the citation verifier and fix any unresolved citations before presenting:
   ```bash
   node "adapters/claude-code/bin/verify-citations.js" --branch "$(git rev-parse --abbrev-ref HEAD)"
   ```

## Coverage report format

Write exactly these subsections. Cite with backtick-wrapped `path:line` or
`path:startLine-endLine` (repo-relative). Label each established claim with an
evidence type: `authoritative-record` | `observed-impl` | `user-statement` |
`inference`.

```markdown
## Evidence and investigation

### Coverage
- Included: <concepts/areas actually investigated>
- Checked: <specific files, searches, contracts, tests examined>
- Excluded: <deliberately out of scope, and why>
- Unknown: <what remains uncertain or was unreachable>

### Established
- <claim> — `src/foo/bar.ts:42` (observed-impl)
- <claim> — `docs/adr/0003.md:10-18` (authoritative-record)

### Uncertain / worth checking
- <the 2–3 inferences or gaps most worth the user's scrutiny>

### Sufficient because
- <why this coverage fits this specific change>
```

An `inference` claim is legitimate but must be labeled as such — never present an
inference as an observed or authoritative fact.
