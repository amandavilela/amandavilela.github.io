"use strict";

// Lighthouse CI config for the built site: `bun run lhci` locally, and
// .github/workflows/lighthouse.yml in CI. The live site has its own config:
// lighthouserc.production.cjs.
// Tests the built site in dist/. Lighthouse defaults: mobile emulation with
// simulated slow 4G and CPU throttling. Analytics doesn't load on localhost,
// so these numbers exclude Google Analytics.
//
// Budgets leave headroom over the Nov 2026 baseline (all scores 100, LCP 0.6-0.8s,
// CLS 0, TBT <= 34ms, JS 1KB, CSS 2KB, heaviest page ~100KB) so they catch real
// regressions without failing on run-to-run noise. Metrics use the median of 3 runs.

const KB = 1024;

// Score assertions: fail below minScore.
const score = (minScore) => ["error", { minScore, aggregationMethod: "median-run" }];
// Metric and size assertions: fail above max (ms, unitless or bytes).
const max = (maxNumericValue) => ["error", { maxNumericValue, aggregationMethod: "median-run" }];

module.exports = {
  ci: {
    collect: {
      staticDistDir: "./dist",
      numberOfRuns: 3,
      url: require("./lighthouse-pages.cjs"),
    },
    assert: {
      assertions: {
        // Category scores
        "categories:performance": score(0.95),
        "categories:accessibility": score(1),
        "categories:best-practices": score(0.95),
        // 0.9 because tag pages have no meta description yet; raise to 1 once fixed.
        "categories:seo": score(0.9),

        // Core Web Vitals and lab metrics (INP needs real users; TBT is its lab proxy)
        "largest-contentful-paint": max(1500),
        "first-contentful-paint": max(1200),
        "cumulative-layout-shift": max(0.05),
        "total-blocking-time": max(150),

        // Page weight (transfer size)
        "resource-summary:script:size": max(10 * KB),
        "resource-summary:stylesheet:size": max(10 * KB),
        "resource-summary:total:size": max(250 * KB),
        // No third-party requests (analytics is skipped on localhost)
        "resource-summary:third-party:count": max(0),
      },
    },
    upload: {
      target: "filesystem",
      outputDir: "./.lighthouseci/reports",
    },
  },
};
