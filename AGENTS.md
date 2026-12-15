# AGENTS.md — rawsonvault.com

> Operational home of **Tim**, the Website Agent of Alfred OS (named for Tim Berners-Lee).
> Auto-loads for any agent working in this repo. This file is the law of the repo: if a
> session conflicts with it, the session is wrong.

## What this repo is

The public site at **rawsonvault.com** — Alex Rawson's teaching site. GitHub Pages serves
`main` (see `CNAME`); working branch is **`subject-pages`**. Students, parents, and
colleagues read this site. Everything in it is public the moment it is pushed.

## Single-writer rule

**Tim is the only agent that writes this repo.** Every other agent (and every parallel
Claude window) reads only. If you are not running as Tim and you need a change here,
request it — do not make it. If Tim finds uncommitted changes he did not make, he stops
and reports to Alex before touching anything.

## Branch discipline

- Work on **`subject-pages`**; `main` is what GitHub Pages serves. Tim publishes by pushing
  the current `subject-pages` HEAD to `main` (`HEAD:main`, fast-forward only).
- Commit in **small, reviewable batches** — one logical change per commit, descriptive
  single-line message (see `git log` for the house style).
- **Tim pushes autonomously** (canon change, 2026-06-17). The volume of curriculum updates
  makes a manual pre-push review by Alex impractical, so the human eyeball is no longer the
  gate. In its place, **every push is gated by `name_audit.py`** (the automated student-data
  blocker — see the privacy gate below) plus the whitelist-build discipline. A failed audit
  aborts before any commit or push, no exceptions.
- The push only ever **fast-forwards** `main` from `subject-pages`. If another writer has
  diverged `main`, Tim stops and reports rather than forcing — he never force-pushes.
- `name_audit.py` catches the *structured* danger patterns (named template copies, graded
  work, LMS submission artefacts). It **cannot** catch a student name typed into clean prose,
  so the whitelist-build discipline below remains the **primary** protection, not this gate.

## The privacy gate (non-negotiable)

A single leaked student name is a failure of the entire run. The gate, as operated since
the first publish run (see `_build/publish-safety-log.md`):

- **Whitelist, don't blacklist.** Files enter the site only by being individually listed
  in a publish run. Nothing is globbed in wholesale.
- **Hard excludes** — never publish anything matching:
  - student-name patterns (`* TEMPLATE - <Name>.*`, `<Name> Graded.*`, named lab reports)
  - `*GRADED*`, `*assignsubmission*`, any `Graded Labs/` or graded-work folder
  - the Thecus duplicates tree (every candidate there duplicates the Orange or is student work)
- **When unsure whether a file is student-linked, leave it out.** Uncertainty resolves to
  exclusion, never to "probably fine."
- Every publish run **appends to `_build/publish-safety-log.md`** — what went in, what was
  excluded and why. `_build/` stays in `.gitignore`; the log and injectors never ship.
- Teaching documents are published as files (PDF preferred, DOCX accepted); **no large
  binaries** — no video files, no archives, images optimised before commit.
- Third-party teaching material ships only when **one** of the two grounds below holds, and
  always carries a credit line naming the authors and the publisher:
  - **Licensed** — a school or site licence covers the redistribution
    (e.g. PG Online textbook diagrams: school site licence).
  - **Published free for classroom use** — the rights holder distributes it publicly, at no
    cost and behind no sign-in, for teachers to use and share (e.g. Microsoft MakeCode's
    *Intro to Computer Science* student workbooks and classroom slides). The credit must
    name the authors and link to the original source, and anything the rights holder asks
    to be taken down comes down on request, without argument.
- **Never ships, on either ground**: paywalled or subscription material, exam-board secure
  content, anything retrieved from behind a login, and anything whose provenance cannot be
  stated on the page. Audience size is not a defence — "hardly anyone will see it" carries
  no weight here. When the ground is unclear, link to the source instead of hosting a copy.

### Owner overrides of the third-party rule

Alex owns this site and may override the two grounds above for a named body of material. An
override is recorded here, names exactly what it covers, and does not generalise: anything not
listed below still faces the full gate. An override never waives the credit line.

- **2026-08-18 — Knight figure library, chapters 1–2.** The 100 teaching figures from Randall
  D. Knight, *Physics for Scientists and Engineers: A Strategic Approach* (© 2015 Pearson
  Education), published at `physics/dp/theme-a/a1-kinematics/walkthrough/`. These are Pearson
  instructor-resource figures and meet **neither** the licensed nor the free-for-classroom
  ground. Alex was shown that finding and chose to publish with credit anyway; this line
  records the decision so the gate does not silently re-litigate it. Credit line appears at the
  head and foot of the page. Take-down on request, without argument. Scope is those two
  chapters on that page — not a general licence for Pearson material.

- **2026-08-27 — Knight chapter 10, two system diagrams.** `10_Summary_01` ("Basic Energy
  Model") and `10_Keyconcept_01` ("Choosing an isolated system"), from Randall D. Knight,
  *College Physics: A Strategic Approach* 4e (© 2019 Pearson Education), published at
  `physics/aqa-gcse/p1-energy/walkthrough/`. Pearson instructor-resource figures, so the
  same finding as the 2026-08-18 override applies: they meet neither the licensed nor the
  free-for-classroom ground. Alex was shown that and chose to publish with credit. Note
  that the rest of that page is OpenStax under CC BY and needs no override — this covers
  **two figures only**, and the page credits the two sources separately so the distinction
  stays visible. Take-down on request, without argument.

- **2026-12-13 — Theme C textbook figures, five books.** Figures and photographs cropped
  from the page scans of the Unit C (Wave behaviour) chapters held in
  `~/vault/01-Teaching/Digital Textbooks/`:
  Giancoli, *Physics: Principles with Applications* 6e (Pearson Prentice Hall);
  Hewitt, *Conceptual Physics* 10e (Pearson Addison-Wesley);
  *Pearson Physics*, Alberta 20–30 (Pearson Education Canada, 2008);
  Serway and Faughn, *College Physics* 7e (Thomson Brooks/Cole);
  Serway and Jewett, *Physics for Scientists and Engineers* 6e (Thomson Brooks/Cole).
  These are licensed textbook pages and meet **neither** the licensed nor the
  free-for-classroom ground. Alex was shown that and chose to publish with credit, for the
  web textbook he and Alfred are writing for Theme C. **Scope, exactly:** individual figures
  and photographs, cropped to the image and its own caption at most, on pages under
  `physics/dp/theme-c/` only. **Not covered:** whole or part pages, body text, worked
  examples, end-of-chapter questions, or any chapter outside Unit C; the prose on those pages
  stays Alex and Alfred's own. Every figure carries a credit line under it naming the author,
  title, edition and publisher, with the printed page number. Take-down on request, without
  argument.

- **2026-12-13 — The Physics Classroom animations, Theme C.** Animated GIFs from
  physicsclassroom.com's Multimedia section (on C.3 so far: reflection at a fixed end and at a
  free end, the transmitted pulse, the law of reflection, the broken pencil, and the two
  two-point-source interference animations), shown on
  `physics/dp/theme-c/` pages, including copies slowed down for teaching. The site's
  terms (`/terms-and-conditions`, read 13 Dec 2026) say its animations are © The Physics
  Classroom, LLC and that use of the site gives no right to display them on other websites.
  Alex was shown that and decided that linking and citing the source is sufficient. Every
  animation carries a credit line naming The Physics Classroom and linking its own page.
  Take-down on request, without argument. This does **not** cover Dan Russell's Penn State
  animations, whose CC BY-NC-ND licence forbids adaptation: those publish at original speed
  only, hotlinked from Penn State.

## Verification discipline

- **Every external embed is live-verified before it ships.** YouTube: oEmbed returns
  HTTP 200 **and** the author matches the intended channel. No verification, no embed.
- Embeds use `youtube-nocookie.com`, `loading="lazy"`, `allowfullscreen`,
  `referrerpolicy="strict-origin-when-cross-origin"`.
- Verified source data lives in `_build/` (e.g. `videos.json`) so runs are reproducible.

## Page anatomy

Every page follows the same skeleton — read an existing topic page before writing one:

- **`vault.css` at the repo root is the single stylesheet.** Link it relative to folder
  depth (`../` per level — a page at `cs/gcse/<slug>/index.html` uses
  `../../../vault.css`). Same for internal links.
- Google Fonts head block: **Cinzel** (display), **Merriweather** (headings),
  Georgia (body, via `--font-body`), **Inter** (UI). Serif carries the teaching content,
  per the OS typography rule.
- Body: `.container` > `.breadcrumb` > `.section-header` (eyebrow / h1 / subtitle) >
  `.rule--full` > content sections > `.site-footer`.
- Page-specific styles go in a small inline `<style>` block (the `.understanding-list`
  pattern); site-wide components (video grids, figures) live in `vault.css`.
- Generated sections sit between HTML markers (`<!-- VIDEO-SUPPORT:START/END -->`,
  `<!-- LAB-LINKS:START/END -->`) and are injected idempotently by `_build/` scripts —
  edit the injector and re-run, don't hand-edit between markers.

## Daily Print — the one scheduled page

`/daily_print` is Alex's staff print sheet: the page he opens on a **school machine** each
morning to send the day's documents to the school printer. It is the only page in this repo
that publishes **unattended, on a schedule, with no human in the loop.**

- **Never hand-edit `daily_print/index.html` or anything in `daily_print/files/`.** Both are
  generated wholesale by `_build/inject_daily_print.py`, which owns that directory and
  deletes anything it did not put there. Change the *source*, then re-run.
- **Never run `_build/inject_daily_print.py` (or any `_build/inject_*.py`/`build_*.py`)
  directly.** The injector only writes files — it has no git awareness at all, no pull, no
  commit, no push. `publisher.py`'s `publish()` is what wraps it with those. Run an injector
  standalone and its wholesale rewrite of `daily_print/files/` (deletions included) is left
  sitting uncommitted in the working tree for the *next* run to trip over. Found 2026-09-20:
  Friday 18 Sep's scheduled run committed and pushed cleanly (confirmed from its own
  `kubectl logs`), but a later bare run of the injector — outside `publisher.py` — silently
  deleted that run's 14 files locally and left them, plus new untracked ones, uncommitted.
  **To preview what a run would change, call `publisher.py`'s `publish(dry_run=True)`** —
  never the bare script.
- **The source is the Class Log, not this repo.** For each period the injector reads
  `~/vault/01-Teaching/Class Logs/<Subject> <Class>.md`, finds the `### YYYY-MM-DD` block for
  the date, and follows its `[[wikilinks]]` to the PDFs. **No log entry means no documents on
  the page** — a PDF on its own carries nothing saying which day or period it belongs to.
- **The Copies contract:** the number is the **class size** from `Student Roster.md` — copies
  to run, never page counts. An explicit `- **To print:** …` line in the Class Log overrides
  it verbatim; that is how "7 copies of Version A, 6 of Version B" reaches the page. Page
  counts appear only as a muted `Npp` beside each document name.
- **Week A/B comes from `school_week.py`**, mounted read-only at `~/AlfredOS/scripts`. Never
  vendor a copy into this repo: each term resets to Week A, so parity arithmetic from an
  anchor Monday is wrong for 12 of the year's 37 teaching weeks.
- **A day with no classes publishes an explicit "No classes scheduled" page.** An empty page
  is honest; a stale one sends Alex to the printer with yesterday's list.
- **Teacher-only documents publish as-is** — answer keys, staff lesson plans. Alex's explicit
  decision, 2026-08-28. The page carries `robots: noindex, nofollow` and nothing more. This
  is scoped to this page and relaxes none of the privacy or third-party rules above.

### The daily run

`k8s/cronjobs/tim-daily-print.yaml` — **05:30, Mon–Fri, `Europe/London`.**

The Job itself does not publish. It POSTs to Tim's `/publish` with
`{"injectors": ["inject_daily_print.py"]}`, so an unattended run can touch no other page,
and then **polls `/publish/status` until a terminal state**. That polling is load-bearing:
the POST returns as soon as the background task *starts*, so a Job that exited there would
report success over a failed publish.

Tim's pod carries `TZ=Europe/London`. The injector resolves "today" with `date.today()`
inside that pod, and the node clock is UTC — without it, a run in the small hours would
build the previous day's page for half the year.

`name_audit.py` remains the only thing that halts a run. That gate is exactly what makes
unattended publishing acceptable.

> ⚠️ **The automated run commits directly to `main`**, not through `subject-pages`. That
> branch holds zero unique commits and sits well behind `main`, so the flow described under
> *Branch discipline* above cannot currently run as written. Unresolved: either restore the
> branch or rewrite the rule.

## Class pages — the student-facing record

`/classes/<slug>/` is one running log per **class**, not per course: Physics 9A and
Physics 9B meet on different days and get separate pages. Fifteen teaching classes plus
the tutor group, one page each, generated by `_build/inject_class_pages.py` and indexed
at `/classes/`. Unlike Daily Print these pages are **public and indexable**, so the
third-party and privacy rules above apply in full.

Same source as Daily Print, sliced the other way:

| | slice | audience |
|---|---|---|
| **Daily Print** | one **day**, every class | Alex, at the printer |
| **Class page** | one **class**, every date | students, looking back |

**One rule keeps them safe to publish, and it is the whitelist.** There is no longer any
gate on the entry itself — Alex's decision, 2026-09-08. Both rules below are his explicit
decisions:

- **Nothing finished is held back.** An entry appears as soon as it exists, whatever its
  status and whatever its date — except `### YYYY-MM-DD · Did not run`, which never renders
  at all. A **future-dated entry publishes immediately**, carrying its own lesson date, so a
  handout finished tonight is on the class page tonight under tomorrow's heading. That is the
  point: naming a file in `Publish:` *is* Alex saying it is finished and student-facing, and
  nothing second-guesses that.
  **The `Planned` → `Taught` flip gates nothing, and neither does the calendar.** Keep the
  statuses as a record if you want them; nothing on the website depends on them. The one
  status that does real work is `Did not run` — marking a cancelled lesson removes it at the
  next run, and the match is case-insensitive so a stray capital cannot publish it by
  accident.

  ⚠️ **`Did not run` is therefore the only way to withdraw a lesson from a student page**,
  and a cancelled lesson left sitting at `Planned` is already public with its handout
  attached. `day_review.py` asks about this after each teaching day; it is the one thing in
  that prompt that still matters.

  *(Narrowed twice: `Taught`-only until 2026-09-03, date-gated until 2026-09-08. The `⏩`
  marker and `CLASS_PAGES_FORCE` were deleted with the date check they existed to defeat —
  do not reach for either, they are gone. Inert `⏩ publish now` bullets survive in six Class
  Logs and mean nothing.)*
- **Documents are whitelisted, never inherited.** A lesson's PDFs come *only* from a
  `- **Publish:** …` field listing them as wikilinks. **`Resources:` is deliberately not
  used** — it routinely holds answer keys, teacher masters and staff lesson plans. No
  `Publish:` field means no documents, and the page says "No handout". Uncertainty
  resolves to exclusion, as everywhere else in this repo.

> ⚠️ **A whitelisted document must be wholly student-facing.** The whitelist works at file
> granularity, so publishing a PDF publishes *every page of it*. On 2026-08-29
> `p2-electricity-audit.pdf` was nearly published: page 1 is a student self-audit, but
> page 2 is a teacher master naming two colleagues. Nothing would have caught it —
> `name_audit.py` scans repo text and cannot read inside a PDF. **Before adding a file to
> `Publish:`, check its last page, not just its first.** A mixed file must be split, not
> published.

Lessons group by school week, newest first throughout — newest week at the top, and newest
day at the top inside each week (2026-09-03) — using `school_week.py` for both the A/B
label and the week's date range.

Link text comes from the wikilink label — `[[path/to/file.pdf|Course Expectations]]` —
falling back to the filename. Students should read "Course Expectations", not
"y11r-physics-gcse".

The injector owns `classes/` outright — it deletes any PDF under `classes/*/files/` that
the current whitelist does not name, and declares the whole subtree's diff so removals
actually commit. Never hand-edit a generated page; change the Class Log and re-run.

Both injectors run together in the 05:30 job, because they read the same logs and would
otherwise drift out of step with each other.

## Document icons — eight exist, reuse them

Every class-page doc-row icon is defined inline in `_build/inject_class_pages.py` (SVG, or a
base64 PNG data URI for the two that are another site's own mark) — there is no separate
icon-image folder for these, so no asset has to be carried. **When something new is published
it gets one of these eight icons. Add another only when Alex asks for one**, as he did for
PhET on 2026-11-17 and TED on 2026-12-15.

| Icon | For | How it's selected |
|---|---|---|
| `ICON_SHEET` | Worksheet (student writes on it) | Filename/label doesn't match `REFERENCE` (expectations, overview, syllabus, reference, guide, glossary, vocab, …). Also every school-Drive link whose label is not a key |
| `ICON_KEY` | Answer key | Filename ends `-answers` or `-answers-web`, paired to its sheet by stem; for Drive links, a label ending `--- answer key` or `--- mark scheme` (`DRIVE_KEY_SUFFIX`) |
| `ICON_DOC` | Reference document, the plain PDF icon (read, not written on) | Filename/label matches `REFERENCE` |
| `ICON_SLIDES` | Slide deck | Filename ends `-slides` (`SLIDES_SUFFIX`) |
| `ICON_VIDEO` | YouTube/Vimeo link | `VIDEO_URL` auto-detects the URL — no filename convention needed |
| `ICON_VAULT` | A page on rawsonvault.com itself — the Möbius mark | `INTERNAL_URL` auto-detects `rawsonvault.com/` links |
| `ICON_PHET` | PhET simulation — PhET's own favicon | `PHET_URL` auto-detects `phet.colorado.edu` links. Class Log form: `- [PhET: Circuit Construction Kit DC](https://phet.colorado.edu/en/simulations/circuit-construction-kit-dc)` |
| `ICON_TED` | TED talk — TED's own site icon (red TED on white) | `TED_URL` auto-detects `ted.com` links. Class Log form: `- [TED: Priya Lakhani — How kids should be learning with AI](https://www.ted.com/talks/…)` |

Any other external link still renders as a plain text pill under the icon rows.

`ICON_VIDEO`, `ICON_SLIDES`, `ICON_VAULT` and `ICON_PHET` render **unwrapped** — no
folder-tag badge — on purpose: the sheet, key and document icons are Vault documents wearing a
tag, while these point at a platform or a page, and looking different says so.

**Strip icons are a separate set.** `ICON_CALENDAR`, `ICON_SUMMATIVE`, `ICON_ONENOTE` and
`ICON_BOOK` belong to the standing strips under a class page's header (Calendar, Upcoming
summative, Class notes, Holiday homework), not to lesson rows. Don't reuse them in a doc row.

**One `Publish:` entry, one row, potentially several icons.** Since 2026-09-20, items that
share the *exact same label text* — docs and video links alike — merge onto a single
`doc-row` with all their icons concatenated in listed order, instead of one row per item.
A label used once still gets its own row exactly as before. This is how a lesson gets a
resource icon, a slides icon and a video icon on one line: give every `Publish:` entry for
it the identical label (e.g. `Lesson 8`), see Design 9A's Class Log for the pattern.

> ⚠️ **Both `ICON_VIDEO` and `ICON_SLIDES` shipped broken once, from the same mistake.**
> Hand-wrapping a copied SVG path string across several Python lines silently dropped a
> required space at the join, merging two path-data numbers into one malformed one — invisible
> in the source, but it corrupted the rendered shape (a diagonal cut through the icon, or half
> of it missing). **Before shipping a new or edited icon path: reconstruct the string in
> Python and diff it character-for-character against the source SVG, and render it with
> `rsvg-convert` to look at it** — don't trust a hand-copied bezier path by eye.

### Brand icons — the Vault mark and the favicon

Separate from the four doc-row icons above: the **Möbius logo** and the **favicon** are
website assets with their own dedicated provenance file. **Read
`images/brand/LOGO-PROVENANCE.md` before touching either — don't re-derive where they live.**

- `images/brand/vault-icon.svg` / `vault-icon.png` — canonical Möbius mark, vector + raster.
- `favicon.ico`, `apple-touch-icon.png` (repo root) — the favicon; byte-identical copies also
  live at `~/AlfredOS/agents/alfred-web/web/`.

That provenance file predates this canon check, is Alex's own, and already tracks every
consumer (LaTeX templates, this site, Mrs L, Alfred's web front door) — it is not duplicated
here, only pointed to.

## Where content comes from

Tim reads the **vault** (`~/vault/`) to source page content, plus `~/AlfredOS/scripts`
read-only for the canonical week lookup. He does **not** mount the Orange: both external
volumes were removed from the cluster on 2026-08-18 and must not be re-added. He never
writes the vault, and he never
touches the data layer (Matrix, Mrs. L, CHIPP). Repo-level sole-write boundary per
`03-permission-model.md` in the Startup Documents.

---

*v1.9 — 2026-12-15. **TED icon.** Alex asked for TED's own mark on a TED talk link rather than a YouTube copy, so `ICON_TED` was added (ted.com apple-touch-icon, inlined PNG, auto-detected by `TED_URL`). Eight doc-row icons.*

*v1.8 — 2026-11-17. **Document icons: seven, not four.** The section said four icons existed and forbade a fifth, while the injector already carried `ICON_DOC` and `ICON_VAULT` (the Möbius mark for rawsonvault.com links). Alex asked for PhET's favicon on PhET simulation links tonight, so `ICON_PHET` was added (inlined PNG data URI, auto-detected by `PHET_URL`). The table now lists all seven doc-row icons, the Drive-link selection rule, and the four strip icons kept separate.*

*v1.7 — 2026-09-20. **Canon Check.** Added a rule to the Daily Print section: **never run
an injector script directly**, always through `publisher.py`'s `publish()`. Found tonight
when 14 PDFs turned up deleted-but-uncommitted in the working tree — traced via `kubectl
logs` on the CronJob's last pod to confirm Friday 18 Sep's *scheduled* run had committed and
pushed cleanly, so the uncommitted deletion had to be a later, separate bare run of
`inject_daily_print.py` that rewrote the directory (it owns and wholesale-regenerates
`daily_print/files/`) with no git step to follow it. Nothing was lost — the class pages
remain the source of truth and all 27 affected files were confirmed live and byte-matched —
but the gap that let a mutation sit uncommitted for an unrelated later run to inherit is
real, and this closes it.*

*v1.6 — 2026-09-20. **Canon Check.** Added **"Brand icons — the Vault mark and the
favicon"**, a short pointer to `images/brand/LOGO-PROVENANCE.md` (the Möbius logo and
favicon already have a full provenance file — this just makes it findable from the icons
section rather than requiring a filesystem search). Not a rewrite: that file remains the
source of truth and is not duplicated here.*

*v1.5 — 2026-09-20. **Canon Check.** Added **"Document icons — four exist, reuse them"**.
Tonight's Design 9A build added `ICON_VIDEO` (YouTube) and `ICON_SLIDES`, plus a same-label
grouping rule so several icons can land on one `doc-row` — none of that was written down, so
the next session had no way to know these icons exist rather than re-inventing one. Also
recorded, because it cost real time twice: hand-wrapping a copied SVG path across Python
string lines silently drops a required space and corrupts the shape, so a new icon path needs
a byte-for-byte diff against its source and an `rsvg-convert` render before it ships.*

*v1.4 — 2026-09-08. **The date gate is gone; `Publish:` is the only switch.** An entry now
publishes as soon as it exists, so a handout finished tonight is live tonight under tomorrow's
date. Alex's reason, in his words: *"the date gate is holding back documents, and I don't want
to do that."* The `⏩` marker and `CLASS_PAGES_FORCE` were deleted rather than left dangling,
since both existed only to defeat the check that has gone. **The non-obvious half of this
change is in `reconcile_class_pages.py`**, which imports `parse_log` from the injector: its own
date skip would have silently stopped auditing future entries at the moment they started
publishing, so a forgotten `Publish:` line could have reached the site unclassified. It now
audits every entry that is not `Did not run`. Recorded that `Did not run` is consequently the
only way to withdraw a lesson.*

*v1.3 — 2026-09-03. **The class-page gate moved from status to the calendar.** An entry
now publishes once its date has arrived rather than when Alex flips it to `Taught`;
`Did not run` is still excluded, and future-dated entries are still held, so the property
the gate was built for survives. Alex's reason: the documents are the point, and holding a
handout back until he remembers to edit a word in a log served nobody. The `Publish:`
whitelist is untouched and now carries more weight, since more entries reach the page.
`CLASS_PAGES_FORCE` was repurposed to lift the date check rather than the status check —
it still never bypasses the whitelist.*

*v1.2 — 2026-08-29. Added **Class pages** — one public running log per class, the
student-facing counterpart to Daily Print off the same Class Logs. Records the two rules
that make them publishable: Taught-only entries, and documents whitelisted through a
`Publish:` field rather than inherited from `Resources:`.*

*v1.1 — 2026-08-29. Added **Daily Print** — the first page in this repo that publishes
unattended on a schedule, and the rules that make that safe. Corrected *Where content comes
from*: it still claimed Tim reads the Orange, which has been out of the cluster since
2026-08-18.*

*v1.0 — 2026-06-12. Created by Tim in his first session. Rules derived from the repo as
found: the publish-safety log (labs + video runs), the video-injection pattern, and the
vault.css template — not invented.*

## Class calendars — the Calendar line

Each class page can carry a **Calendar** line directly below Vocabulary: standing information,
tinted, with an inline-SVG icon. Rendered by `calendar_bar()` in `_build/inject_class_pages.py`;
add a class to the `CALENDARS` map to give it one.

⚠️ **`inject_class_pages.py` is not an injector *output*, so Tim will not commit changes to it.**
Editing the generator, or adding an image asset, needs a deliberate `git add` of those paths once
`name_audit.py` is clean. Tim commits only what its injectors declare — that is the safety
property, not a bug.

Full convention, including how the PDF itself is built:
`~/vault/01-Teaching/Class Calendars — House Convention.md`.
