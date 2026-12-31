---
title: 'The checked text must be the published text'
description: 'A claims check only counts if it covers the words that actually go out. How my personal posts carry a stamp tied to a hash of the exact text, checked when a post is scheduled and again at the last step before anything leaves.'
date: '2026-12-31T09:00:00+00:00'
tags:
  - engineering
  - automation
  - accuracy
draft: false
---

Posts on my personal channels go through an accuracy check before they are scheduled: a deterministic claims gate, plus a publication-safety check. The checks fail closed: if either one cannot load, nothing is scheduled.

That check proves something about the text it was given. It says nothing about the text that is eventually published, and those two are not always the same.

## Where text changes after it is checked

Spellcast is the social media platform I built to schedule posts across my accounts, and it hands them to Postiz to publish. It tries to be helpful on the way out. It can add hashtags chosen by AI for each platform, rewrite links with tracking tags, and publish a different variation of a post on each platform.

Each of those is reasonable for a brand account. Each of them also produces text that nobody checked. A post can pass the claims gate and then go out with words it never contained.

My own rule for my personal channels was short: no hashtags, and no unchecked post goes out. The engineering question was how to make the second half true on every path, not only on the one I was looking at.

## A stamp tied to the text itself

The answer is a stamp. When a post passes the check, the sender writes a small record into the post's settings: that it passed, which checker passed it, when, and a hash of the trimmed text, character for character.

The hash is what makes the stamp mean something. Any edit after checking, whether a manual change, an added hashtag or a rewritten link, changes the hash, so the stamp no longer matches and the post is refused. A stamp cannot be carried from one text to another.

The stamp does not prove that a check ran. It records that a checker said this text passed. What the guard guarantees is narrower and still useful: the text that goes out is the text that was stamped.

The guard reduces every refusal to one of four reasons:

- the stamp is missing
- the stamp says the check failed
- the stamp is stale, because the text has changed since it was checked
- the post has per-platform variations or thread slides, which would publish text other than the checked content

## Checked twice, at different layers

The guard runs at two layers, for different reasons.

The first is at the routes. Scheduling a post or publishing it immediately refuses a post on a personal account set without a valid stamp, and says why. Creating a post that is already scheduled or published, including one registered after it was sent to Postiz, needs the stamp too. Drafts are left alone until they are scheduled.

The second is the last step before anything goes to Postiz. There, text for a personal channel must match a stored post on a personal account set that carries a valid stamp for that same text. If it does not, nothing is sent. It covers every path, including retries, autopilot and a raw proxy that passes posts straight through to Postiz. The check sits in the helper that sends posts to Postiz, and the raw proxy, which skips that helper, makes the same check itself.

The route check gives a clear refusal early. The last-step check is there for the paths nobody is thinking about when they change a route.

## Do less on personal channels

The other half of the change is subtraction. For personal account sets, Spellcast adds no hashtags and no link tracking tags: those steps are skipped and the original text is passed through. A post with per-platform variations is refused rather than published.

I could have checked the hashtags and tags as well. Not adding them is simpler and more honest: what was checked is exactly what is published, and there is no second text to reason about.

## The boring part: whitespace

A hash is strict about every character, so the text that is checked has to be byte for byte the text that is stored. Spellcast normalises post text before saving it: line endings, escaped newlines and tabs, runs of spaces, spaces at the start and end of lines, and long runs of blank lines.

If the sender hashed the text before that step, the stamp would stop matching whenever normalising changed anything. So the sender runs the same normaliser first, then checks and stamps the normalised text. My essay checker goes one step further and refuses a body that would change under normalisation at all. Postiz also treats anything that looks like a tag as markup and rewrites it, which is why the essay checker refuses an opening angle bracket.

If scheduling fails after a stamped draft is created, the sender deletes that draft, so a later run starts clean rather than finding a half-finished post.

## What I take from it

- A check is a claim about a specific text. Tie it to that text with a hash.
- Check again at the last step before anything goes out, so that every path is covered.
- Do not let anything rewrite text after it has been checked. Remove the rewrite rather than checking it too.
- Normalise before you hash, with the same rules the store uses.
- Treat a stale stamp as a refusal, not a warning.

More on the claims gate itself: [sammii.dev/blog/no-model-decides-whether-a-model-made-it-up](https://sammii.dev/blog/no-model-decides-whether-a-model-made-it-up/)
