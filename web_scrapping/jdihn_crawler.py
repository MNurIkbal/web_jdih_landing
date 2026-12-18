"""
Crawler JDIHN - ambil SEMUA data dari halaman pencarian https://jdihn.go.id/search
Hanya menyimpan metadata + LINK dokumen (file tidak di-download).

Install:
    pip install playwright requests sqlalchemy
    playwright install chromium

LANGKAH 1 - cari endpoint API yang dipakai halaman pencarian:
    python jdihn_crawler.py discover
    -> hasil di discover_output.json (lihat URL, method, body, dan contoh response)

LANGKAH 2 - crawl semua halaman lewat endpoint tersebut (jauh lebih cepat dari render browser):
    GET :
    python jdihn_crawler.py crawl --url "https://.../api/xxx?page={page}&limit=50"
    POST:
    python jdihn_crawler.py crawl --method POST --url "https://.../api/xxx" \
         --body '{"page": {page}, "limit": 50, "keyword": ""}'

    Opsi: --db "postgresql+psycopg2://user:pass@localhost/jdihn"  --start-page 1  --delay 1
    Bisa dilanjutkan otomatis (resume) jika terputus, lewat file crawl_state.json.
"""
import argparse
import json
import logging
import re
import time
from datetime import datetime
from pathlib import Path

import requests
from sqlalchemy import Column, DateTime, Integer, String, Text, UniqueConstraint, create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

SEARCH_URL = "https://jdihn.go.id/search"
STATE_FILE = Path("crawl_state.json")

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
log = logging.getLogger("jdihn")

Base = declarative_base()


class DokumenList(Base):
    __tablename__ = "dokumen_external"
    __table_args__ = (UniqueConstraint("source_id", name="uq_dokumen_list_source_id"),)

    id = Column(Integer, primary_key=True, autoincrement=True)
    source_id = Column(String(100), nullable=False, index=True)
    jenis = Column(String(100))
    judul = Column(Text)
    nomor = Column(String(100))
    tahun = Column(String(10))
    status = Column(String(100))
    url_detail = Column(Text)
    url_dokumen = Column(Text)        # hanya link, tidak di-download
    url_dokumen_lain = Column(Text)   # JSON list semua link file yang ditemukan di item
    raw_json = Column(Text)           # seluruh item asli dari API (tidak ada data yang hilang)
    scraped_at = Column(DateTime, default=datetime.utcnow)


# ----------------------------------------------------------------------------
# MODE 1: DISCOVER - tangkap request XHR/fetch yang dipakai halaman /search
# ----------------------------------------------------------------------------
def discover(args):
    from playwright.sync_api import sync_playwright

    captured = []

    def on_response(resp):
        req = resp.request
        if req.resource_type not in ("xhr", "fetch"):
            return
        ctype = resp.headers.get("content-type", "")
        if "json" not in ctype:
            return
        try:
            body = resp.json()
        except Exception:
            return
        captured.append({
            "url": resp.url,
            "method": req.method,
            "status": resp.status,
            "post_data": req.post_data,
            "request_headers": {k: v for k, v in req.headers.items()
                                if k.lower() in ("authorization", "x-api-key", "content-type", "x-requested-with")},
            "top_level_keys": list(body.keys()) if isinstance(body, dict) else f"list[{len(body)}]",
            "sample": json.dumps(body, ensure_ascii=False)[:3000],
        })

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=not args.headful)
        page = browser.new_context(locale="id-ID").new_page()
        page.on("response", on_response)
        page.goto(SEARCH_URL, wait_until="networkidle", timeout=60000)
        page.wait_for_timeout(2000)

        # pancing pagination / infinite scroll supaya kelihatan parameter halaman berikutnya
        for _ in range(3):
            page.mouse.wheel(0, 6000)
            page.wait_for_timeout(1500)
        for sel in ["text=Selanjutnya", "text=Next", "text=Muat lebih", "button[aria-label*='next' i]",
                    "a[aria-label*='next' i]", "text=2"]:
            try:
                el = page.locator(sel).first
                if el.is_visible(timeout=800):
                    el.click()
                    page.wait_for_timeout(2000)
                    break
            except Exception:
                pass
        browser.close()

    Path("discover_output.json").write_text(json.dumps(captured, ensure_ascii=False, indent=2), encoding="utf-8")
    log.info("Ditemukan %d response JSON. Lihat discover_output.json", len(captured))
    for c in captured:
        log.info("%s %s  keys=%s", c["method"], c["url"], c["top_level_keys"])
    log.info("Cari URL yang isinya daftar dokumen & parameter halaman (page/offset/cursor), lalu pakai di mode 'crawl'.")


# ----------------------------------------------------------------------------
# MODE 2: CRAWL - iterasi semua halaman lewat endpoint API
# ----------------------------------------------------------------------------
ID_KEYS = ("id", "doc_id", "dokumen_id", "document_id", "uuid", "slug")
FILE_KEY = re.compile(r"file|url|link|path|download|unduh|lampiran|pdf", re.I)
FILE_VAL = re.compile(r"^https?://.+|^/.+\.(pdf|docx?|xlsx?|zip)", re.I)


def find_items(data):
    """Cari list of dict terbesar di dalam JSON (biasanya daftar dokumen)."""
    best = []

    def walk(o):
        nonlocal best
        if isinstance(o, list):
            if o and all(isinstance(x, dict) for x in o) and len(o) > len(best):
                best = o
            for x in o:
                walk(x)
        elif isinstance(o, dict):
            for v in o.values():
                walk(v)

    walk(data)
    return best


def pick(item, *names):
    low = {k.lower(): v for k, v in item.items()}
    for n in names:
        v = low.get(n)
        if v not in (None, "", []):
            return str(v) if not isinstance(v, (dict, list)) else json.dumps(v, ensure_ascii=False)
    return None


def collect_links(o, out=None):
    out = [] if out is None else out
    if isinstance(o, dict):
        for k, v in o.items():
            if isinstance(v, str) and FILE_KEY.search(k) and FILE_VAL.match(v):
                out.append(v)
            else:
                collect_links(v, out)
    elif isinstance(o, list):
        for x in o:
            collect_links(x, out)
    return list(dict.fromkeys(out))


def to_record(item):
    sid = pick(item, *ID_KEYS)
    if not sid:
        return None
    links = collect_links(item)
    return {
        "source_id": sid,
        "jenis": pick(item, "jenis", "jenis_dokumen", "type", "tipe", "kategori"),
        "judul": pick(item, "judul", "title", "nama", "tentang"),
        "nomor": pick(item, "nomor", "number", "no"),
        "tahun": pick(item, "tahun", "tahun_terbit", "year"),
        "status": pick(item, "status", "status_peraturan"),
        "url_detail": f"https://jdihn.go.id/doc/{sid}/metadata",
        "url_dokumen": links[0] if links else None,
        "url_dokumen_lain": json.dumps(links, ensure_ascii=False),
        "raw_json": json.dumps(item, ensure_ascii=False),
    }


def save_many(session, records):
    ids = [r["source_id"] for r in records]
    existing = {o.source_id: o for o in session.query(DokumenList).filter(DokumenList.source_id.in_(ids))}
    for r in records:
        obj = existing.get(r["source_id"])
        if obj is None:
            session.add(DokumenList(**r))
        else:
            for k, v in r.items():
                setattr(obj, k, v)
            obj.scraped_at = datetime.utcnow()
    session.commit()


def crawl(args):
    engine = create_engine(args.db, future=True)
    Base.metadata.create_all(engine)
    Session = sessionmaker(bind=engine)

    page_no = args.start_page
    if STATE_FILE.exists() and not args.fresh:
        page_no = max(page_no, json.loads(STATE_FILE.read_text()).get("next_page", page_no))
        log.info("Resume dari halaman %d", page_no)

    sess = requests.Session()
    sess.headers.update({
        "User-Agent": "Mozilla/5.0 (compatible; JDIHN-Research-Crawler)",
        "Accept": "application/json",
    })
    for h in args.header or []:
        k, v = h.split(":", 1)
        sess.headers[k.strip()] = v.strip()

    total, empty_streak = 0, 0
    with Session() as db:
        while True:
            url = args.url.replace("{page}", str(page_no))
            try:
                if args.method == "POST":
                    body = json.loads(args.body.replace("{page}", str(page_no)))
                    resp = sess.post(url, json=body, timeout=60)
                else:
                    resp = sess.get(url, timeout=60)
                resp.raise_for_status()
                items = find_items(resp.json())
            except Exception as e:
                log.error("Halaman %d gagal: %s (coba lagi 10 dtk)", page_no, e)
                time.sleep(10)
                empty_streak += 1
                if empty_streak >= 5:
                    log.error("Gagal berulang, berhenti. Jalankan ulang untuk resume.")
                    break
                continue

            records = [r for r in (to_record(i) for i in items) if r]
            if not records:
                log.info("Halaman %d kosong -> selesai.", page_no)
                break
            empty_streak = 0
            save_many(db, records)
            total += len(records)
            log.info("Halaman %d: %d item (total sesi ini %d)", page_no, len(records), total)

            page_no += 1
            STATE_FILE.write_text(json.dumps({"next_page": page_no}))
            if args.max_pages and page_no >= args.start_page + args.max_pages:
                break
            time.sleep(args.delay)


def main():
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest="cmd", required=True)

    d = sub.add_parser("discover")
    d.add_argument("--headful", action="store_true")
    d.set_defaults(fn=discover)

    c = sub.add_parser("crawl")
    c.add_argument("--url", required=True, help="URL endpoint, pakai {page} untuk nomor halaman")
    c.add_argument("--method", default="GET", choices=["GET", "POST"])
    c.add_argument("--body", help='body JSON untuk POST, mis. \'{"page": {page}, "limit": 50}\'')
    c.add_argument("--header", action="append", help="header tambahan, mis. 'Authorization: Bearer xxx'")
    c.add_argument("--db", default="sqlite:///jdihn_list.db")
    c.add_argument("--start-page", type=int, default=1)
    c.add_argument("--max-pages", type=int, default=0, help="0 = sampai habis")
    c.add_argument("--delay", type=float, default=1.0)
    c.add_argument("--fresh", action="store_true", help="abaikan crawl_state.json")
    c.set_defaults(fn=crawl)

    args = ap.parse_args()
    args.fn(args)


if __name__ == "__main__":
    main()