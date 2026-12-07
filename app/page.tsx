import { HomeShell, Hero, SelectedWork, LabsPortal, DesignPortal, About, Experience, Contact } from "./src/components/home";
import { projects } from "./common/data/projects";
import { getCaseStudyBySlug } from "./lib/case-studies";

/** Each homepage project's two case study figures, read at build time. */
function chapterFacts(): Record<string, Array<{ label: string; value: string }>> {
  const out: Record<string, Array<{ label: string; value: string }>> = {};
  for (const p of projects) {
    if (p.home !== "home" || !p.caseStudy) continue;
    const facts = getCaseStudyBySlug(p.caseStudy)?.glance.facts;
    if (facts?.length) out[p.id] = facts;
  }
  return out;
}

// safeJsonLd escapes </> and & so they cannot break out of a <script> tag
function safeJsonLd(obj: unknown): string {
  return JSON.stringify(obj)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');
}

const personSchema = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: 'Sammii Kellow',
  alternateName: 'Samantha Kellow',
  url: 'https://sammii.dev',
  jobTitle: 'AI Product Engineer & Design Engineer',
  description: 'AI product engineer and design engineer in London. Building AI-native products, design systems, autonomous AI pipelines and creative tools, and writing about design engineering, agents and consciousness.',
  sameAs: [
    'https://github.com/sammii-hk',
    'https://x.com/technicalyblond',
    'https://www.linkedin.com/in/sammii',
    'https://dev.to/technicalyblond',
    'https://hashnode.com/@sammii',
    'https://labs.sammii.dev',
  ],
  knowsAbout: ['Design engineering', 'AI agents', 'Model Context Protocol', 'Design systems', 'Typography', 'Creative coding'],
};

const websiteSchema = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: 'sammii.dev',
  url: 'https://sammii.dev',
  description: 'Design engineer and full-stack builder. Building products, autonomous AI pipelines, and creative tools.',
};

export default function Home() {
  const personLd = safeJsonLd(personSchema);
  const websiteLd = safeJsonLd(websiteSchema);
  return (
    <div className="relative bg-white dark:bg-black text-black dark:text-white">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: personLd }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: websiteLd }} />
      <HomeShell>
        <Hero />
        <SelectedWork facts={chapterFacts()} />
        <LabsPortal />
        <DesignPortal />
        <About />
        <Experience />
        <Contact />
      </HomeShell>
    </div>
  );
}
