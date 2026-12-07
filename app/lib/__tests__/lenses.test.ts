import { describe, it, expect } from "vitest";
import { projects, type Lens } from "../../common/data/projects";
import {
  parseLens,
  lensHref,
  getLensOrder,
  getWorkIndex,
  getLabsProjects,
  summaryFor,
  tierFor,
  rankFor,
  resolveHashTarget,
  LENS_IDS,
} from "../lenses";

const LENSES: Lens[] = ["design", "ai", "product"];

describe("parseLens", () => {
  it("defaults to design for empty, unknown and explicit design", () => {
    expect(parseLens(null)).toBe("design");
    expect(parseLens(undefined)).toBe("design");
    expect(parseLens("")).toBe("design");
    expect(parseLens("design")).toBe("design");
    expect(parseLens("marketing")).toBe("design");
    expect(parseLens("../etc")).toBe("design");
  });
  it("accepts ai and product, case-insensitively", () => {
    expect(parseLens("ai")).toBe("ai");
    expect(parseLens("AI")).toBe("ai");
    expect(parseLens("product")).toBe("product");
  });
});

describe("lensHref", () => {
  it("keeps design canonical and writes the others as ?focus=", () => {
    expect(lensHref("design")).toBe("/");
    expect(lensHref("ai")).toBe("/?focus=ai");
    expect(lensHref("product")).toBe("/?focus=product");
  });
});

describe("getLensOrder", () => {
  it("matches the approved hierarchy", () => {
    const ids = (lens: Lens) => {
      const o = getLensOrder(lens);
      return { featured: o.featured.map((p) => p.id), supporting: o.supporting.map((p) => p.id) };
    };
    expect(ids("design")).toEqual({
      featured: ["saer", "prism", "kern"],
      supporting: ["gamut", "scapestudio", "strata", "lunary"],
    });
    expect(ids("ai")).toEqual({
      featured: ["lunary", "saer", "moth"],
      supporting: ["prism", "spellcast", "podify", "conjure", "create-mcp-server"],
    });
    expect(ids("product")).toEqual({
      featured: ["lunary", "lattiq", "strata"],
      supporting: ["saer", "spellcast", "crystal-index", "iprep", "podify"],
    });
  });

  it("always has exactly three featured and 3 to 5 supporting", () => {
    for (const lens of LENSES) {
      const o = getLensOrder(lens);
      expect(o.featured).toHaveLength(3);
      expect(o.supporting.length).toBeGreaterThanOrEqual(3);
      expect(o.supporting.length).toBeLessThanOrEqual(5);
    }
  });

  it("never lists a project twice, never a labs or archive project, and only home projects as featured", () => {
    for (const lens of LENSES) {
      const o = getLensOrder(lens);
      const ids = o.all.map((p) => p.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const p of o.all) expect(["home", "work"]).toContain(p.home);
      for (const p of o.featured) expect(p.home, p.id).toBe("home");
    }
  });

  it("ranks are 1..n within each tier, contiguous, and position is fully determined by lens + tier + rank", () => {
    for (const lens of LENSES) {
      const o = getLensOrder(lens);
      for (const tier of [o.featured, o.supporting]) {
        const ranks = tier.map((p) => rankFor(p, lens));
        expect(ranks).toEqual(ranks.map((_, i) => i + 1));
      }
      expect(getLensOrder(lens).all.map((p) => p.id)).toEqual(o.all.map((p) => p.id));
    }
  });

  it("work-tier entries carry no rank", () => {
    for (const p of projects) for (const lens of LENS_IDS) {
      const f = p.focus?.[lens];
      if (f?.tier === "work") expect("rank" in f).toBe(false);
    }
  });
});

describe("project data invariants", () => {
  const home = projects.filter((p) => p.home === "home");

  it("every homepage project defines all three lenses", () => {
    for (const p of home) for (const lens of LENS_IDS) expect(p.focus?.[lens], `${p.id}.${lens}`).toBeDefined();
  });

  it("labs and archive projects claim no tier; /work projects may only be supporting, never featured", () => {
    for (const p of projects.filter((x) => x.home === "labs" || x.home === "archive")) {
      expect(p.focus, p.id).toBeUndefined();
      for (const lens of LENS_IDS) expect(tierFor(p, lens)).toBe("work");
    }
    for (const p of projects.filter((x) => x.home === "work")) {
      for (const lens of LENS_IDS) expect(tierFor(p, lens), `${p.id}.${lens}`).not.toBe("featured");
    }
    expect(tierFor(projects.find((p) => p.id === "iprep")!, "product")).toBe("supporting");
  });

  it("every featured project has a case study and a lens summary", () => {
    for (const lens of LENSES) {
      for (const p of getLensOrder(lens).featured) {
        expect(p.caseStudy, `${p.id} case study`).toBeTruthy();
        expect(summaryFor(p, lens), `${p.id}.${lens} summary`).not.toBe(p.info);
      }
    }
  });

  it("lens summaries and base copy contain no em or en dashes and no retired claims", () => {
    for (const p of projects) {
      expect(p.info, p.id).not.toMatch(/autonomous daily|in real time to watch|publish in real time/i);
      for (const lens of LENS_IDS) expect(summaryFor(p, lens), `${p.id}.${lens}`).not.toMatch(/[–—]/);
    }
    expect(projects.find((p) => p.id === "prism")!.info).not.toMatch(/autonom|daily/i);
  });

  it("labs and archive projects carry a labs kind; grove is archived, not promoted", () => {
    for (const p of projects.filter((x) => x.home === "labs")) expect(p.labs?.kind, p.id).toBeDefined();
    expect(projects.find((p) => p.id === "grove")?.home).toBe("archive");
    expect(projects.find((p) => p.id === "scapestudio")?.home).toBe("work");
  });

  it("only the Gamut fragment is expected in V1 (others are declared, not built)", () => {
    const declared = projects.filter((p) => p.fragment).map((p) => p.id).sort();
    expect(declared).toEqual(["gamut", "kern", "lattiq", "strata"]);
  });
});

describe("summaryFor", () => {
  it("falls back to base info when the lens has no summary", () => {
    const prism = projects.find((p) => p.id === "prism")!;
    expect(summaryFor(prism, "ai")).not.toBe(prism.info);
    expect(summaryFor(prism, "design")).not.toBe(prism.info);
  });
});

describe("getWorkIndex", () => {
  it("includes every home and work project exactly once and no labs/archive", () => {
    const groups = getWorkIndex();
    const ids = groups.flatMap((g) => g.projects.map((p) => p.id));
    const expected = projects.filter((p) => p.home === "home" || p.home === "work").map((p) => p.id);
    expect([...ids].sort()).toEqual([...expected].sort());
    expect(ids).toContain("scapestudio");
    expect(ids).not.toContain("kinetic");
    expect(ids).not.toContain("grove");
  });
  it("leads each group with its lens line-up", () => {
    const byGroup = Object.fromEntries(getWorkIndex().map((g) => [g.group, g.projects.map((p) => p.id)]));
    expect(byGroup.products.slice(0, 3)).toEqual(["lunary", "lattiq", "strata"]);
    expect(byGroup.tools.slice(0, 3)).toEqual(["saer", "prism", "kern"]);
    expect(byGroup.ai[0]).toBe("moth");
  });
});

describe("getLabsProjects", () => {
  it("lists labs projects with superseded work last", () => {
    const labs = getLabsProjects().map((p) => p.id);
    expect(labs).toContain("creative-coding");
    expect(labs.at(-1)).toBe("tailwind-colour-creator");
    expect(labs).not.toContain("grove");
  });
});

describe("resolveHashTarget", () => {
  it("sends legacy #slug links to the case study, or /work when there is none", () => {
    expect(resolveHashTarget("#gamut")).toBe("/projects/gamut/");
    expect(resolveHashTarget("#kinetic")).toBe("/projects/kinetic/");
    expect(resolveHashTarget("#isle")).toBe("/work/#isle");
    expect(resolveHashTarget("#nope")).toBeNull();
  });
});
