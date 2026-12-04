"""GreenSkill demo (Python): rent receipts built the wasteful way (GS-PY-01..05)."""
import requests

LATE_LOTS = ["B0-01", "B0-07", "B1-03", "B1-11", "B2-05", "B2-09", "B3-02", "B3-14", "B4-06"]


def receipts(tenants, base_url, cursor):
    out = ""
    for t in tenants:
        balance = requests.get(f"{base_url}/balance/{t['id']}").json()["balance"]   # GS-PY-02
        cursor.execute("SELECT iban FROM accounts WHERE tenant_id = %s", (t["id"],))  # GS-PY-03
        iban = cursor.fetchone()[0]
        flag = "RETARD" if t["lot"] in LATE_LOTS else ""                             # GS-PY-04
        out += f"{t['name']};{t['rent']};{balance};{iban};{flag}\n"                  # GS-PY-01
    return out


def count_lines(path):
    with open(path, encoding="utf-8") as f:
        return len(f.readlines())                                                     # GS-PY-05
