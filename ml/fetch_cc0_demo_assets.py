"""Fetch verified CC0 1.0 pet photos from Wikimedia Commons for public demo assets.

All downloaded images:
- Have LicenseShortName == CC0 (or CC0 1.0) verified from Wikimedia Commons API.
- Are re-encoded via Pillow to strip EXIF metadata (max side 960 px, JPEG Q85).
- Are documented in assets/demo/ATTRIBUTION.md.

Also creates one synthetic altered copy (ginger_cat_1_whatsapp_crop.jpg) used
exclusively as a Judge Tour fixture demonstrating Stage 1+2 reuse detection.
"""

from __future__ import annotations

import io
import json
import re
import urllib.parse
import urllib.request
from pathlib import Path

from PIL import Image, ImageDraw, ImageEnhance, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "assets" / "demo" / "pets"
ATTR_PATH = ROOT / "assets" / "demo" / "ATTRIBUTION.md"

USER_AGENT = "VetSlipPetFinderDemo/1.0 (https://kaggle.com/competitions/petfinder-ai-fur-good)"

# Exact Wikimedia Commons filenames verified as CC0 via API query
TARGETS = [
    ("ginger_cat_1.jpg", "File:Ginger cat on the street.jpg", "Appeal photo — ginger stray cat (angle 1)"),
    ("ginger_cat_2.jpg", "File:Ginger cat on the street01.jpg", "After-care continuity photo — same ginger cat (angle 2)"),
    ("ginger_cat_3.jpg", "File:Ginger cat on the street02.jpg", "Indexed alternate angle — same ginger cat (angle 3)"),
    (
        "stray_dog_1.jpg",
        "File:Brown stray dog curled sleeping beside promenade fence, Lucknow 01.jpg",
        "Appeal photo — brown stray dog (scene 1)",
    ),
    (
        "stray_dog_2.jpg",
        "File:Brown stray dog resting beside illuminated railing at night, Lucknow 02.jpg",
        "After-care continuity photo — brown stray dog (scene 2)",
    ),
    ("thimphu_dog.jpg", "File:A beautiful stray dog in Thimphu..JPG", "Distinct rescue dog (negative index item)"),
    ("camaguey_dog.jpg", "File:Stray dog in the streets of Camaguey.jpg", "Distinct rescue dog (negative index item)"),
    ("puppy_1.jpg", "File:Cute-puppy-dog-13626627873wL.jpg", "Distinct puppy appeal sample"),
]


def strip_html(text: str) -> str:
    return re.sub(r"<[^>]+>", "", text or "").strip()


def api_get(url: str) -> dict:
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=25) as resp:
        return json.loads(resp.read().decode("utf-8"))


def download_bytes(url: str) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=45) as resp:
        return resp.read()


def find_extra_black_cat() -> tuple[str, str, str] | None:
    """Query Wikimedia Commons for a CC0 black/dark cat photo for lookalike testing."""
    query = urllib.parse.quote("black cat filetype:bitmap")
    url = (
        "https://commons.wikimedia.org/w/api.php?action=query&generator=search"
        f"&gsrsearch={query}&gsrnamespace=6&gsrlimit=20&prop=imageinfo"
        "&iiprop=url|extmetadata|size|mime&format=json"
    )
    data = api_get(url)
    pages = (data.get("query") or {}).get("pages") or {}
    for page in pages.values():
        infos = page.get("imageinfo") or []
        if not infos:
            continue
        ii = infos[0]
        ext = ii.get("extmetadata") or {}
        lic = (ext.get("LicenseShortName") or {}).get("value", "")
        if lic.upper().startswith("CC0") and ii.get("mime") == "image/jpeg":
            if ii.get("width", 0) >= 640 and ii.get("height", 0) >= 480:
                return ("black_cat_1.jpg", page["title"], "Lookalike test case — CC0 black cat")
    return None


def fetch_metadata(titles: list[str]) -> dict[str, dict]:
    joined = urllib.parse.quote("|".join(titles))
    url = (
        "https://commons.wikimedia.org/w/api.php?action=query"
        f"&titles={joined}&prop=imageinfo&iiprop=url|extmetadata|size|mime&format=json"
    )
    data = api_get(url)
    out: dict[str, dict] = {}
    for page in ((data.get("query") or {}).get("pages") or {}).values():
        title = page.get("title")
        infos = page.get("imageinfo") or []
        if title and infos:
            out[title] = infos[0]
    return out


def optimize_and_save(raw: bytes, dest: Path, max_dim: int = 960, quality: int = 84) -> tuple[int, int, int]:
    img = Image.open(io.BytesIO(raw))
    img = ImageOps.exif_transpose(img).convert("RGB")
    img.thumbnail((max_dim, max_dim), Image.Resampling.LANCZOS)
    # Saving without exif= strips all GPS/camera metadata
    img.save(dest, format="JPEG", quality=quality, optimize=True, progressive=True)
    return img.width, img.height, dest.stat().st_size


def make_whatsapp_crop_fixture(src: Path, dest: Path) -> tuple[int, int, int]:
    """Create an altered copy (crop + brightness/contrast shift + caption + Q55 JPEG)."""
    img = Image.open(src).convert("RGB")
    w, h = img.size
    # Asymmetric crop simulating a phone screenshot/reframe
    crop_box = (int(w * 0.08), int(h * 0.12), int(w * 0.90), int(h * 0.88))
    cropped = img.crop(crop_box)
    cropped = ImageEnhance.Brightness(cropped).enhance(1.14)
    cropped = ImageEnhance.Color(cropped).enhance(0.92)
    cropped = ImageEnhance.Contrast(cropped).enhance(1.06)

    draw = ImageDraw.Draw(cropped)
    bar_h = max(42, cropped.height // 12)
    draw.rectangle([(0, cropped.height - bar_h), (cropped.width, cropped.height)], fill=(24, 34, 38))
    try:
        font = ImageFont.truetype("arial.ttf", size=max(18, bar_h // 2))
    except OSError:
        font = ImageFont.load_default()
    draw.text(
        (16, cropped.height - bar_h + max(8, bar_h // 5)),
        "URGENT HELP NEEDED — RM 350",
        fill=(255, 255, 255),
        font=font,
    )
    cropped.save(dest, format="JPEG", quality=55, optimize=True)
    return cropped.width, cropped.height, dest.stat().st_size


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    targets = list(TARGETS)
    extra = find_extra_black_cat()
    if extra:
        targets.append(extra)

    meta = fetch_metadata([t[1] for t in targets])
    rows = []

    for filename, title, role in targets:
        info = meta.get(title)
        if not info:
            print(f"SKIP (not found): {title}")
            continue
        ext = info.get("extmetadata") or {}
        lic = (ext.get("LicenseShortName") or {}).get("value", "UNKNOWN")
        if not lic.upper().startswith("CC0"):
            print(f"SKIP (license {lic}): {title}")
            continue
        author = strip_html((ext.get("Artist") or {}).get("value", "")) or "Wikimedia Commons contributor"
        page_url = info.get("descriptionurl") or f"https://commons.wikimedia.org/wiki/{urllib.parse.quote(title)}"
        # Prefer thumbnail URL when original is huge to stay polite and fast
        dl_url = info["url"]
        if info.get("width", 0) > 1600 or info.get("size", 0) > 2_000_000:
            thumb_api = (
                "https://commons.wikimedia.org/w/api.php?action=query"
                f"&titles={urllib.parse.quote(title)}&prop=imageinfo&iiprop=url&iiurlwidth=1280&format=json"
            )
            tdata = api_get(thumb_api)
            for pg in ((tdata.get("query") or {}).get("pages") or {}).values():
                if pg.get("imageinfo") and pg["imageinfo"][0].get("thumburl"):
                    dl_url = pg["imageinfo"][0]["thumburl"]

        print(f"Downloading {filename} from {title} ({lic})...")
        raw = download_bytes(dl_url)
        dest = OUT_DIR / filename
        w, h, nbytes = optimize_and_save(raw, dest)
        rows.append((f"pets/{filename}", title, lic, author, f"{w}x{h}", f"{nbytes // 1024} KB", page_url, role))

    # Generate altered-copy demo fixture
    src_ginger = OUT_DIR / "ginger_cat_1.jpg"
    if src_ginger.exists():
        altered = OUT_DIR / "ginger_cat_1_whatsapp_crop.jpg"
        w, h, nbytes = make_whatsapp_crop_fixture(src_ginger, altered)
        rows.append(
            (
                "pets/ginger_cat_1_whatsapp_crop.jpg",
                "Derived from File:Ginger cat on the street.jpg",
                "CC0 1.0 (synthetic derivative)",
                "Generated by ml/fetch_cc0_demo_assets.py",
                f"{w}x{h}",
                f"{nbytes // 1024} KB",
                "local://ml/fetch_cc0_demo_assets.py",
                "Judge Tour altered-copy fixture (crop, brightness/color shift, text bar, JPEG Q55)",
            )
        )

    lines = [
        "# Demo Asset Attribution",
        "",
        "All public demo pet photos are verified **CC0 1.0** files from Wikimedia Commons with EXIF metadata stripped locally.",
        "No PetFinder.my competition images are included in `assets/demo/`.",
        "All receipts in `assets/demo/receipts/` are synthetic fictional clinic slips generated by `ml/generate_receipt_samples.py`.",
        "",
        "## Pet Photos (`assets/demo/pets/`)",
        "",
        "| File | Source Title | License | Author / Credit | Size | Bytes | Demo Role |",
        "|---|---|---|---|---|---|---|",
    ]
    for path, title, lic, author, dim, kb, url, role in rows:
        safe_title = f"[{title}]({url})" if url.startswith("http") else title
        lines.append(f"| `{path}` | {safe_title} | {lic} | {author} | {dim} | {kb} | {role} |")

    lines.extend(
        [
            "",
            "## Synthetic Vet Receipts (`assets/demo/receipts/`)",
            "",
            "Generated procedurally using fictional clinic names and RM line items for demo UI and receipt-reuse testing. "
            "No real patient, owner, or clinic data is used.",
            "",
        ]
    )
    ATTR_PATH.write_text("\n".join(lines), encoding="utf-8")
    print(f"Wrote {len(rows)} pet entries to {ATTR_PATH}")


if __name__ == "__main__":
    main()
