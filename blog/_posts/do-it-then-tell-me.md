---
title: 'Do it, then tell me: how I''m building trust with my AI assistant'
slug: do-it-then-tell-me
status: draft
published_at: 2026-12-07
updated_at: ''
topic: Building with AI
topic_new: ''
series: ''
series_order: null
tags:
  - AI
  - Agents
  - Personal Context
featured: false
sort_order: null
excerpt: My AI assistant started with a morning brief. This week it got a debit card with a $100 monthly limit. Here's the system that got us there, one guardrail at a time.
cover_image: ''
cover_alt: ''
linkedin_url: ''
---

This week, on vacation in Cancun, I changed one rule for my AI assistant. Small stuff, like replying to the tour desk about a time I already picked, is now "do it, then tell me." It handles it and I find out after.

A few hours later I gave it a debit card.

That sounds reckless out of context, so here's the context. My assistant started as scheduled tasks that only ran if my laptop was awake and a Claude session was open. My laptop sleeps, so a 7am task once ran at noon, whenever I opened the lid. Then we moved it to an always-on Mac mini at home, and I'm so far beyond that now. Every piece we added since came with a way to watch it and a way to stop it.

## The pieces

- **A morning brief** at 7:30
- **A board** my assistant and my laptop Claude share
- **A backend** of scheduled jobs, a database, and watchdogs
- **A brain** I can open and correct
- **Open loops** that track every ask until there's proof
- **Guardrails** that pause for my Allow or Deny
- **Trust levels** that say what it can do alone

## It started with a brief and a board

The brief was a safe first step because it was read-only: a short text with what's on my plate and a link to the rest.

The board came next, shared so neither assistant works from a stale copy. But a board you have to go check is a board you stop checking, and mine turned into a museum for a while.

## Then it got a backend

The Mac mini runs more than 60 scheduled jobs around the clock. At 6:15 one reads my overnight email and drafts replies (it never sends them). Others pull in my health data, back up my app's database, and check every 5 minutes that my app is still up. Their results land in one database that my laptop Claude reads too, so the board, loops, errands, and health data live in one place.

Every job also checks in when it runs, and a watchdog raises a flag when a job fails twice in a row or goes quiet longer than it should.

The way this system fails is silence. A connector that never delivers looks exactly like a quiet day. In October we found that the job reading my texts had read none of them for about two months, all while reporting itself healthy. A database rebuild had reset what it was counting from. So now "nothing happened" is something the system has to prove, too.

## It has a brain I can read

My assistant's memory is a folder of plain notes, and every 10 minutes it syncs to a folder in my iCloud Drive. I can open it, read what it thinks it knows about me, and fix what's wrong. My laptop Claude reads it too, so both sides remember the same things.

At 3am a job reviews the day's conversations and tidies that memory, and another checks that it actually ran.

## Open loops keep asks from falling off

In October we added open loops. Every time I ask my assistant for something, it gets logged as a loop, and a loop only closes with proof: a commit, a file, a link, or a sent message. "Done" has to point at something real.

My assistant sees the open count every time I message it, the morning brief lists them, and the ones waiting on me are flagged. I have ADHD, and this was the piece I needed most. (The idea comes from Charlie Hills' open-loops mod for Claude Code.)

## I gave it a brake pedal

Once it could do more than read, it needed guardrails. Spending money, sharing or changing access, calendar invites to other people, and deleting things all pause and send me an Allow or Deny button.

I sleep, though, and a button that waits all night freezes everything. So we added night mode: from 11pm to 7am, anything that needs my OK waits for the morning brief.

We also tried letting me pre-approve work before bed, and pulled it after a second AI found a way the assistant could have approved itself. Now anything touching money, accounts, or the guardrails gets a second model's review first.

## I was tapping Allow without reading

In November my assistant counted the buttons: about 195 in 45 days, and I'd denied roughly zero. I told it, "I pretty much never say no, which doesn't mean we don't need safeguards... but I wonder if we ask permission a little too much."

A button you always tap trains you to tap without reading, the exact habit you don't want when the one that matters shows up. So buttons now appear only when I might plausibly say no, like money, sending things as me, or deleting what can't be undone. Everything else, it does, logs, and mentions in a digest.

## What I really want is a real assistant

A real assistant keeps you posted through the day without being asked, like a heads-up before an important call. We've built part of that. Any text my assistant sends on its own goes out only between 7:30am and 10pm, and no more than 12 a day. The piece that decides when a heads-up is worth sending is built but still in shadow mode, logging what it would have sent and sending nothing. Turning it on is the next step, and it's the part I want most.

## So we're doing levels, like a new hire

On December 7 I typed "send" or "post" about six times for things I had already decided. So we wrote a trust ladder.

- **Level 1, live now: do it, then tell me.** Logistics replies in threads I started, scheduling inside rules I already set, holds on my own calendar, and posting things I already approved. It sends me one line after each, plus an evening summary.
- **Level 2, proposed: "sending in 15 minutes unless you say stop."** For new emails to people I know and posts in my voice I haven't seen yet. This one needs its own yes.
- **Level 3, always ask.** Money, anyone new, anything to my husband or family, deleting things, and account or security settings. If it isn't sure which level applies, it treats it as Level 3.

Some lines never move, like passwords and the assistant changing its own safety rules. Level 1 is a two-week trial that we review on December 21.

## Then I gave it a debit card

The Venmo debit card is for small errands, like a tip or a cheap app, and the rules are boring on purpose:

- $50 max per charge
- $100 max per calendar month
- One-time charges only, no subscriptions or renewals
- A text to me every single time

Before it went live, a second AI found 7 holes in the setup, and we fixed them all first. (Humbling, for both of us.)

The last limit lives at the bank. The card can only spend what's in the Venmo balance, and nothing reloads it automatically. If every rule on my side failed, the damage stops at whatever I left in there.

## If you want to try this

- **Start read-only.** Let it show you it understands your stuff before it touches anything.
- **Stack your limits.** A per-charge cap, a monthly cap, an off-limits list, and a balance the bank enforces all have to fail at once.
- **Let it tell you after.** For small, reversible things, a note after beats an approval before.
- **Have a second model check the risky stuff.** It has caught real problems for me more than once.
- **Watch for silence.** Make every job check in, so a broken one can't pass for a slow day.

## Own your context

The more an assistant knows about you, the more it matters who holds that knowledge. Mine keeps its memory in a folder I can read, on hardware I own, and eventually I'd like the model to live with me too.

Trust works the same way with people. You don't hand a new hire the company card on day one. You give them something small, watch how it goes, and widen the lane when they earn it.

How much would you let an AI do without asking?
