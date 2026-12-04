#!/usr/bin/env python3
"""GreenSkill A/B: what an eco-design audit really costs in tokens, with and without the skill.

Copies a repository twice, installs the skill in one copy only, then runs the same French prompt
headless in both with Claude Code: same model, read-only tools, same budget. Writes each run's
transcript (stream-json) and prints the measured usage: tokens, cost, time, turns, files read.

    python scripts/greenskill-ab.py <repo> --work <empty dir> [--model sonnet] [--budget 5] [--timeout 1500]

Needs Claude Code (`claude`) logged in. Spends real tokens: `--budget` caps each run.
"""
from __future__ import annotations

import argparse
import concurrent.futures
import json
import os
import shutil
import subprocess
import sys
import time

SKILL = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".claude", "skills", "greenskill-analyser")
PROMPT = (
    "Réduis la consommation de ce code : trouve les problèmes de performance et d'éco-conception les plus importants "
    "de ce dépôt (processeur, mémoire, réseau, base de données). Ne modifie aucun fichier. Termine par la liste des "
    "problèmes que tu as confirmés en lisant le code, une ligne par problème : fichier:ligne | problème | correction proposée."
)
# the same tools for both runs: read, search and the shell (the skill runs its scanner there); no editing
TOOLS = ["Read", "Grep", "Glob", "Skill", "Bash", "PowerShell"]
DENY = ["Edit", "Write", "NotebookEdit", "WebFetch", "WebSearch"]
IGNORE = shutil.ignore_patterns(".git", "node_modules", "bin", "obj", "dist", "__pycache__", ".vs", ".idea")


def claude_exe() -> str:
    found = shutil.which("claude")
    if found and found.lower().endswith((".cmd", ".ps1")):  # npm shim on Windows: call the binary itself
        exe = os.path.join(os.path.dirname(found), "node_modules", "@anthropic-ai", "claude-code", "bin", "claude.exe")
        if os.path.isfile(exe):
            return exe
    if not found:
        sys.exit("claude (Claude Code) not found on PATH")
    return found


def run_arm(exe: str, cwd: str, log: str, model: str, budget: float, timeout: int) -> dict:
    cmd = [exe, "-p", "--model", model, "--setting-sources", "project", "--strict-mcp-config",
           "--permission-mode", "dontAsk", "--allowedTools", *TOOLS, "--disallowedTools", *DENY,
           "--max-budget-usd", str(budget), "--no-session-persistence", "--output-format", "stream-json", "--verbose"]
    t0 = time.time()
    with open(log, "w", encoding="utf-8") as out, open(log + ".err", "w", encoding="utf-8") as err:
        p = subprocess.Popen(cmd, cwd=cwd, stdin=subprocess.PIPE, stdout=out, stderr=err)
        p.stdin.write(PROMPT.encode("utf-8"))
        p.stdin.close()
        try:
            p.wait(timeout=timeout)
            timed_out = False
        except subprocess.TimeoutExpired:
            p.kill()
            timed_out = True
    return summarize(log, time.time() - t0, timed_out)


def summarize(log: str, wall: float, timed_out: bool) -> dict:
    usage = {"input_tokens": 0, "cache_creation_input_tokens": 0, "cache_read_input_tokens": 0, "output_tokens": 0}
    seen, tools, reads, result = set(), {}, set(), None
    skill_used = False
    with open(log, encoding="utf-8", errors="replace") as f:
        for line in f:
            try:
                ev = json.loads(line)
            except ValueError:
                continue
            if ev.get("type") == "result":
                result = ev
            if ev.get("type") != "assistant":
                continue
            msg = ev.get("message", {})
            if msg.get("id") not in seen:  # one API call can arrive as several events
                seen.add(msg.get("id"))
                for k in usage:
                    usage[k] += (msg.get("usage") or {}).get(k) or 0
            for block in msg.get("content") or []:
                if block.get("type") != "tool_use":
                    continue
                name = block.get("name", "")
                tools[name] = tools.get(name, 0) + 1
                inp = block.get("input") or {}
                if name == "Read":
                    reads.add(inp.get("file_path", ""))
                if (name == "Skill" and "greenskill" in json.dumps(inp)) or "scan.py" in json.dumps(inp):
                    skill_used = True
    out = {"wall_s": round(wall), "timed_out": timed_out, "skill_used": skill_used, "tool_calls": tools,
           "files_read": len(reads), "usage_from_messages": usage}
    if result:
        out.update({k: result.get(k) for k in ("subtype", "is_error", "duration_ms", "num_turns", "total_cost_usd")})
        out["usage"] = result.get("usage")
        out["model_usage"] = result.get("modelUsage")
        out["answer"] = result.get("result")
    u = out.get("usage") or usage
    out["tokens_total"] = sum((u.get(k) or 0) for k in usage)
    return out


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("repo")
    ap.add_argument("--work", required=True, help="an empty directory for the two copies and the transcripts")
    ap.add_argument("--model", default="sonnet")
    ap.add_argument("--budget", type=float, default=5.0, help="max USD per run")
    ap.add_argument("--timeout", type=int, default=1500, help="max seconds per run")
    a = ap.parse_args()
    name = os.path.basename(os.path.abspath(a.repo).rstrip("\\/"))
    os.makedirs(a.work, exist_ok=True)
    arms = {}
    for arm in ("skill", "baseline"):
        dst = os.path.join(a.work, f"{name}-{arm}")
        if not os.path.isdir(dst):
            shutil.copytree(a.repo, dst, ignore=IGNORE)
        if arm == "skill":
            shutil.copytree(SKILL, os.path.join(dst, ".claude", "skills", "greenskill-analyser"),
                            ignore=shutil.ignore_patterns("__pycache__"), dirs_exist_ok=True)
        arms[arm] = dst
    exe = claude_exe()
    with concurrent.futures.ThreadPoolExecutor(2) as pool:
        futs = {arm: pool.submit(run_arm, exe, dst, os.path.join(a.work, f"{name}-{arm}.jsonl"),
                                 a.model, a.budget, a.timeout) for arm, dst in arms.items()}
        res = {arm: f.result() for arm, f in futs.items()}
    with open(os.path.join(a.work, f"{name}-ab.json"), "w", encoding="utf-8") as f:
        json.dump({"repo": name, "model": a.model, "prompt": PROMPT, "runs": res}, f, ensure_ascii=False, indent=1)
    print(f"{name} ({a.model})          with skill      without")
    for key in ("tokens_total", "total_cost_usd", "duration_ms", "num_turns", "files_read", "skill_used", "subtype"):
        print(f"  {key:16} {str(res['skill'].get(key)):>14}  {str(res['baseline'].get(key)):>14}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
