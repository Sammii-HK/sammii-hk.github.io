import { describe, it, expect } from "vitest";
import { getAllCaseStudySlugs, getCaseStudyBySlug } from "../case-studies";

/** Every case study opens the same way, so a reader can compare any two. */
describe("case study glance", () => {
  const slugs = getAllCaseStudySlugs();
  it.each(slugs)("%s has the full glance", (slug) => {
    const g = getCaseStudyBySlug(slug)!.glance;
    expect(g.role, "role").toBeTruthy();
    expect(g.started, "started").toMatch(/^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{4}$/);
    expect(g.status, "status").toBeTruthy();
    expect(g.facts, "exactly two facts").toHaveLength(2);
    expect(g.brief?.decisions, "exactly three decisions").toHaveLength(3);
    expect(g.brief?.problem).toBeTruthy();
    expect(g.brief?.shipped).toBeTruthy();
  });
  it("uses no em or en dashes in the glance", () => {
    for (const slug of slugs) {
      const g = getCaseStudyBySlug(slug)!.glance;
      expect(JSON.stringify(g), slug).not.toMatch(/[\u2013\u2014]/);
    }
  });
});
