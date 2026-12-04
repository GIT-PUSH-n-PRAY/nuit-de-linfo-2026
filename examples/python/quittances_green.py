"""The same receipts after GreenSkill: one batched HTTP call with a reused Session (GS-PY-02), one
SQL query for every account (GS-PY-03), a set lookup (GS-PY-04), "".join (GS-PY-01) and a line
iterator (GS-PY-05). Same output as quittances.py."""
import requests

LATE_LOTS = frozenset(["B0-01", "B0-07", "B1-03", "B1-11", "B2-05", "B2-09", "B3-02", "B3-14", "B4-06"])


def receipts(tenants, base_url, cursor):
    ids = [t["id"] for t in tenants]
    with requests.Session() as s:
        balances = s.get(f"{base_url}/balances", params={"ids": ",".join(map(str, ids))}).json()
    marks = ", ".join(["%s"] * len(ids))
    cursor.execute(f"SELECT tenant_id, iban FROM accounts WHERE tenant_id IN ({marks})", ids)
    ibans = dict(cursor.fetchall())
    return "".join(
        f"{t['name']};{t['rent']};{balances[str(t['id'])]};{ibans[t['id']]};{'RETARD' if t['lot'] in LATE_LOTS else ''}\n"
        for t in tenants
    )


def count_lines(path):
    with open(path, encoding="utf-8") as f:
        return sum(1 for _ in f)
