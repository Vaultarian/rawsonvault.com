"""Tim injector (host run only: reads the Mac preview folder). Build the rawsonvault copy of the c4-standing-waves web-textbook page from its preview in the vault.
Keeps the blocks other injectors own (<!-- NAME:START/END --> markers) as they currently are on the live page, so their scripts stay in charge of them.
Whitelist: only images the page references."""
import re, shutil, os
SLUG='c4-standing-waves'
SRC=os.path.expanduser('~/vault/01-Teaching/Digital Textbooks/RawsonVault Website/Unit C/'+SLUG)
DST=os.path.expanduser('~/rawsonvault/physics/dp/theme-c/'+SLUG)
REL='physics/dp/theme-c/'+SLUG
s=open(f'{SRC}/index.html').read()
live=open(f'{DST}/index.html').read() if os.path.exists(f'{DST}/index.html') else ''
s=re.sub(r'\s*<div class="beta-banner">.*?</div><span class="pilot-flag">.*?</span>','',s,count=1)
s=s.replace('href="vault.css"','href="../../../../vault.css"',1)
for txt,href in (('The Vault','../../../../../'),('Physics','../../../../'),('DP Physics','../../../'),('Theme C','../')):
    s=s.replace(f'<a href="#">{txt}</a>',f'<a href="{href}">{txt}</a>',1)
for name in re.findall(r'<!-- ([A-Z-]+):START -->',live):
    m=re.search(rf'<!-- {name}:START -->.*?<!-- {name}:END -->',live,flags=re.S)
    if f'<!-- {name}:START -->' in s:
        s=re.sub(rf'<!-- {name}:START -->.*?<!-- {name}:END -->',lambda _:m.group(0),s,flags=re.S)
    else:
        s=s.replace('        <footer class="site-footer">',m.group(0)+'\n        <footer class="site-footer">',1)
assert 'href="#"' not in s and 'goes here' not in s and 'Preview only' not in s and 'Draft pending' not in s, 'leftover preview markers'
imgs=sorted(set(f for f in re.findall(r'src="(img/[^"]+)"',s) if os.path.exists(f'{SRC}/{f}')))
os.makedirs(f'{DST}/img/anim',exist_ok=True)
for f in imgs: shutil.copy2(f'{SRC}/{f}',f'{DST}/{f}')
open(f'{DST}/index.html','w').write(s)
print(f'PUBLISH: {REL}/index.html')
for f in imgs: print(f'PUBLISH: {REL}/{f}')
