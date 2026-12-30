import json
import re
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from xml.etree import ElementTree as ET

from app.services.blog_index import BASE, render_index
from app.services.notes_markdown import markdown_to_html


class BlogIndexTest(unittest.TestCase):
    def test_publish_update_and_unpublish(self):
        with TemporaryDirectory() as temp:
            root = Path(temp)
            template = (
                '<head><title>Blog</title><meta name="description" content="test">'
                '<script src="/myweb/assets/current.js"></script></head><div id="app"></div>'
            )
            (root / "index.html").write_text(template, encoding="utf-8")
            post = {
                "id": 49, "date": "2026-07-30", "title": "Vue & Canvas",
                "excerpt": "</script><b>test</b>", "tags": ["前端", "../bad"],
            }
            render_index(root, [post])
            preview = root / "content/49/index.html"
            source = preview.read_text(encoding="utf-8")
            self.assertEqual(source.count("<title>"), 1)
            self.assertIn("/myweb/assets/current.js", source)
            self.assertIn("Vue &amp; Canvas", source)
            self.assertNotIn(post["excerpt"], source)
            ld = re.search(r'application/ld\+json">(.*?)</script>', source)
            self.assertEqual(json.loads(ld.group(1))["description"], post["excerpt"])
            self.assertTrue((root / "tags/前端/index.html").is_file())
            self.assertFalse((root / "bad").exists())
            self.assertFalse((root / "data/posts.json").exists())
            self.assertEqual(ET.parse(root / "feed.xml").findtext(".//item/title"), post["title"])
            urls = [node.text for node in ET.parse(root / "sitemap.xml").findall(".//{*}loc")]
            self.assertIn(BASE + "content/49/", urls)

            render_index(root, [dict(post, title="Edited")])
            self.assertIn("Edited", preview.read_text(encoding="utf-8"))
            render_index(root, [])
            self.assertFalse(preview.exists())
            self.assertFalse((root / "tags/前端/index.html").exists())
            self.assertIsNone(ET.parse(root / "feed.xml").find(".//item"))
            self.assertNotIn("Edited", (root / "archive/index.html").read_text(encoding="utf-8"))
            self.assertEqual((root / "index.html").read_text(encoding="utf-8"), template)

    def test_heading_levels_outside_code(self):
        rendered = markdown_to_html("#### Four\n##### Five\n###### Six\n```\n#### Code\n```")
        for level, text in [(4, "Four"), (5, "Five"), (6, "Six")]:
            self.assertIn(f"<h{level}>{text}</h{level}>", rendered)
        self.assertIn("#### Code", rendered)
