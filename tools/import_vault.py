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

CODE = re.compile(r"[;{}]\s*$|^\s*\d{1,2}\s*$|^\s*\d{1,2}\s+(#|void|int|char|unsigned|if|for|while|return|else|printf|strcpy|sprintf|strcmp|strlen|log_|memcpy|[{}*/]|[a-z_]+\s*\(|[a-z_]+\s*=|[a-z_]+\+\+)|^\s*(#include|#define|void |int |char |unsigned |return |\}|\{|for\s*\(|while\s*\(|if\s*\(|else\b|break;|[a-z_]+\([^)]*\);?\s*$)")

def reindent(code):
    if sum(1 for c in code if re.match(r"\s*\d{1,2}\b", c)) > len(code) // 2:
        return "\n".join(code)  # numbered listing: keep the paper's layout
    out, depth, hang = [], 0, False
    for c in code:
        t = c.strip()
        if t.startswith("}"): depth = max(0, depth - 1)
        out.append(("    " * (depth + (1 if hang and not t.startswith("{") else 0)) + t) if t else "")
        hang = bool(re.match(r"(if|for|while|else)\b.*\)\s*$|else\s*$", t)) and not t.endswith("{")
        depth += t.count("{") - t.count("}") + (1 if t.startswith("}") else 0)
        depth = max(0, depth)
    return "\n".join(out)

def blocks(prompt_html):
    """Re-flow PDF-wrapped question text: blank line = new paragraph; runs of code lines stay as code."""
    raw = re.sub(r"\(\s*[\d.]+\s*Marks?\s*\)\s*$", "", prompt_html.strip(), flags=re.I)
    lines = [html.unescape(re.sub(r"<[^>]+>", "", l)).rstrip() for l in re.split(r"<br\s*/?>", raw)]
    out, para, code = [], [], []
    def flush_p():
        if para: out.append({"t": "p", "x": " ".join(" ".join(para).split())}); para.clear()
    def flush_c():
        while code and not code[-1].strip(): code.pop()
        if code:
            if len([c for c in code if c.strip()]) >= 3: out.append({"t": "code", "x": reindent(code)})
            else: para.extend(code)
            code.clear()
    for l in lines:
        if not l.strip():
            if code: code.append(""); continue
            flush_p(); continue
        if CODE.search(l):
            flush_p(); code.append(l.rstrip()); continue
        flush_c()
        if para and re.match(r"\s*(•|-\s|\(?[ivx]{1,4}[.)]\s|\(?[a-hA-H][.)]\s|\d{1,2}[.)]\s|[A-Z][a-z]+( [a-z]+)?:\s)", l):
            flush_p()
        para.append(l.strip())
    flush_c(); flush_p()
    return out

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
            praw = re.search(r'<div class="prompt-text">(.*?)</div>', d, re.S).group(1)
            prompt = text(praw)
            qb = blocks(praw)
            sol = re.search(r'<div class="solution">(.*?)</div>\s*<div class="exam-note">', d, re.S).group(1)
            sol = re.sub(r'^\s*<div class="eyebrow">.*?</div>', "", sol, count=1, flags=re.S)
            note = re.search(r'<div class="exam-note">(.*?)</div>\s*</div>\s*$', d, re.S)
            qs.append({"n": qnum, "m": marks, "q": prompt, "qb": qb, "a": clean(sol), "tip": clean(note.group(1)) if note else ""})
        papers.append({"code": eyebrow, "title": title, "qs": qs})
    out = pathlib.Path(__file__).parent.parent / "data/solved.json"
    out.write_text(json.dumps(papers, ensure_ascii=False, indent=0))
    print(len(papers), "papers,", sum(len(p["qs"]) for p in papers), "answers →", out)

if __name__ == "__main__":
    main(sys.argv[1])
