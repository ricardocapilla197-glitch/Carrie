#!/usr/bin/env python3
"""QA check for vocab news articles.

Usage: check_article.py article.txt words.txt [--target 600]

article.txt : article text; target words may be wrapped in **bold** markers.
words.txt   : one target word per line.

Checks (exit 1 on any failure):
  1. word count within +/-15% of --target
  2. every target word present (inflections allowed, e.g. dispatch -> dispatched)
  3. no sentence contains more than 2 target words
"""
import argparse
import re
import sys


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("article")
    ap.add_argument("words")
    ap.add_argument("--target", type=int, default=600)
    a = ap.parse_args()

    text = open(a.article, encoding="utf-8").read()
    plain = text.replace("*", "")
    words = [w.strip().lower() for w in open(a.words, encoding="utf-8") if w.strip()]

    ok = True
    wc = len(plain.split())
    lo, hi = int(a.target * 0.85), int(a.target * 1.15)
    print(f"word count: {wc} (allowed {lo}-{hi})")
    if not lo <= wc <= hi:
        print(f"FAIL: word count {wc} out of range")
        ok = False

    for w in words:
        if not re.search(r"\b" + re.escape(w) + r"\w*", plain, re.I):
            print("MISSING:", w)
            ok = False

    for s in re.split(r"(?<=[.!?])\s+", plain):
        hits = [w for w in words if re.search(r"\b" + re.escape(w) + r"\w*", s, re.I)]
        if len(hits) > 2:
            print("DENSE (%d): %s -> %s" % (len(hits), ",".join(hits), s[:100]))
            ok = False

    print("PASS" if ok else "FAIL")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
