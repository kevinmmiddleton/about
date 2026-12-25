---
title: Stop prompting from scratch. Start building a second brain.
slug: build-a-second-brain-for-work
status: published
published_at: 2026-10-11
updated_at: ''
topic: Building with AI
topic_new: ''
series: Building my AI assistant
series_order: 4
tags:
  - AI
  - Productivity
  - Knowledge Work
  - Agents
  - Open Source
featured: false
sort_order: null
excerpt: Most work is a few ongoing projects moving every day, and AI gets a lot more useful once it can keep up with them.
cover_image: /blog/images/build-a-second-brain-for-work-cover.png
cover_alt: A yellow wall covered in rows of pink brains wearing chunky black glasses.
lede_align: left
linkedin_url: ''
---

Picture it: you have 10 minutes before a meeting about a project you just inherited. You open up a fresh chat with your AI agent du jour, paste in a few notes you scribbled down and wait for AI to pull out some insights. And your other projects are buried in to-dos that other colleagues owe you or stuck in last week's emails that you haven't read yet. AI can't help you with this because you haven't connected it with your work apps and files yet.

If you're a product manager, executive, or any kind of knowledge worker, it's time to take a few beats and dig into how you level up with agents. You can start with summarizing emails, rewriting paragraphs, or even creating slides, but after you've mastered those, there are a few ways you can take it further.

But good outputs from AI agents require good context. At any given time, we're juggling a handful of projects: a pricing refresh, launch, or even a vendor review. And they get updates from meetings, emails, and new docs in Slack. If you're feeding each one of these piecemeal to your agent, it's more like a chore than a help, and if you're starting from scratch every time you're doing yourself no favors.

With just a tiny little bit of setup, you can move away from one-off chats and move towards building out a personal knowledge base that remembers your projects and work context. This is what many folks (including me) call a second brain, and it's the single biggest change in how I work now.

## So what is a second brain?

![Animated, on a yellow wall of brains: eight scraps of work (a meeting transcript, an email asking about the launch date for the second time, a calendar invite, a Jira ticket, a Confluence page, a Google Doc, a to-do, and the question “Wait, who is Marco?”) sit above the caption “You drop in these…” and fly into a pink brain in glasses. It hands back a sorted desk, captioned “…it hands back this.”: morning briefing, meeting prep, follow-ups, requirements, a status update, and email replies. It ends on the Unpaid Intern logo.](/blog/images/unpaid-intern-s1-pile-yellow-wd.gif "Give your second brain the busy work. Then go get a Starbies.")

- You can start with a single folder. Treat it as your second brain's home. Share the folder with your agent and share your notes on each project, tell it the people you work with, create a glossary, and maintain a running memory of follow-ups and decisions.
- Tiago Forte popularized the term second brain. Andrej Karpathy recently pushed it further: an AI-maintained knowledge system where a local LLM agent compiles raw files into a structured, interlinked Markdown wiki, which replaces manual note-taking with plain-text files you and your AI agent continuously read and update.

  A second brain can take whatever you feed it and turn it into next steps. Give it your transcripts, PDFs, screenshots of chat threads, or pptx decks. If your company allows, connect email, calendar, chat, Jira, Linear, Confluence, Slack, Teams, and Notion so it can read those, too. (These connections are the real game changers.)
- Let your agent create your second brain knowledge base so it can read everything you give it and save project updates. Each decision goes into each project's notes and follow-ups are captured with owners and dates.
- You can ask your second brain things all day (I do). Briefings, meeting prep, debriefs, and status updates. Each one pulls from your ever-updating knowledge base so you're not starting from scratch. And the more context you give it, the better outputs it'll give you. It'll come in clutch next time someone asks you to make a "quick presentation," trust me!
- And you can set up guardrails for your second brain, too. You can set it to draft emails so that they're ready to send, but you make the final call on what gets sent out. Same for edits and deletions. You can set up your second brain to make recommendations or you could give it a wide berth to make decisions (maybe start slow with this option, though!).
- Your second brain keeps itself current by regularly building and updating your knowledge base (the context we were talking about earlier). When you wrap for the day, it can log what's changed and what's still open, so when you come back to your projects tomorrow, you can start with what's next with the most up-to-date info pulled from an email sent overnight.

![Animated: someone types “Process my notes from the pricing sync.” The intern replies that it filed the notes: two decisions added to the pricing project, three follow-ups each with an owner and a date, a new person added to the people page, and the original archived untouched, plus a heads-up that a one-pager is due Friday.](/blog/images/unpaid-intern-s5-notes-wd.gif "Every follow-up gets an owner and a date.")

## What my day looks like with a second brain

A second brain only helps if you use it consistently. I built a set of commands around the way a day really goes, for people who spend hours in meetings and need to maximize free moments during the day:

- I use /briefing to kick off my day. This lets me know what needs attention, what's stuck on someone else, and what can wait for later in the week.
- /pulse is for my most chaotic days. It lets me know what's changed since my last check-in. It highlights new asks, collisions, meeting conflicts, and things that resolved themselves while I was away.
- I use /prep before important meetings so that I'm reminded of recent decisions, open questions, and outcomes that I should drive during the meeting.
- And after these key meetings, I use /debrief. This one is huge. Debriefing after meetings by providing transcripts and any notes updates my knowledge base and follow-ups so next steps are clear and I can build that presentation and update requirements directly from a transcript (my favorite thing!).
- **A new requirement: `/write-epic`.** Meeting notes, previously captured requirements, and transcripts can easily be turned into draft tickets for **Jira** or Linear.
- I'm always dropping new files in my agent's inbox (it's just a folder) and say "file my inbox". My agent takes the inputs and updates my knowledge base and projects. Since mine is also connected to Confluence, it also can update relevant project pages, too. A real time saver.
- To teach myself a new concept quickly, I use /learn. I give it all the context I have (usually meeting notes or a kickoff presentation) and my second brain builds a short lesson with a quiz so I can quickly level up and test my knowledge. Great before a meeting where I need to come off as "the expert".
- And at the end of the day, I use /close. Close catches anything I didn't accomplish and maps out my next moves for tomorrow.

Each one of these commands I was doing manually. I modeled them after my own day so they feel natural to me.

![Animated: someone asks the intern to pull the key requirements from the pricing sync notes. It drafts an epic that keeps three stated requirements apart from one unconfirmed assumption and one open question, with a note that it goes into Jira only after you say yes.](/blog/images/unpaid-intern-s7-reqs-wd.gif "Turn meeting notes into requirements.")

## I built a second brain you can start using today

I created [Unpaid Intern](https://middleton.io/unpaid-intern/?utm_source=blog&utm_campaign=build-a-second-brain-for-work) as a second brain so none of my conversations (or yours!) have to start from scratch. It's free, and it's the only intern who should be unpaid. 😉 To start simply say "set me up" and it'll walk you through the rest of the setup process. Unpaid Intern learns your org chart, builds an acronym glossary, and keeps track of all your projects. It runs in Claude and Codex, and there's even a no-install kit for Copilot, ChatGPT, and Gemini. And I tested the heck out of this thing! In 301 tests run across 44 everyday situations, it never sent or deleted anything on its own without express permission, so you can trust it with your work tasks.

Curious? You should [see how it works and install it](https://middleton.io/unpaid-intern/?utm_source=blog&utm_campaign=build-a-second-brain-for-work). You can take a look at [the code on GitHub](https://github.com/kevinmmiddleton/unpaid-intern) if you're curious, no black box here!

You and your projects don't start over every morning, so your AI agent shouldn't either.
