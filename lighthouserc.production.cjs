"use strict";

// Lighthouse CI config for the LIVE site (https://amandavilela.me), used by
// .github/workflows/lighthouse-production.yml and `bun run lhci:production`.
// Unlike lighthouserc.cjs, this measures real GitHub Pages hosting and
// includes Google Analytics, so timing budgets are looser and analytics is
// allowed as third-party.
//
// No staticDistDir here: setting it would make LHCI rewrite these URLs to a
// local server.
//
// Nov 2026 baseline (1 run per page): perf 0.97-1.00, a11y 1.00, LCP 0.76-1.0s,
// CLS 0-0.105 (home page), TBT 56-159ms, TTFB 150-265ms, JS ~171KB (gtag.js),
// 2 third-party requests, total 221-461KB.

const SITE = "https://amandavilela.me";
const KB = 1024;

const score = (minScore) => ["error", { minScore, aggregationMethod: "median-run" }];
const max = (maxNumericValue) => ["error", { maxNumericValue, aggregationMethod: "median-run" }];

module.exports = {
  ci: {
    collect: {
      numberOfRuns: 3,
      url: require("./lighthouse-pages.cjs").map((path) => SITE + path),
    },
    assert: {
      assertions: {
        "categories:performance": score(0.9),
        "categories:accessibility": score(1),
        "categories:best-practices": score(0.9),
        // 0.9 because tag pages have no meta description yet; raise to 1 once fixed.
        "categories:seo": score(0.9),

        "largest-contentful-paint": max(2500),
        "first-contentful-paint": max(1800),
        // Core Web Vitals "good" threshold
        "cumulative-layout-shift": max(0.1),
        "total-blocking-time": max(250),
        "server-response-time": max(600),

        // Includes Google Analytics (gtag.js)
        "resource-summary:script:size": max(200 * KB),
        "resource-summary:stylesheet:size": max(10 * KB),
        "resource-summary:total:size": max(600 * KB),
        "resource-summary:third-party:count": max(5),
      },
    },
    upload: {
      target: "filesystem",
      outputDir: "./.lighthouseci/reports",
    },
  },
};
