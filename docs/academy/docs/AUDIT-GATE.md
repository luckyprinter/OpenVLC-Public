# Agency Agents quality gate

Agency definitions consulted at https://github.com/msitarzewski/agency-agents/tree/8ae6164602c95ca78828b148b9052460ee426885:
- engineering/engineering-code-reviewer.md
- engineering/engineering-frontend-developer.md
- engineering/engineering-backend-architect.md
- engineering/engineering-devops-automator.md
- testing/testing-accessibility-auditor.md
- testing/testing-reality-checker.md

These definitions guide implementation; they are not evidence of independently executed agents.

## P0: release blockers
- Confirm canonical build and exact public/preview deployment commit.
- Run npm ci, npm test, npm run test:source -- ../.., npm run build, and npm run test:visual.
- Audit dependencies and actual deployed security headers; inspect browser errors and screenshots.
- Review changed application code against the immutable teaching snapshot; do not move the source pin without matching excerpts and regenerating the complete index.

## P1: acceptance
- Keyboard and screen-reader testing, automated WCAG checks, zoom and target size review.
- Mobile and desktop Core Web Vitals, compressed bundle budget, cross-browser checks.
- Student usability study and technical/academic peer review.

## P2: expansion
- Connected application walkthroughs, hardware modeling, graph/data provenance, and advanced code exploration.
- Preserve beginner route and simulation/measurement distinction.

Status: NEEDS WORK until evidence supports release. Do not claim a score or successful build from the existence of tests.

## Installed Agency Agents

Twelve original Agency definitions are included under the repository-root `.opencode/agents/` directory, converted using the upstream OpenCode format. Invoke the actual subagents in OpenCode for independent follow-up review. This change adds a CI gzip budget, runtime dependency audit and a source-drift/build-commit artifact; these gates must run before release.

## Search and source revision inventory

Added a search route over the learning catalog, annotated lessons, pinned file and symbol index, and the application/firmware baseline at e79b4d19. The current inventory is a file-level comparison, not a claim that newer code has been independently taught or reviewed. Source verification checks every comparison entry against both immutable Git snapshots. Browser smoke tests exercise search and deep links.

## Screenshot-driven UI and runtime tests

Home learning cards and an interactive optical waveform have been refined based on prior captured screenshots. Mobile Atlas uses labeled native selectors rather than forcing a long screen-card list before the selected detail. CI now runs Chromium/Firefox/WebKit functional checks, a measured single-load performance lab, and an axe-core 4.10.3 WCAG A/AA scan; the axe report fails the job for critical/serious findings. Manual assistive technology tests and field Core Web Vitals are still required before final approval.

### Accessibility findings and remediation

The first axe run found serious contrast failures during opacity-based transitions in Signal Journey and Code Studio. Text now remains opaque, readable panels slide without fading, the continuous scene motion has an explicit pause control and reduced-motion preferences disable that motion. The scan covers each journey stage and all atlas categories as well as the main routes, with route-specific readiness assertions. Re-run the same gate before accepting the fix.
