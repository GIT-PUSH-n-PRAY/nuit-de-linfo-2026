"""Measures examples/python before/after with fakes: an HTTP API and a database that each cost
1 ms per round trip, 300 tenants. Standard library only:  python examples/python/bench_quittances.py"""
import os
import sys
import time
import types

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, "..", "..", ".claude", "skills", "greenskill-analyser", "scripts", "bench_template")]

CALLS = {"http": 0, "sql": 0}
LATENCY = 0.001


class Resp:
    def __init__(self, data):
        self.data = data

    def json(self):
        return self.data


def fake_get(url, params=None):
    CALLS["http"] += 1
    time.sleep(LATENCY)
    if params and "ids" in params:
        return Resp({i: int(i) * 10 for i in params["ids"].split(",")})
    return Resp({"balance": int(url.rsplit("/", 1)[1]) * 10})


class Session:
    def __enter__(self):
        return self

    def __exit__(self, *a):
        return False

    get = staticmethod(fake_get)


sys.modules["requests"] = types.SimpleNamespace(get=fake_get, Session=Session)


class Cursor:
    def execute(self, sql, args):
        CALLS["sql"] += 1
        time.sleep(LATENCY)
        self.rows = [(i, f"FR76-{i:06d}") for i in args]

    def fetchone(self):
        return (self.rows[0][1],)

    def fetchall(self):
        return self.rows


import quittances as before  # noqa: E402
import quittances_green as after  # noqa: E402
from bench import compare  # noqa: E402

lots = ["B0-01", "B2-02", "B3-14", "B4-08"]
tenants = [{"id": i, "name": f"Locataire {i}", "rent": 600 + i % 300, "lot": lots[i % 4]} for i in range(1, 301)]

same = before.receipts(tenants, "http://api", Cursor()) == after.receipts(tenants, "http://api", Cursor())
print("identical output:", same)
for name, mod in (("before", before), ("after", after)):
    CALLS.update(http=0, sql=0)
    mod.receipts(tenants, "http://api", Cursor())
    print(f"{name}: {CALLS['http']} HTTP calls, {CALLS['sql']} SQL queries")
compare("receipts, 300 tenants, 1 ms per round trip", lambda: before.receipts(tenants, "http://api", Cursor()),
        lambda: after.receipts(tenants, "http://api", Cursor()), runs=5)
