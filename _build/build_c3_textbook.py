"""Tim injector (host run only: reads the Mac preview folder). Build the rawsonvault copy of the C.3 page from the preview. Whitelist: only images the page references."""
import re, shutil, os
SRC=os.path.expanduser('~/vault/01-Teaching/Digital Textbooks/RawsonVault Website/Unit C/c3-wave-phenomena')
DST=os.path.expanduser('~/rawsonvault/physics/dp/theme-c/c3-wave-phenomena')
s=open(f'{SRC}/index.html').read()
s=re.sub(r'\s*<div class="beta-banner">.*?</div><span class="pilot-flag">.*?</span>','',s,count=1)
s=s.replace('href="vault.css"','href="../../../../vault.css"',1)
for txt,href in (('The Vault','../../../../../'),('Physics','../../../../'),('DP Physics','../../../'),('Theme C','../')):
    s=s.replace(f'<a href="#">{txt}</a>',f'<a href="{href}">{txt}</a>',1)
s=re.sub(r'\s*<p class="label">Slideshow</p>\s*<div class="slot">Slideshow for section \d goes here\.</div>','',s)
assert 'href="#"' not in s and 'goes here' not in s and 'Preview only' not in s, 'leftover preview markers'
imgs=sorted(set(re.findall(r'src="(img/[^"]+)"',s)))
os.makedirs(f'{DST}/img/anim',exist_ok=True)
for f in imgs: shutil.copy2(f'{SRC}/{f}',f'{DST}/{f}')
open(f'{DST}/index.html','w').write(s)
REL='physics/dp/theme-c/c3-wave-phenomena'
print(f'PUBLISH: {REL}/index.html')
for f in imgs: print(f'PUBLISH: {REL}/{f}')
