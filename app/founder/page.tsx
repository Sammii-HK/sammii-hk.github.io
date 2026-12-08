import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Bot, Building2, Code2, Dog, GraduationCap, Mail, MapPin } from "lucide-react";
import { EnvironmentProvider } from "../src/components/env/EnvironmentProvider";
import { EMAIL, LINKEDIN_URL } from "../constants";

export const metadata: Metadata = {
  title: "Founder story: Sammii Kellow",
  description: "Why I started Lunar Computing, and what I am building in it: Saer and Lunary.",
};

const LinkedInIcon = () => (
  <svg data-brand-mark="linkedin" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5" aria-hidden="true">
    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
  </svg>
);

const building = [
  {
    name: "Lunar Computing",
    url: "https://lunarcomputing.org",
    text: "My company, a Delaware C-Corp, making iPhone, web and developer tools. I run it on my own with a team of AI agents.",
  },
  {
    name: "Saer",
    url: "https://saer.app",
    text: "One design system for people and coding agents. It reads the tokens and components already in a codebase, or creates a system in the browser, hands it to agents over MCP and guards pull requests against drift. Create and a canvas demo are public; the rest is in private beta.",
  },
  {
    name: "Lunary",
    url: "https://lunary.app",
    text: "Astrology built around your own birth chart, with transits, tarot, rituals and AI guidance. It is live and has paying subscribers.",
  },
];

const why = [
  "I started in graphic design and visual communication, then moved into engineering to build the things I was designing. The work I care about sits where design meets code.",
  "Lunary came first. I had spent years exploring astrology, tarot, psychology and symbolism, and what started as a side project became something much bigger.",
  "Shipping every part of it myself taught me what a design system has to do when one person, and a team of agents, build every screen. Saer is my answer to that.",
  "Building all of this has also been part of my own story of rebuilding, resilience and making something meaningful from the ground up.",
];

const meet = [
  "Angel investors",
  "Early-stage founders",
  "Teams who want their coding agents to respect their design system",
  "Design engineers and product builders",
  "Teams hiring senior, staff, founding or contract engineers",
  "Creators and media",
];

const facts = [
  { Icon: MapPin, label: "Based in London" },
  { Icon: Building2, label: "Founder of Lunar Computing" },
  { Icon: Code2, label: "Design engineer" },
  { Icon: GraduationCap, label: "MA Visual Communication" },
  { Icon: Bot, label: "Building with AI agents" },
  { Icon: Dog, label: "Managed by two dogs" },
];

const heading = "text-sm uppercase tracking-[0.12em] text-black/60 dark:text-white/60 mb-4 font-semibold";
const body = "text-base leading-relaxed text-black/80 dark:text-white/80";
const card = "rounded-xl border border-black/10 dark:border-white/10 bg-white/50 dark:bg-white/5";
const button = `flex items-center justify-center gap-2 py-3.5 px-6 font-medium ${card} hover:bg-black/5 dark:hover:bg-white/10 transition-colors`;

export default function FounderPage() {
  return (
    <EnvironmentProvider className="min-h-[100dvh] w-full bg-white dark:bg-black text-black dark:text-white">
      <div aria-hidden="true" className="env-ambient env-ambient-page" />
      <main className="mx-auto w-full max-w-2xl px-6 py-16 space-y-16">
        <header>
          <div aria-hidden="true" className="logo mb-6" />
          <h1 className="text-5xl md:text-6xl font-bold mb-3">Sammii Kellow</h1>
          <p className="text-lg md:text-xl font-medium mb-6">Founder of Lunar Computing. Design engineer in London.</p>
          <p className="text-lg leading-relaxed text-black/70 dark:text-white/70">
            I build products end to end: the interface, the system underneath it, and the AI that has to be made usable.
          </p>
        </header>

        <section>
          <h2 className={heading}>What I am building</h2>
          <ul className="space-y-3">
            {building.map(({ name, url, text }) => (
              <li key={name}>
                <a href={url} className={`block p-4 ${card} hover:bg-black/5 dark:hover:bg-white/10 transition-colors`}>
                  <span className="flex items-center justify-between gap-3 text-lg font-semibold">
                    {name}
                    <ArrowUpRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </span>
                  <span className={`block mt-1 ${body}`}>{text}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2 className={heading}>Why I am building it</h2>
          <div className="space-y-4">
            {why.map((line) => (
              <p key={line} className={body}>
                {line}
              </p>
            ))}
          </div>
        </section>

        <section>
          <h2 className={heading}>Before this</h2>
          <p className={body}>
            Founding design engineer at Garden Computing, where I built the design system and component library from scratch.
            Before that, front-end and full stack engineering at Bots, ASOS and Rare: Group, and graphic design at SITA.
          </p>
        </section>

        <section>
          <h2 className={heading}>Who I would like to meet</h2>
          <ul className="list-disc pl-5 space-y-2">
            {meet.map((item) => (
              <li key={item} className={body}>
                {item}
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2 className={heading}>Quick facts</h2>
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {facts.map(({ Icon, label }) => (
              <li key={label} className={`flex items-center gap-3 p-3 ${card}`}>
                <Icon size={20} aria-hidden="true" />
                <span className="text-sm text-black/80 dark:text-white/80">{label}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <a href={`mailto:${EMAIL}`} className={button}>
            Get in touch
            <Mail className="w-5 h-5" aria-hidden="true" />
          </a>
          <a href={LINKEDIN_URL} className={button}>
            LinkedIn
            <LinkedInIcon />
          </a>
          <Link href="/" className={button}>
            Portfolio
            <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </section>

        <footer className="text-center text-xs text-black/60 dark:text-white/60">
          <Link href="/links/">All links</Link>
        </footer>
      </main>
    </EnvironmentProvider>
  );
}
