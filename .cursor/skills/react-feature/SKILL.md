---
name: react-feature
description: Implement React features with minimal changes and existing project patterns.
---

# React Feature

Implement the requested React feature with the smallest correct change.

## Process

1. Inspect the target and nearby code.
2. Find existing implementations with similar behavior.
3. Reuse existing components, hooks, services and types.
4. Trace the data flow before changing it.
5. Implement only the required behavior.
6. Handle relevant loading, error and empty states.
7. Re-check imports, types and affected states.
8. Run relevant lint, typecheck and tests when available.

## Avoid

- Unrelated refactors.
- New abstractions without reuse.
- New dependencies without requirement.
- Rewriting existing architecture.
- Duplicate logic.