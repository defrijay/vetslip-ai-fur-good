"""Read-only metadata inspector for PetFinder.my AI Fur Good starter CSVs.

Reads strictly from gitignored data/meta/ and prints reproducible dataset statistics
(rows, PetID/RescuerID counts, PhotoAmt distribution, species split, lookalike clusters).
"""

from __future__ import annotations

from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parent.parent
META_DIR = ROOT / "data" / "meta"


def find_csv(patterns: list[str]) -> Path | None:
    for pat in patterns:
        matches = list(META_DIR.rglob(pat))
        if matches:
            return matches[0]
    return None


def main() -> None:
    adopt_path = find_csv(["train.csv"])
    all_csvs = sorted(p for p in META_DIR.rglob("*.csv"))
    print("CSVs found under data/meta/:")
    for p in all_csvs:
        print(f"  - {p.relative_to(META_DIR)} ({p.stat().st_size:,} bytes)")

    # Distinguish adoption train.csv from pawpularity train.csv by column schema
    adopt_df = None
    pawp_df = None
    for p in all_csvs:
        if p.name.lower() != "train.csv":
            continue
        df = pd.read_csv(p)
        if "AdoptionSpeed" in df.columns:
            adopt_df = (p, df)
        elif "Pawpularity" in df.columns:
            pawp_df = (p, df)

    if adopt_df:
        path, df = adopt_df
        print(f"\n=== Adoption Prediction ({path.relative_to(META_DIR)}) ===")
        print(f"Rows: {len(df):,}, Columns: {len(df.columns)}")
        print(f"Unique PetID: {df['PetID'].nunique():,}")
        print(f"Unique RescuerID: {df['RescuerID'].nunique():,}")
        print(f"Type split (1=Dog, 2=Cat): {df['Type'].value_counts().sort_index().to_dict()}")
        photo_bins = {
            "0 photos": int((df["PhotoAmt"] == 0).sum()),
            "1 photo": int((df["PhotoAmt"] == 1).sum()),
            "2 photos": int((df["PhotoAmt"] == 2).sum()),
            "3-5 photos": int(((df["PhotoAmt"] >= 3) & (df["PhotoAmt"] <= 5)).sum()),
            "6+ photos": int((df["PhotoAmt"] >= 6).sum()),
        }
        print(f"PhotoAmt distribution: {photo_bins}")
        print(f"Multi-photo pets (>=2 photos, same-pet continuity pool): {int((df['PhotoAmt'] >= 2).sum()):,}")
        rescuer_counts = df["RescuerID"].value_counts()
        print(
            f"Top 10 rescuers share: {rescuer_counts.head(10).sum():,} / {len(df):,} "
            f"({rescuer_counts.head(10).sum() / len(df) * 100:.1f}%)"
        )
        print(f"AdoptionSpeed counts: {df['AdoptionSpeed'].value_counts().sort_index().to_dict()}")
        print(
            "Top 5 (Type, Breed1, Color1) lookalike clusters:\n"
            + df.groupby(["Type", "Breed1", "Color1"]).size().sort_values(ascending=False).head(5).to_string()
        )
    else:
        print("\nAdoption train.csv not yet downloaded into data/meta/.")

    if pawp_df:
        path, df = pawp_df
        print(f"\n=== Pawpularity ({path.relative_to(META_DIR)}) ===")
        print(f"Rows: {len(df):,}, Columns: {len(df.columns)}")
        print(f"Column list: {list(df.columns)}")
        print(f"Pawpularity min/median/max: {df['Pawpularity'].min()} / {df['Pawpularity'].median()} / {df['Pawpularity'].max()}")
    else:
        print("\nPawpularity train.csv not yet downloaded into data/meta/.")


if __name__ == "__main__":
    main()
