# Change log

Chronological record of changes to this bundle, newest first.

## 2026-12-27

**Migrated to OKF v0.3.**

- `index.md`: `okf_version` is now "0.3", and the bundle-root frontmatter adds
  `title` and `description` (bundle metadata, OKF v0.3 section 8.1). No
  `license` key, because the site declares no content license.
- `log.md`: date headings are now the bare `YYYY-MM-DD` date that v0.3
  section 9 requires; each entry's topic moved to a bold line under its date.
- No concept file needed a change: every path field is an absolute URL,
  every link is relative to its own directory, and every `verified.at` is on
  or after its `generated.at`, so the human-reviewed trust tier still holds
  under the v0.3 rule.

## 2026-12-24

**App Store seller.**

- `company.md`, `projects.md` and `/llms.txt`: the App Store seller is now
  Visionbort LLC (Apple switched it from Kevin Middleton on 2026-12-20).

## 2026-12-16

**Visionbort app delisted.**

- `projects.md`: Visionbort (the vision board app) section removed. The app
  stays reachable at /visionbort/; Visionbort LLC in `company.md` is unchanged.

## 2026-12-07

**Visionbort LLC and QuietFeed identity.**

- `company.md`: new. Visionbort LLC, Kevin's company, with QuietFeed as its app
  and Middleton & Co. as its trade name.
- `projects.md`: QuietFeed links to its own llms.txt and OKF bundle and names
  Visionbort LLC; `verified.at` set to 2026-12-07.
- `index.md`: lists `company.md`; last reviewed 2026-12-07.
- `/llms.txt`: new "Company" section; QuietFeed entry links its llms.txt.
- Home page JSON-LD: Visionbort LLC declared once as
  `https://middleton.io/#visionbort-llc`, founded by `https://middleton.io/#kevin`.

## 2026-12-02

**QuietFeed shipped.**

- `projects.md`: QuietFeed block rewritten as a live product (web + native
  SwiftUI iOS app on the App Store since December 2026), with stack and
  pricing checked against the QuietFeed repo; `verified.at` set to 2026-12-02.
- `index.md`: last reviewed 2026-12-02.
- `/llms.txt`: QuietFeed moved to a new "Shipped products" section.

## 2026-11-28

**Positioning refresh.**

- Positioning refresh: title, years, Middleton & Co.
- `profile.md`: description and Role now "Senior Product Manager" to match the
  resume; added a "Now" section on Middleton & Co. (Dec 2025 to present);
  `generated.at` and `verified.at` set to 2026-11-28.
- `projects.md`: added Middleton & Co., Unpaid Intern, Recruiter BFF, and
  Shortlist.
- `index.md`: last reviewed 2026-11-28.

## 2026-08-18

**Migrated to OKF v0.2.**

- Replaced `timestamp` with `generated` (`by` + ISO 8601 `at`) on all ten
  concept files. Dates are backdated honestly: files whose content did not
  change keep 2026-06-30.
- Declared `okf_version: "0.2"` on `index.md`, and removed the rest of that
  file's frontmatter, which had never conformed (index files carry no
  frontmatter except the version at the bundle root).
- Added `verified` with a `human:` actor, which places the bundle in the
  human-reviewed trust tier. Every file was re-read in this pass.
- Added `status: stable` and an absolute `stale_after` to each concept.
  Profile, skills, and case studies expire 2027-02-17; contact 2027-12-31;
  everything else 2027-06-30.
- Added `sources` to the four concepts derived from specific blog posts.
- Content: replaced present-tense job-search framing with a description of
  what the system does, per the site-wide rule that no surface states
  employment status in either direction. Dropped a running application count
  for the same reason.
- Removed a banned word from a section heading in `how-i-work.md`.

## 2026-07-28

**Identity consolidation.**

- Added the Identity section to `index.md`: Wikidata Q140389537 as the
  canonical entity, plus LinkedIn and GitHub, so agents resolve the right
  Kevin Middleton.

## 2026-06-30

**First published.**

- Eleven concept files deployed to middleton.io/okf/ and pointed to from
  llms.txt.
