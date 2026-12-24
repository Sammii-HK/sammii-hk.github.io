---
title: 'Flag hand-built components the way you flag token drift'
description: 'A raw value that matches a token is easy to flag. A hand-built copy of a component never had a rule. How a check that judges only new lines, with a ratchet and written exceptions, can be switched on in a messy codebase on day one.'
date: '2026-12-08T18:00:00+00:00'
tags:
  - design-systems
  - engineering
  - ci
draft: false
---

A raw colour that matches a design token is easy to catch. The value is in the code, the token is in the config, and a machine can tell you they are equal. There are lint rules for it, and reviewers learn to spot it.

A hand-built copy of a component is harder. A button element styled to look like `Button`, an input with the right border and radius, a small block with an icon that says there is nothing here yet: none of it breaks a build or fails a test, and each one is a second version of something the codebase already had. There is no value to compare, so a lint rule has nothing to hold on to.

## Why one has rules and the other never did

Token drift is a question of equality. Either the raw value is the token's value or it is not, and the answer is the same for everyone who asks. That is what makes it safe to fail a build on.

A hand-built component is a question of judgement. To call a styled button a copy of `Button`, a check has to know which components exist, what they render, and when two things are the same thing. Each of those is inferred, and an inferred rule will sometimes be wrong. A rule that is sometimes wrong and blocks merges gets switched off. So the safe rules got written, and this one did not.

The gap shows up with coding agents. Saer, a tool I built, reconstructs a codebase's design system from its code and gives it to coding agents. I ran a benchmark on it in October 2026. Codex worked through real UI tickets on three production codebases, each ticket twice with Saer connected and twice without. Neither the checker nor the blind judges found a raw value where a token existed, on either side. Hand-built UI where a component already existed turned up in 22 runs without Saer, nearly half of that side. The thing lint can catch did not happen once. The thing no usual check looks for happened in 22.

## Judge only what the change adds

The usual objection to a new check is the backlog. Switch a design-system rule on in a real codebase and it reports every old raw colour and every hand-built button at once. Nobody can fix that in one pull request, so the check gets a baseline file nobody reads, or it gets switched off.

`saer ci` is the pull-request check I built for this. It judges only the lines a pull request adds, measured against the merge base with the target branch. Lines that were only moved or re-indented do not count as changes.

It also has a ratchet. A finding on a changed line counts as new only when the file now has more of it, the same rule, value and message, than it had at the base. Edit a line that already carried a raw colour, and the check tells you the problem was already there on lines you touched, and does not fail. What was there before never fails a pull request.

That is what makes day one possible in a messy codebase. The check asks nothing about the past. It only asks the next change not to add to it.

## Block what can be proved

The check has two levels. It blocks only on what it can prove: a raw value identical to a declared token, or a variant a component does not declare. Those are computed, not judged, and the fix is mechanical.

Hand-built UI where a component exists is a warning by default, shown on the line with the component to use and its import. It is inferred from markup and classes, so it starts as advice. A team that finds it holds up on its own code can make it blocking with one line of config.

There is a third outcome. If a changed file cannot be read or examined, the check exits saying it could not complete. That is never reported as a pass. An unknown is not a clean result.

## Exceptions are written decisions

Some raw values are right. Every exception needs a written reason, in a comment above the line, on the line, for a whole file, or in the config. An exception without a reason does not apply, and is itself reported.

The config Saer writes at setup includes one such decision. Raw colours are allowed in email templates, with the reason written next to the rule: email clients cannot use CSS variables. Someone reading that config a year from now knows why the hex values are there, and the history says who decided it and when.

That turns the exception list into a record of design decisions instead of a pile of silenced warnings.

## What a real branch showed

The working branch of my own app made a real test: mostly agent-assisted work, with over a thousand changed source files. The check ran against main on 11 November 2026. Every changed file in the packages it analysed was checked, and none was unreadable.

The first pass exposed two kinds of false positive in Saer itself.

- An image's `sizes` hint, which tells the browser how wide the image will be at each screen width, was read as a styling breakpoint and reported as blocking drift.
- Decline text, "No thanks", and marketing text, "No credit card required.", were read as empty-state messages, so a dialog and a call-to-action block were flagged as hand-built empty states.

Both were fixed the same day, with regression tests.

After the fixes, about half of the blocking findings were raw colours in email templates, which the config Saer writes at setup allows, with its reason. Each of the rest was a raw value exactly equal to a token, and each a one-line fix. The check also flagged a set of hand-built components: styled buttons where `Button` exists, raw inputs where `Input` exists, a raw select and a textarea. Each of those holds up on reading.

## Why publish the false positives

A check like this is only useful if a team keeps it switched on, and teams keep the checks they trust. Trust does not come from a clean demo. It comes from seeing where the check was wrong, what was done about it, and what is left.

Publishing them is also the honest version of the claim. Two kinds of false positive on a real branch, both fixed, tells a team more than the word accurate ever could, because they can ask whether the same kind of mistake would show up in their own code. It is the same standard I hold the agent to: show the evidence, show the limits, and never call an unknown a pass.

## What I take from it

- Block on what can be proved. Warn on what is inferred until a team trusts it.
- Judge only what a change adds, and let old findings stand without failing anyone.
- Make every exception carry a written reason, or it does not count.
- Treat could not check as its own result, never as a pass.
- Run the check on a real branch before asking anyone else to, and publish what it got wrong.

[Saer](https://saer.app) has a free check for this kind of ratchet: `npx saer-cli@latest check` fails only on the new problems a change brings in, with no account. The full `saer ci` check, which also looks for hand-built components, needs an account and is in early access.
