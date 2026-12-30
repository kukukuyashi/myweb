"""Generate public search/share previews from the published catalog, never from drafts.

Only the generated pages live in the web tree. The uppercase Content/ directory
and data/posts.json are independent runtime inputs, never build destinations.
"""

from __future__ import annotations

import json
import os
import re
from datetime import datetime, timezone
from email.utils import format_datetime
from html import escape
from pathlib import Path
from tempfile import NamedTemporaryFile
from threading import Lock
from urllib.parse import quote, urljoin
from xml.etree import ElementTree as ET

BASE = "https://cyinc.ink/myweb/"
NAME = "Cyinc 的学习日志"
MARKER = "<!-- cyinc:published-index -->"
_lock = Lock()


def _write(path: Path, text: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    if path.is_file() and path.read_text(encoding="utf-8") == text:
        return
    with NamedTemporaryFile(dir=path.parent, delete=False) as tmp:
        staging = Path(tmp.name)
        tmp.write(text.encode("utf-8"))
    try:
        staging.chmod(0o644)
        staging.replace(path)
    finally:
        staging.unlink(missing_ok=True)


def _page(template, route, title, desc, body, post=None):
    url = BASE + route
    image = urljoin(BASE, (post or {}).get("cover") or (post or {}).get("thumb") or "img/xiaoqing.png")
    full_title = f"{title} · {NAME}"
    kind = "article" if post else "website"
    head = [MARKER, f"<title>{escape(full_title)}</title>",
            f'<link rel="canonical" href="{escape(url)}">',
            f'<meta name="description" content="{escape(desc)}">',
            f'<meta property="og:type" content="{kind}">',
            f'<meta property="og:url" content="{escape(url)}">',
            '<meta name="twitter:card" content="summary_large_image">']
    for key, value in (("title", full_title), ("description", desc), ("image", image)):
        head.append(f'<meta property="og:{key}" content="{escape(value)}">')
        head.append(f'<meta name="twitter:{key}" content="{escape(value)}">')
    if post:
        data = {
            "@context": "https://schema.org", "@type": "BlogPosting",
            "headline": title, "description": desc, "url": url, "image": image,
            "datePublished": post["date"], "dateModified": post.get("updated") or post["date"],
            "author": {"@type": "Person", "name": "Cyinc", "url": BASE}, "inLanguage": "zh-CN",
        }
        encoded = json.dumps(data, ensure_ascii=False).replace("<", r"\u003c")
        head.append(f'<script id="cyinc-json-ld" type="application/ld+json">{encoded}</script>')
    preview = (
        '<noscript><style>#loading-screen{display:none}</style></noscript>'
        f'<div id="app"><main style="max-width:46rem;margin:auto;padding:2rem">'
        f'<h1>{escape(title)}</h1><p>{escape(desc)}</p>{body}</main></div>'
    )
    return template.replace("<div id=\"app\"></div>", preview).replace("</head>", "\n".join(head) + "\n</head>")


def render_index(root: Path, posts: list[dict]) -> None:
    template = (root / "index.html").read_text(encoding="utf-8")
    if '<div id="app"></div>' not in template or "</head>" not in template:
        raise ValueError("Missing Vue entry in deployed index")
    template = re.sub(r'<title>.*?</title>|<meta name="description"[^>]*>', "", template)
    # On case-insensitive development machines never reuse a legacy Content tree.
    destinations = {entry.name for entry in root.iterdir()}
    if "Content" in destinations and "content" not in destinations and (root / "content").exists():
        raise ValueError("Preview routes must be separate from Content/")
    if (root / "content").is_symlink() or (root / "tags").is_symlink():
        raise ValueError("Expected generated page directories")
    sitemap = ET.Element("urlset", xmlns="http://www.sitemaps.org/schemas/sitemap/0.9")
    feed = ET.Element("rss", version="2.0")
    channel = ET.SubElement(feed, "channel")
    for key, text in (("title", NAME), ("link", BASE), ("description", "Cyinc 的技术学习笔记"), ("language", "zh-CN")):
        ET.SubElement(channel, key).text = text

    def add_url(route, date=None):
        item = ET.SubElement(sitemap, "url")
        ET.SubElement(item, "loc").text = BASE + route
        if date:
            ET.SubElement(item, "lastmod").text = date

    for route in ("", "about/", "projects/", "changelog/"):
        add_url(route)

    pages = {}
    lists = {"archive/": ("归档", [])}
    for post in sorted(posts, key=lambda p: p["date"], reverse=True):
        pid = int(post["id"])
        route = f"content/{pid}/"
        title, date = post["title"], post["date"]
        desc = post.get("excerpt") or title
        link = BASE + route
        body = f'<p>{escape(date)}</p><a href="{BASE}archive/">浏览全部笔记</a>'
        pages[route] = _page(template, route, title, desc, body, post)
        row = f'<li><a href="{link}">{escape(title)}</a> · {escape(date)}</li>'
        lists["archive/"][1].append(row)
        for tag in set(post.get("tags") or []):
            if not re.fullmatch(r"[^/\\\x00-\x1f]{1,64}", tag) or tag.startswith("."):
                continue
            lists.setdefault(f"tags/{tag}/", (f"#{tag}", []))[1].append(row)
        add_url(route, post.get("updated") or date)
        item = ET.SubElement(channel, "item")
        for key, text in (("title", title), ("link", link), ("description", desc), ("category", post.get("category"))):
            ET.SubElement(item, key).text = text
        # Preserve the old identifier so existing readers do not get duplicate items.
        ET.SubElement(item, "guid", isPermaLink="true").text = link.rstrip("/")
        try:
            published = datetime.fromisoformat(date).replace(tzinfo=timezone.utc)
            ET.SubElement(item, "pubDate").text = format_datetime(published, usegmt=True)
        except ValueError:
            pass

    for path, (title, entries) in lists.items():
        route = quote(path)
        add_url(route)
        desc = f"{title} · 共 {len(entries)} 篇笔记"
        pages[path] = _page(template, route, title, desc, "<ol>" + "".join(entries) + "</ol>")

    targets = {root / path / "index.html" for path in pages}
    for path, text in pages.items():
        _write(root / path / "index.html", text)
    for name, tree in (("sitemap.xml", sitemap), ("feed.xml", feed)):
        ET.indent(tree)
        _write(root / name, ET.tostring(tree, encoding="utf-8", xml_declaration=True).decode() + "\n")

    # Retire only previews we generated. Never traverse runtime article files.
    for folder in ("content", "tags"):
        for preview in (root / folder).glob("*/index.html"):
            if preview not in targets and MARKER in preview.read_text(encoding="utf-8"):
                preview.unlink()
                if not any(preview.parent.iterdir()):
                    preview.parent.rmdir()


def refresh_index() -> None:
    from app.services.notes_paths import posts_json_path, site_data_root

    web = os.getenv("BLOG_INDEX_ROOT")
    if not web:
        return
    root = Path(web).resolve()
    if not site_data_root() or root == site_data_root():
        raise ValueError("Runtime data must be isolated from the web directory")
    with _lock:
        data = json.loads(posts_json_path().read_text(encoding="utf-8"))
        posts = data["posts"] if isinstance(data, dict) else data
        if not isinstance(posts, list):
            raise ValueError("Invalid catalog")
        render_index(root, posts)
        print(f"Blog index refreshed: {len(posts)} published notes")


if __name__ == "__main__":
    refresh_index()
