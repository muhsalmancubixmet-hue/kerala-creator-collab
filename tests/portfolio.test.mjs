import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { resolvePortfolioHost } from "../src/lib/portfolio-host.ts";

describe("Standardized Portfolio Host & Subdomain Resolution", () => {
  it("routes root marketplace hosts cleanly to marketplace mode", () => {
    for (const host of [
      "localhost:8082",
      "127.0.0.1:8082",
      "influencers.com",
      "www.influencers.com",
      "kerala-creator-collab.vercel.app",
      "",
      null,
      undefined,
    ]) {
      assert.deepEqual(resolvePortfolioHost(host, "influencers.com"), { mode: "marketplace" });
    }
  });

  it("extracts valid creator slugs from production subdomains and local .localhost hosts", () => {
    assert.deepEqual(resolvePortfolioHost("yoyo.influencers.com", "influencers.com"), {
      mode: "subdomain",
      slug: "yoyo",
      host: "yoyo.influencers.com",
    });

    assert.deepEqual(resolvePortfolioHost("Ananya-Nair.localhost:8082", "influencers.com"), {
      mode: "subdomain",
      slug: "ananya-nair",
      host: "ananya-nair.localhost",
    });

    assert.deepEqual(
      resolvePortfolioHost("https://rahul.influencers.com/work", "influencers.com"),
      {
        mode: "subdomain",
        slug: "rahul",
        host: "rahul.influencers.com",
      },
    );
  });

  it("blocks reserved platform subdomains and nested subdomains from portfolio resolution", () => {
    for (const blocked of [
      "admin.influencers.com",
      "api.influencers.com",
      "www.influencers.com",
      "cdn.localhost:8082",
      "nested.sub.influencers.com",
      "-bad-.influencers.com",
    ]) {
      assert.deepEqual(resolvePortfolioHost(blocked, "influencers.com"), { mode: "marketplace" });
    }
  });
});
