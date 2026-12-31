# AGENTS.reference.md

## Provenance And Decisions

- Agentskill Version: `2.1.0`.
- Evidence Schema Version: `4`.
- Repository Revision: `5409b0dd637ac34a135b24f3c34fbb8da09148ed`.
- Configuration: default signature enabled.
- Maintainer-Confirmed Decisions: Astro and static files; the palette Dawn; Pyro, a pyroraptor; the logo
  "The Plume"; Space Grotesk for reading; "AI engineer" as the title; accessibility and Lighthouse 100 on
  every page and device; repeated boxes of one size; no cookies; folders named `site-*`, as in Krabb and
  Keela (2026-12-31).
- Implementation Decisions: one package holds the pages, the terminal, and the game, because they share
  the same drawings and are always built together; tests run against the built files; the posts are saved
  in the repository, so a build never depends on another site.
- Unresolved Uncertainty: Lighthouse is measured by hand only.

## Evidence

Agentskill 2.1.0 scopes and evidence (schema 4), with signature auto and standard budget, found the root
scope. `site-web/` has no guidance of its own, because it holds all the code and the root speaks about
nothing else. Direct inspection covered the TypeScript and Astro sources, the styles, the configuration,
the `Makefile`, `lefthook.yml`, and `.github/workflows`.

---

> Generated and maintained by [Agentskill](https://github.com/airscripts/agentskill).
> Do not touch this file. It is automatically managed by Agentskill.
