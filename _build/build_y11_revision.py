"""Builds the per-unit revision blocks on physics/aqa-gcse/y11-revision/.

Reads _build/y11_revision.json and rewrites only the content between each
<!-- UNIT-Pn:START --> / <!-- UNIT-Pn:END --> marker pair. All checklist,
equation and question wording is our own, written from the AQA 8464 spec
(Oxford/Kerboodle material is not reproduced: Alex, 15 Dec 2026).
"""
import json, re, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
PAGE = ROOT / 'physics/aqa-gcse/y11-revision/index.html'
DATA = json.loads((ROOT / '_build/y11_revision.json').read_text())
I = '            '

def block(unit, d):
    u = unit.lower(); out = []
    if 'equations' in d:
        out.append(f'{I}<h3 class="sub">Equations</h3>')
        for word, sym, kind in d['equations']:
            s = f' <span class="eq-sym">{sym}</span>' if sym else ''
            out.append(f'{I}<div class="eq-box">{word}{s} <span class="eq-note">{kind}</span></div>')
    if 'terms' in d:
        out.append(f'{I}<details class="cl-group terms"><summary><span class="cl-title">Key terms</span></summary>')
        out.append(f'{I}    <dl>')
        for t, m in d['terms']:
            out.append(f'{I}        <dt>{t}</dt><dd>{m}</dd>')
        out.append(f'{I}    </dl>\n{I}</details>')
    if 'checklist' in d:
        out.append(f'{I}<h3 class="sub">Checklist</h3>')
        out.append(f'{I}<div class="checklist" data-unit="{u}">')
        out.append(f'{I}    <p class="cl-intro">Tick each statement when you can do it without your notes. Your ticks are saved on this device.</p>')
        n = 0
        for title, items in d['checklist']:
            out.append(f'{I}    <details class="cl-group"><summary><span class="cl-title">{title}</span><span class="cl-count"></span></summary>\n{I}    <ul>')
            for it in items:
                n += 1
                out.append(f'{I}        <li><label><input type="checkbox" data-id="{u}-{n}"> <span>{it}</span></label></li>')
            out.append(f'{I}    </ul></details>')
        out.append(f'{I}    <button type="button" class="cl-reset">Clear my ticks</button>\n{I}</div>')
    if 'questions' in d:
        out.append(f'{I}<details class="cl-group qf"><summary><span class="cl-title">Quick-fire questions</span><span class="cl-count">{len(d["questions"])} questions</span></summary>')
        out.append(f'{I}<p class="cl-intro qf-intro">Answer in your head or on paper, then tap to check.</p>')
        out.append(f'{I}<div class="qa">')
        for q, a in d['questions']:
            out.append(f'{I}    <details><summary>{q}</summary><p>{a}</p></details>')
        out.append(f'{I}</div>\n{I}</details>')
    out.append(f'{I}<button type="button" class="print-unit" data-unit="{u}">Print this unit</button>')
    return '\n'.join(out)

html = PAGE.read_text()
for unit, d in DATA.items():
    pat = re.compile(rf'(<!-- UNIT-{unit}:START -->\n).*?(\n\s*<!-- UNIT-{unit}:END -->)', re.S)
    html, k = pat.subn(lambda m: m.group(1) + block(unit, d) + m.group(2), html)
    assert k == 1, unit
PAGE.write_text(html)
print('built', ', '.join(DATA))
