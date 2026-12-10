#!/usr/bin/env python3
"""Build the static site: wrap src/*.html, generate pyq.html and glossary.html into the repo root."""
import html, json, re, pathlib, subprocess

ROOT = pathlib.Path(__file__).parent
PAGES = [("index", "Overview"), ("numericals", "Numericals"), ("diagrams", "Diagrams"),
         ("unit1", "Unit 1"), ("unit2", "Unit 2"), ("unit3", "Unit 3"), ("unit4", "Unit 4"), ("cases", "Case studies"),
         ("answers", "Answer templates"), ("pyq", "PYQ bank"), ("solved", "Solved PYQs"), ("glossary", "Diagrams + abbreviations")]

ABBR = {
 "SE": "Software Engineering", "ESA": "End Semester Assessment", "ISA": "In-Semester Assessment",
 "PYQ": "Previous Year Question", "SDLC": "Software Development Life Cycle", "SRS": "Software Requirements Specification",
 "RTM": "Requirements Traceability Matrix", "FR": "Functional Requirement", "NFR": "Non-Functional Requirement",
 "UML": "Unified Modeling Language", "PM": "Project Manager / Person-Months (in COCOMO)", "WBS": "Work Breakdown Structure",
 "RACI": "Responsible, Accountable, Consulted, Informed", "COCOMO": "COnstructive COst MOdel", "KLOC": "Kilo (thousand) Lines Of Code",
 "LOC": "Lines Of Code", "FP": "Function Points", "MVC": "Model–View–Controller", "SOA": "Service-Oriented Architecture",
 "ESB": "Enterprise Service Bus", "CBSE": "Component-Based Software Engineering", "API": "Application Programming Interface",
 "ABI": "Application Binary Interface", "DFD": "Data Flow Diagram", "CI": "Continuous Integration / Configuration Item (in SCM)",
 "CD": "Continuous Delivery / Continuous Deployment", "CI/CD": "Continuous Integration / Continuous Delivery (Deployment)",
 "SAST": "Static Application Security Testing", "DAST": "Dynamic Application Security Testing", "SBOM": "Software Bill Of Materials",
 "SCM": "Software Configuration Management", "CCB": "Change Control Board", "CR": "Change Request",
 "MTBF": "Mean Time Between Failures", "MTTR": "Mean Time To Repair (Recovery)", "MTTF": "Mean Time To Failure",
 "BVA": "Boundary Value Analysis", "EP": "Equivalence Partitioning", "DRE": "Defect Removal Efficiency",
 "UAT": "User Acceptance Testing", "STRIDE": "Spoofing, Tampering, Repudiation, Information disclosure, Denial of service, Elevation of privilege",
 "LINDDUN": "Linkability, Identifiability, Non-repudiation, Detectability, Disclosure of information, Unawareness, Non-compliance",
 "GPL": "GNU General Public License", "LGPL": "GNU Lesser General Public License", "MIT": "Massachusetts Institute of Technology (licence)",
 "BSD": "Berkeley Software Distribution (licence)", "ACM": "Association for Computing Machinery", "IEEE": "Institute of Electrical and Electronics Engineers",
 "ITIL": "Information Technology Infrastructure Library", "CMM": "Capability Maturity Model", "CMMI": "Capability Maturity Model Integration",
 "ETVX": "Entry, Task, Verification, eXit", "CFG": "Control Flow Graph", "CC": "Cyclomatic Complexity", "HLD": "High-Level Design",
 "LLD": "Low-Level Design", "UI": "User Interface", "UX": "User Experience", "DB": "Database", "AI": "Artificial Intelligence",
 "ML": "Machine Learning", "PR": "Pull Request", "QA": "Quality Assurance", "SQA": "Software Quality Assurance", "COQ": "Cost Of Quality",
 "PO": "Product Owner", "SM": "Scrum Master", "INVEST": "Independent, Negotiable, Valuable, Estimable, Small, Testable",
 "MoSCoW": "Must have, Should have, Could have, Won't have", "SMART": "Specific, Measurable, Achievable, Relevant, Time-bound",
 "DevOps": "Development + Operations", "DevSecOps": "Development + Security + Operations", "SecDLC": "Security Development Life Cycle",
 "SDL": "Security Development Lifecycle", "SRA": "Security Risk Assessment", "OSS": "Open-Source Software", "PbD": "Privacy by Design",
 "PII": "Personally Identifiable Information", "PHI": "Protected Health Information", "GDPR": "General Data Protection Regulation",
 "HIPAA": "Health Insurance Portability and Accountability Act", "DPDP": "Digital Personal Data Protection (Act, India)",
 "OWASP": "Open Worldwide Application Security Project", "CVE": "Common Vulnerabilities and Exposures", "SQL": "Structured Query Language",
 "XSS": "Cross-Site Scripting", "CSRF": "Cross-Site Request Forgery", "DoS": "Denial of Service", "DDoS": "Distributed Denial of Service",
 "ASan": "AddressSanitizer", "AFL": "American Fuzzy Lop (fuzzer)", "FCA": "Functional Configuration Audit", "PCA": "Physical Configuration Audit",
 "OSI": "Open Systems Interconnection", "TCP": "Transmission Control Protocol", "IP": "Internet Protocol / Intellectual Property",
 "HTTP": "HyperText Transfer Protocol", "HTTPS": "HTTP Secure", "REST": "REpresentational State Transfer", "JSON": "JavaScript Object Notation",
 "CSV": "Comma-Separated Values", "SLA": "Service Level Agreement", "SLO": "Service Level Objective", "KPI": "Key Performance Indicator",
 "CSI": "Continual Service Improvement", "PMLC": "Project Management Life Cycle", "IDE": "Integrated Development Environment",
 "VCS": "Version Control System", "OTA": "Over-The-Air (update)", "FDA": "Food and Drug Administration (US)", "IEC": "International Electrotechnical Commission",
 "ISO": "International Organization for Standardization", "DO-178C": "Software Considerations in Airborne Systems and Equipment Certification",
 "FAA": "Federal Aviation Administration", "EASA": "European Union Aviation Safety Agency", "FMEA": "Failure Mode and Effects Analysis",
 "PHA": "Preliminary Hazard Analysis", "RCA": "Root Cause Analysis", "TDD": "Test-Driven Development", "BDD": "Behaviour-Driven Development",
 "XP": "eXtreme Programming", "RAD": "Rapid Application Development", "MVP": "Minimum Viable Product", "PERT": "Program Evaluation and Review Technique",
 "CPM": "Critical Path Method", "EVM": "Earned Value Management", "SV": "Schedule Variance", "CV": "Cost Variance", "SPI": "Schedule Performance Index",
 "CPI": "Cost Performance Index", "PMI": "Project Management Institute", "PMBOK": "Project Management Body of Knowledge",
 "SaaS": "Software as a Service", "PaaS": "Platform as a Service", "IaaS": "Infrastructure as a Service", "VM": "Virtual Machine",
 "OS": "Operating System", "CPU": "Central Processing Unit", "RAM": "Random Access Memory", "IoT": "Internet of Things", "LLM": "Large Language Model",
 "NLP": "Natural Language Processing", "PC": "Personal Computer", "USB": "Universal Serial Bus", "GUI": "Graphical User Interface",
 "CLI": "Command-Line Interface", "QoS": "Quality of Service", "RPO": "Recovery Point Objective", "RTO": "Recovery Time Objective",
 "EOL": "End Of Life", "LTS": "Long-Term Support", "SemVer": "Semantic Versioning", "DAG": "Directed Acyclic Graph", "WCAG": "Web Content Accessibility Guidelines",
 "SUS": "System Usability Scale", "ROI": "Return On Investment", "TCO": "Total Cost of Ownership", "SOLID": "Single responsibility, Open–closed, Liskov substitution, Interface segregation, Dependency inversion",
 "DRY": "Don't Repeat Yourself", "KISS": "Keep It Simple, Stupid", "YAGNI": "You Aren't Gonna Need It", "GoF": "Gang of Four (design patterns book)",
 "ORM": "Object-Relational Mapping", "MCQ": "Multiple-Choice Question", "TC": "Test Case", "SUT": "System Under Test", "AUT": "Application Under Test",
 "ECU": "Electronic Control Unit", "PLC": "Programmable Logic Controller", "RTOS": "Real-Time Operating System", "SIL": "Safety Integrity Level / Software-In-the-Loop",
 "HIL": "Hardware-In-the-Loop", "MC/DC": "Modified Condition/Decision Coverage",
 "ID": "Identifier", "AMRS": "Aircraft Maintenance & Records System (Dec 2025 Set 2 scenario)",
 "NIPS": "The infusion-pump system in the Dec 2025 Set 1 scenario (the paper never expands it)",
 "MCS": "The pump's clinic/management server in the Dec 2025 Set 1 scenario (the paper never expands it)",
 "FCVS": "Flight Configuration Verification Service (Dec 2025 Set 2 scenario)", "TLS": "Transport Layer Security",
 "IT": "Information Technology", "EI": "External Input (FP)", "EO": "External Output (FP)", "EQ": "External inQuiry (FP)",
 "ILF": "Internal Logical File (FP)", "EIF": "External Interface File (FP)", "VW": "Volkswagen (emissions case)",
 "ITSM": "IT Service Management", "RMMM": "Risk Mitigation, Monitoring and Management", "PNR": "Passenger Name Record",
 "ACK": "Acknowledgement", "RE": "Requirements Engineering", "OO": "Object-Oriented", "CRM": "Customer Relationship Management",
 "SCA": "Software Composition Analysis", "GNU": "GNU's Not Unix", "SA": "Software Architecture / Share-Alike (Creative Commons)",
 "DBMS": "Database Management System", "ATM": "Automated Teller Machine", "IFPUG": "International Function Point Users Group",
 "BA": "Business Analyst", "NATO": "North Atlantic Treaty Organization (1968 SE conference)",
 "FLURPS": "Functionality, Localizability, Usability, Reliability, Performance, Supportability", "SMLC": "Software Maintenance Life Cycle",
 "FDD": "Feature-Driven Development", "DSDM": "Dynamic Systems Development Method", "RUP": "Rational Unified Process",
 "SMS": "Short Message Service", "GPS": "Global Positioning System", "COTS": "Commercial Off-The-Shelf", "MB": "Megabyte", "KB": "Kilobyte",
 "SAD": "Software Architecture Document", "WSDL": "Web Services Description Language", "ER": "Entity–Relationship",
 "IPC": "Inter-Process Communication", "SONAME": "Shared Object NAME (library ABI version)", "CM": "Configuration Management",
 "TOCTOU": "Time Of Check to Time Of Use", "SPDX": "Software Package Data Exchange", "SWID": "Software IDentification (tags)",
 "DNS": "Domain Name System", "CIA": "Confidentiality, Integrity, Availability", "RBAC": "Role-Based Access Control",
 "FTC": "Federal Trade Commission (US)", "COPPA": "Children's Online Privacy Protection Act", "FERPA": "Family Educational Rights and Privacy Act",
 "CCPA": "California Consumer Privacy Act", "EU": "European Union", "EHR": "Electronic Health Record", "DPIA": "Data Protection Impact Assessment",
 "UTC": "Coordinated Universal Time", "IFU": "Instructions For Use (medical device)", "US": "United States", "GCC": "GNU Compiler Collection",
 "PSF": "Python Software Foundation (licence)", "CLA": "Contributor Licence Agreement", "EULA": "End-User Licence Agreement",
 "GIF": "Graphics Interchange Format", "PNG": "Portable Network Graphics", "ZAP": "Zed Attack Proxy (OWASP)",
 "PCI": "Payment Card Industry", "DSS": "Data Security Standard", "PDF": "Portable Document Format", "MNC": "Multinational Corporation",
 "SCI": "Software Configuration Item", "SEI": "Software Engineering Institute (Carnegie Mellon)", "MS": "Microsoft",

 "SPM": "Software Project Management", "TELOS": "Technical, Economic, Legal, Operational, Schedule (feasibility)",
 "LLVM": "LLVM compiler infrastructure (originally Low Level Virtual Machine)", "AWS": "Amazon Web Services",
 "NUL": "Null character ('\\0')", "AR": "Augmented Reality", "DOT": "Department of Transportation (US)",
 "AECL": "Atomic Energy of Canada Limited (Therac-25 maker)", "SPS": "Stream Starts per Second (Netflix)",
 "SSL": "Secure Sockets Layer", "RFC": "Request For Comments", "NYSE": "New York Stock Exchange",
 "NASDAQ": "National Association of Securities Dealers Automated Quotations", "GDI": "Graphics Device Interface (Microsoft)",
 "NASA": "National Aeronautics and Space Administration", "AV": "Autonomous Vehicle", "URL": "Uniform Resource Locator",
 "CLS": "Continuous Linked Settlement (CLS Bank)", "CVE": "Common Vulnerabilities and Exposures", "OSS-Fuzz": None,
 "NULL": None, "IOrder": None, "IPayment": None,
}

MENU = [("index", "Overview"), ("numericals", "Numericals"), ("diagrams", "Diagrams"),
        ("Units", [("unit1", "Unit 1"), ("unit2", "Unit 2"), ("unit3", "Unit 3"), ("unit4", "Unit 4")]),
        ("cases", "Case studies"), ("answers", "Answers"),
        ("PYQs", [("pyq", "Question bank"), ("solved", "Solved PYQs")]),
        ("glossary", "Glossary")]

def NAV(cur):
    out = []
    for k, v in MENU:
        if isinstance(v, list):
            on = any(kk == cur for kk, _ in v)
            items = "".join(f'<a class="t{" on" if kk == cur else ""}" data-p="{kk}" href="{kk}.html">{html.escape(vv)}</a>' for kk, vv in v)
            out.append(f'<div class="dd{" on" if on else ""}"><button class="t ddb" type="button" aria-expanded="false">{html.escape(k)}'
                       f'<svg width="10" height="10" viewBox="0 0 10 10"><path d="M2 3.5 5 6.5 8 3.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>'
                       f'<div class="ddm">{items}</div></div>')
        else:
            out.append(f'<a class="t{" on" if k == cur else ""}" data-p="{k}" href="{k}.html">{html.escape(v)}</a>')
    return "".join(out)

def prevnext(key):
    i = [k for k, _ in PAGES].index(key); out = []
    if i > 0: k, v = PAGES[i - 1]; out.append(f'<a class="prev" href="{k}.html"><small>← Previous <kbd>[</kbd></small>{html.escape(v)}</a>')
    if i < len(PAGES) - 1: k, v = PAGES[i + 1]; out.append(f'<a class="next" href="{k}.html"><small>Next <kbd>]</kbd> →</small>{html.escape(v)}</a>')
    return '<nav class="pn">' + "".join(out) + "</nav>"

def shell(key, title, body, toc):
    return f"""<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{html.escape(title)} · SE ESA guide</title>
<script>try{{document.documentElement.dataset.theme=JSON.parse(localStorage.getItem('se-theme'))||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light')}}catch(e){{}}</script>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css" crossorigin="anonymous">
<script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js" crossorigin="anonymous"></script>
<script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/contrib/auto-render.min.js" crossorigin="anonymous"
 onload="window.SE_math&amp;&amp;SE_math()"></script>
<link rel="stylesheet" href="style.css"></head>
<body data-page="{key}"><div id="progress"></div>
<header class="top"><div class="in"><a class="brand" href="index.html">SE ESA guide</a><nav class="menu" id="menu" aria-label="Pages">{NAV(key)}</nav>
<div class="tools"><button class="openSearch" type="button" title="Search the whole site"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg> <span class="lbl">Search</span> <kbd>/</kbd></button><button id="themeBtn" type="button" title="Toggle dark mode"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg></button><button id="menuBtn" type="button" aria-label="Menu" aria-expanded="false"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button></div></div></header>
<div class="wrap"><nav class="toc"><button id="tocToggle" type="button">☰ On this page</button><b>On this page</b><div id="tocCount"></div><div class="tl">{toc}</div></nav><main>
{body}
{prevnext(key)}
<p class="foot">Unofficial study guide built from course slides, notes and past papers (UE24CS341A, Software Engineering). Check against your own slides. Shortcuts: <kbd>/</kbd> search · <kbd>[</kbd> <kbd>]</kbd> previous/next page · <kbd>Esc</kbd> close.</p>
</main></div>
<button id="toTop" type="button" title="Back to top">↑</button>
<div id="search" class="ov" hidden><div class="sbox" role="dialog" aria-label="Search"><input id="sq" type="search" placeholder="Search all pages…" autocomplete="off"><div id="sres"></div></div></div>
<div id="zoom" class="ov" hidden><button class="zclose" type="button" aria-label="Close">✕</button><div class="zin"></div></div>
<script src="diagrams.js"></script><script src="search-index.js"></script><script src="app.js"></script></body></html>
"""


# ---------- presentation polish (no wording changes) ----------
LABEL = re.compile(r"<b>[^<]{2,70}?:</b>")

def dotify(frag, min_items=3):
    """'<b>Label:</b> a · b · c' -> label + bullet list. Returns None if not a dot-list."""
    if frag.count(" · ") < min_items - 1 or "<ul" in frag or "<table" in frag: return None
    lead = ""
    m = re.match(r"\s*((?:<b>[^<]*</b>\s*(?:\([^)]*\))?\s*:?)|(?:[^<·]{1,80}?:))\s*(?=\S)", frag)
    if m and frag.find(" · ") > m.end(): lead, frag = m.group(1).strip(), frag[m.end():]
    items = [i.strip() for i in frag.split(" · ")]
    if any(len(i) == 0 for i in items): return None
    tail = ""
    mt = re.search(r"\.\s+(?=(?:<b>)?[A-Z\"])", items[-1])
    if mt and len(re.sub(r"<[^>]+>", "", items[-1][:mt.start()])) < 90:
        tail = items[-1][mt.end():].strip(); items[-1] = items[-1][:mt.start()]
    items = [i.rstrip(".").strip() if i.endswith(".") and not i.endswith("..") else i for i in items]
    short = " short" if max(len(re.sub(r"<[^>]+>", "", i)) for i in items) <= 48 else ""
    body = f'<ul class="dots{short}">' + "".join(f"<li>{i}</li>" for i in items) + "</ul>"
    return (f'<p class="lead-in">{lead}</p>' if lead else "") + body + (f"<p>{tail}</p>" if tail else "")

def split_labels(inner):
    """Long paragraph with several bold 'Label:' parts -> one point per label."""
    hits = [m.start() for m in LABEL.finditer(inner)]
    plain = re.sub(r"<[^>]+>", "", inner)
    if len(hits) < 2 or len(plain) < 200: return None
    head = inner[:hits[0]].strip()
    segs = [inner[a:b].strip() for a, b in zip(hits, hits[1:] + [len(inner)])]
    out = (f"<p>{head}</p>" if head else "") + '<ul class="kv">'
    for sg in segs:
        d = dotify(sg)
        out += f"<li>{d if d else sg}</li>"
    return out + "</ul>"

def polish(body):
    parts = re.split(r"(<pre.*?</pre>|<figure.*?</figure>|<script.*?</script>)", body, flags=re.S)
    for i in range(0, len(parts), 2):
        seg = parts[i]
        def fix_p(m):
            attrs, inner = m.group(1), m.group(2)
            if "lead" in attrs: return m.group(0)
            r = split_labels(inner) or dotify(inner)
            return r if r else m.group(0)
        seg = re.sub(r"<p([^>]*)>(.*?)</p>", fix_p, seg, flags=re.S)
        def fix_li(m):
            r = dotify(m.group(2), 4)
            return f"<li{m.group(1)}>{r}</li>" if r else m.group(0)
        seg = re.sub(r"<li([^>]*)>((?:(?!<li|</li>|<ul|<ol).)*?)</li>", fix_li, seg, flags=re.S)
        def fix_td(m):
            r = dotify(m.group(2), 4)
            return f"<td{m.group(1)}>{r}</td>" if r else m.group(0)
        seg = re.sub(r"<td([^>]*)>((?:(?!</td>).)*?)</td>", fix_td, seg, flags=re.S)
        def fix_box(m):
            open_, h, inner = m.group(1), m.group(2) or "", m.group(3)
            if "<div" in inner or inner.count("<br>") < 2: return m.group(0)
            lines = [l.strip() for l in inner.split("<br>") if l.strip()]
            return f'{open_}{h}<ul class="lines">' + "".join(f"<li>{dotify(l) or l}</li>" for l in lines) + "</ul></div>"
        seg = re.sub(r'(<div class="box[^"]*">)\s*(<span class="h">.*?</span>)?((?:(?!<div|</div>).)*?)</div>', fix_box, seg, flags=re.S)
        def fix_box1(m):
            open_, h, inner = m.group(1), m.group(2) or "", m.group(3)
            r = split_labels(inner) or dotify(inner)
            return f"{open_}{h}{r}</div>" if r else m.group(0)
        seg = re.sub(r'(<div class="box[^"]*">)\s*(<span class="h">.*?</span>)?((?:(?!<div|</div>|<ul|<p|<br>).)*?)</div>', fix_box1, seg, flags=re.S)
        parts[i] = seg
    return "".join(parts)

def short_label(t):
    if len(t) <= 46: return t
    if ": " in t[:60]: t = t.split(": ")[0]
    return t if len(t) <= 52 else t[:50].rsplit(" ", 1)[0] + "…"

def make_toc(body):
    out = []
    for lvl, hid, txt in re.findall(r'<h([23]) id="([^"]+)"[^>]*>(.*?)</h\1>', body, re.S):
        t = html.unescape(re.sub(r"<[^>]+>", "", txt)).strip()
        out.append(f'<a{" class=\"sub\"" if lvl == "3" else ""} href="#{hid}" title="{html.escape(t)}">{html.escape(short_label(t))}</a>')
    return "".join(out)

def text_of(body):
    b = re.sub(r"<(script|style)[^>]*>.*?</\1>", " ", body, flags=re.S)
    return html.unescape(re.sub(r"<[^>]+>", " ", b))

# ---------- PYQ page ----------
def build_pyq():
    lines = (ROOT / "data/questions.txt").read_text().splitlines()
    papers, cur = [], None
    for ln in lines:
        if ln.startswith("#####"):
            cur = {"name": ln[5:].strip().split(" ", 2)[-1], "qs": []}; papers.append(cur)
        elif ln.strip() and cur:
            cur["qs"].append(ln.strip())
    body = ['<!--title: PYQ bank-->', '<h1 id="top">Past-paper question bank</h1>',
            f'<p class="lead">All {sum(len(p["qs"]) for p in papers)} questions from {len(papers)} papers, newest first. '
            'Type to search; the unit buttons filter by question number (Q1→U1 … Q4→U4, Q5 = U4/old syllabus), which is how the papers are laid out.</p>',
            '<div class="filter"><input id="qf" placeholder="Search e.g. cyclomatic, RTM, COCOMO, STRIDE…">'
            + "".join(f'<button data-u="{u}"{" class=\"on\"" if u == "all" else ""}>{"All" if u == "all" else "Unit " + u}</button>' for u in ["all", "1", "2", "3", "4"])
            + '<span id="qc"></span></div>']
    for i, p in enumerate(papers):
        body.append(f'<h2 id="p{i+1}">{html.escape(p["name"])}</h2>')
        for q in p["qs"]:
            m = re.match(r"(\d+)", q); u = str(min(int(m.group(1)), 4)) if m else "all"
            mk = re.search(r"\(([\d.]+) ?Marks?\)\s*$", q, re.I)
            qtxt = q[:mk.start()].strip() if mk else q
            body.append(f'<div class="q" data-u="{u}"><span class="qt">{html.escape(qtxt)}</span>' + (f'<span class="m">{mk.group(1).rstrip("0").rstrip(".")} m</span>' if mk else "") + '</div>')
    body.append("""<script>
(function(){const f=document.getElementById('qf'),c=document.getElementById('qc');let u='all';
function run(){const t=f.value.toLowerCase().trim();let n=0;document.querySelectorAll('.q').forEach(q=>{
const ok=(u==='all'||q.dataset.u===u)&&(!t||q.textContent.toLowerCase().includes(t));q.style.display=ok?'':'none';if(ok)n++});
document.querySelectorAll('main h2').forEach(h=>{let e=h.nextElementSibling,v=false;while(e&&e.tagName!=='H2'){if(e.classList.contains('q')&&e.style.display!=='none')v=true;e=e.nextElementSibling}h.style.display=v?'':'none'});
c.textContent=n+' shown'}
f.addEventListener('input',run);document.querySelectorAll('.filter button').forEach(b=>b.onclick=()=>{u=b.dataset.u;
document.querySelectorAll('.filter button').forEach(x=>x.classList.toggle('on',x===b));run()});run()})();
</script>""")
    return "\n".join(body)

# ---------- solved PYQs ----------
def build_solved():
    papers = json.loads((ROOT / "data/solved.json").read_text())
    tip = papers[0]["qs"][0]["tip"] if papers and papers[0]["qs"] else ""
    total = sum(len(p["qs"]) for p in papers)
    body = ['<!--title: Solved PYQs-->', '<h1 id="top">Solved past papers</h1>',
            f'<p class="lead">All {total} questions from the {len(papers)} papers, each with a worked model answer sized to its marks. '
            'Answers start hidden so you can test yourself: read the question, plan your answer, then open it.</p>']
    if tip:
        body.append('<div class="box tip"><span class="h">Presenting any answer</span>' + re.sub(r"^<p><strong>Exam presentation tip:</strong>\s*", "<p>", tip) + '</div>')
    body.append('<div class="filter"><input id="sf" placeholder="Search questions and answers…">'
                + "".join(f'<button data-u="{u}"{" class=\"on\"" if u == "all" else ""}>{"All" if u == "all" else "Unit " + u}</button>' for u in ["all", "1", "2", "3", "4"])
                + '<button id="sx" type="button">Open all</button><span id="sc"></span></div>')
    for i, p in enumerate(papers, 1):
        code = p["code"].split("·")[-1].strip()
        body.append(f'<h2 id="s{i}">{html.escape(code)} {html.escape(p["title"])}</h2>')
        for q in p["qs"]:
            m = re.match(r"(\d+)", q["n"]); u = str(min(int(m.group(1)), 4)) if m else "all"
            mk = re.sub(r"\s*marks?$", "", q["m"], flags=re.I)
            qb = [dict(b) for b in q.get("qb") or [{"t": "p", "x": q["q"]}]]
            if qb and qb[0]["t"] == "p" and qb[0]["x"].startswith(q["n"]): qb[0]["x"] = qb[0]["x"][len(q["n"]):].strip()
            first = next((b["x"] for b in qb if b["t"] == "p"), "")
            prev = first if len(first) <= 170 else first[:165].rsplit(" ", 1)[0] + "…"
            qhtml = []
            for b in qb:
                if b["t"] == "code": qhtml.append(f'<pre><code>{html.escape(b["x"])}</code></pre>')
                else:
                    t = html.escape(b["x"]); d = dotify(t, 3)
                    qhtml.append(d if d else f"<p>{t}</p>")
            body.append(f'<details class="sq" data-u="{u}"><summary><span class="qn">{html.escape(q["n"].rstrip("."))}</span>'
                        f'<span class="qt">{html.escape(prev)}</span><span class="m">{html.escape(mk)} marks</span></summary>'
                        f'<div class="qfull"><span class="slbl">Question</span>{"".join(qhtml)}</div>'
                        f'<div class="ans"><span class="slbl">Model answer</span>{q["a"]}</div></details>')
    body.append("""<script>
(function(){const f=document.getElementById('sf'),c=document.getElementById('sc'),x=document.getElementById('sx');let u='all';
const items=[...document.querySelectorAll('details.sq')];
function run(){const t=f.value.toLowerCase().trim();let n=0;items.forEach(q=>{
const ok=(u==='all'||q.dataset.u===u)&&(!t||q.textContent.toLowerCase().includes(t));q.style.display=ok?'':'none';if(ok)n++});
document.querySelectorAll('main h2[id^=s]').forEach(h=>{let e=h.nextElementSibling,v=false;while(e&&e.tagName!=='H2'){if(e.classList.contains('sq')&&e.style.display!=='none')v=true;e=e.nextElementSibling}h.style.display=v?'':'none'});
c.textContent=n+' shown'}
f.addEventListener('input',run);document.querySelectorAll('.filter button[data-u]').forEach(b=>b.onclick=()=>{u=b.dataset.u;
document.querySelectorAll('.filter button[data-u]').forEach(y=>y.classList.toggle('on',y===b));run()});
x.onclick=()=>{const vis=items.filter(q=>q.style.display!=='none');const open=vis.some(q=>!q.open);vis.forEach(q=>q.open=open);x.textContent=open?'Close all':'Open all'};run()})();
</script>""")
    return "\n".join(body)

# ---------- main ----------
def main():
    dg = json.loads((ROOT / "tools/dg.json").read_text()) if (ROOT / "tools/dg.json").exists() else {}
    bodies = {}
    for key, _ in PAGES:
        if key in ("pyq", "solved", "glossary"): continue
        bodies[key] = polish((ROOT / f"src/{key}.html").read_text())
    bodies["pyq"] = build_pyq()
    bodies["solved"] = build_solved()

    # give every diagram figure a stable id, and collect them in order
    diagrams, seen_dg = [], {}
    for key, _ in PAGES:
        if key not in bodies: continue
        def tag(m, key=key):
            name = m.group(1); seen_dg[name] = seen_dg.get(name, 0) + 1
            fid = f"fig-{name}" + (f"-{seen_dg[name]}" if seen_dg[name] > 1 else "")
            return f'<figure class="dg" id="{fid}" data-dg="{name}"'
        bodies[key] = re.sub(r'<figure class="dg" data-dg="([A-Za-z0-9_]+)"', tag, bodies[key])
        for fid, name, inner in re.findall(r'<figure class="dg" id="([^"]+)" data-dg="([^"]+)"[^>]*>(.*?)</figure>', bodies[key], re.S):
            cap = re.search(r"<figcaption>(.*?)</figcaption>", inner, re.S)
            diagrams.append((key, fid, name, dg.get(name, {}).get("title", name), html.unescape(re.sub(r"<[^>]+>", "", cap.group(1))).strip() if cap else ""))

    # abbreviations in order of first appearance across pages (page order)
    first, unknown = {}, {}
    tok_re = re.compile(r"(?<![\w/.-])(CI/CD|MC/DC|DO-178C|[A-Z][a-z]?[A-Z][A-Za-z0-9]*|[A-Z]{2,}[0-9]*)(?![\w-])")
    for key, label in PAGES:
        if key not in bodies: continue
        for m in tok_re.finditer(text_of(bodies[key])):
            t = m.group(1)
            if t in ABBR:
                if ABBR[t] and t not in first: first[t] = (key, label)
            elif re.fullmatch(r"[A-Z]{2,6}", t):
                unknown[t] = unknown.get(t, 0) + 1
    gl = ['<!--title: Diagrams + abbreviations-->', '<h1 id="top">Every diagram and abbreviation, in order of appearance</h1>',
          '<p class="lead">Ordered by first appearance as you read the site tab by tab (Overview → Numericals → Diagrams → Units → Answers → PYQ bank). Click a diagram to jump to it.</p>',
          f'<h2 id="dgs">Diagrams ({len(diagrams)})</h2><div class="tw"><table><tr><th>#</th><th>Diagram</th><th>Where</th><th>Caption / what to remember</th></tr>']
    lab = dict(PAGES)
    uniq, also = {}, {}
    for key, fid, name, title, cap in diagrams:
        if name in uniq: also[name].append((key, fid))
        else: uniq[name] = (key, fid, name, title, cap); also[name] = []
    gl[-1] = gl[-1].replace(f"({len(diagrams)})", f"({len(uniq)} unique)").replace("<th>Where</th>", "<th>First seen</th>")
    for i, (key, fid, name, title, cap) in enumerate(uniq.values(), 1):
        if also[name]: cap = cap + " · also in: " + ", ".join(lab[k] for k, _ in also[name])
        gl.append(f'<tr><td>{i}</td><td><a href="{key}.html#{fid}">{html.escape(title)}</a></td><td>{html.escape(lab[key])}</td><td>{html.escape(cap)}</td></tr>')
    gl.append(f'</table></div><h2 id="abbr">Abbreviations ({len(first)})</h2><div class="filter"><input id="af" placeholder="Filter abbreviations…"></div>'
              '<div class="tw"><table id="at"><tr><th>#</th><th>Abbreviation</th><th>Full form</th><th>First seen</th></tr>')
    for i, (t, (key, label)) in enumerate(first.items(), 1):
        gl.append(f'<tr><td>{i}</td><td><b>{html.escape(t)}</b></td><td>{html.escape(ABBR[t])}</td><td><a href="{key}.html">{html.escape(label)}</a></td></tr>')
    gl.append("</table></div><script>document.getElementById('af').oninput=e=>{const t=e.target.value.toLowerCase();"
              "document.querySelectorAll('#at tr').forEach((r,i)=>{if(i)r.style.display=r.textContent.toLowerCase().includes(t)?'':'none'})}</script>")
    bodies["glossary"] = "\n".join(gl)

    index, secs = [], {}
    for key, label in PAGES:
        body = bodies[key]
        secs[key] = re.findall(r'<h2 id="([^"]+)"', body)
        parts = re.split(r'(<h[23] id="[^"]+"[^>]*>.*?</h[23]>)', body, flags=re.S)
        cur = None
        for part in parts:
            m = re.match(r'<h([23]) id="([^"]+)"[^>]*>(.*?)</h[23]>', part, re.S)
            if m:
                cur = {"p": key, "l": label, "id": m.group(2), "lvl": int(m.group(1)),
                       "h": " ".join(html.unescape(re.sub(r"<[^>]+>", "", m.group(3))).split()), "t": ""}
                index.append(cur)
            elif cur is not None:
                t = re.sub(r"<script.*?</script>", " ", part, flags=re.S)
                t = re.sub(r'<figure class="dg"[^>]*data-dg="([^"]+)"', lambda mm: " " + dg.get(mm.group(1), {}).get("text", "") + " <x", t)
                cur["t"] += " " + " ".join(html.unescape(re.sub(r"<[^>]+>", " ", t)).split())
    def unlatex(t):
        t = re.sub(r"\\[\(\)\[\]]", " ", t)
        t = re.sub(r"\\(?:dfrac|frac)\{([^{}]*)\}\{([^{}]*)\}", r"\1 / \2", t)
        t = re.sub(r"\\(?:text|mathrm)\{([^{}]*)\}", r"\1", t)
        t = t.replace("\\times", "×").replace("\\cdot", "·").replace("\\lambda", "λ").replace("\\sum", "Σ").replace("\\log", "log").replace("\\quad", " ")
        t = re.sub(r"\\[a-zA-Z]+", " ", t).replace("{", "").replace("}", "")
        return " ".join(t.split())
    for r in index: r["t"] = unlatex(r["t"].strip()); r["h"] = unlatex(r["h"])
    (ROOT / "search-index.js").write_text("window.SE_INDEX=" + json.dumps(index, ensure_ascii=False, separators=(",", ":")) +
                                          ";window.SE_SECTIONS=" + json.dumps({k: v for k, v in secs.items() if k not in ("pyq", "solved", "glossary")}) + ";")
    for key, label in PAGES:
        body = bodies[key]
        m = re.match(r"\s*<!--title:\s*(.*?)-->", body)
        title = m.group(1) if m else label
        kick = {"index": "UE24CS341A · Software Engineering"}.get(key, label)
        body = re.sub(r'(<h1[^>]*>.*?</h1>\s*(?:<p class="lead">.*?</p>)?)', lambda mm: f'<header class="hero"><span class="kicker">{html.escape(kick)}</span>{mm.group(1)}</header>', body, count=1, flags=re.S)
        (ROOT / f"{key}.html").write_text(shell(key, title, body, make_toc(body)))
    print(f"built {len(PAGES)} pages · {len(diagrams)} diagram figures ({len(set(d[2] for d in diagrams))} unique) · {len(first)} abbreviations")
    if unknown:
        print("UNKNOWN caps tokens:", " ".join(f"{k}({v})" for k, v in sorted(unknown.items(), key=lambda x: -x[1])))

if __name__ == "__main__":
    main()
