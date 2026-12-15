#!/usr/bin/env python3
"""Class pages — one student-facing running log per class, grouped by week.

The Daily Print slices the Class Logs by DATE (one day, every class, for Alex
at the printer). This slices the same source the other way: one CLASS, every
date, for students looking back to find which sheet went with which lesson.

One rule makes these safe to publish, and it is the Publish: whitelist below.
There is no longer a second gate on the entry itself:

  1. NOTHING FINISHED IS HELD BACK. An entry publishes as soon as it exists,
     whatever its status and whatever its date -- except "Did not run", which
     never appears at all. Naming a document in Publish: IS Alex saying it is
     finished and student-facing, and nothing second-guesses that.

     To withhold a document, leave it out of Publish:. That field is the only
     switch, and since 2026-09-08 it is the only one -- so it now carries the
     entire decision.

     (History, because this gate has been narrowed twice. Until 2026-09-03 an
     entry needed the status flipped to "Taught". Until 2026-09-08 it needed
     its lesson date to have arrived, with a ⏩ marker and CLASS_PAGES_FORCE as
     escape hatches. Both gates withheld material Alex had already declared
     finished, and both escape hatches existed only to defeat the date check,
     so all four went together.)

  2. WHITELIST THE DOCUMENTS. A lesson's PDFs appear only if the entry has a
     `- **Publish:** …` field listing them as wikilinks. `Resources:` is NOT
     used here: it routinely holds answer keys and staff lesson plans. Absent
     field means no documents. Uncertainty resolves to exclusion.

Emits  classes/index.html  and  classes/<slug>/index.html (+ files/*.pdf)
"""
import html
import os
import re
import shutil
import subprocess
import sys
from datetime import date, datetime, timedelta
from pathlib import Path

HOME = Path.home()
sys.path.insert(0, str(HOME / "AlfredOS/scripts"))
sys.path.insert(0, str(Path(__file__).resolve().parent))

from school_week import week_for, monday_of, term_for, break_reason  # noqa: E402
# Shared with the Daily Print injector on purpose: two parsers of the same log
# format would drift, and the pages would quietly disagree with each other.
from inject_daily_print import field, strip_md, tidy, pdf_links, page_count  # noqa: E402

VAULT = HOME / "vault"
LOGS = VAULT / "01-Teaching/Class Logs"
REPO = Path(os.environ.get("RAWSONVAULT_PATH", HOME / "rawsonvault")).expanduser()
OUT = REPO / "classes"

MONTHS = "%-d %B"

# Document icons. A matched pair, after the ones Alex used on the 07/08 Vault
# site (images/worksheet1.png, images/worksheetanswers.png): one tag shape, a
# red pencil for the sheet you write on, a green tick for the sheet you check
# against. Redrawn as inline SVG rather than copied, because the originals are
# 24px and go soft on a retina screen, and because the class-page injector
# copies PDFs only -- an inline icon adds no asset to carry.
_PENCIL_D = "M12.4 21.6l5.3-5.3 2.5 2.5-5.3 5.3-3.3.8z"
_TICK_D = "M12.8 18.9l3 3 6.1-6.4"
# The tag is scaled back to 0.84 so the badge has room to overlap its corner
# and still sit inside the 24px box. All three icons carry the same transform,
# or the plain one renders visibly larger than its siblings.
_TAG = ('<g transform="translate(-1,-1) scale(0.84)">'
        '<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L2 12V2h10l8.6 8.6'
        'a2 2 0 0 1 0 2.8z" fill="#e0d3a4" stroke="#9c8b4e" stroke-width="1.4"'
        ' stroke-linejoin="round"/>'
        '<circle cx="6.9" cy="6.9" r="1.55" fill="#fdfbf3" stroke="#9c8b4e"'
        ' stroke-width="1.2"/></g>')


def _svg(*body):
    return ('<svg class="doc-ico" viewBox="0 0 24 24" width="22" height="22" '
            'aria-hidden="true" focusable="false">' + _TAG + "".join(body)
            + "</svg>")


# Each badge is drawn twice: once as a thick page-coloured stroke that knocks a
# gap out of the tag behind it, then again in colour. Cheaper and cleaner than
# a disc, which bit a notch out of the tag's diagonal edge.
ICON_SHEET = _svg(
    f'<path d="{_PENCIL_D}" fill="none" stroke="#fdfbf3" stroke-width="2.6"'
    ' stroke-linejoin="round"/>',
    f'<path d="{_PENCIL_D}" fill="#c0392b"/>',
    '<path d="M17.7 16.3l1.2-1.2a1 1 0 0 1 1.4 0l1.1 1.1a1 1 0 0 1 0 1.4'
    'l-1.2 1.2z" fill="#7e2d21" stroke="#fdfbf3" stroke-width="0.7"/>')

ICON_KEY = _svg(
    f'<path d="{_TICK_D}" fill="none" stroke="#fdfbf3" stroke-width="5.2"'
    ' stroke-linecap="round" stroke-linejoin="round"/>',
    f'<path d="{_TICK_D}" fill="none" stroke="#3f8f2c" stroke-width="2.8"'
    ' stroke-linecap="round" stroke-linejoin="round"/>')

# The bare tag, for documents that are not worksheets -- a course expectations
# sheet, a reference page. The pencil would tell a student to write on it.
ICON_DOC = _svg()

# Video support. The actual YouTube mark (same paths as images/third-party/
# youtube.svg, used unwrapped by build_design_units.py's quick-start-video
# column) rather than a play triangle inside the folder-tag -- a hand-drawn
# triangle read as "unrelated red blob" more than it read as YouTube. No tag
# badge here on purpose: the other icons are Vault documents wearing a
# folder tag, a video is an external platform, and looking different says so.
_YT_BODY_D = ("M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6"
              "A3 3 0 0 0 .5 6.2 31.4 31.4 0 0 0 0 12a31.4 31.4 0 0 0 .5 5.8 "
              "3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 "
              "2.1-2.1A31.4 31.4 0 0 0 24 12a31.4 31.4 0 0 0-.5-5.8z")
_YT_PLAY_D = "M9.6 15.6 15.8 12 9.6 8.4z"
ICON_VIDEO = (
    '<svg class="doc-ico" viewBox="0 0 24 24" width="22" height="22" '
    'aria-hidden="true" focusable="false">'
    f'<path fill="#FF0000" d="{_YT_BODY_D}"/>'
    f'<path fill="#FFFFFF" d="{_YT_PLAY_D}"/>'
    '</svg>')

# A video gets an icon row next to the handout; every other external link stays
# a pill below. The split is deliberate -- a video is lesson material a student
# opens the way they open the worksheet, whereas a simulation or a reference
# site is a place to go, and the two should not look identical.
VIDEO_URL = re.compile(r"(youtube\.com/|youtu\.be/|vimeo\.com/)", re.I)

# Links to pages on THIS site (e.g. https://rawsonvault.com/spreadsheets/) are
# internal, so they render as a document row whose icon is the Vault ring logo
# rather than as a plain text link: students see at a glance that it stays on
# rawsonvault.com. Inlined as a 44px PNG data URI (4 KB) so the class pages carry
# it with no extra file to publish; the full SVG logo is 470 KB. Added
# 2026-10-08 for the Google Spreadsheets clips beside the Y9 pendulum packet.
INTERNAL_URL = re.compile(r"^https?://(www\.)?rawsonvault\.com/", re.I)
ICON_VAULT = ('<img class="doc-ico" width="22" height="22" alt="" '
              'src="data:image/png;base64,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">')

# PhET simulations (phet.colorado.edu) render as a document row whose icon is
# PhET's own favicon, the way a video gets the YouTube mark: a simulation is
# something a student opens and works in, like the handout, so it belongs in
# the icon row rather than in the plain-pill list below. The mark is PhET's
# real favicon (https://phet.colorado.edu/favicon.ico, the site's only
# rel=icon, 32x32), converted to PNG and inlined as a data URI (1.6 KB) so the
# class pages carry it with no extra file to publish -- same reason as
# ICON_VAULT. PhET Interactive Simulations, University of Colorado Boulder;
# used only to label a link to their own site. Added 2026-11-17 for the
# Circuit Construction Kit beside the Y9 series-circuits lessons.
PHET_URL = re.compile(r"^https?://([a-z0-9-]+\.)*phet\.colorado\.edu/", re.I)
ICON_PHET = ('<img class="doc-ico" width="22" height="22" alt="" '
             'src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAAAXNSR0IArs4c6QAAAERlWElmTU0AKgAAAAgAAYdpAAQAAAABAAAAGgAAAAAAA6ABAAMAAAABAAEAAKACAAQAAAABAAAAIKADAAQAAAABAAAAIAAAAACshmLzAAAFrElEQVRYCcVXaWxUVRT+3jpvZtpOO7RMKRRsC0ppxIqkpbJIaQmLYRHcwPBDjRLiEhNcEP404hJjNJgQAyr+1MQ/Bn6AghaEEBBBayMgaUNLpaXTdoaZztZZ3rue+9rOUAx5I7Kc5Gbeu+/ce77zneXeEQBMp/E5jWoad1JayNiL3OBRGuwuDW4bkdthvHqmzMrLJCvHIiIZ1zmKWyWV02W89UYOThxxY/1TmtW2umylke33qhkyHl1iwyubHJg0TUawV0dLa8py+f8GUFerYMFcFS88Z0dFlYJEwABiBi536+imYSU3DWDuHBWPP2bDM0/bUTRZAuIGBr06BAFQ80T4/ATiMoGxkP8MoP4RFSuW2bDuSQ3FZRJYhCHm1+H3M7hcAhhPO1FAR4eBft8tBLBmlQ1rV2toWKjCcw/hjhoI9xtwOgW0tevo6NSxdLENydRw4ndlQT8nx5KBOTUKPngnBwuXjGQ0GQ71Dcc21y2i+VACh5rjeHaDBp2mFUVAnPKA50A2YgmAx/K7fXEMDBhoXGRD/gQJuRJRS4b27I6i+ecENj7vwNQKGeEwg90u4FKXgXZiJVsZJEWrhsEcdoHVzFbYhvUa+2FfAXu/KYfNnqWwg/TMhjxs0DveHCxRzE4cHsdKJ1k2IW5z0JKBUS+iMYZTp5PmOPhjAt4+AxXlEkQqgGQcZi7E47Qn7egPUAn2ZMdA1gBGgfBfbrykRMKSRhVbm8JIEIAnqCSXL7Wheo6Mq1cZDOsCSG+ZVQhIe0yYaikcnecL2fd7C1iOU2SqKrBij8gaGlQ2t04do3v92mvesw9BGu7IA284fvL008+iiA0ZZgX0ehl6vYnrVS3fb4qBqRUSq35AztbTG+kNkh/gAHItYd4ehVA6CUVFRY5nIhjvJsQvpzgRDmMo6DNNO50iNBtDIMhMukfxSLTOUVhMa2iG+2khgiQh7O2GkRwOVRqAq7Qca746aBpVc/LMbXxtrTix6xP4Wg/j1U0K5s2347XNIWq9mWO2qPJBNL77JQRZgepwQuB1OQJEkEQkoxEaUUg2FYrdCXtBAb5ZWwNf+1nTRhqArNowblopIn0xBC93mMqVq5bBOeUhHN+6HItqzqBxZSG2bAuN8dFZ5IG7oop6QQy+C38gGYtSb5Aha3bo8SG4pkxFQXkZor4gQj2XkIj4YOjJ9B5pAIyOMYHuR5GBKziweR1EWcaqXftRMsuDospZCPrP0CIda1ZqWFzPcJWazdffDiGV5A2HITrQi5M7mxDu6TLDwUMX9fVj3usfomH7m+g4cgpHtr9MDvYglRj6NwA+w49SQZDgdBeZHqWGIhAVmuO0mgoGmt7j+coDzk/CAPZfAG2YgOZyo/alJoh0FAcJxMkd20wAiUgEEu1hJJOI+fqIIX4FzUiaAT6VImCaq4AQfwG7ezyKq504f8iH7tPHoDYSPUTRjo/CoMsmGutVrF5hw0+dAvRUyqR84uw6Wg/42srROs6DQFe7ySSjriiIIuUBnajhYMY6PY0BYH4hIzyhApfa8Pcvbfh1z274z52FLW/Y8x07I7jvXgUP18pkmJgg1mTNQdR34nDTRgqhF/FgEOE+CkUWMgaAbKObVSiA4x+/jZ7fjiLc2wNmpOCgeUlWze3yXSK/8EAnr3i/557x0pXtDpTWNSAW8MNZ6CDWWnCxeS+FdLikb4QlDYDXs7uEGPK64b94jjI240GC8iw/n9eWBE0TkJcrwEP3QA+/dBC/jkIFrtJilM3fAgoUCmgc2L3fBCCqGnLJirNoQiaXrkHDs8nshLz2J9ctIA9C6D//O/UDPp0ROvtRTCfgsaNxE8TM++nqTTefPy/morCq1vR0VFvRJPg7OuCnWuf9ZfyMGQhd6Uf/Xy3Q+dGZkVAaQGbujj6FOGMjNXZHDY8ao14J8A5zt+QMD8Fd/Xv+DwaEqpQ77LF7AAAAAElFTkSuQmCC">')

# Patrick Smith's sites (physicalsmithness.github.io -- the Trilogy Physics app,
# "Smithics") render as a document row whose icon is his own 3x3 green mark, the
# way PhET gets its favicon. The mark is the app's rel=icon SVG
# (https://physicalsmithness.github.io/trilogyphysics/app/smithics-product-favicon.svg),
# inlined so the class pages carry no extra file; copies of the SVG and the
# 180px PNG sit in images/third-party/smithics*.  Used only to label a link to
# his own site. Added 2026-11-23 for the Trilogy App beside the Forces 2 review.
SMITHICS_URL = re.compile(r"^https?://physicalsmithness\.github\.io/", re.I)
ICON_SMITHICS = ('<svg class="doc-ico" viewBox="0 0 64 64" width="22" height="22" '
                 'aria-hidden="true" focusable="false">'
                 '<rect x="9" y="9" width="13" height="13" rx="2" fill="#2E7D57"></rect><rect x="26" y="9" width="13" height="13" rx="2" fill="#A8CBB7"></rect><rect x="43" y="9" width="13" height="13" rx="2" fill="#EDE9DD"></rect><rect x="9" y="26" width="13" height="13" rx="2" fill="#5BA07E"></rect><rect x="26" y="26" width="13" height="13" rx="2" fill="#2E7D57"></rect><rect x="43" y="26" width="13" height="13" rx="2" fill="#A8CBB7"></rect><rect x="9" y="43" width="13" height="13" rx="2" fill="#EDE9DD"></rect><rect x="26" y="43" width="13" height="13" rx="2" fill="#5BA07E"></rect><rect x="43" y="43" width="13" height="13" rx="2" fill="#2E7D57"></rect></svg>')

# Century Tech (app.century.tech, the school's homework platform) renders as a
# document row whose icon is Century's own red "C" on white, the way PhET gets
# its favicon. The mark is the app's real favicon
# (https://app.century.tech/favicon.ico, its only rel=icon, 32x32), flattened
# onto white, resized to 44px PNG and inlined as a data URI (1.8 KB) so the
# class pages carry no extra file. Used only to label a link to Century's own
# site. Added 2026-11-26 for the 11 Q cover lesson (Alex: "a white background
# with red C").
CENTURY_URL = re.compile(r"^https?://([a-z0-9-]+\.)*century\.tech/?", re.I)
ICON_CENTURY = ('<img class="doc-ico" width="22" height="22" alt="" '
                'src="data:image/png;base64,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">')

# TED (ted.com) renders as a document row whose icon is TED's own site mark,
# the red TED wordmark on white: https://www.ted.com/apple-touch-icon.png
# (180x180), resized to 44px PNG and inlined as a data URI. Used only to label
# a link to TED's own site. Added 2026-12-15 (Alex: "find the TED favicon",
# for the Priya Lakhani talk on 12 SH and 10 P).
TED_URL = re.compile(r"^https?://([a-z0-9-]+\.)*ted\.com/", re.I)
ICON_TED = ('<img class="doc-ico" width="22" height="22" alt="" '
            'src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACwAAAAsCAIAAACR5s1WAAAAAXNSR0IArs4c6QAAAERlWElmTU0AKgAAAAgAAYdpAAQAAAABAAAAGgAAAAAAA6ABAAMAAAABAAEAAKACAAQAAAABAAAALKADAAQAAAABAAAALAAAAAD8buejAAADg0lEQVRYCe1WXUgUURSee+/M7qz71+ZqEmZpmhFEidhzgRX7EvXiQ0hBP5SEBkX4VPTWWxAU1EMRPWQP/RiSUEEE0i8EUi+BRGia/fi36/64s/enM7Mzu7OT9iCJPsww7D333HPP+eY759y9SAghLfeDlxuAHt8FYWXBZcJlwmLAGt2acJmwGLBGtyZWFBOyhcYchaaJ5KyEkENvTglBsiLmMvMbCIF8ZeBB4qxkO8I4GJQIKVHaJk4Q2sDL6e4upKo2G0tkVK5v9DS1pO7entdAZLOBjtPZZ/10+GsxJNxXCCGVVerumL/9CPL7LXfF0QlCaFk+OWHGKPCRv/gwyqOVIp3iU5OmQemFCECIdJrHZ8BAB2FbZT/HtQ/vtPdvIlduoECwGN+Q/uoOjCWPR38VjwRy/pVlUwl6QFbQK4qp93ql/AuWhVV9lxemguYgicgfmHvxNHnzugMBTJHjeidmE3RsFJLIU8npzmPwTSKXU2P7Qp1nJc6Rz5e+3zN77TJSfUhRIldvyes36E4hMDxwUVTkyYP72fcxQam6szXUfQGIyfQ/Tt+7IyEsMUrWVkd7n+NgSLe3Hmc6UDCkbN4CqyKTkeBTgFLOcSQiNzSaWyBe/lYqBB36zBNxI7ixyLhcWydhowChSMNhuX4TLHiad/DpqUzfI+TxsB/j9MuQZ3uz6c0YnCAKa8BhQQYcRTkvISQYi1+6KIniEtRE6Nx5iGQa23apu/Zk+h5CKsGG//7l8LYgCIfd/FNAwG2XdYhqK0b7FsgdpF7XGNTal0BeLAjwRUhZWzteFdHTAUgYE4wqW7dlnvQ6YsBU+zSY5wzQGFtKTBYLAr6LkMDRDrmu3u5PpJJSTjM1nEHDS5qWffsq/aAHQadwhleXyxsb7FtAXiwIyC6lUycOGTybPuGs9B8+Do0Dc+T1Zl8PTBzYC0o2PqafoZgARLUthqMV/wkEuBGCjQ6bnWJ45VB08RnzRAeUySRNJPQVojcUIFCaWoKnzhi2JT//ZIJS6BG9TZjtv4BzXWPvnaJDo0iNXbauQQgTXFnha40FTnbh8mjR3JKch5Wll6DKch8HIaNCcLKmSq41c8++jdDRESiIgmVBEJzL62rg1NfPGPPIB1gIzkpSXYPD4YKlQ1gQhMNuSad//XcsabQFnLsgLGJcJlwmLAas0a0JlwmLAWt0a2JFMfEHZE1lqMKawUcAAAAASUVORK5CYII=">')

# Slides: hand-built, not copied from images/third-party/google-slides.svg --
# that swap (2026-09-20) turned out to have the exact same bug as the first
# ICON_VIDEO attempt (a line-split silently dropped a required path-data
# space, at "zm-.363" | "2.523" -> "zm-.3632.523", one malformed number).
# This one reuses the page-plus-folded-corner outline from google-docs.svg
# (already verified working elsewhere on the site) recoloured amber, with a
# plain <rect>-built "screen" glyph in the centre -- no hand-typed bezier
# curve to mistype, checked against Alex's reference (~/Downloads/slides.png)
# with rsvg-convert before this went in.
_PAGE_D = ("M14.727 6.727H14V0H4.91c-.905 0-1.637.732-1.637 1.636v20.728c0 "
           ".904.732 1.636 1.636 1.636h14.182c.904 0 1.636-.732 1.636-1.636"
           "V6.727h-6z")
_FOLD_D = "M14.727 6h6l-6-6v6z"
ICON_SLIDES = (
    '<svg class="doc-ico" viewBox="0 0 24 24" width="22" height="22" '
    'aria-hidden="true" focusable="false">'
    f'<path fill="#F4B400" d="{_PAGE_D}"/>'
    f'<path fill="#F4B400" opacity="0.55" d="{_FOLD_D}"/>'
    '<rect x="6.7" y="9.3" width="10.6" height="7.4" rx="0.6" fill="#FFFFFF"/>'
    '<rect x="9.3" y="11.2" width="5.4" height="3.6" rx="0.4" fill="#F4B400"/>'
    '</svg>')
SLIDES_SUFFIX = "-slides"

# Reference material -- read, not written on. Everything else gets the pencil,
# because listing what a student writes on turns out to be the longer and
# leakier list: it missed "Colour Perception -- Beau Lotto worksheet" and
# "Optical Illusions -- Write-up" on the first pass.
REFERENCE = re.compile(
    r"(expectations|overview|syllabus|record|reference|progression|"
    r"policy|guide|glossary|vocab)", re.I)


def pair_docs(docs):
    """Group each worksheet with its answer key.

    <stem>.pdf and <stem>-answers.pdf are one row with two icons, which is the
    layout of the 07/08 homework page: name on the left, sheet and answers to
    the right. A key published without its sheet still gets its own row -- that
    happens legitimately, e.g. when the sheet went out under an earlier entry.
    Order follows the Publish: whitelist.
    """
    rows, seen = [], {}
    for p, lbl, n in docs:
        # The house "-web" build convention (one source, three outputs) puts
        # the suffix AFTER "-answers", so "<stem>-answers-web" is the key for
        # "<stem>-web". Without this the key never pairs and lands on a row of
        # its own -- which is how the Data Representation booklet's answers
        # ended up two lesson-rows from the booklet. Fixed 2026-09-14.
        if p.stem.endswith("-answers-web"):
            is_key, base = True, p.stem[:-len("-answers-web")] + "-web"
        elif p.stem.endswith("-answers"):
            is_key, base = True, p.stem[:-len("-answers")]
        else:
            is_key, base = False, p.stem
        if base not in seen:
            seen[base] = {"label": None, "sheet": None, "key": None}
            rows.append(base)
        slot = seen[base]
        slot["key" if is_key else "sheet"] = (p, n)
        # The worksheet's label names the lesson; the key's label just repeats
        # it with "answer key" appended. Prefer the sheet's.
        if not is_key or slot["label"] is None:
            slot["label"] = lbl or base
    # Second pass, by LABEL (Alex, 2026-10-10): a key whose filename does not
    # follow <stem>-answers -- the Isaac challenge keys are "... - Alfred v2.pdf"
    # -- still pairs when its Publish: label is the sheet's label plus
    # ", ANSWER" / "--- answer key" / "answers". It joins that sheet's row as
    # the key icon instead of taking a row of its own.
    by_label = {(seen[b]["label"] or "").strip().lower(): b for b in rows
                if seen[b]["sheet"] and not seen[b]["key"]}
    for b in list(rows):
        slot = seen[b]
        if not slot["sheet"] or slot["key"]:
            continue
        m = LABEL_KEY_SUFFIX.search(slot["label"] or "")
        if not m:
            continue
        target = by_label.get((slot["label"][:m.start()]).strip().lower())
        if target and target != b:
            seen[target]["key"] = slot["sheet"]
            by_label.pop((seen[target]["label"] or "").strip().lower(), None)
            rows.remove(b)
    return [(seen[b]["label"], seen[b]["sheet"], seen[b]["key"]) for b in rows]


LABEL_KEY_SUFFIX = re.compile(
    r"\s*(?:,|---|—|–|-)\s*(?:answer key|answers?|mark ?scheme)\s*$", re.I)

# Markdown links in Publish: become links on the class page.
#
# Deliberately the SAME field as documents rather than a new one. Publish:
# already means "this reaches students", so a link there inherits the
# "Did not run" exclusion for free, and there is still exactly one whitelist
# to reason about. Resources: stays private.
# Only http(s) -- a wikilink or bare path is a document, handled by pdf_links.
WEB_LINK = re.compile(r"\[([^\]]+)\]\((https?://[^)\s]+)\)")


DRIVE_URL = re.compile(r"^https://(drive|docs)\.google\.com/")
DRIVE_KEY_SUFFIX = re.compile(
    r"\s*(?:---|—|–|-)\s*(?:answer key|mark ?scheme)\s*$", re.I)


def web_links(block):
    """[(url, label)] for the external links in this block."""
    return [(m.group(2), m.group(1)) for m in WEB_LINK.finditer(block)]


def slug(name):
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")


def parse_log(path):
    """(subtitle, [entry]) for one Class Log.

    entry = {date, status, topic, docs}. Every dated block is returned; the
    visibility filter is applied by the caller so the console report can say
    how many entries were held back.
    """
    text = path.read_text()
    lines = text.splitlines()

    # The line under the '# <Class> — Class Log' title, e.g.
    # '**Year 10 (GCSE)** · Group R'. Used as the page subtitle.
    subtitle = ""
    for ln in lines[1:]:
        if ln.startswith("### "):
            break
        if ln.strip() and not ln.startswith("#"):
            subtitle = strip_md(ln)
            break

    entries, cur, buf = [], None, []

    def flush():
        if not cur:
            return
        block = "\n".join(buf)
        pub = field(block, "Publish")
        entries.append(dict(
            date=cur[0], status=cur[1],
            topic=strip_md(field(block, "Topic")),
            docs=[(p, tidy(l) if l else l)            # whitelist, never Resources
                  for p, l in pdf_links(pub)],
            links=[(u, tidy(l)) for u, l in web_links(pub)],  # same whitelist
        ))

    for ln in lines:
        if ln.startswith("### "):
            flush()
            head = ln[4:].strip()
            m = re.match(r"(\d{4}-\d{2}-\d{2})\s*(?:·\s*(.*))?$", head)
            cur = (date.fromisoformat(m.group(1)), (m.group(2) or "").strip()) if m else None
            buf = []
        elif cur:
            buf.append(ln)
    flush()
    return subtitle, entries


def week_label(monday):
    """'Week A · 25–29 August' -- the range covers the teaching week only."""
    wk = week_for(monday)
    # A dated entry inside a half-term break is holiday work, not a lesson, so
    # its week is headed by what it is (Alex, 2026-10-10: the CS 11 Isaac set).
    if not wk and "half term" in (break_reason(monday) or "").lower():
        return "Half Term Homework"
    friday = monday + timedelta(days=4)
    if monday.month == friday.month:
        span = f"{monday.strftime('%-d')}–{friday.strftime(MONTHS)}"
    else:
        span = f"{monday.strftime(MONTHS)} – {friday.strftime(MONTHS)}"
    return (f"Week {wk} · {span}" if wk else span)


# ── rendering ───────────────────────────────────────────────────────────────

HEAD = """    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{title} — The Vault</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@400;600&family=Merriweather:ital,wght@0,400;0,700;1,400&family=Inter:wght@300;400&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="{css}">"""

STYLE = """    <style>
      .wk {{ margin: 2.5rem 0 0.4rem; font-family: var(--font-ui);
        font-size: 0.72rem; letter-spacing: 0.11em; text-transform: uppercase;
        color: var(--bronze-rich); }}
      .lesson {{ display: grid; grid-template-columns: 8.5rem 1fr; gap: 0 1.5rem;
        padding: 1rem 0; border-top: 1px solid var(--bronze-cream); }}
      .lesson-date {{ font-family: 'Cinzel', Georgia, serif; font-size: 0.95rem;
        padding-top: 0.1rem; }}
      .lesson-topic {{ font-family: var(--font-body); margin: 0 0 0.5rem; }}
      .lesson-doc {{ display: block; font-family: var(--font-ui);
        font-size: 0.85rem; margin-bottom: 0.3rem; }}
      .lesson-doc .pp {{ opacity: 0.55; font-size: 0.75rem; }}
      /* Name on the left, sheet and answer-key icons on the right --
         the 07/08 Vault homework layout. */
      .doc-row {{ display: flex; align-items: center; gap: 0.6rem;
        padding: 0.18rem 0; }}
      .doc-name {{ font-family: var(--font-ui); font-size: 0.85rem;
        flex: 1 1 auto; min-width: 0; }}
      .doc-icons {{ display: flex; gap: 0.25rem; flex: 0 0 auto; }}
      .doc-link {{ display: inline-flex; line-height: 0; padding: 2px;
        border-radius: 5px; transition: background 0.12s ease; }}
      .doc-link:hover {{ background: rgba(128,128,128,0.18); }}
      .doc-ico {{ display: block; }}
      .lesson-none {{ font-family: var(--font-ui); font-size: 0.82rem;
        opacity: 0.45; }}
      .empty-note {{ font-family: var(--font-body); opacity: 0.6;
        margin: 2rem 0 3rem; }}
      @media (max-width: 620px) {{
        .lesson {{ grid-template-columns: 1fr; gap: 0.3rem; }}
      }}
      .vocab-bar {{ display: flex; align-items: baseline; gap: 0.55rem;
        flex-wrap: wrap; margin: 1.3rem 0 0; }}
      .vocab-label {{ font-family: var(--font-ui); font-size: 0.7rem;
        letter-spacing: 0.09em; text-transform: uppercase;
        color: var(--bronze-rich); margin-right: 0.25rem; }}
      .vocab-link {{ font-family: var(--font-ui); font-size: 0.82rem;
        padding: 0.28rem 0.8rem; border: 1px solid var(--bronze-cream);
        border-radius: 2px; text-decoration: none; }}
      .lesson-links {{ margin-top: 4px; display: flex; flex-wrap: wrap; gap: 6px; }}
      .web-link {{ font-family: var(--font-ui); font-size: 0.78rem;
        text-decoration: none; border: 1px solid var(--bronze-rich);
        border-radius: 999px; padding: 2px 10px; color: var(--bronze-rich);
        background: #fdfbf3; }}
      .web-link:hover {{ background: var(--bronze-rich); color: #fff; }}
      .vocab-link:hover {{ background: var(--bronze-rich); color: #fff;
        border-color: var(--bronze-rich); }}
      /* The calendar is standing information, not a lesson row -- the tint
         says so without needing a heading. */
      .calendar-bar {{ margin-top: 0.7rem; background: #ecdcc8;
        border-left: 3px solid var(--bronze-core);
        padding: 0.5rem 0.9rem; border-radius: 2px; }}
      /* On the tinted strip the shared :hover (dark fill, white text) turns the
         button into a dark block that reads as disabled. Inverted instead: the
         button LIFTS to paper with bronze text, which is legible on the tint. */
      .calendar-bar .vocab-link {{ background: #fdfbf3;
        border-color: var(--bronze-core); color: var(--bronze-dark); }}
      .calendar-bar .vocab-link:hover {{ background: #fff;
        color: var(--bronze-deep); border-color: var(--bronze-deep); }}
      .cal-ico {{ vertical-align: -2px; margin-right: 0.35rem; }}
      /* OneNote class notes: under the calendar, same strip shape, in OneNote
         purple and bolder than the summative's lavender so the two never blur.
         The icon is the button, lifted to paper like the review-packet icons. */
      .notes-bar {{ margin-top: 0.5rem; background: #e6d4f0; align-items: center;
        border-left: 3px solid #7719AA;
        padding: 0.5rem 0.9rem; border-radius: 2px; }}
      .notes-bar .vocab-label {{ color: #5c1485; font-weight: 700; }}
      .notes-bar .doc-link {{ background: #fdfbf3; border-radius: 4px;
        border: 1px solid #b48fcb; padding: 3px; }}
      .notes-bar .doc-link:hover {{ background: #fff; border-color: #7719AA; }}
      /* Dodona: the class's coding-practice course (dodona.be). Same strip
         shape as the notes bar, in Dodona's own blue; its "D" mark is the button. */
      .dodona-bar {{ margin-top: 0.5rem; background: #dceefd; align-items: center;
        border-left: 3px solid #2196f3;
        padding: 0.5rem 0.9rem; border-radius: 2px; }}
      .dodona-bar .vocab-label {{ color: #0d5fa6; font-weight: 700; }}
      .dodona-bar .doc-link {{ background: #fdfbf3; border-radius: 4px;
        border: 1px solid #90c6f5; padding: 3px; }}
      .dodona-bar .doc-link:hover {{ background: #fff; border-color: #2196f3; }}
      /* Holiday homework: a reading set over a break, from a licensed textbook
         on the school Drive. Teal-green, so it never reads as the purple notes
         strip or the gold PPQ strip. The book icon is the button. */
      .homework-bar {{ margin-top: 0.5rem; background: #d9ece6; align-items: center;
        border-left: 4px solid #1f7a63;
        padding: 0.5rem 0.9rem; border-radius: 2px; }}
      .homework-bar .vocab-label {{ color: #15594a; font-weight: 700; }}
      .homework-bar .doc-link {{ background: #fdfbf3; border-radius: 4px;
        border: 1px solid #8fc2b3; padding: 3px; }}
      .homework-bar .doc-link:hover {{ background: #fff; border-color: #1f7a63; }}
      /* Upcoming summatives sit beside the calendar as standing information,
         so they copy its shape exactly -- tinted strip, lifted buttons. The
         tint is a shade cooler and the left rule darker, because a summative
         is the one thing on this page with a deadline attached and it should
         not read as just another calendar. */
      .summative-bar {{ margin-top: 0.5rem; background: #ece4f0;
        border-left: 3px solid #8b7aa8;
        padding: 0.5rem 0.9rem; border-radius: 2px;
        /* Never two lines. The label is a short content title, so nowrap
           holds on any sensible width; overflow-x is the safety valve on a
           narrow phone, where scrolling one strip beats wrapping it. */
        flex-wrap: nowrap; overflow-x: auto; }}
      .summative-bar > * {{ flex: 0 0 auto; white-space: nowrap; }}
      .summative-bar .vocab-link {{ background: #fdfbf3;
        border-color: #b5a6c6; color: #5b4c74; }}
      .summative-bar .vocab-link:hover {{ background: #fff;
        color: #3f3253; border-color: #6d5d88; }}
      .summative-bar .vocab-label {{ color: #6d5d88; }}
      /* Pinning the strip to one line costs width, and on a phone the word
         "Upcoming" is what gets sacrificed -- the topic is the half a student
         needs. Drops the tag from ~150px to ~85px, which is the difference
         between "Greeting Card Design Brie…" and the whole title. */
      @media (max-width: 560px) {{
        .summative-bar {{ padding: 0.5rem 0.6rem; }}
        .summative-bar .sm-upcoming {{ display: none; }}
      }}
      /* The PPQ review packet sits under the calendar and is ACCENTED, on
         Alex's instruction: it is the one standing item a student should act
         on before a test. Warm gold rather than the summative's violet, so the
         two strips never read as the same thing. */
      /* Y11 mock revision: a standing link to the site's own revision page,
         at the very top of the class page (Alex: "top of page"). Slate blue,
         so it never reads as the gold PPQ strip. The Vault mark is the button,
         because the page stays on rawsonvault.com. */
      .revision-bar {{ margin-top: 0.5rem; background: #e3ebf2;
        border-left: 4px solid #4a6378; padding: 0.5rem 0.9rem;
        border-radius: 2px; box-shadow: 0 1px 0 rgba(0,0,0,0.06);
        align-items: center; }}
      .revision-bar .vocab-label {{ color: #2f3b47; font-weight: 600; }}
      .revision-bar .vocab-link {{ background: #fdfbf3; color: #2f3b47;
        border-color: #4a6378; }}
      .revision-bar .vocab-link:hover {{ background: #fff; color: #2f3b47; }}
      .revision-bar .doc-link {{ background: #fdfbf3; border-radius: 4px; }}
      .revision-bar .doc-link:hover {{ background: #fff; }}
      .revision-rows {{ display: flex; flex-direction: column; gap: 0.4rem; }}
      .revision-row {{ display: flex; align-items: center; gap: 0.55rem;
        flex-wrap: wrap; }}
      .review-bar {{ margin-top: 0.5rem; background: #f7e7b4;
        border-left: 4px solid #b8860b; padding: 0.5rem 0.9rem;
        border-radius: 2px; box-shadow: 0 1px 0 rgba(0,0,0,0.06); }}
      .review-bar .vocab-label {{ color: #6b4e08; font-weight: 600; }}
      .review-bar .doc-link {{ background: #fdfbf3; border-radius: 4px; }}
      .review-bar .doc-link:hover {{ background: #fff; }}
      /* More than one packet in the strip: each gets its name beside its
         worksheet + key icons, so Packet 1 and Packet 2 can be told apart. */
      .review-bar .review-items {{ display: flex; flex-wrap: wrap; gap: 0.4rem 1.2rem;
        align-items: center; }}
      .review-bar .review-item {{ display: inline-flex; align-items: center; gap: 0.4rem; }}
      .review-bar .review-name {{ color: #6b4e08; font-size: 0.9em; }}
      /* The name and date of the test, which is the part that is always
         true. Set as text rather than a button so a student does not click at
         it expecting a sheet that may not exist. */
      .summative-what {{ font-family: var(--font-ui); font-size: 0.82rem;
        color: #4a3d5e; font-weight: 500; margin-right: 0.2rem; }}
    </style>"""


# Home-language vocabulary support. One page per class holds all three languages
# (see the vocabulary spec in the vault); these are three bookmarkable doors into it,
# so a student can save the one in their own language. Labels are the languages' own
# names rather than flags -- a Spanish speaker is not necessarily Spanish.
#
# Every class that has a vocabulary page shows ALL THREE, never a subset. A subset
# would publicly signal which languages a given class contains, which in a class of
# twenty is close to naming a student.
VOCAB_LANGS = [("fr", "Français"), ("de", "Deutsch"), ("es", "Español")]

# The term calendar is STATIC for a month, unlike the lesson rows above it, so it
# gets its own line rather than sitting inside a dated entry where it would scroll
# away.
#
# Icon after Alex's own from the 07/08 Vault site (images/calendar1.png), and
# redrawn as inline SVG for the same two reasons as the document icons above:
# the original is 32px and goes soft on a retina screen, and the injector copies
# PDFs only, so an inline icon adds no asset to carry. Same bronze palette as the
# tag, so the row reads as one family. The 2007 original had a clock overlaid;
# dropped deliberately -- at 16px it was mush, and the label already says
# "Calendar".
# Add a class here when its calendar is built; a class with no entry shows no line.
# slug -> (source PDF in the vault, blurb). The calendar is copied by
# copy_calendar() below rather than by a `Publish:` line, deliberately: it is
# standing information, and a Publish: entry would also drop it into that day's
# lesson row, where it scrolls away and reads as a one-off handout.
CALENDARS = {
    "computer-science-10": (
        VAULT / "01-Teaching/Computer Science - GCSE/Calendar"
              / "y10-cs-calendar-autumn-2.pdf",
        "Hardware and algorithm design, to the Christmas break"),
    # computer-science-11: calendar strip removed (Alex, 2026-12-15 21:08). The
    # autumn-2 calendar stays in the vault.
    "design-9b": (
        VAULT / "01-Teaching/Computer Science - MYP/Y9 MYP Design/Calendar"
              / "y9b-design-calendar-autumn-2.pdf",
        "From the digital card to animation, to the Christmas break"),
    "design-9a": (
        VAULT / "01-Teaching/Computer Science - MYP/Y9 MYP Design/Calendar"
              / "y9a-design-calendar-autumn-2.pdf",
        "From the digital card to animation, to the Christmas break"),
    "design-8a": (
        VAULT / "01-Teaching/Computer Science - MYP/Y8 MYP Design/Calendar"
              / "y8a-design-calendar-autumn-1.pdf",
        "Programming the micro:bit, to the October break"),
    "design-8b": (
        VAULT / "01-Teaching/Computer Science - MYP/Y8 MYP Design/Calendar"
              / "y8b-design-calendar-autumn-1.pdf",
        "Programming the micro:bit, to the October break"),
    "physics-8a": (
        VAULT / "01-Teaching/Physics - MYP/Year 8/Calendar"
              / "y8a-physics-calendar-autumn-2.pdf",
        "Forces and Motion, to the Christmas break"),
    "physics-8b": (
        VAULT / "01-Teaching/Physics - MYP/Year 8/Calendar"
              / "y8b-physics-calendar-autumn-2.pdf",
        "Forces and Motion, to the Christmas break"),
    "physics-9a": (
        VAULT / "01-Teaching/Physics - MYP/Year 9/Calendar"
              / "y9a-physics-calendar-autumn-1.pdf",
        "Oscillations and Waves, to the October break"),
    "physics-9b": (
        VAULT / "01-Teaching/Physics - MYP/Year 9/Calendar"
              / "y9b-physics-calendar-autumn-1.pdf",
        "Oscillations and Waves, to the October break"),
    "physics-10-p": (
        VAULT / "01-Teaching/Physics - GCSE/Calendar"
              / "y10p-physics-calendar-autumn-2-v1.1.pdf",
        "Forces 2, to the Christmas break"),
    "physics-10-r": (
        VAULT / "01-Teaching/Physics - GCSE/Calendar"
              / "y10r-physics-calendar-autumn-2-v1.1.pdf",
        "Forces 2, to the Christmas break"),
    # 11 Q / 11 R calendars removed 2026-12-15 (Alex, for the mock-revision
    # pages); add the spring calendars back here when they exist.
    "physics-12-sh": (
        VAULT / "01-Teaching/Physics - DP/Calendar"
              / "y12sh-physics-calendar-autumn-2.pdf",
        "Week A only \u2014 three blocks to the Christmas break"),
}


def copy_calendar(name, cdir):
    """Copy this class's calendar into files/ and return its filename.

    Returns "" when the class has no calendar, or when the source is missing --
    a missing source must not take the whole page down with it.
    """
    hit = CALENDARS.get(slug(name))
    if not hit:
        return ""
    src, _ = hit
    if not src.exists():
        print(f"  ! calendar source missing for {name}: {src.name}")
        return ""
    (cdir / "files").mkdir(parents=True, exist_ok=True)
    shutil.copy2(src, cdir / "files" / src.name)
    return src.name


ICON_CALENDAR = (
    '<svg class="cal-ico" viewBox="0 0 24 24" width="16" height="16" '
    'aria-hidden="true" focusable="false">'
    # Binder rings first, so the page overlaps their base.
    '<path d="M7.6 2.2v3.6M16.4 2.2v3.6" stroke="#7d6d3a" stroke-width="2.2" '
    'stroke-linecap="round"/>'
    # The page.
    '<rect x="2.6" y="4.4" width="18.8" height="17" rx="2" fill="#fdfbf3" '
    'stroke="#7d6d3a" stroke-width="1.7"/>'
    # A short header band -- kept shallow. Taller and it swallows the grid.
    '<path d="M2.6 9.2V6.4a2 2 0 0 1 2-2h14.8a2 2 0 0 1 2 2v2.8z" '
    'fill="#7d6d3a"/>'
    # Two rows of three date squares. Squares, not strokes: at 16px a stroked
    # dash reads as a line of text, a filled square reads as a date.
    '<g fill="#b9a765">'
    '<rect x="5.4" y="11.6" width="3.4" height="3" rx="0.6"/>'
    '<rect x="10.3" y="11.6" width="3.4" height="3" rx="0.6"/>'
    '<rect x="15.2" y="11.6" width="3.4" height="3" rx="0.6"/>'
    '<rect x="5.4" y="16.2" width="3.4" height="3" rx="0.6"/>'
    '</g>'
    # One square picked out -- the lesson you are looking for.
    '<rect x="10.3" y="16.2" width="3.4" height="3" rx="0.6" fill="#c0392b"/>'
    '</svg>')


# Y11 mock revision page. A map here rather than a Class Log field, because Tim
# does not write the vault: the page is Tim's own, and so is the link to it.
# slug -> URL. Added 2026-12-15 for the January mocks (Alex: "put a banner link
# to the top of page 11Q and 11R, like we did for PPQ files"). Remove both
# entries once the mocks have been sat.
# Each value is (revision page, Century revision assignment or None). The
# Century assignment covers all 7 topics (Alex, 2026-12-15 14:58).
_Y11_REV = "https://rawsonvault.com/physics/aqa-gcse/y11-revision/"
# Each class has its own Century assignment (Alex, 15:05).
_CENTURY = "https://app.century.tech/learn/assignments/due/"
# The full GCSE Physics past-paper-questions share folder (school Drive, behind
# the St Leonards login; Alex, 16:35). Same folder for both classes.
_PPQ_FULL = "https://drive.google.com/drive/folders/0AIaMrXzBKcBuUk9PVA"
# The OCR J277 Computer Science student-share drive: past paper questions, Paul Long, the
# spec, vocabulary. Readable by the CS year groups, behind the school login.
_CS_PPQ_FULL = "https://drive.google.com/drive/folders/0AC4vIcptNC83Uk9PVA"
# A 4th value, when present, is the strip's label (default "Y11 Mock Revision").
# Strips for these slugs sit BELOW the vocabulary line instead of at the top
# (Alex, 2026-12-15 21:08, CS 11). Physics 11 Q / 11 R keep theirs at the top.
REVISION_BELOW_VOCAB = {"computer-science-11"}
REVISION_PAGES = {
    "physics-11-q": (_Y11_REV, _CENTURY + "f68bad3b-e451-47ef-bdfd-1026ca8a8fba", _PPQ_FULL),
    "physics-11-r": (_Y11_REV, _CENTURY + "124aa0c9-40c7-4045-8daf-247359fa41f6", _PPQ_FULL),
    # CS 11: the PPQ row alone, same strip (Alex, 2026-12-15 20:55: "a banner, like we did
    # with Y11 Physics, for a PPQ Revision banner"). The J277 student-share drive, behind
    # the St Leonards login. No revision page or Century assignment yet, so those rows drop.
    "computer-science-11": (None, None, _CS_PPQ_FULL, "PPQ Revision"),
}

# Google Drive's own product icon, used only to label a link to a Drive folder:
# https://ssl.gstatic.com/images/branding/product/2x/drive_2020q4_48dp.png
# (96x96), resized to 44px PNG and inlined. Added 2026-12-15.
ICON_GDRIVE = ('<img class="doc-ico" width="22" height="22" alt="" '
               'src="data:image/png;base64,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">')


def revision_bar(name, below_vocab=False):
    """The standing strip at the top of the page: one row per link, each logo
    beside its own button (Alex, 2026-12-15: Vault mark and Century C on
    separate lines). Called twice, once each side of the vocabulary line; a
    class appears in exactly one of the two places (REVISION_BELOW_VOCAB)."""
    hit = REVISION_PAGES.get(slug(name))
    if not hit or (slug(name) in REVISION_BELOW_VOCAB) != below_vocab:
        return ""
    url, century, ppq = hit[:3]
    label = hit[3] if len(hit) > 3 else "Y11 Mock Revision"
    rows = ""
    if url:
        u = html.escape(url)
        text = "Checklists, key terms and quick-fire questions for P1–P7 →"
        rows = ('\n            <div class="revision-row">'
                f'<span class="doc-icons"><a class="doc-link" href="{u}" '
                'title="Y11 mock revision page" aria-label="Y11 mock revision page">'
                + ICON_VAULT + '</a></span>'
                f'<a class="vocab-link" href="{u}">{text}</a></div>')
    rows += revision_century(century) + revision_ppq(ppq)
    return ('\n        <div class="vocab-bar revision-bar">'
            f'\n          <span class="vocab-label">{html.escape(label)}</span>'
            '\n          <div class="revision-rows">' + rows +
            '\n          </div>'
            '\n        </div>')


def revision_century(url):
    """Century Tech revision assignment: its own row in the revision strip."""
    if not url:
        return ""
    c = html.escape(url)
    attrs = (f'href="{c}" target="_blank" rel="noopener noreferrer" '
             'title="Century Tech — sign in with your school account"')
    return ('\n            <div class="revision-row">'
            f'<span class="doc-icons"><a class="doc-link" {attrs} '
            'aria-label="Century revision assignment (all 7 topics)">'
            + ICON_CENTURY + '</a></span>'
            f'<a class="vocab-link" {attrs}>'
            'Century: revision assignment (all 7 topics)</a></div>')


def revision_ppq(url):
    """The full past-paper-questions Drive folder: its own row, under Century."""
    if not url:
        return ""
    c = html.escape(url)
    attrs = (f'href="{c}" target="_blank" rel="noopener noreferrer" '
             'title="Google Drive — sign in with your school account"')
    return ('\n            <div class="revision-row">'
            f'<span class="doc-icons"><a class="doc-link" {attrs} '
            'aria-label="Past Paper Questions - FULL (Google Drive)">'
            + ICON_GDRIVE + '</a></span>'
            f'<a class="vocab-link" {attrs}>Past Paper Questions - FULL</a></div>')


# Isaac Computer Science GCSE boosters: one student sheet of dates and topics,
# shared by both CS classes, linked from its own row in the blue-grey revision
# style. Copied into files/ like the calendar (standing information, not a
# lesson). Alex, 2026-12-15: "put those dates of the Isaac CS events into the
# calendar, so that I can offer it to Y10 and Y11 students". Remove after April.
_BOOSTERS = (VAULT / "01-Teaching/Computer Science - GCSE/Calendar"
             / "isaac-cs-boosters-2027.pdf")
BOOSTERS = {"computer-science-10": _BOOSTERS, "computer-science-11": _BOOSTERS}


def copy_booster(name, cdir):
    """Copy the booster sheet into files/; "" when this class has none."""
    src = BOOSTERS.get(slug(name))
    if not src:
        return ""
    if not src.exists():
        print(f"  ! booster sheet missing for {name}: {src.name}")
        return ""
    (cdir / "files").mkdir(parents=True, exist_ok=True)
    shutil.copy2(src, cdir / "files" / src.name)
    return src.name


def booster_bar(name):
    """The Isaac CS booster sheet: one row, in the revision strip's style."""
    src = BOOSTERS.get(slug(name))
    if not src or not src.exists():
        return ""
    u = html.escape("files/" + src.name)
    text = "Free live online lessons, December to April: dates and topics"
    return ('\n        <div class="vocab-bar revision-bar">'
            '\n          <span class="vocab-label">Isaac CS Boosters</span>'
            '\n          <div class="revision-rows">'
            '\n            <div class="revision-row">'
            f'<span class="doc-icons"><a class="doc-link" href="{u}" '
            'title="Isaac CS booster dates (PDF)" aria-label="Isaac CS booster dates (PDF)">'
            + ICON_SHEET + '</a></span>'
            f'<a class="vocab-link" href="{u}">{text}</a></div>'
            '\n          </div>'
            '\n        </div>')


def calendar_bar(name):
    """A single always-visible line linking this class's term calendar."""
    hit = CALENDARS.get(slug(name))
    if not hit:
        return ""
    src, blurb = hit
    fn = src.name
    return ('\n        <div class="vocab-bar calendar-bar">'
            '\n          <span class="vocab-label">'
            + ICON_CALENDAR + 'Calendar</span>'
            f'\n          <a class="vocab-link" href="files/{fn}">{blurb}</a>'
            '\n        </div>')


# Upcoming summatives. Read from the Class Log, not from config here.
#
# The first version of this was a hardcoded dict, because the calendars are one
# and the two lines look the same on the page. That was the wrong model. A
# calendar is one file per course that changes once a term; a summative changes
# every few weeks, across sixteen classes, and Alex is the only person who
# knows what is next. Putting it in the Class Log means he writes it where he
# already writes everything else, in Obsidian, and it needs no code change.
#
# The field is standing information, so it lives in the header block at the top
# of the file -- above the first dated `###` entry, beside the year/group line:
#
#     # Physics 10 P — Class Log
#
#     **Year 10 (GCSE)** · Group P
#     **Upcoming summative:** Motion and Kinematics
#       - [[01-Teaching/.../f1-revision-checklist.pdf|What the test covers]]
#
# The text after the colon is the label. Any PDF wikilinks beneath it become
# buttons -- so a class with no sheet built yet still gets the line, carrying
# the topic. That is the common case, and the reason this is not
# document-driven: a student needs to know what is coming weeks before any
# document for it exists.
#
# ⚠ The label is the TOPIC, not the date -- "Greeting Card Design Brief", not
# "Criterion A · Wed 7 Oct". Two reasons, both Alex's. A date beside the word
# summative is a countdown, and these are fourteen-year-olds who are already
# anxious about the word; the topic tells them what to revise instead, which is
# the actionable half. And the strip is pinned to one line, so a label long
# enough to carry a date is a label that scrolls.
#
# ⚠ Delete the field once the summative has been written. The line says
# "Upcoming", so one left standing tells a student something untrue, and
# nothing expires it automatically.

SUMMATIVE_FIELD = re.compile(
    r"^\*\*Upcoming summative:?\*\*[ \t]*(.*(?:\n(?![ \t]*$)(?![ \t]*###).*)*)",
    re.M)


# Per-class lookahead. A Class Log whose header carries
#     **Show ahead:** next lesson
# shows past lessons plus the NEXT one only -- anything dated after the next
# lesson (counting today) is held until it becomes the next lesson, when the
# 05:30 run releases it with its handouts. Added 2026-09-22 for 11 R, on
# Alex's instruction: "I don't want anything other than tomorrow laid out on
# the page." Classes without the line are unchanged: Publish: stays the only gate.
SHOW_AHEAD_FIELD = re.compile(r"^\*\*Show ahead:?\*\*[ \t]*next lesson\b", re.I | re.M)


def shows_next_only(path):
    head = path.read_text().split("\n### ", 1)[0]
    return bool(SHOW_AHEAD_FIELD.search(head))


def read_summative(path):
    """(label, [(pdf, link label)]) from a Class Log's header block.

    Only the header is searched -- everything above the first dated entry --
    so the word "summative" inside a lesson's Notes can never be mistaken for
    the standing field.
    """
    head = path.read_text().split("\n### ", 1)[0]
    m = SUMMATIVE_FIELD.search(head)
    if not m:
        return "", []
    chunk = m.group(1)
    lines = chunk.splitlines()
    # The label is the field's own line, with any wikilinks stripped out of it.
    return (strip_md(lines[0]) if lines else ""), pdf_links(chunk)


def copy_summatives(name, cdir):
    """Copy this class's summative sheets into files/; return their filenames.

    A missing source is reported and skipped rather than raised -- one absent
    PDF must not take the whole class page down.
    """
    log = LOGS / f"{name}.md"
    if not log.exists():
        return []
    out = []
    for src, _lbl in read_summative(log)[1]:
        if not src.exists():
            print(f"  ! summative source missing for {name}: {src.name}")
            continue
        (cdir / "files").mkdir(parents=True, exist_ok=True)
        shutil.copy2(src, cdir / "files" / src.name)
        out.append(src.name)
    return out


# A circled exclamation in a soft violet. It began as a sheet with a tick, then
# a red disc -- and red was wrong for the audience. These are the words a
# fourteen-year-old reads when they open the page to find a handout, and a
# warning-red badge beside "summative" adds a jolt to a thing that is already
# the most stressful word on the page. The mark still has to say "attend to
# this", so the shape is unchanged and only the temperature drops.
#
# The stop sign was considered and rejected for the same reason: an octagon
# carries more alarm than a disc, not less.
ICON_SUMMATIVE = (
    '<svg class="cal-ico" viewBox="0 0 24 24" width="16" height="16" '
    'aria-hidden="true" focusable="false">'
    # A solid disc rather than an outlined one. At 16px an outline-only badge
    # loses its shape against the tinted strip; a filled circle holds.
    '<circle cx="12" cy="12" r="9.4" fill="#8b7aa8" stroke="#6d5d88" '
    'stroke-width="1.4"/>'
    # Bar and dot in the same cream as the calendar page, so the two icons
    # still read as one family despite the colour change.
    '<path d="M12 6.6v7.2" stroke="#fdfbf3" stroke-width="2.6" '
    'stroke-linecap="round"/>'
    '<circle cx="12" cy="17.4" r="1.5" fill="#fdfbf3"/>'
    '</svg>')


# PPQ review packets. Read from the Class Log header, like the summative field:
#
#     **PPQ review packet:**
#       - [Electricity Review Packet](https://drive.google.com/...)
#       - [Electricity Review Packet --- answer key](https://drive.google.com/...)
#
# Links only, never wikilinks: every packet is past-paper material (AQA, OCR,
# IB) and is licensed for the classroom, so the PDF itself never reaches this
# repo. The Drive copy sits behind the St Leonards login. A link whose label
# ends "answer key" gets the key icon; anything else gets the worksheet icon.
# Added 2026-09-24 on Alex's instruction: under the calendar, accented,
# labelled "Past Paper Questions PPQ Review Packet".
# ⚠ Delete the field once the test has been sat, as with the summative.

REVIEW_FIELD = re.compile(
    r"^\*\*PPQ review packet:?\*\*[ \t]*(.*(?:\n(?![ \t]*$)(?![ \t]*###).*)*)",
    re.M)
MD_LINK = re.compile(r"\[([^\]]+)\]\((https?://[^)\s]+)\)")


def review_bar(name):
    """The accented standing line carrying this class's PPQ review packet."""
    log = LOGS / f"{name}.md"
    if not log.exists():
        return ""
    head = log.read_text().split("\n### ", 1)[0]
    m = REVIEW_FIELD.search(head)
    if not m:
        return ""
    links = MD_LINK.findall(m.group(1))
    if not links:
        return ""
    def is_key(lbl):
        return re.search(r"answer key\s*$", lbl, re.I) is not None

    def icon(lbl, url):
        what = "Answer key" if is_key(lbl) else "Worksheet"
        tip = f"{what} — school Drive, St Leonards login"
        return (f'<a class="doc-link" href="{html.escape(url)}" target="_blank" '
                f'rel="noopener noreferrer" title="{tip}" '
                f'aria-label="{html.escape(lbl)} — {tip}">'
                + (ICON_KEY if is_key(lbl) else ICON_SHEET) + '</a>')

    label = ('\n          <span class="vocab-label">'
             'Past Paper Questions PPQ Review Packet</span>')
    sheets = [lbl for lbl, _ in links if not is_key(lbl)]
    if len(sheets) <= 1:
        # One packet: icons only, exactly as before.
        icons = "".join(icon(lbl, url) for lbl, url in links)
        return ('\n        <div class="vocab-bar review-bar">' + label +
                '\n          <span class="doc-icons">' + icons + '</span>'
                '\n        </div>')
    # Several packets (12 SH, 4 Oct): each worksheet starts a group carrying its
    # visible name; the answer key after it joins that group.
    groups = []
    for lbl, url in links:
        if not is_key(lbl) or not groups:
            groups.append([html.escape(lbl), ""])
        groups[-1][1] += icon(lbl, url)
    items = "".join(
        f'<span class="review-item"><span class="review-name">{name}</span>'
        f'<span class="doc-icons">{icons}</span></span>'
        for name, icons in groups)
    return ('\n        <div class="vocab-bar review-bar">' + label +
            '\n          <span class="review-items">' + items + '</span>'
            '\n        </div>')


# OneNote class notes. Read from the Class Log header, like the PPQ field:
#
#     **Class notes:** [OneNote](https://stleonardsschool-my.sharepoint.com/...)
#
# One link per class, to that class's OneNote notebook. Students open it signed
# in to their St Leonards Microsoft account; the notebook's own Share setting
# decides who gets in, not this page. Icon is the OneNote mark from Simple
# Icons (CC0), inlined like the others in OneNote purple. Added 2026-10-06.
NOTES_FIELD = re.compile(r"^\*\*Class notes:?\*\*[ \t]*(.*)", re.M)
ICON_ONENOTE = (
    '<svg class="doc-ico" viewBox="0 0 24 24" width="22" height="22" '
    'aria-hidden="true" focusable="false"><path fill="#7719AA" d="M23 1.5Q23.41 1.5 23.7 1.8 24 2.09 24 2.5V21.5Q24 21.91 23.7 22.2 23.41 22.5 23 22.5H7Q6.59 22.5 6.3 22.2 6 21.91 6 21.5V18H1Q0.59 18 0.3 17.7 0 17.41 0 17V7Q0 6.59 0.3 6.3 0.58 6 1 6H6V2.5Q6 2.09 6.3 1.8 6.59 1.5 7 1.5ZM4.56 11 7.39 15.93H9.18V8.07H7.44V13.1L4.71 8.07H2.82V15.93H4.56ZM22.5 21V18H19.5V21ZM22.5 16.5V13.5H19.5V16.5ZM22.5 12V9H19.5V12ZM22.5 7.5V3H7.5V6H11Q11.41 6 11.7 6.3 12 6.59 12 7V17Q12 17.41 11.7 17.7 11.41 18 11 18H7.5V21H18V7.5Z"/></svg>')


def notes_bar(name):
    """A standing line linking this class's OneNote class notes."""
    log = LOGS / f"{name}.md"
    if not log.exists():
        return ""
    head = log.read_text().split("\n### ", 1)[0]
    m = NOTES_FIELD.search(head)
    link = m and MD_LINK.search(m.group(1))
    if not link:
        return ""
    url = html.escape(link.group(2))
    # The icon IS the link, like the worksheet icons in the lesson rows.
    tip = "Class notes — OneNote, St Leonards login"
    return ('\n        <div class="vocab-bar notes-bar">'
            '\n          <span class="vocab-label">Class notes</span>'
            f'\n          <span class="doc-icons"><a class="doc-link" href="{url}" '
            f'target="_blank" rel="noopener noreferrer" title="{tip}" '
            f'aria-label="{tip}">' + ICON_ONENOTE + '</a></span>'
            '\n        </div>')


# Dodona coding practice. Read from the Class Log header, like Class notes:
#
#     **Dodona:** [Dodona](https://dodona.be/en/courses/6958/?secret=...)
#
# One link per class, to that class's Dodona course (Python exercises with
# automatic feedback). Icon is Dodona's own favicon (https://dodona.be/icon.png,
# 192px, white "D" on blue), flattened onto white, resized to 44px PNG and
# inlined as a data URI, like the Century mark. Added 2026-12-01 for CS 10
# (Alex: "find the icon for Dodona and put that on the site as the link").
DODONA_FIELD = re.compile(r"^\*\*Dodona:?\*\*[ \t]*(.*)", re.M)
ICON_DODONA = ('<img class="doc-ico" width="22" height="22" alt="" '
               'src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACwAAAAsCAIAAACR5s1WAAADZklEQVR42u2Yv29bVRTHv+f+8LMd3CqJQAHUAoVSSqcisSCkIoGQuoDYALEwMYIEW/4IFlQJsSCGDiwVSxcEFQikCgaE0qEKEb8auVBI48RJbL/37vky3OcmaUsdp8+GwUde3tXzu597zvece+6VR8608V+bwf/AJhATiJvNDcErN4/EAREQIKEcPcRGRhIA2CeIcwdCgMRKzcEYBB0NBAEDfPB89cEDkuu2S3JiM8W1Tb28oj9e00sr2unxYFUEw3llMERcsQDPHnJzDbkD6Q9/hk8uZZ9ezoxIYofgGCYcKQNFWXiCLOCiLKzg5Jw9OWdfPure/ry70kN1zxx7zg7CCOyOnzPwBs7AmSJkSuSK5x5yZ1+q1S1yhYw6RZvr+vOKNtdVFVYggBE4gyzgxH12/plkI6UxZYfjhsWIvPNF75sr+WxVZuvy6nH/1lOVqCBnocTrJ/zHC+niKmtucFD27wkV5MBWwFKL713ozV/oioBETA1v8crjvpPRSInhkNv/2QqqDg805KOF7OJyMILQV+6pw3bKy17Kxl2Vbfb1GGP02U9ZHBUBgMemzf33SKrF48j3DiUqVhb+UgKmnyxTFTnUkCxQxrOBEfAGf2xys1dMGd1zb93Eol5anRhYRboZt7JdL08lUJYYjkEfEkGq6OYsGAgAM07G3U9wh7/YJxvoxDIhSFQMEivRa3H6Vk4CMjYIJRIrNb9rsN2DAcixQIggV8zWpZFIFFD8bqtDa0rdRe+s2kx5bMbEilnoNMfvbfVGFGPJDmsQFKeP2Igb/f/bmjY3WLGjDEdsKazACJbbPHXYvnjEK2FNUakuNvO1tNxw3GLrKf/usNVjULz2hPvwdM3b7UYLwLnFvGKFLLGf4C4ZAnj36cobT/rZqhydNo/OmPhKVKgz+PLX/Nvl0EhEOZqmJi73hYfdzvyM9SESXO9w/quet1J+oxtPGbG/BRC4fQARgAILOINmW9883/1lTRsVCSwbwpmiqy4eb1lnu8dzi/n736dXN4YgGAKCglaH0wlvNE4AFGinvN7h0qp+dzV8fSUsrWrdy1AEAGSPNzUEDng42U56iRABaYatnATqXqoOSpCjOYsK0EpvUzYt4B2mvUR57uMgOqQm5F/VGgiM52rg7iaa3NRMICYQ+7F/AOGZgDNntt+3AAAAAElFTkSuQmCC">')


def dodona_bar(name):
    """A standing line linking this class's Dodona course."""
    log = LOGS / f"{name}.md"
    if not log.exists():
        return ""
    head = log.read_text().split("\n### ", 1)[0]
    m = DODONA_FIELD.search(head)
    link = m and MD_LINK.search(m.group(1))
    if not link:
        return ""
    url = html.escape(link.group(2))
    tip = "Dodona — Python practice"
    return ('\n        <div class="vocab-bar dodona-bar">'
            '\n          <span class="vocab-label">Dodona</span>'
            f'\n          <span class="doc-icons"><a class="doc-link" href="{url}" '
            f'target="_blank" rel="noopener noreferrer" title="{tip}" '
            f'aria-label="{tip}">' + ICON_DODONA + '</a></span>'
            '\n        </div>')


# Holiday homework. Read from the Class Log header, like the Class notes field:
#
#     **Holiday homework:** Homework over Half Term --- Read and take notes on
#       Sections 3 & 4 [Paul Long, Chapter 1](https://drive.google.com/...)
#
# The text before the link is the strip's label; the link is the textbook on the
# school Drive (licensed, so a Drive link, never a PDF in this repo). Icon is an
# open book drawn in the worksheet tag's palette. Added 2026-10-06 for CS 10's
# October half term.
# ⚠ Delete the field once the break is over, as with the summative.
HOMEWORK_FIELD = re.compile(
    r"^\*\*Holiday homework:?\*\*[ \t]*(.*(?:\n(?![ \t]*$)(?![ \t]*###).*)*)",
    re.M)
ICON_BOOK = (
    '<svg class="doc-ico" viewBox="0 0 24 24" width="22" height="22" '
    'aria-hidden="true" focusable="false">'
    # two pages, open, meeting at a spine
    '<path d="M12 6.2C9.6 4.6 6.4 4.1 2.6 4.6v14.1c3.8-.5 7-.0 9.4 1.6z" '
    'fill="#e0d3a4" stroke="#9c8b4e" stroke-width="1.3" stroke-linejoin="round"/>'
    '<path d="M12 6.2c2.4-1.6 5.6-2.1 9.4-1.6v14.1c-3.8-.5-7-.0-9.4 1.6z" '
    'fill="#e0d3a4" stroke="#9c8b4e" stroke-width="1.3" stroke-linejoin="round"/>'
    # lines of text on each page
    '<path d="M4.8 8.4c1.9-.2 3.6 0 5.1.6M4.8 11.2c1.9-.2 3.6 0 5.1.6'
    'M4.8 14c1.9-.2 3.6 0 5.1.6M14.1 9c1.5-.6 3.2-.8 5.1-.6'
    'M14.1 11.8c1.5-.6 3.2-.8 5.1-.6M14.1 14.6c1.5-.6 3.2-.8 5.1-.6" '
    'fill="none" stroke="#1f7a63" stroke-width="1.1" stroke-linecap="round"/>'
    '</svg>')


def homework_bar(name):
    """A standing line linking holiday reading in a textbook on the school Drive."""
    log = LOGS / f"{name}.md"
    if not log.exists():
        return ""
    head = log.read_text().split("\n### ", 1)[0]
    m = HOMEWORK_FIELD.search(head)
    link = m and MD_LINK.search(m.group(1))
    if not link:
        return ""
    label = " ".join(m.group(1)[:link.start()].split()).rstrip(" :-—")
    label = label.replace("---", "—") or "Holiday homework"
    book, url = html.escape(link.group(1)), html.escape(link.group(2))
    tip = f"{book} — school Drive, St Leonards login"
    return ('\n        <div class="vocab-bar homework-bar">'
            f'\n          <span class="vocab-label">{html.escape(label)}</span>'
            f'\n          <span class="doc-icons"><a class="doc-link" href="{url}" '
            f'target="_blank" rel="noopener noreferrer" title="{tip}" '
            f'aria-label="{tip}">' + ICON_BOOK + '</a></span>'
            '\n        </div>')


def summative_bar(name):
    """The standing line naming this class's next summative."""
    log = LOGS / f"{name}.md"
    if not log.exists():
        return ""
    label, docs = read_summative(log)
    if not label and not docs:
        return ""
    parts = []
    if label:
        # Not a link: the name and the date of the test are the point, and they
        # are true whether or not a sheet exists to click through to.
        parts.append(f'<span class="summative-what">{html.escape(label)}</span>')
    parts += [f'<a class="vocab-link" href="files/{src.name}">'
              f'{html.escape(lbl or src.stem)}</a>'
              for src, lbl in docs if src.exists()]
    return ('\n        <div class="vocab-bar summative-bar">'
            '\n          <span class="vocab-label">'
            + ICON_SUMMATIVE
            + '<span class="sm-upcoming">Upcoming </span>Summative</span>'
            '\n          ' + "\n          ".join(parts) +
            '\n        </div>')


def vocab_bar(name):
    if not (OUT / slug(name) / "vocab" / "index.html").exists():
        return ""
    links = "\n          ".join(
        f'<a class="vocab-link" href="vocab/?lang={c}">{lbl}</a>'
        for c, lbl in VOCAB_LANGS)
    return ('\n        <div class="vocab-bar">'
            '\n          <span class="vocab-label">Vocabulary</span>'
            f'\n          {links}'
            '\n        </div>')


def render_class(name, subtitle, weeks):
    e = html.escape
    blocks = []
    for monday, entries in weeks:
        rows = []
        for en in entries:
            vids = [(u, lbl) for u, lbl in en.get("links", [])
                    if VIDEO_URL.search(u)]
            webs = [(u, lbl) for u, lbl in en.get("links", [])
                    if not VIDEO_URL.search(u)]
            # Google Drive links render as worksheet / answer-key ICONS, not
            # text links. Added 2026-09-22 for licensed material (AQA past
            # papers) that must stay inside the school tenant: only the URL
            # reaches this public page, the file sits behind a St Leonards
            # login. A label ending "--- answer key" or "--- mark scheme" is
            # the key; the suffix is stripped so sheet and key share one row.
            drives = [(u, lbl) for u, lbl in webs if DRIVE_URL.search(u)]
            webs = [(u, lbl) for u, lbl in webs if not DRIVE_URL.search(u)]
            internal = [(u, lbl) for u, lbl in webs if INTERNAL_URL.search(u)]
            webs = [(u, lbl) for u, lbl in webs if not INTERNAL_URL.search(u)]
            phets = [(u, lbl) for u, lbl in webs if PHET_URL.search(u)]
            webs = [(u, lbl) for u, lbl in webs if not PHET_URL.search(u)]
            smiths = [(u, lbl) for u, lbl in webs if SMITHICS_URL.search(u)]
            webs = [(u, lbl) for u, lbl in webs if not SMITHICS_URL.search(u)]
            teds = [(u, lbl) for u, lbl in webs if TED_URL.search(u)]
            webs = [(u, lbl) for u, lbl in webs if not TED_URL.search(u)]
            centurys = [(u, lbl) for u, lbl in webs if CENTURY_URL.search(u)]
            webs = [(u, lbl) for u, lbl in webs if not CENTURY_URL.search(u)]
            if (en["docs"] or vids or drives or internal or phets or smiths
                    or centurys or teds):
                # Group by label, not by item. Two Publish: entries that share
                # the EXACT same label text land on one row with both icons,
                # in the order they were listed -- this is how a lesson gets
                # a worksheet, a slides, and a video icon on a single line
                # instead of three. A label used only once still gets its own
                # row exactly as before, so every existing class page renders
                # unchanged. Added 2026-09-20 for the Design 9A L6-10 catch-up.
                row_order, row_icons = [], {}

                def _add(lbl, icon_html):
                    if lbl not in row_icons:
                        row_icons[lbl] = ""
                        row_order.append(lbl)
                    row_icons[lbl] += icon_html

                for lbl, sheet, key in pair_docs(en["docs"]):
                    # A row with an answer key is a worksheet by definition.
                    # Otherwise test the label AND the filename -- Alex's
                    # labels often say "worksheet" where the filename does not.
                    written = bool(key) or not REFERENCE.search(
                        f"{lbl} {sheet[0].name}" if sheet else lbl)
                    sheet_icon, sheet_what = (
                        (ICON_SLIDES, "Slides")
                        if sheet and sheet[0].stem.endswith(SLIDES_SUFFIX) else
                        (ICON_SHEET, "Worksheet") if written else
                        (ICON_DOC, "Document"))
                    for slot, icon, what in (
                            (sheet, sheet_icon, sheet_what),
                            (key, ICON_KEY, "Answer key")):
                        if not slot:
                            continue
                        p, n = slot
                        tip = f"{what} — {n}pp" if n else what
                        _add(lbl, f'<a class="doc-link" href="files/{e(p.name)}"'
                                  f' title="{e(tip)}" aria-label="{e(lbl)} —'
                                  f' {e(tip)}">{icon}</a>')
                for u, lbl in drives:
                    base = DRIVE_KEY_SUFFIX.sub("", lbl)
                    is_key = base != lbl
                    icon, what = ((ICON_KEY, "Answer key") if is_key
                                  else (ICON_SHEET, "Worksheet"))
                    tip = f"{what} — school Drive, St Leonards login"
                    _add(base, f'<a class="doc-link" href="{e(u)}" target="_blank"'
                               f' rel="noopener noreferrer" title="{e(tip)}"'
                               f' aria-label="{e(base)} — {e(tip)}">{icon}</a>')
                for u, lbl in internal:
                    _add(lbl, f'<a class="doc-link" href="{e(u)}"'
                              f' title="On rawsonvault.com"'
                              f' aria-label="{e(lbl)} — on rawsonvault.com">{ICON_VAULT}</a>')
                for u, lbl in phets:
                    _add(lbl, f'<a class="doc-link" href="{e(u)}" target="_blank"'
                              f' rel="noopener noreferrer" title="PhET simulation"'
                              f' aria-label="{e(lbl)} — PhET simulation">{ICON_PHET}</a>')
                for u, lbl in smiths:
                    _add(lbl, f'<a class="doc-link" href="{e(u)}" target="_blank"'
                              f' rel="noopener noreferrer" title="Trilogy Physics, Patrick Smith"'
                              f' aria-label="{e(lbl)} — Trilogy Physics, Patrick Smith">{ICON_SMITHICS}</a>')
                for u, lbl in teds:
                    _add(lbl, f'<a class="doc-link" href="{e(u)}" target="_blank"'
                              f' rel="noopener noreferrer" title="TED talk"'
                              f' aria-label="{e(lbl)} — TED talk">{ICON_TED}</a>')
                for u, lbl in centurys:
                    _add(lbl, f'<a class="doc-link" href="{e(u)}" target="_blank"'
                              f' rel="noopener noreferrer" title="Century Tech"'
                              f' aria-label="{e(lbl)} — Century Tech">{ICON_CENTURY}</a>')
                for u, lbl in vids:
                    _add(lbl, f'<a class="doc-link" href="{e(u)}" target="_blank"'
                              f' rel="noopener noreferrer" title="Video"'
                              f' aria-label="{e(lbl)} — video">{ICON_VIDEO}</a>')

                docs = "".join(
                    f'<div class="doc-row"><span class="doc-name">{e(lbl)}</span>'
                    f'<span class="doc-icons">{row_icons[lbl]}</span></div>'
                    for lbl in row_order)
            else:
                docs = ""
            if webs:
                docs += '<div class="lesson-links">' + "".join(
                    f'<a class="web-link" href="{e(u)}" target="_blank"'
                    f' rel="noopener noreferrer">{e(lbl)}</a>'
                    for u, lbl in webs) + "</div>"
            if not docs:
                docs = '<span class="lesson-none">No handout</span>'
            rows.append(f"""          <div class="lesson">
            <div class="lesson-date">{e(en['date'].strftime('%a %-d %b'))}</div>
            <div>
              <p class="lesson-topic">{e(en['topic'] or '—')}</p>
              {docs}
            </div>
          </div>""")
        blocks.append(f'        <p class="wk">{e(week_label(monday))}</p>\n'
                      + "\n".join(rows))

    body = ("\n".join(blocks) if blocks else
            '        <p class="empty-note">No lessons published yet. Entries appear '
            'here on the day of each lesson.</p>')

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
{HEAD.format(title=e(name), css="../../vault.css")}
{STYLE.format()}
</head>
<body>
    <div class="container">
        <nav class="breadcrumb">
            <a href="../../">The Vault</a><span>·</span>
            <a href="../">Classes</a><span>·</span>
            {e(name)}
        </nav>
        <div class="section-header">
            <span class="eyebrow">Class Log</span>
            <h1>{e(name)}</h1>
            <p class="subtitle">{e(subtitle)}</p>
        </div>
        <div class="rule--full"></div>{revision_bar(name)}{vocab_bar(name)}{revision_bar(name, below_vocab=True)}{booster_bar(name)}{calendar_bar(name)}{notes_bar(name)}{dodona_bar(name)}{homework_bar(name)}{review_bar(name)}{summative_bar(name)}
{body}
        <footer class="site-footer">The Vault · {e(name)} · updated {datetime.now().strftime('%-d %B %Y')}</footer>
    </div>
</body>
</html>
"""


def render_index(classes):
    e = html.escape
    cards = "".join(f"""            <a class="nav-card" href="{e(s)}/">
                <p class="card-eyebrow">{e(sub)}</p>
                <p class="card-title">{e(n)}</p>
                <p class="card-desc">{cnt} lesson{'' if cnt == 1 else 's'} published</p>
                <span class="card-arrow">Enter →</span>
            </a>
""" for n, s, sub, cnt in classes)

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
{HEAD.format(title="Classes", css="../vault.css")}
</head>
<body>
    <div class="container">
        <nav class="breadcrumb">
            <a href="../">The Vault</a><span>·</span>
            Classes
        </nav>
        <div class="section-header">
            <span class="eyebrow">The Vault</span>
            <h1>Classes</h1>
            <p class="subtitle">What we did each lesson, and the handouts that went with it.</p>
        </div>
        <div class="rule--full"></div>
        <nav class="nav-grid">
{cards}        </nav>
        <footer class="site-footer">The Vault · Classes · updated {datetime.now().strftime('%-d %B %Y')}</footer>
    </div>
</body>
</html>
"""


# ── main ────────────────────────────────────────────────────────────────────

def main():
    OUT.mkdir(parents=True, exist_ok=True)
    classes, touched, held = [], [], 0

    for path in sorted(LOGS.glob("*.md")):
        name = path.stem
        subtitle, entries = parse_log(path)

        # The only gate. Tolerant status match on purpose: a stray capital in a
        # hand-typed log must not silently publish a lesson that never ran.
        published = [en for en in entries
                     if en["status"].strip().lower() != "did not run"]
        held += len(entries) - len(published)

        if shows_next_only(path):
            upcoming = [en["date"] for en in published if en["date"] >= date.today()]
            if upcoming:
                cut = min(upcoming)
                held += sum(en["date"] > cut for en in published)
                published = [en for en in published if en["date"] <= cut]

        # Newest first, all the way down: newest week at the top, and newest
        # day at the top inside each week. The common question is "what did we
        # just do?", so the answer should never be scrolled to.
        by_week = {}
        for en in published:
            en["docs"] = [(p, lbl, page_count(p)) for p, lbl in en["docs"]]
            by_week.setdefault(monday_of(en["date"]), []).append(en)
        weeks = [(mon, sorted(v, key=lambda x: x["date"], reverse=True))
                 for mon, v in sorted(by_week.items(), reverse=True)]

        s = slug(name)
        cdir = OUT / s
        (cdir / "files").mkdir(parents=True, exist_ok=True)

        wanted = set()
        cal_fn = copy_calendar(name, cdir)
        if cal_fn:
            wanted.add(cal_fn)
        boost_fn = copy_booster(name, cdir)
        if boost_fn:
            wanted.add(boost_fn)
        wanted.update(copy_summatives(name, cdir))
        for _, ens in weeks:
            for en in ens:
                for pdf, _lbl, _n in en["docs"]:
                    shutil.copy2(pdf, cdir / "files" / pdf.name)
                    wanted.add(pdf.name)

        for stale in (cdir / "files").iterdir():
            if stale.is_file() and stale.name not in wanted:
                stale.unlink()

        (cdir / "index.html").write_text(render_class(name, subtitle, weeks))
        classes.append((name, s, subtitle, len(published)))
        print(f"  {name:24} {len(published):>2} live · {len(wanted)} doc(s)")

    (OUT / "index.html").write_text(render_index(classes))

    # This injector owns classes/ outright, so declare the whole subtree's diff
    # rather than only what it wrote -- an undeclared deletion never commits.
    try:
        r = subprocess.run(
            ["git", "-C", str(REPO), "status", "--porcelain", "-uall", "--", "classes"],
            capture_output=True, text=True, timeout=30)
        touched = [ln[3:].strip('"') for ln in r.stdout.splitlines() if len(ln) >= 4]
    except (OSError, subprocess.SubprocessError):
        touched = ["classes/index.html"]

    print(f"{len(classes)} class page(s); "
          f"{held} entry(ies) held back (did not run)")
    for p in sorted(set(touched)):
        print(f"PUBLISH: {p}")


if __name__ == "__main__":
    main()
