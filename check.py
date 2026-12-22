"""Checks listings.json before it is published. Run: python3 check.py [previous.json]"""
import json, re, sys
from datetime import date

KINDS = {"essay", "video", "project", "creative", "application", "noEssay"}
NEED = ["id", "name", "sponsor", "added", "checked", "kind", "about", "needs", "url", "sourceURL", "narrow", "small", "effort", "why"]
OPTIONAL = ["amount", "amountNote", "opened", "opens", "opensNote", "deadline", "deadlineNote", "isForm", "citizen", "minGPA", "maxIncome", "states"]
STATES = set("AL AK AS AZ AR CA CO CT DE FL GA GU HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND MP OH OK OR PA PR RI SC SD TN TX VI UT VT VA WA DC WV WI WY".split())
bad = []
items = json.load(open("listings.json"))
if not isinstance(items, list) or not items:
    sys.exit("The list is empty")
ids = [l.get("id") for l in items]
if len(ids) != len(set(ids)):
    bad.append("Two entries share an id")
for l in items:
    n = l.get("id", "?")
    bad += [f"{n}: missing {k}" for k in NEED if l.get(k) in (None, "", [])]
    bad += [f"{n}: unknown field {k}" for k in l if k not in NEED + OPTIONAL]
    if not re.fullmatch(r"[a-z0-9-]+", str(n)):
        bad.append(f"{n}: id must be lowercase words joined by dashes")
    if l.get("kind") not in KINDS:
        bad.append(f"{n}: unknown kind")
    for k in ("url", "sourceURL"):
        if not str(l.get(k, "")).startswith("https://"):
            bad.append(f"{n}: {k} must start with https")
    for k in ("added", "checked", "opened", "opens", "deadline"):
        if l.get(k) is not None:
            try:
                if len(l[k]) != 10: raise ValueError
                date.fromisoformat(l[k])
            except (ValueError, TypeError):
                bad.append(f"{n}: {k} must look like 2027-03-01")
    for k in ("narrow", "small", "effort"):
        if type(l.get(k)) not in (int, float) or not 0 <= l[k] <= 1:
            bad.append(f"{n}: {k} must be from 0 to 1")
    if len(l.get("why") or []) != 3:
        bad.append(f"{n}: why needs three reasons")
    for k in ("amount", "maxIncome"):
        if l.get(k) is not None and (type(l[k]) is not int or l[k] <= 0):
            bad.append(f"{n}: {k} must be a whole number")
    if "states" in l and not (isinstance(l["states"], list) and l["states"] and set(map(str, l["states"])) <= STATES):
        bad.append(f"{n}: states must list two-letter codes such as NY")
if len(sys.argv) > 1:
    gone = {l["id"] for l in json.load(open(sys.argv[1]))} - set(ids)
    bad += [f"{i}: was removed or renamed, keep it" for i in sorted(gone)]
if bad:
    sys.exit("\n".join(bad))
print(f"{len(items)} scholarships, all valid")
