#!/usr/bin/env python3
"""Build network.json, 09-roster.md and atlas.html from atlas_data.py.

Usage:  python3 greatness/tools/build_atlas.py
"""
import json
import math
import os
import sys
from collections import Counter, defaultdict

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import atlas_data as D  # noqa: E402

GROUPS = ["Natural sciences", "Math & computing", "Investing", "Business", "Arts & letters",
          "Sport & games", "Statecraft & movements", "Mind & social sciences"]
GROUP_OF_DOMAIN = {
    "Physics": 0, "Life & Earth Sciences": 0, "Math & Computing": 1, "Investing": 2,
    "Business & Management": 3, "Arts & Music": 4, "Literature": 4, "Sport & Games": 5,
    "Statecraft & Movements": 6, "Mind & Social Sciences": 7,
}
ARCH = {"1": "Conceptual Prodigy", "2": "Experimental Grinder", "3": "Systems Architect", "4": "Synthesizer",
        "5": "Contrarian Bettor", "6": "Performer-Competitor", "7": "Moral Mobilizer", "8": "Lone Deep Diver",
        "C": "Cautionary case", "R": "Researcher of greatness"}
EDGE_LABEL = {"mentor": "trained / mentored", "influence": "influenced", "collab": "collaborated with",
              "member": "member of", "rival": "rival of", "studied": "studied", "counter": "counter-example to",
              "family": "family", "parallel": "independent parallel"}
# Three different kinds of line, which must never be pooled in a headline statistic:
#   documented  - a historical relationship with a source (trained, influenced, worked with, studied, rivalry...)
#   membership  - my assignment of a person to a scene or institution they passed through
#   analogy     - a parallel I drew between two people; it is a teaching device, not a claim of contact or influence
DOC_TYPES = {"mentor", "influence", "collab", "studied", "rival", "counter", "family"}
EDGE_CLASS = {t: "documented" for t in DOC_TYPES}
EDGE_CLASS.update(member="membership", parallel="analogy")

SURPRISES = [
    ("Information theory taught a card counter to size bets", ["shannon", "jkelly", "thorp", "taleb"]),
    ("A philosophy of science became a famous trade", ["popper", "soros", "druckenmiller", "s_quantum"]),
    ("A citation index for scientists inspired Google", ["garfield", "pagebrin", "s_google", "barabasi"]),
    ("Toyota learned from an American statistician", ["shewhart", "deming", "s_toyota", "ohno", "toyoda", "ford"]),
    ("Silicon Valley's worst manager seeded Silicon Valley", ["shockley", "noyce", "moore", "s_fairchild", "s_intel", "grove", "rock"]),
    ("Three unfashionable bets met in 2012", ["hinton", "feifeili", "huang", "sutskever", "s_alexnet"]),
    ("One school culture, many giants", ["s_budapest", "vonneumann", "wigner", "szilard", "teller", "erdos", "soros", "grove", "kariko", "jpolgar"]),
    ("The Matthew effect's author, his collaborator-wife, and the fund his son co-founded", ["rkmerton", "zuckerman", "rcmerton", "samuelson", "s_ltcm"]),
    ("The greatest stock picker bet on the index", ["samuelson", "bogle", "buffett", "s_vanguard", "graham"]),
    ("An economist, a novelist and a poet shared a scene", ["keynes", "s_bloom", "woolf", "eliot", "pound"]),
]


def build_graph():
    people = {}
    for row in D.PEOPLE:
        pid, name, years, domain, arch, method, psyche, shadow, tags = row
        assert pid not in people, f"duplicate id {pid}"
        assert domain in GROUP_OF_DOMAIN, f"bad domain {domain} for {pid}"
        for t in tags:
            assert t in D.PRINCIPLES, f"bad tag {t} for {pid}"
        people[pid] = dict(id=pid, name=name, years=years, domain=domain, group=GROUP_OF_DOMAIN[domain],
                           kind="person", arch=arch, method=method, psyche=psyche, shadow=shadow, tags=tags)
    for sid, name, years, note in D.SCENES:
        assert sid not in people, f"duplicate id {sid}"
        people[sid] = dict(id=sid, name=name, years=years, domain="Scene / institution", group=-1,
                           kind="scene", arch="", method=note, psyche="", shadow="", tags=[])
    seen = set()
    edges = []
    for s, t, typ, label in D.EDGES:
        assert s in people, f"unknown edge source {s}"
        assert t in people, f"unknown edge target {t}"
        assert typ in EDGE_LABEL, f"bad edge type {typ}"
        key = (s, t, typ)
        if key in seen:
            continue
        seen.add(key)
        edges.append(dict(s=s, t=t, type=typ, label=label))
    return people, edges


def layout(people, edges, iters=700, seed=7):
    ids = list(people)
    idx = {k: i for i, k in enumerate(ids)}
    n = len(ids)
    rng = np.random.default_rng(seed)
    # anchors for the 8 groups on an ellipse
    anchors = np.array([[math.cos(2 * math.pi * g / 8 - math.pi / 2) * 1.0,
                         math.sin(2 * math.pi * g / 8 - math.pi / 2) * 0.78] for g in range(8)])
    groups = np.array([people[k]["group"] for k in ids])
    pos = np.zeros((n, 2))
    for i, g in enumerate(groups):
        base = anchors[g] if g >= 0 else np.zeros(2)
        pos[i] = base * 0.9 + rng.normal(0, 0.12, 2)
    E = np.array([[idx[e["s"]], idx[e["t"]]] for e in edges])
    w = np.array([0.6 if e["type"] == "member" else 1.0 for e in edges])
    k = 0.085
    temp = 0.06
    for it in range(iters):
        delta = pos[:, None, :] - pos[None, :, :]
        dist2 = (delta ** 2).sum(-1) + 1e-4
        rep = (k * k / dist2)[:, :, None] * delta
        disp = rep.sum(1)
        d = pos[E[:, 0]] - pos[E[:, 1]]
        dl = np.sqrt((d ** 2).sum(-1)) + 1e-6
        f = (dl ** 2 / k)[:, None] * (d / dl[:, None]) * w[:, None]
        np.add.at(disp, E[:, 0], -f)
        np.add.at(disp, E[:, 1], f)
        for i, g in enumerate(groups):
            if g >= 0:
                disp[i] += (anchors[g] * 0.95 - pos[i]) * 0.9
            else:
                disp[i] += (-pos[i]) * 0.15
        length = np.sqrt((disp ** 2).sum(-1)) + 1e-9
        step = np.minimum(length, temp)
        pos += disp / length[:, None] * step[:, None]
        temp = max(0.004, temp * 0.994)
    # normalize to a 1000 x 720 box with margin
    W, H, M = 1000.0, 720.0, 40.0
    mn, mx = pos.min(0), pos.max(0)
    scale = min((W - 2 * M) / (mx[0] - mn[0]), (H - 2 * M) / (mx[1] - mn[1]))
    out = {}
    for i, key in enumerate(ids):
        x = M + (pos[i, 0] - mn[0]) * scale + ((W - 2 * M) - (mx[0] - mn[0]) * scale) / 2
        y = M + (pos[i, 1] - mn[1]) * scale + ((H - 2 * M) - (mx[1] - mn[1]) * scale) / 2
        out[key] = (round(x, 1), round(y, 1))
    return out


def stats(people, edges):
    nbr = defaultdict(set)
    for e in edges:
        nbr[e["s"]].add(e["t"])
        nbr[e["t"]].add(e["s"])
    deg = {k: len(nbr[k]) for k in people}
    hubs = sorted(people, key=lambda k: (-deg[k], people[k]["name"]))[:20]
    bridges = []
    for k in people:
        gs = {people[m]["group"] for m in nbr[k] if people[m]["group"] >= 0}
        if people[k]["group"] >= 0:
            gs.add(people[k]["group"])
        bridges.append((len(gs), deg[k], k))
    bridges.sort(key=lambda x: (-x[0], -x[1], people[x[2]]["name"]))
    tag_by_group = defaultdict(Counter)
    for k, p in people.items():
        for t in p["tags"]:
            tag_by_group[t][p["group"]] += 1
    isolated = [k for k in people if deg[k] == 0 and people[k]["kind"] == "person"]
    etypes = Counter(e["type"] for e in edges)
    eclass = Counter(EDGE_CLASS[e["type"]] for e in edges)
    # Documented links only: the statistic that does not depend on how I grouped people into scenes
    # or which analogies I chose to draw.
    dn = defaultdict(set)
    for e in edges:
        if e["type"] in DOC_TYPES:
            dn[e["s"]].add(e["t"])
            dn[e["t"]].add(e["s"])
    ddeg = {k: len(dn[k]) for k in people}
    persons = [k for k in people if people[k]["kind"] == "person"]
    pdeg = sorted(ddeg[k] for k in persons)
    median_ddeg = pdeg[len(pdeg) // 2] if len(pdeg) % 2 else (pdeg[len(pdeg) // 2 - 1] + pdeg[len(pdeg) // 2]) / 2
    people_hubs = sorted(persons, key=lambda k: (-ddeg[k], people[k]["name"]))[:15]
    members = defaultdict(set)
    for e in edges:
        if e["type"] == "member":
            sc = e["t"] if people[e["t"]]["kind"] == "scene" else e["s"]
            pe = e["s"] if sc == e["t"] else e["t"]
            members[sc].add(pe)
    scene_rank = sorted([k for k in people if people[k]["kind"] == "scene"],
                        key=lambda k: (-len(members[k]), people[k]["name"]))
    doc_bridges = []
    for k in persons:
        gs = {people[m]["group"] for m in dn[k] if people[m]["group"] >= 0} | {people[k]["group"]}
        doc_bridges.append((len(gs), ddeg[k], k))
    doc_bridges.sort(key=lambda x: (-x[0], -x[1], people[x[2]]["name"]))
    no_doc = sorted((k for k in persons if ddeg[k] == 0), key=lambda k: people[k]["name"])
    studied_only = Counter()
    for e in edges:
        if e["type"] == "studied":
            studied_only[e["t"]] += 1
    return dict(nbr=nbr, deg=deg, hubs=hubs, bridges=bridges[:15], tag_by_group=tag_by_group,
                isolated=isolated, etypes=etypes, eclass=eclass, ddeg=ddeg, dn=dn, median_ddeg=median_ddeg,
                people_hubs=people_hubs, members=members, scene_rank=scene_rank,
                doc_bridges=doc_bridges[:12], no_doc=no_doc, studied_in=studied_only,
                n_persons=len(persons), le1=sum(1 for x in pdeg if x <= 1))


def esc_md(s):
    return s.replace("|", "\\|")


def write_roster(people, edges, st):
    n_people = sum(1 for p in people.values() if p["kind"] == "person")
    lines = []
    A = lines.append
    A("# Chapter 9 — The Roster: People, Methods, Psychology and the Dots Between Them")
    A("")
    A("[← Chapter 8](08-investing-application.md) · [Index](README.md) · [Next: Sources →](10-sources.md)")
    A("")
    A("> Generated by `tools/build_atlas.py` from `tools/atlas_data.py`. Edit the data file, not this page.")
    ec = st["eclass"]
    A(f"> {n_people} people, {len(D.SCENES)} scenes/institutions and {len(edges)} lines between them: "
      f"**{ec['documented']} documented links**, {ec['membership']} scene memberships and "
      f"{ec['analogy']} analogies I drew (marked *analogy* below). The same data drives the interactive map [`atlas.html`](atlas.html).")
    A("")
    A("**How to read a row.** *Type* is the archetype from [Chapter 4](04-archetypes.md) "
      "(1 Conceptual Prodigy · 2 Experimental Grinder · 3 Systems Architect · 4 Synthesizer · 5 Contrarian Bettor · "
      "6 Performer-Competitor · 7 Moral Mobilizer · 8 Lone Deep Diver · C Cautionary case · R Researcher of greatness). "
      "*Principles* are the Rosetta Stone rows from [Chapter 5](05-connecting-the-dots.md). "
      "*Shadow / counter* is there because every method has a cost or a counterexample. "
      "*Dots* lists who and what each person is connected to; *(scene)* marks a membership and *(analogy)* marks a "
      "parallel I drew, which is not a claim that they met or influenced each other.")
    A("")
    A("**Selection caveat.** This is a curated sample of people whose methods are documented. "
      "It is not a census of greatness. It over-represents the famous, the Western and the recognized "
      "(see [Chapter 6.6](06-counterexamples-and-shadows.md)). A missing connection means the link wasn't documented here, "
      "not that there was no influence.")
    A("")
    A("## 9.1 What the network can and cannot say (computed)")
    A("")
    A("**Three kinds of line, never pooled.** A *documented link* is a historical relationship (trained, influenced, "
      "worked with, studied, rivalry, counterexample, family). A *membership* is my assignment of a person to a scene "
      "they passed through. An *analogy* is a parallel I drew for teaching. An earlier version of this page ranked hubs "
      "on all three pooled together and concluded that half the top hubs were scenes. That was an artifact: scenes get "
      "their links *only* from memberships I assigned, so they rank high by construction. The tables below use "
      "documented links only, and list scenes separately.")
    A("")
    A("| Kind of line | Count | What it is evidence of |")
    A("|---|---|---|")
    A(f"| Documented links | {ec['documented']} | A sourced relationship (see the label on each) |")
    A(f"| Scene memberships | {ec['membership']} | That a person passed through a place; nothing about influence |")
    A(f"| Analogies | {ec['analogy']} | Nothing. A teaching device |")
    A("")
    A(f"**Sparse, and that is mostly a gap in the atlas.** The median person has **{st['median_ddeg']:g}** documented "
      f"link(s); {st['le1']} of {st['n_persons']} have one or none, and **{len(st['no_doc'])} have none at all** "
      "(they appear only through a membership or an analogy). Read low counts as \"not yet researched here\", "
      "not as \"isolated in history\".")
    A("")
    A("### People with the most documented links")
    A("")
    A("| Rank | Person | Domain | Documented links | of which: studied by researchers |")
    A("|---|---|---|---|---|")
    for i, k in enumerate(st["people_hubs"], 1):
        p = people[k]
        A(f"| {i} | {esc_md(p['name'])} | {p['domain']} | {st['ddeg'][k]} | {st['studied_in'].get(k, 0)} |")
    A("")
    A("A famous subject collects *studied* links from researchers (Gardner, Galenson), which inflates its count without "
      "saying anything about who it influenced. Picasso and Einstein gain this way.")
    A("")
    A("### Scenes and institutions, by members recorded")
    A("")
    A("| Scene / institution | Members recorded here |")
    A("|---|---|")
    for k in st["scene_rank"][:12]:
        A(f"| {esc_md(people[k]['name'])} | {len(st['members'][k])} |")
    A("")
    A("These counts measure where I looked. Budapest is high because I deliberately traced the Hungarian émigrés.")
    A("")
    A("### Cross-domain bridges (documented links only)")
    A("")
    A("| Person | Domain groups touched | Documented links |")
    A("|---|---|---|")
    for ng, dg, k in st["doc_bridges"]:
        A(f"| {esc_md(people[k]['name'])} | {ng} | {dg} |")
    A("")
    A("### Which principles show up in which domains (people tagged)")
    A("")
    A("| Principle | " + " | ".join(GROUPS) + " | Total |")
    A("|---|" + "---|" * (len(GROUPS) + 1))
    for t, label in D.PRINCIPLES.items():
        c = st["tag_by_group"][t]
        row = [str(c.get(g, 0)) for g in range(len(GROUPS))]
        A(f"| {label} | " + " | ".join(row) + f" | {sum(c.values())} |")
    A("")
    A("**These tags are my judgments, made while I already held the theory they would test.** So the table shows that "
      "my reading is internally consistent, not that a principle is a general law. An independent coder tagging the same "
      "people blind would be the minimum test.")
    A("")
    for gi, gname in enumerate(GROUPS):
        A(f"## 9.{gi + 2} {gname}")
        A("")
        A("| Person | Years | Type | Method | Psychology | Shadow / counter | Principles | Dots |")
        A("|---|---|---|---|---|---|---|---|")
        members = [p for p in people.values() if p["group"] == gi]
        members.sort(key=lambda p: (-st["deg"][p["id"]], p["name"]))
        for p in members:
            kinds = {}
            for e in edges:
                if p["id"] in (e["s"], e["t"]):
                    m = e["t"] if e["s"] == p["id"] else e["s"]
                    c = EDGE_CLASS[e["type"]]
                    if kinds.get(m) != "documented":
                        kinds[m] = c
            mark = {"documented": "", "membership": " (scene)", "analogy": " (analogy)"}
            dots = sorted(kinds, key=lambda m: people[m]["name"])
            dots_s = ", ".join(people[m]["name"] + mark[kinds[m]] for m in dots) or "—"
            tags = ", ".join(D.PRINCIPLES[t] for t in p["tags"]) or "—"
            A(f"| **{esc_md(p['name'])}** | {p['years']} | {p['arch']} | {esc_md(p['method'])} | {esc_md(p['psyche'])} | "
              f"{esc_md(p['shadow'])} | {tags} | {esc_md(dots_s)} |")
        A("")
    A("## 9.10 Scenes and institutions")
    A("")
    A("| Scene / institution | Years | What happened there | Members in the atlas | Other documented links |")
    A("|---|---|---|---|---|")
    for k in st["scene_rank"]:
        p = people[k]
        mem = sorted(st["members"][k], key=lambda m: people[m]["name"])
        oth = sorted(st["dn"][k], key=lambda m: people[m]["name"])
        A(f"| **{esc_md(p['name'])}** | {p['years']} | {esc_md(p['method'])} | "
          f"{esc_md(', '.join(people[m]['name'] for m in mem)) or '—'} | {esc_md(', '.join(people[m]['name'] for m in oth)) or '—'} |")
    A("")
    A("[← Chapter 8](08-investing-application.md) · [Index](README.md) · [Next: Sources →](10-sources.md)")
    A("")
    with open(os.path.join(ROOT, "09-roster.md"), "w") as f:
        f.write("\n".join(lines))


def main():
    people, edges = build_graph()
    pos = layout(people, edges)
    st = stats(people, edges)
    nodes = []
    for k, p in people.items():
        q = dict(p)
        q["x"], q["y"] = pos[k]
        q["deg"] = st["deg"][k]
        q["ddeg"] = st["ddeg"][k]
        nodes.append(q)
    data = dict(
        generated_by="greatness/tools/build_atlas.py",
        groups=GROUPS, principles=D.PRINCIPLES, archetypes=ARCH, edge_types=EDGE_LABEL,
        nodes=nodes, edges=edges,
        surprises=[dict(title=t, ids=ids) for t, ids in SURPRISES],
        edge_class=EDGE_CLASS,
        hubs=[dict(id=k, deg=st["ddeg"][k]) for k in st["people_hubs"]],
        scene_members=[dict(id=k, n=len(st["members"][k])) for k in st["scene_rank"][:10]],
        stats=dict(documented=st["eclass"]["documented"], membership=st["eclass"]["membership"],
                   analogy=st["eclass"]["analogy"], median_documented=st["median_ddeg"],
                   no_documented=len(st["no_doc"]), persons=st["n_persons"]),
    )
    adj = defaultdict(set)
    for e in edges:
        adj[e["s"]].add(e["t"])
        adj[e["t"]].add(e["s"])
    for t, ids in SURPRISES:
        for i in ids:
            assert i in people, f"surprise id {i} missing"
        # every highlighted set must be connected by its own lines, or the page would imply links that don't exist
        seen, todo = {ids[0]}, [ids[0]]
        while todo:
            x = todo.pop()
            for y in adj[x] & set(ids):
                if y not in seen:
                    seen.add(y)
                    todo.append(y)
        assert seen == set(ids), f"surprise '{t}' is not connected: {sorted(set(ids) - seen)}"
    with open(os.path.join(ROOT, "network.json"), "w") as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
    write_roster(people, edges, st)
    tpl = open(os.path.join(HERE, "atlas_template.html")).read()
    blob = json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
    html = tpl.replace("/*__DATA__*/null", blob)
    html = html.replace("__NPEOPLE__", str(sum(1 for p in people.values() if p["kind"] == "person")))
    html = html.replace("__NEDGES__", str(len(edges)))
    html = html.replace("__NDOC__", str(st["eclass"]["documented"]))
    html = html.replace("__NMEM__", str(st["eclass"]["membership"]))
    html = html.replace("__NANALOGY__", str(st["eclass"]["analogy"]))
    html = html.replace("__MEDDOC__", f"{st['median_ddeg']:g}")
    html = html.replace("__NODOC__", str(len(st["no_doc"])))
    html = html.replace("__NSCENES__", str(len(D.SCENES)))
    with open(os.path.join(ROOT, "atlas.html"), "w") as f:
        f.write(html)
    print("people", sum(1 for p in people.values() if p["kind"] == "person"), "scenes", len(D.SCENES),
          "edges", len(edges), "edge types", dict(st["etypes"]))
    print("isolated people:", len(st["isolated"]), st["isolated"][:60])
    print("edge classes:", dict(st["eclass"]), "median documented links:", st["median_ddeg"],
          "people with none:", len(st["no_doc"]), "with <=1:", st["le1"])
    print("people hubs (documented):", [(people[k]["name"], st["ddeg"][k]) for k in st["people_hubs"][:12]])
    print("scenes by members:", [(people[k]["name"], len(st["members"][k])) for k in st["scene_rank"][:8]])
    print("documented bridges:", [(people[k]["name"], g, d) for g, d, k in st["doc_bridges"][:8]])


if __name__ == "__main__":
    main()
