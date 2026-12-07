#!/usr/bin/env python3
"""Short links on rawsonvault.com: rawsonvault.com/<name> forwards to a page on the site.

Each entry in LINKS becomes <name>/index.html, a tiny page that forwards at once
(meta refresh + location.replace) and shows a plain link as a fallback. Targets are
paths on this site only, so a short link can never point a pupil somewhere outside it.
Short to type on the board, and short enough for a small QR code on a worksheet.

📌 WHITELIST: only names in LINKS are written. To retire a link, delete its entry
   AND its folder in the same commit.

Added 2026-12-07 (Alex: "do you have access to create short URLs?"). Idempotent.
Prints PUBLISH: lines for publisher.py.
"""
import html, os

ROOT = os.environ.get("SHORT_LINKS_ROOT", os.path.expanduser("~/rawsonvault"))

# name -> (site path it forwards to, page title)
LINKS = {
    "reactiontime": ("/physics/aqa-gcse/p5-forces/reaction-time/", "Reaction Time"),
}

PAGE = """<!DOCTYPE html>
<html lang="en-GB">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="robots" content="noindex">
<title>{title} — The Vault</title>
<meta http-equiv="refresh" content="0; url={target}">
<link rel="canonical" href="{target}">
<script>location.replace({target_js});</script>
</head>
<body style="font-family:system-ui,sans-serif;background:#f7f3ec;color:#1A1008;padding:24px">
<p>Opening <a href="{target}">{title}</a>&hellip;</p>
</body>
</html>
"""


def main():
    for name, (target, title) in LINKS.items():
        if not target.startswith("/") or target.startswith("//"):
            raise SystemExit(f"short link {name}: target must be a path on this site")
        page = PAGE.format(title=html.escape(title), target=html.escape(target),
                           target_js=repr(target))
        dest = os.path.join(ROOT, name)
        os.makedirs(dest, exist_ok=True)
        out = os.path.join(dest, "index.html")
        old = open(out, encoding="utf-8").read() if os.path.exists(out) else None
        if old != page:
            open(out, "w", encoding="utf-8").write(page)
        print(f"PUBLISH: {name}/index.html")


if __name__ == "__main__":
    main()
