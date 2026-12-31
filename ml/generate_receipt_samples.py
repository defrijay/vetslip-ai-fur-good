"""Generate synthetic, non-sensitive Malaysian veterinary clinic receipts for demo & testing.

All clinics, invoice numbers, addresses, and phone numbers are clearly fictional
and watermarked DEMO SAMPLE so they cannot be confused with real clinic documents.
"""

from __future__ import annotations

import random
from pathlib import Path

from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "assets" / "demo" / "receipts"

RECEIPTS = [
    {
        "file": "receipt_01_sentosa.jpg",
        "clinic": "Klinik Haiwan Sentosa (DEMO)",
        "address": "14 Jalan Contoh 2/1, 46000 Petaling Jaya, Selangor",
        "phone": "Tel: 03-0000-1042 (fictional)",
        "inv": "INV-DEMO-2026-0104",
        "date": "29 Dec 2026  14:22 MYT",
        "patient": "Oyen (DSH Cat, Stray)",
        "items": [
            ("Consultation (stray rescue rate)", 1500),
            ("Deworming tablet (broad spectrum)", 2500),
            ("FVRCP Vaccination (dose 1)", 4500),
        ],
        "paid_note": "SIMULATED — NOT A REAL CLINIC RECEIPT",
        "paper": (249, 248, 243),
        "stamp": "PAID - DEMO",
        "angle": -0.6,
    },
    {
        "file": "receipt_02_jaya.jpg",
        "clinic": "Paws & Care Clinic Jaya (DEMO)",
        "address": "88 Jalan Ujian 5, 50480 Kuala Lumpur",
        "phone": "Tel: 03-0000-2219 (fictional)",
        "inv": "INV-DEMO-2026-0211",
        "date": "30 Dec 2026  10:08 MYT",
        "patient": "Kopi (Mixed Breed Dog)",
        "items": [
            ("Wound cleaning & dressing", 6000),
            ("Oral antibiotic course (7 days)", 3800),
            ("Elizabethan collar (M)", 1800),
        ],
        "paid_note": "SIMULATED — NOT A REAL CLINIC RECEIPT",
        "paper": (245, 247, 245),
        "stamp": "SETTLED DEMO",
        "angle": 0.9,
    },
    {
        "file": "receipt_03_aman.jpg",
        "clinic": "Klinik Veterinar Taman Aman (DEMO)",
        "address": "3 Lorong Sampel 9, 11900 Bayan Lepas, Pulau Pinang",
        "phone": "Tel: 04-0000-3301 (fictional)",
        "inv": "INV-DEMO-2026-0309",
        "date": "27 Dec 2026  16:45 MYT",
        "patient": "Tobi (Domestic Cat)",
        "items": [
            ("Spay / Neuter package (TNR rate)", 15000),
            ("Post-op pain relief injection", 2200),
            ("24h kennel observation", 3500),
        ],
        "paid_note": "SIMULATED — NOT A REAL CLINIC RECEIPT",
        "paper": (250, 249, 245),
        "stamp": "DEMO ONLY",
        "angle": -0.4,
    },
    {
        "file": "receipt_04_indah.jpg",
        "clinic": "Indah Vet Centre (DEMO)",
        "address": "22 Jalan Demo 11, 80100 Johor Bahru, Johor",
        "phone": "Tel: 07-0000-4488 (fictional)",
        "inv": "INV-DEMO-2026-0418",
        "date": "24 Dec 2026  11:30 MYT",
        "patient": "Mochi (Puppy, Female)",
        "items": [
            ("Puppy DHPP vaccine", 5500),
            ("Tick & flea spot-on", 3500),
            ("Deworming syrup", 2000),
            ("Medical boarding (3 nights)", 9000),
        ],
        "paid_note": "SIMULATED — NOT A REAL CLINIC RECEIPT",
        "paper": (248, 248, 244),
        "stamp": "PAID - DEMO",
        "angle": 0.5,
    },
    {
        "file": "receipt_05_bintang.jpg",
        "clinic": "Bintang Animal Clinic (DEMO)",
        "address": "51 Jalan Rekaan 3, 40150 Shah Alam, Selangor",
        "phone": "Tel: 03-0000-5590 (fictional)",
        "inv": "INV-DEMO-2026-0527",
        "date": "28 Dec 2026  18:12 MYT",
        "patient": "Bento (Black Cat, Male)",
        "items": [
            ("Blood chemistry screening", 11000),
            ("IV fluid therapy (day care)", 7500),
            ("Anti-nausea injection", 2800),
        ],
        "paid_note": "SIMULATED — NOT A REAL CLINIC RECEIPT",
        "paper": (246, 246, 242),
        "stamp": "SETTLED DEMO",
        "angle": -0.8,
    },
]


def load_font(size: int, bold: bool = False) -> ImageFont.ImageFont:
    candidates = (
        ["consolab.ttf", "courbd.ttf", "arialbd.ttf"]
        if bold
        else ["consola.ttf", "cour.ttf", "arial.ttf"]
    )
    for name in candidates:
        try:
            return ImageFont.truetype(name, size=size)
        except OSError:
            continue
    return ImageFont.load_default()


def format_rm(sen: int) -> str:
    return f"RM {sen // 100:>3d}.{sen % 100:02d}"


def render_receipt(spec: dict, seed: int) -> Image.Image:
    rng = random.Random(seed)
    w, h = 680, 900
    desk = Image.new("RGB", (w, h), (222, 224, 218))
    slip = Image.new("RGB", (560, 790), spec["paper"])
    draw = ImageDraw.Draw(slip)

    # Subtle paper speckle noise
    for _ in range(1800):
        x = rng.randint(0, 559)
        y = rng.randint(0, 789)
        delta = rng.randint(-8, 4)
        base = spec["paper"]
        slip.putpixel((x, y), tuple(max(0, min(255, c + delta)) for c in base))

    f_title = load_font(26, bold=True)
    f_body = load_font(18, bold=False)
    f_bold = load_font(19, bold=True)
    f_small = load_font(15, bold=False)
    ink = (24, 34, 38)
    muted = (78, 93, 100)

    # Faint diagonal watermark
    wm = Image.new("RGBA", slip.size, (0, 0, 0, 0))
    wdraw = ImageDraw.Draw(wm)
    wdraw.text((40, 340), "DEMO SAMPLE — NOT REAL", fill=(180, 83, 9, 45), font=load_font(34, bold=True))
    wm = wm.rotate(20, resample=Image.Resampling.BICUBIC)
    slip = Image.alpha_composite(slip.convert("RGBA"), wm).convert("RGB")
    draw = ImageDraw.Draw(slip)

    y = 38
    draw.text((34, y), spec["clinic"], fill=ink, font=f_title)
    y += 38
    draw.text((34, y), spec["address"], fill=muted, font=f_small)
    y += 22
    draw.text((34, y), spec["phone"], fill=muted, font=f_small)
    y += 30
    draw.line([(34, y), (526, y)], fill=muted, width=2)
    y += 18

    draw.text((34, y), f"Invoice : {spec['inv']}", fill=ink, font=f_body)
    y += 26
    draw.text((34, y), f"Date    : {spec['date']}", fill=ink, font=f_body)
    y += 26
    draw.text((34, y), f"Patient : {spec['patient']}", fill=ink, font=f_body)
    y += 32
    draw.line([(34, y), (526, y)], fill=muted, width=1)
    y += 16

    draw.text((34, y), "ITEM", fill=ink, font=f_bold)
    draw.text((425, y), "AMOUNT", fill=ink, font=f_bold)
    y += 30

    total = 0
    for label, sen in spec["items"]:
        total += sen
        draw.text((34, y), label[:34], fill=ink, font=f_body)
        draw.text((415, y), format_rm(sen), fill=ink, font=f_body)
        y += 34

    y += 10
    draw.line([(34, y), (526, y)], fill=ink, width=2)
    y += 18
    draw.text((34, y), "Subtotal", fill=muted, font=f_body)
    draw.text((415, y), format_rm(total), fill=muted, font=f_body)
    y += 28
    draw.text((34, y), "SST (0% exempt demo)", fill=muted, font=f_small)
    draw.text((415, y), format_rm(0), fill=muted, font=f_small)
    y += 32
    draw.text((34, y), "TOTAL", fill=ink, font=f_bold)
    draw.text((405, y), format_rm(total), fill=ink, font=f_bold)
    y += 52

    # Rubber stamp graphic
    stamp_img = Image.new("RGBA", (250, 74), (0, 0, 0, 0))
    sd = ImageDraw.Draw(stamp_img)
    sd.rounded_rectangle([(4, 4), (245, 69)], radius=6, outline=(27, 77, 137, 210), width=4)
    sd.text((26, 22), spec["stamp"], fill=(27, 77, 137, 215), font=load_font(24, bold=True))
    stamp_rot = stamp_img.rotate(rng.uniform(-7, -2), resample=Image.Resampling.BICUBIC, expand=True)
    slip.paste(stamp_rot, (265, y - 16), stamp_rot)

    y += 110
    draw = ImageDraw.Draw(slip)
    draw.line([(34, y), (526, y)], fill=muted, width=1)
    y += 16
    draw.text((34, y), spec["paid_note"], fill=(120, 53, 15), font=f_small)
    y += 22
    draw.text((34, y), "Generated for VetSlip AI Fur Good demo & benchmark.", fill=muted, font=f_small)

    # Rotate slightly onto neutral desk background to mimic phone photo
    slip_rot = slip.rotate(spec["angle"], resample=Image.Resampling.BICUBIC, expand=True, fillcolor=(222, 224, 218))
    ox = (w - slip_rot.width) // 2
    oy = (h - slip_rot.height) // 2
    desk.paste(slip_rot, (ox, oy))
    return desk


def make_edited_receipt(src: Path, dest: Path) -> None:
    """Create a cropped, blurred, slightly darkened copy of receipt_01 to test reuse detection."""
    img = Image.open(src).convert("RGB")
    w, h = img.size
    cropped = img.crop((int(w * 0.09), int(h * 0.07), int(w * 0.92), int(h * 0.86)))
    cropped = ImageEnhance.Brightness(cropped).enhance(0.90)
    cropped = ImageEnhance.Contrast(cropped).enhance(1.12)
    cropped = cropped.filter(ImageFilter.GaussianBlur(radius=0.5))
    cropped.save(dest, format="JPEG", quality=58, optimize=True)


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    for idx, spec in enumerate(RECEIPTS, start=1):
        img = render_receipt(spec, seed=202600 + idx)
        dest = OUT_DIR / spec["file"]
        img.save(dest, format="JPEG", quality=85, optimize=True)
        print(f"Wrote {dest.name}: {img.width}x{img.height} ({dest.stat().st_size // 1024} KB)")

    edited = OUT_DIR / "receipt_01_edited_crop.jpg"
    make_edited_receipt(OUT_DIR / "receipt_01_sentosa.jpg", edited)
    print(f"Wrote {edited.name}: ({edited.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    main()
