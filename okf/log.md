# Change log

Chronological record of changes to this bundle, newest first.

## 2026-12-02: QuietFeed shipped

- `projects.md`: QuietFeed block rewritten as a live product (web + native
  SwiftUI iOS app on the App Store since December 2026), with stack and
  pricing checked against the QuietFeed repo; `verified.at` set to 2026-12-02.
- `index.md`: last reviewed 2026-12-02.
- `/llms.txt`: QuietFeed moved to a new "Shipped products" section.

## 2026-11-28: positioning refresh

- Positioning refresh: title, years, Middleton & Co.
- `profile.md`: description and Role now "Senior Product Manager" to match the
  resume; added a "Now" section on Middleton & Co. (Dec 2025 to present);
  `generated.at` and `verified.at` set to 2026-11-28.
- `projects.md`: added Middleton & Co., Unpaid Intern, Recruiter BFF, and
  Shortlist.
- `index.md`: last reviewed 2026-11-28.

## 2026-08-18 — migrated to OKF v0.2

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

## 2026-07-28 — identity consolidation

- Added the Identity section to `index.md`: Wikidata Q140389537 as the
  canonical entity, plus LinkedIn and GitHub, so agents resolve the right
  Kevin Middleton.

## 2026-06-30 — first published

- Eleven concept files deployed to middleton.io/okf/ and pointed to from
  llms.txt.
