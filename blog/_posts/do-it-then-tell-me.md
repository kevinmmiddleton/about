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
excerpt: The point of an assistant is so you don't have to babysit it. Here's the system behind mine, from a morning brief to a debit card with a $100 monthly limit.
cover_image: /blog/images/do-it-then-tell-me-cover.jpg
cover_alt: 'A two-panel comic. Left, a hand hovers over a green APPROVE button and a red DENY button. Right, the panel is buried under dozens of identical little approval pop-ups, each with its own green and red button, spilling over the edge.'
linkedin_url: ''
---

This week, on vacation in Cancun, I changed one rule for my AI assistant. Small stuff, like replying to the tour desk about a time I already picked, is now "do it, then tell me." It handles it and I find out after.

A few hours later I gave it a debit card.

That sounds reckless out of context, so here's the context. The point of an assistant is so you don't have to babysit it. Everything I've built is in service of that one idea.

It's also why my first version never worked. My assistant started as scheduled tasks that only ran if my laptop was awake and a Claude session was open. My laptop sleeps, so a 7am task once ran at noon, whenever I opened the lid. If I have to keep the lights on for it, I'm the assistant. Then we moved it to an always-on Mac mini at home, and I'm so far beyond that now.

What grew out of that is a whole system. Here's the map.

![A diagram of my AI assistant as a system. I send asks and corrections down to the assistant (by text, voice note, photo, video or screenshot), which runs on a Mac mini at home. It sends updates back between 7:30am and 10pm, and asks Allow or Deny only for risky stuff. Below it, four groups: Knows me (voice, taste, brain, playbook), Works while I sleep (brief, tasks, jobs for email, code, bills, re-orders and backups, open loops), Stays safe (guardrails, vault, budget, trust levels), and Keeps getting better (lessons, fact fixes, best writer, new tricks). An arrow up the side of all four groups reads: more autonomy over time.](/blog/images/assistant-trust-system-diagram.png "The system behind my assistant. Asks and corrections go down, updates come up, and I only see an Allow or Deny button for the risky stuff.")

## It knows me

If I have to rewrite every draft, I'm babysitting. So my assistant writes from a voice guide built from my real posts and my edits, and every draft I send gets compared to what it wrote. Edits I keep making turn into proposed changes to the guide.

It has taste rules too: a folder of design references I collected, design skills that push back on generic AI-looking pages, and a rule I set after one too many written-only suggestions: "whatever you recommend you must mock up for me." Anything that ships runs through a pre-send check first, which catches things like em dashes, overlong posts, and claims that went stale.

Its memory is a folder of plain notes that syncs to my iCloud Drive every 10 minutes, so I can read what it thinks it knows about me and fix what's wrong. My laptop Claude reads the same folder. When I correct it, the fix gets saved with why it matters and how to apply it, and it reads those lessons before it starts a task.

## It works without me

Every morning at 7:30 I get a short brief with what's on my plate and a link to the rest. We share one to-do board, so my laptop and my assistant never work from stale copies.

Behind that, the Mac mini runs more than 60 scheduled jobs. One drafts replies to my overnight email (it never sends them). Others pull in my health data, back up my app's database, and check every 5 minutes that my app is still up. Every job checks in when it runs, and a watchdog flags one that fails twice or goes quiet too long.

That last part matters because the way this system fails is silence. A connector that never delivers looks exactly like a quiet day. In October we found that the job reading my texts had read none of them for about two months while reporting itself healthy. Now "nothing happened" is something the system has to prove.

Every ask I make becomes an open loop, and a loop only closes with proof: a commit, a file, a link, or a sent message. My assistant sees the open count every time I message it, and loops waiting on me are flagged. I have ADHD, so this is the piece that keeps asks from falling off.

What I want next is updates through the day, like a heads-up before an important call. Texts it sends on its own already go out only between 7:30am and 10pm, no more than 12 a day. The part that decides when a heads-up is worth sending is built but still in shadow mode, logging what it would have sent. Turning it on is the next step.

## It stays safe

Spending money, sharing access, calendar invites to other people, and deleting things all pause for an Allow or Deny button on my phone. From 11pm to 7am those wait for the morning brief, so a button doesn't freeze everything while I sleep.

Then my assistant counted: about 195 buttons in 45 days, and I'd denied roughly zero. I told it, "I pretty much never say no, which doesn't mean we don't need safeguards... but I wonder if we ask permission a little too much." Tapping that much is its own kind of babysitting, and it trains you to tap without reading. Now buttons only show up for things I might actually say no to, like money, sending things as me, or deleting what can't be undone. Everything else, it does, logs, and mentions in a digest.

Logins live in a vault: a private keychain on the Mini, separate from mine. It can use logins freely, but a card only with my yes or inside the budget below, and the guardrails block reading the vault any other way. When I need to hand over a password, I paste it into a shared note, and the assistant saves it and wipes the line.

On December 7 I typed "send" or "post" about six times for things I'd already decided. So we wrote a trust ladder, the way you'd ramp up a new hire.

- **Level 1, live now: do it, then tell me.** Logistics replies in threads I started, scheduling inside rules I already set, holds on my own calendar, and posting things I already approved. I get one line after each, plus an evening summary.
- **Level 2, proposed: "sending in 15 minutes unless you say stop."** New emails to people I know, and posts in my voice I haven't seen. This one needs its own yes.
- **Level 3, always ask.** Money, anyone new, anything to my husband or family, deleting things, and account or security settings. If it isn't sure, it treats it as Level 3.

Level 1 is a two-week trial that we review on December 21.

And that same night, the card. It's a Venmo debit card for small errands like a tip or a cheap app, so those don't wait on me either. The rules are boring on purpose: $50 max per charge, $100 max per month, one-time charges only, and a text to me every single time. A second AI found 7 holes in the setup before it went live, and we fixed them all first. (Humbling, for both of us.) The last limit is the bank: the card can only spend what's in the balance, and nothing reloads it.

Anything that touches money, accounts, or the guardrails gets that second-model review. It once caught a way my assistant could have approved its own requests, so we pulled that feature.

## It keeps getting better

The rule here is simple: I should only have to correct something once. When I fix a fact like a date, a name, or a dollar amount, it goes into a corrections log, and a nightly job finds the old wording anywhere else and fixes it.

A taste bench scores how well different models draft as me. On the last run, the model I already use, with my voice guide, tied or beat a pricier one and made up the fewest facts.

It also keeps picking up new tricks. When I send a bare link, it reads it as "how could this apply to us?" Open loops came from Charlie Hills' open-loops mod for Claude Code. Sending review findings back to the helper that built the thing, instead of a fresh one, came from a talk called "What Comes After Loops." Design skills get added as I find good ones. The system grows without me rebuilding it.

One honest note: a more formal self-improvement loop, with test sets and measured proposals, has been paused since late October. The everyday learning above runs on its own.

## If you want to try this

- **Start read-only.** A brief or a summary lets it show you it understands your stuff before it touches anything.
- **Stack your limits.** A per-charge cap, a monthly cap, an off-limits list, and a balance the bank enforces all have to fail at once.
- **Let it tell you after.** For small, reversible things, a note after beats an approval before.
- **Have a second model check the risky stuff.** It has caught real problems for me more than once.
- **Watch for silence.** Make every job check in, so a broken one can't pass for a slow day.

## Own your context

The more an assistant knows about you, the more it matters who holds that knowledge. Mine keeps its memory in a folder I can read, on hardware I own, and eventually I'd like the model to live with me too.

Trust works the same way with people. You don't hand a new hire the company card on day one. You give them something small, watch how it goes, and widen the lane when they earn it.

How much would you let an AI do without asking?
