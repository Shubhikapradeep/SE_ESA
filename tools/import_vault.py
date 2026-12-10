#!/usr/bin/env python3
"""Import model answers from the PYQ solution-vault HTML into data/solved.json (sanitised).
Usage: python3 -I tools/import_vault.py /path/to/Software_Engineering_PESU_PYQ_Solution_Vault.html"""
import html, json, re, sys, pathlib
from html.parser import HTMLParser

ALLOWED = {"p", "ol", "ul", "li", "strong", "b", "em", "i", "table", "thead", "tbody", "tr", "th", "td",
           "code", "pre", "br", "h4", "h5", "h6", "sup", "sub", "blockquote", "div", "span", "hr"}
VOID = {"br", "hr"}
KEEP_CLASS = {"math-block"}

class Clean(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=False); self.out = []; self.skip = 0
    def handle_starttag(self, tag, attrs):
        if tag in ("script", "style", "button"): self.skip += 1; return
        if self.skip or tag not in ALLOWED: return
        a = dict(attrs); extra = ""
        cls = [c for c in (a.get("class") or "").split() if c in KEEP_CLASS or c.startswith("language-")]
        if cls: extra += f' class="{" ".join(cls)}"'
        if tag in ("td", "th") and "text-align:right" in (a.get("style") or ""): extra += ' class="num"'
        self.out.append(f"<{tag}{extra}>")
    def handle_endtag(self, tag):
        if tag in ("script", "style", "button"): self.skip = max(0, self.skip - 1); return
        if self.skip or tag not in ALLOWED or tag in VOID: return
        self.out.append(f"</{tag}>")
    def handle_data(self, d):
        if not self.skip: self.out.append(html.escape(d, quote=False))
    def handle_entityref(self, n):
        if not self.skip: self.out.append(f"&{n};")
    def handle_charref(self, n):
        if not self.skip: self.out.append(f"&#{n};")

def clean(fragment):
    c = Clean(); c.feed(fragment); c.close(); return "".join(c.out).strip()

def text(fragment):
    return " ".join(html.unescape(re.sub(r"<[^>]+>", " ", fragment.replace("<br/>", " ").replace("<br>", " "))).split())

def main(src):
    s = pathlib.Path(src).read_text(encoding="utf-8", errors="ignore")
    papers = []
    for sec in re.findall(r'<section class="paper"[^>]*>(.*?)</section>', s, re.S):
        eyebrow = text(re.search(r'<div class="eyebrow">(.*?)</div>', sec, re.S).group(1))
        title = text(re.search(r"<h2>(.*?)</h2>", sec, re.S).group(1))
        qs = []
        for d in re.findall(r'<details class="question"[^>]*>(.*?)</details>', sec, re.S):
            qnum = text(re.search(r'<span class="qnum">(.*?)</span>', d, re.S).group(1))
            marks = text(re.search(r'<span class="mark-pill">(.*?)</span>', d, re.S).group(1))
            prompt = text(re.search(r'<div class="prompt-text">(.*?)</div>', d, re.S).group(1))
            sol = re.search(r'<div class="solution">(.*?)</div>\s*<div class="exam-note">', d, re.S).group(1)
            sol = re.sub(r'^\s*<div class="eyebrow">.*?</div>', "", sol, count=1, flags=re.S)
            note = re.search(r'<div class="exam-note">(.*?)</div>\s*</div>\s*$', d, re.S)
            qs.append({"n": qnum, "m": marks, "q": prompt, "a": clean(sol), "tip": clean(note.group(1)) if note else ""})
        papers.append({"code": eyebrow, "title": title, "qs": qs})
    out = pathlib.Path(__file__).parent.parent / "data/solved.json"
    out.write_text(json.dumps(papers, ensure_ascii=False, indent=0))
    print(len(papers), "papers,", sum(len(p["qs"]) for p in papers), "answers →", out)

if __name__ == "__main__":
    main(sys.argv[1])
