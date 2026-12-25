---
title: "Do it, then tell me: how I'm building trust with my AI assistant"
slug: building-trust-with-my-ai-assistant
status: published
published_at: 2026-12-09
updated_at: ''
topic: Building with AI
topic_new: ''
series: Building my AI assistant
series_order: 5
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

This week I'm on vacation in Cancun, and I wanted my agent to handle a few things for me, like replying to the tour desk about the plans we made for the week. I realized that my agent was asking me to approve steps within steps within steps... kinda maddening and not what I expect from an assistant.

The point of an assistant is so you don't have to babysit it. Everything I've built is in service of that one idea.

It's also why my first version never really worked. My assistant started as scheduled tasks that only ran if my laptop was awake and a Claude session was open. My laptop sleeps, so a 7am task would run whenever I opened the lid hours later. If I have to keep the lights on for my assistant, then I'm the assistant. As time has progressed, I moved to an always-on Mac mini.

What grew out of that is a system that built out over months of trial and error.

![A diagram of my AI assistant as a system. I send asks and corrections down to the assistant (by text, voice note, photo, video or screenshot), which runs on a Mac mini. It sends updates back and goes quiet after 10pm, and asks Allow or Deny only for risky stuff. Below it, four groups: Knows me (voice, taste, brain, playbook), Works while I sleep (brief, tasks, jobs for email, code, bills, re-orders and backups, open loops), Stays safe (guardrails, vault, budget, trust levels), and Keeps getting better (lessons, fact fixes, best models, new tricks). An arrow up the side of all four groups reads: more autonomy over time.](/blog/images/assistant-trust-system-diagram.png "The system behind my assistant. Asks and corrections go down, updates come up, and I only see an Allow or Deny button for the risky stuff.")

## It knows me

The last thing I want to do is babysit my AI assistant. I need it to get things done for me, proactively. I would like to get to a point where I’m staring at screens less, so I’ve been building out my voice skill, which takes my writing and my edits and improves over time. Less time making edits to drafts = more time doing real work.

I’ve been building out design and building taste rules, too. The great thing about these is that they’re widely available ([Taste](https://github.com/Leonxlnx/taste-skill), [Impeccable](https://github.com/pbakaus/impeccable), and [AI smells](https://gist.github.com/birep/bb865b2799d3f86d55fde62d7911afbb)) and I can also layer on my own specific rules, too, so it truly becomes my taste. I use these skills to build out mocks and prototypes that I build collaboratively with my agent. Anything that we build and ship runs through a pre-check for my taste and style rules so we don’t have any em-dash-ridden AI slop floating around.

Its memory is a folder of markdown files that syncs to my iCloud Drive so I can regularly review and fix what's wrong. My laptop shares the same cloud folder, so I can use the same shared brain across devices.

## It works without me

My day starts with a 7:30am brief with everything coming up and even a few things I’ve forgotten. These items are tracked on a shared kanban board that we both use. It’s a great way for me to get a birds eye view and for the agent and I to stay on the same page.

The brain of my agent runs on a Mac mini, which allows me to run a truly proactive assistant. I have over 60 scheduled jobs including tasks like writing email drafts overnight, tracking and logging my health data, and running a status check on QuietFeed every 5 minutes.

I run my tasks as “loops” which are cycles where my agent gathers context, takes action, checks its work, and repeats until a stop condition is met (like all criteria I set pass). This is what allows me to shift from manually prompting every step to letting my agent iterate on its own.

I’m always looking for ways to improve how proactive my agent is, while not having it annoy me to death. If I start ignoring too many reminders, was it even worth it? I suspect this isn’t just a problem for me since everyone’s free moments and times they wanna be bothered throughout the day is a matter of personal taste.

## It stays safe

My agent only flags me down for approvals for specific tasks like spending money, creating or accepting calendar invites, or deleting files.

I realized that after 100s of approval requests, I’d hardly denied any of them. It was time to raise trust with my agent.

Level 1: you got this, agent, just tell me after you’ve done it. This includes things like adding holds to my calendar, and posting and replying to messages I’ve already approved. I get a note after each task or in my briefing as a FYI.

Level 2: giving more control over to my agent (this is work in progress). Replying instead of drafting, even putting meetings on my calendar.

Level 3: always ask. Big decisions, large payments or deletions still go through me. When in doubt, leave it up to me.

## It keeps getting better

I try to turn every failure into a lesson. So as I work with my agent and corrections are made, our shared LESSONS.md file gets updated so my agent learns over time.

## Give it context

You want a better assistant? Then you gotta give it context. That means your email, writing samples, and examples of what good looks like. Start small by creating a small project folder with relevant files and have your agent help you create a presentation or to-do list based on what you’ve provided.
