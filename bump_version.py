#!/usr/bin/env python3
"""改版時更新頁面最上方的版本號（index.html、dividend.html 與 uos.html 同步）。
用法：
  python3 bump_version.py            # 用現在的台北時間
  python3 bump_version.py 12:50      # 指定今天的時:分（台北時間）
  python3 bump_version.py 115/12/09 12:50
格式：版本 民國年/月/日 時:分。改完再 git commit / push。
版本號只顯示在網頁最上方，互動版與話術 PDF 不會印出。"""
import re, sys
from datetime import datetime, timezone, timedelta

TPE = timezone(timedelta(hours=8))
now = datetime.now(TPE)
args = sys.argv[1:]
if len(args) == 2:
    ver = f"{args[0]} {args[1]}"
elif len(args) == 1 and ":" in args[0]:
    ver = f"{now.year - 1911}/{now:%m/%d} {args[0]}"
elif not args:
    ver = f"{now.year - 1911}/{now:%m/%d} {now:%H:%M}"
else:
    sys.exit(__doc__)
if not re.fullmatch(r"\d{3}/\d{2}/\d{2} \d{2}:\d{2}", ver):
    sys.exit("格式錯誤，應為 115/12/09 12:50")

pat = re.compile(r'(<span class="build-ver-top" id="buildVersion" data-build-version=")[^"]*(">版本 )[^<]*(</span>)')
for f in ("index.html", "dividend.html", "uos.html"):
    s = open(f, encoding="utf-8").read()
    s2, n = pat.subn(lambda m: m.group(1) + ver + m.group(2) + ver + m.group(3), s)
    if n != 1:
        sys.exit(f"{f}: 找不到版本號（{n} 處）")
    open(f, "w", encoding="utf-8").write(s2)
    print(f"{f}: 版本 {ver}")
