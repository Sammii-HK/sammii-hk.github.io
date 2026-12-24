---
title: 'One hook emptied every prerendered page'
description: 'A search params hook on prerendered public pages turned each one into an empty shell, and Lunary lost about 96% of its Google organic traffic overnight. The fix, the two guards I added, and why I now test the rendered HTML.'
date: '2026-12-24T09:00:00+00:00'
tags:
  - engineering
  - nextjs
  - testing
draft: false
---

Lunary is my astrology app, a Progressive Web App built with Next.js. Overnight on 28 to 29 April 2026, its Google organic search traffic fell by about 96%. Nothing had crashed. The pages still loaded in a browser and looked the way they always had.

## One hook, every page

The cause was a client-side rendering bug. A handful of client components on public pages called useSearchParams from next/navigation. During static prerendering, that call means Next.js cannot render the component on the server, so it bails out to client-side rendering up to the nearest React suspense boundary.

With a boundary close to each component, only those components would have been missing. In Lunary the nearest boundary was a single one in the root layout, wrapped around every page, with a null fallback. So every statically generated page was written out as that fallback: the grimoire articles, pricing, features, the blog and the comparison pages all shipped as near-empty shells. The homepage was spared only because it renders dynamically.

## Why nothing looked wrong

In a browser each page filled itself in as soon as the JavaScript ran, so a person saw a normal page. The build passed, because a bailout under a suspense boundary is a case the framework handles on purpose. The only empty thing was the HTML the server sent, which is what a crawler sees before any script runs. Google fetched those empty pages, and the content pages dropped out of the index.

In May I worked on the usual suspects: sitemaps, canonical tags, thin pages. They were reasonable changes, but none of them could help while the pages Google fetched were empty. In July I found the cause by reading the live HTML of a prerendered page instead of looking at the page in a browser.

## The fix

I moved the public components to read the query string through a prerender-safe hook of my own. It returns empty params during the server render and the first client render, so hydration matches, then reads the real query string after mount and again on each route change. Links that carry navigation context pick it up one render later, which nobody notices.

The same audit found a second route to the same failure. Components loaded with next/dynamic and server rendering switched off also stamp a bailout marker into the HTML and drop their subtree. I changed the ones I found to mount after hydration instead.

## Two guards, at two points

A fix only holds if something fails when the mistake comes back, so I added two checks.

The guard test runs with the unit tests. It searches the source for any import of useSearchParams from next/navigation and fails if the file is not on a short allowlist of app-only files. It catches the cause at review time.

The build-time prerender check runs after the production build, on the HTML the build actually wrote. For a set of key pages it fails if the HTML contains the bailout marker or has fewer visible words than a floor set well below the real count. Then it sweeps every generated page and fails if any public route contains the marker, whatever put it there. If the check fails, the build fails and nothing deploys.

## The check has already been useful

In August the check failed on every push from one branch. Some components in the app shell had been switched to client-only loading. They were meant to be skipped on public pages, but the list of public sections they checked was missing a few, so those pages bailed. The build refused to deploy until it was fixed, and the fix moved two copies of that list into one shared module so they cannot drift apart.

In September I found more public pages still bailing, the privacy and terms pages among them, because the list of public routes did not include them. The sweep now covers every public section that appears in a sitemap. A guard only sees what it is told to look at.

## Where it stands

When I checked on 2 September 2026, the traffic had not come back. URL Inspection and the sitemap reports showed Google had stopped re-fetching the content pages: none of the roughly three thousand submitted sitemap URLs were indexed, and those pages had last been fetched in April and May, while they were still empty shells. The fix and both guards are in place, and that is the part I control. Whether and when Google fetches the pages again is not.

## What I take from it

- A prerendered page can be empty while the browser shows it correctly. Test the HTML the build writes, not the component.
- Check the cause at review time and the symptom at build time. They catch different mistakes.
- Sweep everything public instead of a list of pages someone remembered. The later misses hid in pages a list did not include.
- A layout-level suspense boundary with a null fallback turns one bailout into a site-wide one.
- Fixing the code does not change what a crawler has already fetched.

More on Lunary: [sammii.dev/projects/lunary](https://sammii.dev/projects/lunary/)
