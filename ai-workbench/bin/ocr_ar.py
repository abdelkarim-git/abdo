"""Arabic OCR that keeps the printed tashkeel (Nuqta-Arabic-OCR 0.8B on llama.cpp, CPU, offline).
Usage: wb ocr-ar FILE(.pdf|image) [-o OUT.txt] [--pages 3-7] [--plain | --markdown]
The first run builds the reader and downloads the model (~770 MB, about 5 min); later runs start at once.
About 1 minute a page on 4 cores. Not for mushaf pages: take Qur'anic text from the mushaf data instead.
"""
import argparse, hashlib, os, re, subprocess, sys, tarfile, tempfile
from pathlib import Path

WB = Path(os.environ.get("WB_HOME", "/opt/wb"))
DIR = WB / "models/nuqta"
BIN = WB / "bin/llama-mtmd-cli"
HF = "https://huggingface.co/SalahALHaismawi/Nuqta-Arabic-OCR-0.8B-GGUF/resolve/main/"
MODEL, VISION = "nuqta-ocr-0.8b-Q4_K_M.gguf", "nuqta-ocr-0.8b-mmproj-f16.gguf"
SHA = {MODEL: "e68f6da1531330fa499e30f4b8d240936299ee6e1e2865dd01aa8ec482960f07",
       VISION: "ca24aaf3a572147676411ba661f754eeadb66aa1daf8d133dc001e556370ed41"}
# llama.cpp source as vendored in llama-cpp-python: GitHub release binaries are blocked in the cloud container.
SRC = "https://files.pythonhosted.org/packages/6c/50/e3eba8a25c3927659da15d80bdc3f5ce8692f4f7cda16eeabde5185e1164/llama_cpp_python-0.3.38.tar.gz"
SRC_SHA = "0570c9736b5e2a239b651da18687238eeba7fc2369dcdfd8cbb009dc1321e23f"
PROMPTS = {
    "exact": "Transcribe the Arabic text in this image exactly as written. Include only the diacritics (tashkeel) that are visible in the image.",
    "plain": "Transcribe the Arabic text in this image without any diacritics.",
    "markdown": "Convert this document to Markdown: headings, paragraphs, lists and tables in reading order. Include only the diacritics visible in the image.",
}
MAX_PIXELS = 2.4e6  # the size the model was trained on; small pages lose accuracy
MAX_TOKENS = 4096


def fetch(url, dest, sha):
    if dest.exists():
        return
    part = dest.with_name(dest.name + ".part")
    subprocess.run(["curl", "-sfSL", "--retry", "5", "--retry-delay", "20", "--retry-all-errors", "-o", str(part), url], check=True)
    with open(part, "rb") as f:
        got = hashlib.file_digest(f, "sha256").hexdigest()
    if got != sha:
        part.unlink()
        sys.exit(f"ocr-ar: checksum mismatch for {url}")
    part.rename(dest)


def install():
    DIR.mkdir(parents=True, exist_ok=True)
    BIN.parent.mkdir(parents=True, exist_ok=True)
    for name, sha in SHA.items():
        fetch(HF + name, DIR / name, sha)
    if BIN.exists():
        return
    print("ocr-ar: building the reader (once, a few minutes)", file=sys.stderr)
    with tempfile.TemporaryDirectory() as tmp:
        tmp = Path(tmp)
        fetch(SRC, tmp / "src.tgz", SRC_SHA)
        with tarfile.open(tmp / "src.tgz") as tar:
            tar.extractall(tmp, filter="data")
        src = next(tmp.glob("*/vendor/llama.cpp"))
        flags = ["-DCMAKE_BUILD_TYPE=Release", "-DBUILD_SHARED_LIBS=OFF", "-DLLAMA_BUILD_TESTS=OFF", "-DLLAMA_OPENSSL=OFF"]
        subprocess.run(["cmake", "-S", str(src), "-B", str(tmp / "build"), *flags], check=True, stdout=subprocess.DEVNULL)
        subprocess.run(["cmake", "--build", str(tmp / "build"), "--target", "llama-mtmd-cli", "-j", str(os.cpu_count())],
                       check=True, stdout=subprocess.DEVNULL)
        built = tmp / "build/bin/llama-mtmd-cli"
        subprocess.run(["install", "-m", "755", str(built), str(BIN)], check=True)


def page_images(path, pages):
    from PIL import Image, ImageOps
    if path.suffix.lower() != ".pdf":
        yield 1, ImageOps.exif_transpose(Image.open(path)).convert("RGB")
        return
    import pymupdf
    with pymupdf.open(path) as doc:
        first, last = pages or (1, doc.page_count)
        for n in range(first, min(last, doc.page_count) + 1):
            page = doc[n - 1]
            zoom = (MAX_PIXELS / (page.rect.width * page.rect.height)) ** 0.5
            pix = page.get_pixmap(matrix=pymupdf.Matrix(zoom, zoom), alpha=False)
            yield n, Image.frombytes("RGB", (pix.width, pix.height), pix.samples)


def fit(im):
    page_shaped = max(im.size) <= 2 * min(im.size) and min(im.size) >= 450
    scale = (MAX_PIXELS / (im.width * im.height)) ** 0.5
    return im.resize((round(im.width * scale), round(im.height * scale))) if page_shaped or scale < 1 else im


def read(im, mode):
    with tempfile.NamedTemporaryFile(suffix=".png") as f:
        fit(im).save(f.name)
        r = subprocess.run([str(BIN), "-m", str(DIR / MODEL), "--mmproj", str(DIR / VISION), "--image", f.name, "--temp", "0",
                            "-c", "8192", "-n", str(MAX_TOKENS), "--image-max-tokens", "4096", "-p", PROMPTS[mode]],
                           capture_output=True, text=True)
    if r.returncode:
        sys.exit("ocr-ar: " + r.stderr.strip()[-500:])
    return re.sub(r"<think>.*?</think>", "", r.stdout, flags=re.S).strip()


def page_range(text):
    first, _, last = text.partition("-")
    return int(first), int(last or first)


if __name__ == "__main__":
    ap = argparse.ArgumentParser(prog="wb ocr-ar", description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("file", type=Path)
    ap.add_argument("-o", "--out", type=Path)
    ap.add_argument("--pages", type=page_range, help="PDF pages, e.g. 3-7 or 12")
    kind = ap.add_mutually_exclusive_group()
    kind.add_argument("--plain", dest="mode", action="store_const", const="plain", help="leave out tashkeel")
    kind.add_argument("--markdown", dest="mode", action="store_const", const="markdown", help="headings and tables as Markdown")
    a = ap.parse_args()
    install()
    parts = []
    for n, im in page_images(a.file, a.pages):
        parts.append(read(im, a.mode or "exact"))
        if a.out:  # written page by page, so a stopped run keeps what it has read
            a.out.write_text("\n\n".join(parts) + "\n", encoding="utf-8")
            print(f"page {n} read", file=sys.stderr)
        else:
            print(parts[-1] + "\n", flush=True)
