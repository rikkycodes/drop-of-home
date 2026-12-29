"""Compile a page-scoped index from curated sections and verified source anchors."""

from pathlib import Path
import json, sys

ROOT = Path(__file__).parent
DOCS = {
    "nbtc": (
        "NBTC · Donor selection and deferral guidelines, 2025",
        "/references.html",
        "donors.pdf",
    ),
    "naco": (
        "NACO · Voluntary blood donation programme, 2007",
        "https://naco.mohfw.gov.in/files/29%2C%20voluntary%20blood%20donation.pdf",
        "voluntary.pdf",
    ),
}


def compile_index(folder):
    import fitz

    docs = {key: fitz.open(folder / name) for key, (_, _, name) in DOCS.items()}
    chunks = []
    for line in (ROOT / "sections.tsv").read_text().splitlines():
        key, doc, page, anchor, title, answer, tags = line.split("|")
        source, url, _ = DOCS[doc]
        page = int(page)
        raw = " ".join(docs[doc][page - 1].get_text().split())
        if anchor.casefold() not in raw.casefold():
            raise ValueError(f"Review {key} on {doc} page {page}")
        chunks.append(
            dict(
                id=key,
                title=title,
                answer=answer,
                tags=tags,
                page=page,
                source=source,
                url=url + "#page=" + str(page),
            )
        )
    assert len(set(x["id"] for x in chunks)) == len(chunks)
    (ROOT / "index.json").write_text(
        json.dumps(chunks, indent=2, ensure_ascii=False) + "\n"
    )
    print("Verified", len(chunks), "page-anchored sections")


if __name__ == "__main__":
    if len(sys.argv) > 1:
        compile_index(Path(sys.argv[1]))


def enrich():
    index = ROOT / "index.json"
    entries = [x for x in json.loads(index.read_text()) if x["page"]]
    for line in (ROOT / "topics.tsv").read_text().splitlines():
        k, t, a, tags = line.split("|")
        entries.append(
            dict(
                id=k,
                title=t,
                answer=a,
                tags=tags,
                page=None,
                source="Drop of Hope · Simulator handbook",
                url="/handbook.html#" + k,
            )
        )
    lookup = {x["id"]: x for x in entries}
    for line in (ROOT / "languages.tsv").read_text().splitlines():
        k, h, q, b, r = line.split("|")
        lookup[k]["translations"] = {"hi": [h, q], "bn": [b, r]}
    index.write_text(json.dumps(entries, ensure_ascii=False, indent=2) + "\n")
    from html import escape

    html = '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Simulator handbook</title><link rel="stylesheet" href="/style.css"><main class="wrap"><a href="/#guide">← Ask AI</a><h1>Simulator handbook</h1><p>Some features require the local stack.</p>'
    for x in entries:
        if x["page"] is None:
            html += f'<article class="panel" id="{x["id"]}"><h2>{escape(x["title"])}</h2><p>{escape(x["answer"])}</p></article>'
    (ROOT.parents[1] / "web/handbook.html").write_text(html + "</main></html>")


if __name__ == "__main__":
    enrich()
