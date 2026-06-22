#!/usr/bin/env python3
"""
Clean, consolidate and assign unique item codes to the PHX inventory.

Code format:  [photographer][item][crew][location]   e.g.  P1C1PHXMUM
  photographer : P1..Pn  (one per kit/owner, see KIT_MAP legend)
  item         : type letter(s) + running number within that photographer's kit
                 (C1 = first camera, C2 = second camera, L1 = first lens, ...)
  crew         : value of the CREW column (PHX / MGX)
  location     : value of the LOCATION column (MUM / BLR / DEL / AMD)

Multi-quantity rows are expanded to one row per physical unit, each unit
getting its own sequential code.
"""
import csv
import re
from collections import defaultdict

SRC = "data/source_raw.csv"
OUT = "data/inventory_clean.csv"
LEGEND = "data/code_legend.csv"


def norm(s: str) -> str:
    """Collapse whitespace and trim."""
    return re.sub(r"\s+", " ", (s or "").strip())


# --- Kit -> (photographer code, clean kit name, default crew, default location)
# Normalised (upper, single-spaced) kit string is the key.
KIT_MAP = {
    "SZ KIT": ("P1", "SZ Kit"),
    "AK KIT": ("P2", "AK Kit"),
    "PS KIT": ("P3", "PS Kit"),
    "SA KIT": ("P4", "SA Kit"),
    "IG KIT": ("P5", "IG Kit"),
    "P0 KIT": ("P6", "P0 Kit"),
    "P0": ("P6", "P0 Kit"),
    "Q": ("P7", "Q (Office / Misc)"),
    "A-KIT MGX (RED BAG)": ("V1", "A-Kit MGX (Red Bag)"),
    "B-KIT MGX (THINK TANK)": ("V2", "B-Kit MGX (Think Tank)"),
    "GENERAL": ("GEN", "MGX General"),
}


def resolve_kit(kit_raw: str, crew: str):
    key = norm(kit_raw).upper()
    if key in KIT_MAP:
        return KIT_MAP[key]
    # Fallback: empty / unknown kit -> bucket by crew
    if norm(crew).upper() == "MGX":
        return ("GEN", "MGX General")
    return ("P0X", norm(kit_raw) or "Unassigned")


# --- Item name -> type code.  Keys are normalised lower-case ITEM values.
TYPE_CODES = {
    "camera": "C",
    "camera cover": "CC",
    "camera bag": "BG",
    "lens": "L",
    "lens hood": "LH",
    "lens hoods": "LH",
    "lens pouch": "LP",
    "lens blower": "LBL",
    "lens adapter": "AD",
    "adaptor": "AD",
    "battery": "B",
    "ad 200 battery": "B",
    "rechargeable battery (trigger)": "B",
    "slider one v2 batteries": "B",
    "charger": "CH",
    "li-ion battery charger": "CH",
    "memory card": "M",
    "memory card case": "MC",
    "memory card case ": "MC",
    "card case": "MC",
    "card reader": "CR",
    "cf card reader": "CR",
    "xqd card reader": "CR",
    "sd card reader": "CR",
    "light": "LT",
    "flash light": "LT",
    "ad 200": "LT",
    "octa flash": "OF",
    "trigger": "TR",
    "godox t 2.4g trigger": "TR",
    "godox r 2.4g trigger": "TR",
    "trigger cell": "TC",
    "softbox": "SB",
    "cable": "CB",
    "copper cable": "CB",
    "tablet": "TB",
    "laptop": "LAP",
    "desktop": "DT",
    "monitor": "MON",
    "field monitor": "MON",
    "tripod": "TP",
    "tripod ": "TP",
    "tripod head": "TH",
    "tripod bag": "TPB",
    "hard disk": "HD",
    "hard case": "HC",
    "hardcase accessories": "HCA",
    "reflector": "RF",
    "sd apapter for microsd": "SDA",
    "light stand": "LS",
    "light stand bag": "LSB",
    "stand bag (black)": "LSB",
    "light bulb": "LB",
    "bulb + adaptor": "LB",
    "black cloth": "CL",
    "white cloth": "CL",
    "fibre cloth": "FC",
    "cloth": "CL",
    "grey cards": "GC",
    "grey card": "GC",
    "grey,white,black card": "GC",
    "flash diffuser": "DF",
    "diffuser": "DF",
    "modifier": "MOD",
    "flash modifier": "MOD",
    "viewfinder": "VF",
    "mic": "MIC",
    "recorder": "REC",
    "power bank": "PB",
    "gimbal": "GMB",
    "gimbal parts": "GMP",
    "drone": "DR",
    "slider": "SL",
    "slider ": "SL",
    "sling bag": "SLB",
    "cricket bag": "BG",
    "l bracket": "LBR",
    "base plate": "BP",
    "asm plate": "AP",
    "radio": "RD",
    "filter": "FL",
    "wireless tether": "WT",
    "battery pouch": "BPC",
    "case": "CS",
    "allen key case": "AKC",
    "mobile phone clamp": "MPC",
    "barndoor": "BD",
    "extras": "EX",
    "belts and straps": "BS",
    "8 adapter rings": "AR",
    "tablet ": "TB",
}


def type_code(item: str) -> str:
    key = norm(item).lower()
    if key in TYPE_CODES:
        return TYPE_CODES[key]
    # Fallback: initials of the item words, upper-cased, max 3 chars
    words = re.findall(r"[A-Za-z0-9]+", item)
    if not words:
        return "X"
    code = "".join(w[0] for w in words[:3]).upper()
    return code or "X"


def parse_qty(q: str) -> int:
    q = norm(q)
    if not q:
        return 1
    m = re.match(r"\d+", q)
    return int(m.group()) if m else 1


def derive_status(notes: str, checked: str) -> str:
    n = norm(notes).upper()
    if any(k in n for k in ("NO IDEA WHERE", "CORRUPTED")):
        return "Unknown / Lost"
    if "MISSING" in n:
        return "Missing"
    if "GIVEN TO" in n or "TO MGX" in n:
        return "Transferred"
    if "NOT IN USE" in n or "NOT USED" in n or "NOT OF ANY USE" in n or "OF ANY USE" in n:
        return "Retired / Not in use"
    return "Available"


OUT_FIELDS = [
    "Item Code", "Item", "Make", "Model", "Mount", "Aperture", "Type", "Details",
    "Serial Number", "Purchase Date", "Purchase Price", "Vendor", "Warranty",
    "Photographer", "Kit", "Crew", "Location", "Status", "Verified", "Notes",
]


def main():
    with open(SRC, newline="", encoding="utf-8") as f:
        rows = list(csv.DictReader(f))

    # running counter per (photographer, type code)
    counters = defaultdict(int)
    out_rows = []

    for r in rows:
        item = norm(r["ITEM"])
        if not item:  # skip the blank MISCL placeholder rows
            continue

        crew = norm(r["CREW"]) or "PHX"
        location = norm(r["LOCATION"]) or "MUM"
        photog, kit_name = resolve_kit(r["Storage (KIT)"], crew)
        tcode = type_code(item)
        qty = parse_qty(r["Quantity"])
        status = derive_status(r["NOTES"], r["Checked with list"])
        verified = norm(r["Checked with list"])

        for _ in range(qty):
            counters[(photog, tcode)] += 1
            seq = counters[(photog, tcode)]
            code = f"{photog}{tcode}{seq}{crew}{location}"
            out_rows.append({
                "Item Code": code,
                "Item": item,
                "Make": norm(r["Make"]),
                "Model": norm(r["Model"]),
                "Mount": norm(r["Mount"]),
                "Aperture": norm(r["Aperture"]),
                "Type": norm(r["Type"]),
                "Details": norm(r["Details"]),
                "Serial Number": norm(r["Serial Number"]),
                "Purchase Date": norm(r["Purchase date"]),
                "Purchase Price": norm(r["Purchase Price"]),
                "Vendor": norm(r["Vendor"]),
                "Warranty": norm(r["Warranty"]),
                "Photographer": photog,
                "Kit": kit_name,
                "Crew": crew,
                "Location": location,
                "Status": status,
                "Verified": verified,
                "Notes": norm(r["NOTES"]),
            })

    with open(OUT, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=OUT_FIELDS)
        w.writeheader()
        w.writerows(out_rows)

    # Legend of photographer codes
    seen = {}
    for r in out_rows:
        seen.setdefault(r["Photographer"], (r["Kit"], r["Crew"]))
    with open(LEGEND, "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["Photographer Code", "Kit", "Crew"])
        for p in sorted(seen, key=lambda x: (len(x), x)):
            w.writerow([p, seen[p][0], seen[p][1]])

    print(f"Source rows         : {len(rows)}")
    print(f"Output items (units): {len(out_rows)}")
    print(f"Photographer codes  : {sorted(seen)}")


if __name__ == "__main__":
    main()
