---
title: 'One set of tokens for Figma, Storybook and code'
description: 'A design system usually lives in three places that slowly disagree: Figma, Storybook and the code. Why I treat the code as the record, and how Saer checks the other two against it.'
date: '2026-12-15T18:00:00+00:00'
tags:
  - design-systems
  - figma
  - storybook
draft: false
---

Most design systems I have worked with live in three places. The designers have Figma, with its variables and components. The front-end team has Storybook, with a story for each component. And the product has the code, which is what users actually see.

On the day the system is set up, the three agree. After that, each one moves at its own pace. A designer adjusts a colour in Figma. An engineer adds a variant to a component and forgets the story. A coding agent writes a raw value next to the token it should have used. Nobody does anything wrong, and a year later the three places describe three slightly different systems.

## Pick one record

The first decision is which of the three is the truth. My answer is the code, for a plain reason: it is the only one users see. A Figma variable that nothing uses is a proposal. A story that shows a variant the component no longer accepts is out-of-date documentation. The code is what shipped.

That does not make Figma or Storybook less important. It makes them things to check against the code, rather than things the code has to be checked against. When they disagree, someone should decide which one is right, and that decision should be visible.

## Storybook: what the stories say

Storybook is the easier of the two to check, because stories are code too. Saer reads the stories files as text and never runs Storybook itself. It compares what the stories show with what the components declare, and reports four things.

- Story values a component no longer accepts: a story that passes a variant the component has dropped.
- Variants no story shows: a variant the component declares that no story ever renders.
- Reusable components with no story, in folders where most components have one.
- Hand-built UI inside stories: a story that builds its own button instead of rendering the real one.

The pull-request check adds one more. When a change edits a component's variants and none of its stories, it says so, and names any removed value a story still shows. That is the moment the drift starts, so that is the moment to catch it.

All of this treats stories as documentation. Findings in stories are warnings, never blocking, because a stale story misleads people but does not break the product.

## Figma: a plugin that reads back

Figma is harder, because Figma variables do not live in the repository. So the bridge is a file both sides can read: a design tokens file in the standard design tokens format, which Saer Create writes and which a Figma plugin can import.

The Saer plugin for Figma does two things.

- Import: it turns the tokens file into Figma variables. Colour scales, radius, spacing and type sizes go into one collection. The theme colours go into a second collection with Light and Dark modes, each one pointing at a colour in the scale, so changing a scale step in one place changes the theme too.
- Compare: it reads those variables back out as the same tokens file, and lists what changed in Figma, what is missing in Figma and what exists only in Figma. Save that file over the one in the repository, and an ordinary diff shows exactly what the designer changed.

The second half is the point. Most token tools push one way, from design to code or from code to design. Reading back means a designer's change arrives as a diff someone can review, rather than as a screenshot in a chat.

## Built to be safe in a real file

A plugin that writes into someone's design file has to be careful, so a few rules are fixed.

- Every change is shown before anything is written, and the plugin plans again before it applies, so it never writes a plan you did not see.
- It is all or nothing. If one write fails, the ones before it are undone.
- Nothing is removed by default. Variables Saer created that are no longer in the file are kept, because designs may still be bound to them. Removing them is a tick box.
- Importing the same file twice writes nothing the second time.
- Figma limits how many modes a collection can have on some plans. If a file hits that limit, the plugin changes nothing and offers to import the light theme only, leaving the dark theme in code.
- The plugin has no network access. The file you choose is read inside Figma.

## Where this stands

The Storybook checks are built and come with Saer's next release. The Figma plugin is built and tested against a strict stand-in for Figma's variables API, and its first runs in Figma itself are next. It is not published for other Figma users yet. I would rather say that plainly than describe it as finished.

## What I take from it

- Choose one record of the system. For me it is the code, because it is what users see.
- Check Figma and Storybook against the record, and make every disagreement visible.
- Catch drift at the change that causes it, not in a quarterly audit.
- Treat stale documentation as a warning, not a failure.
- Any tool that writes into a design file should show its plan, keep what it is not sure about, and undo itself on failure.

If your team keeps a component library in Storybook or Figma alongside coding agents, I would like to hear where your three places disagree. [Saer](https://saer.app) is a free design system linter. Run `npx saer-cli@latest scan` in your project, with no account.
