#!/usr/bin/env python3
"""Build the 10x10 estimator's price table from the client's pricing workbook.

Reads EK_10x10_Pricing_AllPrograms*.xlsx (the "Source Pricing (DB)" and "Active 10x10" tabs),
resolves the workbook's own formulas (group-fills such as "=R27", the SUMPRODUCT 10x10 total),
and writes lib/estimator/ten-by-ten-prices.ts: every active program x door style x color the
dropdowns offer, with the 10x10 cabinet price. Per-linear-foot and the GreenSky payment are
worked out at render time from the constants the workbook keeps on the Source tab.

    python3 scripts/build-ten-by-ten-prices.py ~/Downloads/"Kichen estimator"/EK_10x10_Pricing_AllPrograms.xlsx

Re-run whenever EK sends a new workbook; commit the generated file.
"""
import json
import re
import sys
from collections import OrderedDict

import openpyxl

if len(sys.argv) < 2:
    sys.exit(__doc__)

wb = openpyxl.load_workbook(sys.argv[1], data_only=False)
src = wb["Source Pricing (DB)"]
active = wb["Active 10x10"]

# The site keys Star doors on one standard finish (the colour is the collection's own) and names
# Prism doors without the "Prism " prefix; the Dec 2026 workbook spells both differently.
SINGLE_FINISH = "Standard finish (single color)"
DOOR_ALIAS = {"Lasalle": "LaSalle"}


def labelled(label):
    """The value next to a label in column A of the Source tab (the assumptions block)."""
    for row in src.iter_rows(min_col=1, max_col=2):
        if isinstance(row[0].value, str) and row[0].value.strip().lower().startswith(label):
            return row[1].value
    raise ValueError(f"no '{label}' row in Source Pricing (DB)")


APR = float(labelled("apr"))
TERM = int(labelled("no. of months"))
LINEAR_FEET = float(labelled("linear ft"))

# The code columns sit between "Class key" and "10x10 SUM" on the header row (the row whose
# column A reads "Program"). The Oct 2026 workbook carried an explicit quantity row above it;
# the Dec 2026 one (W3630B) counts W2130 twice inside the SUM formula instead.
header_row = next(
    r[0].row for r in src.iter_rows(min_col=1, max_col=1) if str(r[0].value or "").strip() == "Program"
)
headers = OrderedDict((c.column_letter, str(c.value).strip()) for c in src[header_row] if c.value is not None)
letters = list(headers)
first = letters[letters.index(next(k for k, v in headers.items() if v == "Class key")) + 1]
sum_col = next(k for k, v in headers.items() if v == "10x10 SUM")
cols = letters[letters.index(first) : letters.index(sum_col)]
codes = [headers[c] for c in cols]
qty = []
for c in cols:
    v = src[f"{c}{header_row - 4}"].value if header_row > 4 else None
    qty.append(float(v) if isinstance(v, (int, float)) else 1.0)
sum_formula = str(src[f"{sum_col}{header_row + 1}"].value or "")
for extra in re.findall(r"\+\s*([A-Z]+)\d+", sum_formula):
    if extra in cols:
        qty[cols.index(extra)] += 1
if len(cols) != 12 or sum(qty) != 13:
    sys.exit(f"unexpected BOM layout: {list(zip(codes, qty))}")
print("BOM:", ", ".join(f"{c}x{q:g}" if q != 1 else c for c, q in zip(codes, qty)))
ref = re.compile(r"^=([A-Z]+)(\d+)$")


def cell(col, row, depth=0):
    v = src[f"{col}{row}"].value
    if isinstance(v, str) and (m := ref.match(v.strip())):
        if depth > 5:
            raise ValueError(f"reference loop at {col}{row}")
        return cell(m.group(1), int(m.group(2)), depth + 1)
    return float(v) if isinstance(v, (int, float)) else None


def total(row):
    values = [cell(c, row) for c in cols]
    if sum(v is not None for v in values) < 12:
        return None
    return round(sum(q * v for q, v in zip(qty, values) if v is not None), 2)


# The Active tab's price formula points at a Source row: "...'Source Pricing (DB)'!O43..."
src_row = re.compile(r"Source Pricing \(DB\)'!\$?" + sum_col + r"\$?(\d+)")

entries = []
for row in active.iter_rows(min_row=5, values_only=True):
    n, program, door, code, color, tier, price_formula, *_rest = row[:7] + (None,) * (7 - len(row[:7]))
    if not program or not door:
        continue
    m = src_row.search(str(price_formula or ""))
    if not m:
        continue
    price = total(int(m.group(1)))
    if price is None:
        print(f"  skip (no price): {program} | {door} | {color}")
        continue
    door = re.sub(r"^Prism ", "", door.strip())
    door = DOOR_ALIAS.get(door, door)
    if program.strip().startswith("Framed Star"):
        color = SINGLE_FINISH
    entries.append(
        OrderedDict(
            program=program.strip(),
            door=door,
            color=(color or "").strip(),
            tier=(tier or "").strip(),
            code=(int(code) if isinstance(code, (int, float)) else str(code).strip()) if code else None,
            price=price,
        )
    )

print(f"{len(entries)} rows; APR {APR}%, {TERM} months, {LINEAR_FEET} linear feet")
# The site keeps these three in lib/estimator/ten-by-ten-constants.ts; shout if the workbook moved.
consts = open("lib/estimator/ten-by-ten-constants.ts").read()
for name, value in (("TEN_BY_TEN_APR", APR), ("TEN_BY_TEN_TERM_MONTHS", TERM), ("TEN_BY_TEN_LINEAR_FEET", LINEAR_FEET)):
    if f"{name} = {value:g};" not in consts:
        print(f"  !! workbook {name} = {value:g} differs from ten-by-ten-constants.ts; update it by hand")
programs = OrderedDict()
for e in entries:
    programs.setdefault(e["program"], set()).add(e["door"])
for p, doors in programs.items():
    print(f"  {p}: {len(doors)} door styles")

out = f"""// GENERATED by scripts/build-ten-by-ten-prices.py from EK's 10x10 pricing workbook
// (EK_10x10_Pricing_AllPrograms_W3630B.xlsx: SalesPrice re-pulled 10 Dec 2026, W3630B in the BOM).
// Do not edit by hand; re-run the script when EK sends a new workbook.
//
// Every active program x door style x color the 10x10 estimator offers, with the 10x10 cabinet
// price (13 cabinets, about {LINEAR_FEET:g} linear feet, cabinets only). Color never changes the
// price within a door style and tier; shape never changes it at all.

// The APR, term and linear feet live in ten-by-ten-constants.ts (re-exported here for callers).
export {{
  TEN_BY_TEN_APR,
  TEN_BY_TEN_LINEAR_FEET,
  TEN_BY_TEN_TERM_MONTHS,
}} from './ten-by-ten-constants';

export interface TenByTenRow {{
  program: string;
  door: string;
  color: string;
  tier: string;
  /** The DB class id (Oct 2026 workbook) or class key such as FHPW (Dec 2026). */
  code: number | string | null;
  /** The 10x10 cabinet price in dollars. */
  price: number;
}}

export const TEN_BY_TEN_ROWS: TenByTenRow[] = {json.dumps(entries, indent=2, ensure_ascii=False)};
"""
path = "lib/estimator/ten-by-ten-prices.ts"
with open(path, "w") as f:
    f.write(out)
print(f"wrote {path}")
