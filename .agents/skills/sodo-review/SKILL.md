---
name: sodo-review
description: Review SODO website changes before publication, including glass UI, mobile navigation, service icons, localization and lead form regression checks.
---

# SODO release review

Adapted for this static site from the ideas in [ECC](https://github.com/affaan-m/ECC/tree/main/skills) (verification-loop, liquid-glass-design, e2e-testing, security-review).

1. Inspect the diff. Keep approved copy intact for visual work. Use index.html and lang/{en,pl}.json as sources. Run `node --check js/main.js` and `node scripts/build-lang.mjs`, then review generated changes in en/ and pl/.
2. Run `node .agents/skills/sodo-review/check.cjs` from the root with Playwright and its Chromium installed. CHROMIUM_PATH can specify an existing binary. Test traffic is intercepted. Never send test leads to the real endpoint. Inspect API changes separately for input validation, secrets and personal data in logs.
3. On preview, inspect the sticky header, menu, service grid, case photos and form at phone and desktop sizes. Check keyboard focus, readable contrast over changing backgrounds, reduced motion, and a solid fallback without backdrop-filter. Keep SODO pink consistent, avoid stacked blur and check each icon at actual size on neutral and selected cards. Check labels for wrapping in all languages.
4. Report actual passes, failures, skipped checks and preview URL. Separate simulated form results from production delivery. Keep publication separate from testing.
