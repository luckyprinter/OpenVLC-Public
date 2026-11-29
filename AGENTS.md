# OpenVLC project agent operating policy

## Scope
For Academy work in `docs/academy`, use the pinned Agency Agents installed under `.opencode/agents/` (see `.opencode/AGENCY-AGENTS.md`). Keep firmware, desktop application and production deployment outside scope unless requested.

## Required review loop
1. Code Reviewer and Reality Checker identify blockers and acceptance criteria before editing. Do not treat instructions as evidence of an independently executed subagent.
2. UI Designer, UX Architect and Frontend Developer prioritize responsive and accessible user journeys, design consistency and understandable interactions.
3. Backend Architect and Security Auditor verify the browser model, input boundaries, trusted source handling and deployment security. Never add a server simply to increase an audit score.
4. Technical Writer reviews source pins, code excerpts, provenance and the distinction between simulation and measured data.
5. Accessibility Auditor, Performance Benchmarker and Evidence Collector run the actual checks, capture screenshots and preserve the reports. Automated accessibility is not equivalent to manual assistive-technology testing.
6. DevOps Automator publishes only the identified tested build. Reality Checker withholds final approval if evidence is missing.

For OpenCode, invoke the corresponding installed subagents when its agent runtime is available. In other environments, use their actual definitions as review rubrics and state execution limitations honestly. Do not award 100/100 without meeting the evidence contract in `docs/academy/docs/QUALITY-100.md`.

## Commands (Academy working directory)
```sh
npm ci
npm test
npm run test:source -- ../..
npm run build
npm run test:budget
npm run test:visual
npm run test:cross-browser
npm run test:release
npm run test:performance
# Install the pinned axe engine as specified in the CI workflow before:
npm run test:a11y
```

Use isolated review deployments by default. Never change the public GitHub Pages site or production branch without an approved release.
