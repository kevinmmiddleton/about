---
title: "Do it, then tell me: how I'm building trust with my AI assistant"
slug: building-trust-with-my-ai-assistant
status: published
published_at: 2026-12-09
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
excerpt: How I went from approving everything my AI assistant does to letting it do the small stuff and tell me after.
cover_image: /blog/images/do-it-then-tell-me-cover.jpg
cover_alt: A two-panel comic. Left, a hand hovers over a green APPROVE button and a red DENY button. Right, the panel is buried under dozens of identical little approval pop-ups, each with its own green and red button, spilling over the edge.
og_image: ''
cover_full: false
lede_align: left
title_break: false
linkedin_url: ''
---

This week, on vacation in Cancun, I changed one rule for my AI assistant. Small stuff, like replying to the tour desk about a time I already picked, is now "do it, then tell me." It handles it and I find out after.

A few hours later I gave it a debit card.

That sounds reckless out of context, so here's the context. The point of an assistant is so you don't have to babysit it. Everything I've built is in service of that one idea.

It's also why my first version never really worked. My assistant started as scheduled tasks that only ran if my laptop was awake and a Claude session was open. My laptop sleeps, so a 7am task would run whenever I opened the lid hours later. If I have to keep the lights on for my assistant, then I'm the assistant. As time has progressed, I moved to an always-on Mac mini.

What grew out of that is a system that built out over months of trial and error.

![A diagram of my AI assistant as a system. I send asks and corrections down to the assistant (by text, voice note, photo, video or screenshot), which runs on a Mac mini at home. It sends updates back between 7:30am and 10pm, and asks Allow or Deny only for risky stuff. Below it, four groups: Knows me (voice, taste, brain, playbook), Works while I sleep (brief, tasks, jobs for email, code, bills, re-orders and backups, open loops), Stays safe (guardrails, vault, budget, trust levels), and Keeps getting better (lessons, fact fixes, best writer, new tricks). An arrow up the side of all four groups reads: more autonomy over time.](/blog/images/assistant-trust-system-diagram.png "The system behind my assistant. Asks and corrections go down, updates come up, and I only see an Allow or Deny button for the risky stuff.")

## It knows me

If I have to rewrite every draft, I'm babysitting. So my assistant writes from a voice guide built from my real posts and my edits, and every draft I send gets compared to what it wrote. My edits turn into proposed changes to my voice guide so it improves over time.

It has taste rules, too: a folder of design references I’ve collected, design skills that push back on generic AI-looking pages, and custom rules I’ve set, including creating multiple design mocks when we build together. Anything that ships runs through a pre-check, which catches things like em dashes, overlong posts, and shaky claims.

Its memory is a folder of markdown files that syncs to my iCloud Drive so I can regularly review and fix what's wrong. My laptop shares the same cloud folder, so I can use the same shared brain across devices.

## It works without me

Every morning at 7:30 I get a short brief with what's on my plate and a link to review other open items that may need follow-ups. My agent and I share one to-do board, so we’re working from the same source of truth.

Behind that, the Mac mini runs more than 60 scheduled jobs. One drafts replies to my overnight email, others pull in my health data, back up my app's database, and check every 5 minutes that my app is still up. Every job checks in when it runs, and a watchdog flags scheduled tasks that fail or go quiet for too long. A proactive assistant has to monitor and help resolve failures.

Every ask I make becomes a “loop”, a recurring task my agent works on until it’s finished. A loop only closes with proof: a commit, a file, a link, or a sent message. My assistant sees the open loops and the loops waiting on me are flagged. This part is a lifesaver because I have dozens of loops running at any given time.

What I’m working on now are proactive updates throughout the day, like a heads-up before an important call or a reminder that I owe someone a reply. The part that decides when a heads-up is worth sending is something we’re refining together.

## It stays safe

Spending money, sharing access, calendar invites to other people, and deleting things all pause for an Allow or Deny button sent to my phone. From 11pm to 7am those wait for the morning brief.

I pointed out to my assistant that I almost never deny a request and the numbers agreed: about 195 approvals in 45 days, and I'd denied zero. I told it, "I pretty much never say no, which doesn't mean we don't need safeguards... but I wonder if you ask permission a little too much." Tapping that much is its own kind of babysitting, and it trains you to tap without reading. Now buttons only show up for things I might actually say no to, like money, sending things as me, or deleting what can't be undone. Everything else, it does, logs, and mentions in a brief or update.

Logins live in a vault: a private keychain on the Mini, separate from mine. It can use logins freely, but a card only with my yes or within budget, and the guardrails keep things on track. When I need to hand over a password, I paste it into a shared note (not over chat), and the assistant saves it into the vault.

My agent and I created a trust ladder that we’re building together.

- **Level 1, live now: do it, then tell me.** Logistics replies in threads I started, scheduling inside rules I already set, holds on my own calendar, and posting things I already approved. I get one line after each, plus an evening summary.
- **Level 2, proposed: "sending in 15 minutes unless you say stop."** New emails to people I know, and posts in my voice I haven't seen. This one will need some heavy thought, we’ll probably run this in shadow mode and run evals against what I actually send myself.
- **Level 3, always ask.** Money, anyone new, anything to my husband or family, deleting things, and account or security settings. If it isn't sure, it treats it as Level 3.

Level 1 is a two-week trial that we review later this month.

And I gave my agent a Venmo debit card for small errands like a payment that’s due, so that doesn’t wait on me. The rules are boring on purpose: $50 max per charge, $100 max per month, one-time charges only, and a text to me every single time. A second AI found 7 holes in the setup before it went live, and we fixed them all first. (Humbling, for both of us.) The last limit is the bank: the card can only spend what's in the balance, and nothing reloads it. Several layers of protection keep me from making any truly costly mistakes.

Anything that touches money, accounts, or the guardrails gets that second-model review. It once caught a way my assistant could have approved its own requests, so we fixed that.

## It keeps getting better

The rule here is simple: I should only have to correct something once. When I fix a fact like a date, a name, or a dollar amount, it goes into a corrections log, and a nightly job finds the old wording anywhere else and fixes it.

A taste bench scores how well different models draft as me. On the last run, the model I already use, with my voice guide, tied or beat a pricier one and made up the fewest facts.

It also keeps picking up new tricks. When I send a link, it reads it as "how could this apply to us?" Open loops came from [Charlie Hills' open-loops mod](https://charliehills.substack.com/p/claude-code-mods) for Claude Code. Sending review findings back to the helper that built the thing, instead of a fresh one, came from a talk called ["What Comes After Loops."](https://youtu.be/yrRpnx_iugY) Design skills get added as I find good ones. The system grows without me rebuilding it.

## If you want to try this

- **Start read-only.** A brief or a summary lets it show you it understands your stuff before it touches anything.
- **Stack your limits.** A per-charge cap, a monthly cap, an off-limits list, and a balance the bank enforces all have to fail at once.
- **Let it tell you after.** For small, reversible things, a note after beats an approval before.
- **Have a second model check the risky stuff.** It has caught real problems for me more than once.

## Own your context

The more an assistant knows about you, the more it matters [who holds that knowledge](/blog/owning-your-context/). Mine keeps its memory in a folder I can read, on hardware I own, and eventually I'd like the model to be local, too.

Trust works the same way with people. You don't hand a new hire the company card on day one. You give them something small, watch how it goes, and widen the lane when they earn it.

How much would you let an AI do without asking?
