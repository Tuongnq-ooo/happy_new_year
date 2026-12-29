---
name: react-debug
description: Diagnose and fix React bugs with minimal changes.
---

# React Debug

Fix the root cause with the smallest safe change.

## Process

1. Reproduce or trace the reported behavior.
2. Identify the smallest failing path.
3. Inspect props, state, effects and async flow.
4. Compare with existing working patterns.
5. Identify the root cause.
6. Apply the minimum required fix.
7. Check relevant edge cases.
8. Run lint, typecheck or tests when available.

## Avoid

- Rewriting working components.
- Unrelated refactors.
- New dependencies to hide the problem.
- Defensive code without a concrete failure case.
- Fixing symptoms instead of the root cause.