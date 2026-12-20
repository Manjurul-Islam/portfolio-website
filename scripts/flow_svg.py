"""Flowchart SVG generator for case-study user flows.

nodes: {id: (col, row, kind, label, sub?)}  col 0..2 (1 = main spine), kind: s=start/end, n=step, d=decision, b=recovery
edges: [(from, to, label)]  label 'Yes'/'No…' is styled as a pill sitting on the line.
Routing: same column → straight; spine → side column → horizontal then down; side → spine → down then
horizontal into the target's side. Corners are rounded. All colours come from CSS classes (theme-aware).
"""
from html import escape

COLX = [150, 470, 790]
NW, NH, DW, DH, RH, TOP, W = 250, 62, 214, 80, 108, 34, 940
R = 12  # corner radius


def _box(n):
    c, r, k = n[0], n[1], n[2]
    w, h = (DW, DH) if k == 'd' else (NW, NH)
    return COLX[c], TOP + r * RH + NH / 2, w, h


def _pill(x, y, text, cls):
    w = len(text) * 7.2 + 18
    tone = 'yes' if text.lower().startswith('yes') else 'no' if text.lower().startswith('no') else ''
    return (f'<g class="fp {tone}"><rect x="{x - w / 2:.1f}" y="{y - 11}" width="{w:.1f}" height="22" rx="11"/>'
            f'<text x="{x:.1f}" y="{y + .5:.1f}">{escape(text)}</text></g>')


def flow_svg(nodes, edges, title, uid):
    rows = max(n[1] for n in nodes.values()) + 1
    H = TOP + rows * RH + 6
    out = [f'<svg class="cs-fsvg" viewBox="0 0 {W} {H}" role="img" aria-label="{escape(title)}">',
           f'<defs><marker id="ah{uid}" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="9" markerHeight="9" markerUnits="userSpaceOnUse">'
           f'<circle cx="5" cy="5" r="4.2" class="fa"/></marker></defs>']
    pills = []
    lines_out = []
    gap = 0  # the connector ends in a dot sitting on the target's edge
    for a, b, lab in edges:
        ax, ay, aw, ah = _box(nodes[a]); bx, by, bw, bh = _box(nodes[b])
        ca, cb = nodes[a][0], nodes[b][0]
        if ca == cb:
            y1, y2 = ay + ah / 2, by - bh / 2 - gap
            p = f'M{ax} {y1} V{y2}'
            if lab: pills.append(_pill(ax + 12 + (len(lab) * 7.2 + 18) / 2, (y1 + y2) / 2, lab, ''))  # beside the line, never on a shape
        elif nodes[a][1] == nodes[b][1]:
            s = 1 if cb > ca else -1
            x1, x2 = ax + s * aw / 2, bx - s * (bw / 2 + gap)
            p = f'M{x1} {ay} H{x2}'
            if lab: pills.append(_pill((x1 + x2) / 2, ay, lab, ''))
        elif ca == 1:  # spine → side: out of the side tip, across, then down
            s = 1 if cb > ca else -1
            x1 = ax + s * aw / 2; y2 = by - bh / 2 - gap
            p = f'M{x1} {ay} H{bx - s * R} Q{bx} {ay} {bx} {ay + R} V{y2}'
            if lab: pills.append(_pill((x1 + bx) / 2, ay, lab, ''))
        else:  # side → spine: down, then across into the target's side
            s = 1 if cb > ca else -1  # direction of travel horizontally
            x2 = bx - s * (bw / 2 + gap)
            p = f'M{ax} {ay + ah / 2} V{by - R} Q{ax} {by} {ax + s * R} {by} H{x2}'
            if lab: pills.append(_pill(ax, (ay + ah / 2 + by) / 2, lab, ''))
        lines_out.append(f'<path d="{p}" class="fe" marker-end="url(#ah{uid})"/>')
    for n in nodes.values():
        x, y, w, h = _box(n); k = n[2]
        lines = n[3].split('\n'); sub = n[4] if len(n) > 4 else ''
        if k == 'd':
            out.append(f'<path d="M{x} {y - h / 2} L{x + w / 2} {y} L{x} {y + h / 2} L{x - w / 2} {y}Z" class="fd" stroke-linejoin="round"/>')
        elif k == 's':
            out.append(f'<rect x="{x - w / 2}" y="{y - h / 2}" width="{w}" height="{h}" rx="{h / 2}" class="fs"/>')
        else:
            out.append(f'<rect x="{x - w / 2}" y="{y - h / 2}" width="{w}" height="{h}" rx="12" class="{"fb" if k == "b" else "fn"}"/>')
        nl = len(lines) + (1 if sub else 0); y0 = y - (nl - 1) * 8.5
        for i, l in enumerate(lines):
            out.append(f'<text x="{x}" y="{y0 + i * 17}" class="ft">{escape(l)}</text>')
        if sub:
            out.append(f'<text x="{x}" y="{y0 + len(lines) * 17}" class="fsub">{escape(sub)}</text>')
    out += lines_out  # connectors above shapes so each end-dot sits fully on the target edge
    out += pills  # pills last so they sit on top of lines
    out.append('</svg>')
    return '\n'.join(out)
