# /// script
# requires-python = ">=3.11"
# dependencies = ["fonttools==4.69.1", "brotli==1.2.0"]
# ///
"""화면에 쓰는 글자만 담은 글꼴 파일을 만든다.

    npm run fonts        (= uv run scripts/fonts/build.py)

한글 글꼴은 통째로 실으면 수 MB 라서 글꼴마다 셋으로 나눈다.

  1  첫 화면에 나오는 글자      모든 쪽에서 먼저 받는다
  2  그 밖에 글 본문에 쓴 글자  그 글자가 나오는 쪽에서만 받는다
  3  나머지 한글 2,350자        새 글에 처음 쓰는 글자가 나올 때만 받는다

새 글을 쓰고 다시 돌리지 않아도 글자는 빠지지 않는다. 3번이 받쳐 준다.
글꼴 원본은 Google Fonts 저장소의 한 커밋으로 못박아 둔다.
"""

import re
import tempfile
import urllib.request
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "src/app/fonts"
SOURCE = (
    "https://raw.githubusercontent.com/google/fonts/"
    "d50d12f162efc7bde4ce60f64b03949c56c9f317/ofl"
)
ASCII = {chr(c) for c in range(0x20, 0x7F)}
# 한글 완성형 2,350자와 함께 KS X 1001 에 있는, 글에 흔히 쓰는 문장 부호
MARKS = set("·…–—‘’“”′″※→←↑↓○●□■△▲◇◆☆★♥♡『』「」《》〈〉×÷±≤≥≠℃％")
KOREAN = {
    bytes([a, b]).decode("euc-kr")
    for a in range(0xB0, 0xC9)
    for b in range(0xA1, 0xFF)
}


def read_posts():
    """글마다 머리글과 본문, 그 가운데 글꼴이 다른 제목·두 칸·소제목·인용"""
    for path in sorted((ROOT / "_posts").rglob("*.md")):
        text = path.read_text(encoding="utf-8")
        _, head, body = text.split("---", 2)
        field = lambda name: "".join(re.findall(rf"^{name}:(.*)$", head, re.M))
        yield {
            "title": field("title"),
            "head": head,
            "columns": field("spent") + field("left"),
            "headings": "".join(re.findall(r"^#{1,6} (.*)$", body, re.M)),
            "quotes": "".join(re.findall(r"^\s*> (.*)$", body, re.M)),
            "body": body,
        }


def interface_text():
    """화면 코드에 적힌 문구. 주석은 화면에 안 나오므로 뺀다."""
    text = ""
    for folder in ("src/app", "src/components", "src/lib"):
        for path in (ROOT / folder).rglob("*.ts*"):
            if "__tests__" in path.parts or path.name == "fonts.ts":
                continue
            source = path.read_text(encoding="utf-8")
            source = re.sub(r"/\*.*?\*/", "", source, flags=re.S)
            text += re.sub(r"(?m)(^|\s)//.*$", "", source)
    return {c for c in text if c > "\x7f"}


def unicode_range(chars):
    points = sorted(map(ord, chars))
    runs = []
    for point in points:
        if runs and point == runs[-1][1] + 1:
            runs[-1][1] = point
        else:
            runs.append([point, point])
    return ", ".join(
        f"U+{a:X}" if a == b else f"U+{a:X}-{b:X}" for a, b in runs
    )


def build(source, target, chars, weights):
    options = subset.Options()
    options.layout_features = ["kern", "liga", "calt", "ccmp", "locl", "mark"]
    options.hinting = False
    options.flavor = "woff2"
    options.name_IDs = [0, 1, 2, 13, 14]
    font = TTFont(source)
    covered = chars & {chr(c) for c in font.getBestCmap()}
    subsetter = subset.Subsetter(options)
    subsetter.populate(unicodes=[ord(c) for c in covered])
    subsetter.subset(font)
    if weights:
        font = instancer.instantiateVariableFont(font, {"wght": weights})
    subset.save_font(font, target, options)
    return covered


def main():
    posts = list(read_posts())
    joined = lambda *keys: {c for p in posts for k in keys for c in p[k]}
    ui = interface_text()
    written = joined("head", "body")
    # 손글씨 칸에 화면 코드가 적는 말(칸 이름, 만든 것의 상태)
    ledger_words = set("쓴 것 남은 것 지금 운영 중 개발 중 아카이브")

    # (상수 이름, 파일 이름, 원본, 두께 범위, 1번 묶음, 2번 묶음)
    families = [
        (
            "body",
            "noto-sans-kr",
            "notosanskr/NotoSansKR%5Bwght%5D.ttf",
            (400, 800),
            ASCII | MARKS | ui | joined("title"),
            written,
        ),
        (
            "title",
            "gowun-batang",
            "gowunbatang/GowunBatang-Bold.ttf",
            None,
            ASCII | MARKS | joined("title") | set("Jell의 세상 사는 이야기"),
            joined("headings") | ui,
        ),
        (
            "hand",
            "gaegu",
            "gaegu/Gaegu-Bold.ttf",
            None,
            ASCII | ledger_words | joined("columns", "quotes"),
            written,
        ),
    ]

    OUT.mkdir(parents=True, exist_ok=True)
    code = [
        "// `npm run fonts` 가 만드는 파일이다. 손으로 고치지 않는다.",
        "import localFont from 'next/font/local'",
        "",
    ]
    names = []
    with tempfile.TemporaryDirectory() as folder:
        for name, file, address, weights, first, second in families:
            source = Path(folder) / f"{file}.ttf"
            urllib.request.urlretrieve(f"{SOURCE}/{address}", source)
            licence = address.split("/")[0]
            urllib.request.urlretrieve(
                f"{SOURCE}/{licence}/OFL.txt", OUT / f"{file}-OFL.txt"
            )
            second = (second | MARKS) - first
            third = KOREAN - first - second
            for number, chars in enumerate((first, second, third), start=1):
                target = OUT / f"{file}-{number}.woff2"
                covered = build(source, target, chars, weights)
                size = target.stat().st_size
                print(f"{target.name}: {len(covered)}자 {size:,}바이트")
                names.append(f"{name}{number}")
                # 앞의 둘에 없는 글자만 여기까지 온다. 낱낱이 적으면 CSS 만 커진다.
                used = "U+AC00-D7A3" if number == 3 else unicode_range(covered)
                code.append(
                    f"const {name}{number} = localFont({{"
                    f"src: './fonts/{target.name}',"
                    f"weight: '{'400 800' if weights else '700'}',"
                    f"variable: '--font-{name}-{number}',"
                    f"display: 'swap',"
                    f"preload: {'true' if number == 1 else 'false'},"
                    "adjustFontFallback: false,"
                    "declarations: [{ prop: 'unicode-range', value: "
                    f"'{used}' }}],"
                    "})\n"
                )

    code.append(
        "/** `<html>` 에 붙이면 globals.css 의 글꼴 변수가 채워진다 */\n"
        "export const fontVariables = ["
        + ",".join(names)
        + "].map(font => font.variable).join(' ')\n"
    )
    (ROOT / "src/app/fonts.ts").write_text("\n".join(code), encoding="utf-8")


main()
