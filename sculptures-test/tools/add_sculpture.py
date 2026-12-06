"""
=======================================================================
ADD SCULPTURE - v1   (MrNickPearson.com sculpture test site)
-----------------------------------------------------------------------
What it does, for every piece folder in Sculpture Images:
  1. Takes the photos in the folder "1 use".
  2. Makes web copies (WebP, max 1400px), strips ALL metadata (GPS,
     dates, camera) and adds only Artist / Copyright MrNickPearson.Com.
  3. Names them CODE-1.webp, CODE-2.webp ... (no dates in names).
  4. Makes a print-ready QR code PNG in the piece's folder in Drive,
     pointing at https://mrnickpearson.com/sculptures?id=CODE with the
     code printed underneath.
  5. Copies the web photos into the website folder and uploads them
     to GitHub. The website picks them up for that code by itself.

Originals in Drive are never changed or moved.
Prices, sizes and words go in the Google Sheet, not here.

ONE-OFF SETUP (see "00 READ FIRST - Sculpture System - v1.txt"):
  - Python installed (tick "Add Python to PATH")
  - In a command window, once:  pip install pillow qrcode
  - Git installed, and the website repo cloned to WEBSITE_FOLDER below
Then just double-click "ADD SCULPTURE.bat".
=======================================================================
"""
import json
import os
import subprocess
import sys

# ---------- SETTINGS: change these two lines if folders move ----------
SCULPTURE_IMAGES = r"G:\My Drive\_ OPEN STUDIOS\_ MrNickPearson.com\Sculpture Images"
WEBSITE_FOLDER   = os.path.join(os.path.expanduser("~"), "Documents", "GitHub", "mrnickpearson.github.io")
# ----------------------------------------------------------------------

SITE_BASE   = "https://mrnickpearson.com/sculptures?id="
USE_FOLDER  = "1 use"
PHOTO_TYPES = (".jpg", ".jpeg", ".png", ".webp", ".heic")
GROUPS      = ("MET-", "WOO-", "PLA-", "ROP-")


def stop(msg):
    print("\n" + msg)
    input("\nPress Enter to close.")
    sys.exit(1)


try:
    from PIL import Image, ImageOps, ImageDraw, ImageFont
    import qrcode
except ImportError:
    stop("Missing helpers. Open a command window and type:\n    pip install pillow qrcode\nthen run ADD SCULPTURE again.")


def clean_photo(src, dst):
    """Web copy with every bit of metadata removed, then Artist/Copyright added."""
    im = ImageOps.exif_transpose(Image.open(src)).convert("RGB")
    im.thumbnail((1400, 1400), Image.LANCZOS)
    ex = Image.Exif()
    ex[0x013B] = "MrNickPearson.Com"
    ex[0x8298] = "Copyright Nicholas Pearson, MrNickPearson.Com"
    im.save(dst, "WEBP", quality=80, method=6, exif=ex.tobytes())


def make_qr(code, dst):
    """High-resolution QR with the code printed clearly underneath, for plaques and the photo book."""
    qr = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_H, box_size=40, border=4)
    qr.add_data(SITE_BASE + code)
    qr.make(fit=True)
    q = qr.make_image(fill_color="black", back_color="white").convert("RGB")
    w, h = q.size
    out = Image.new("RGB", (w, h + 260), "white")
    out.paste(q, (0, 0))
    d = ImageDraw.Draw(out)
    try:
        font = ImageFont.truetype("arialbd.ttf", 150)
    except OSError:
        font = ImageFont.load_default()
    tw = d.textlength(code, font=font)
    d.text(((w - tw) / 2, h + 40), code, fill="black", font=font)
    out.save(dst, dpi=(600, 600))


def main():
    if not os.path.isdir(SCULPTURE_IMAGES):
        stop("Can't find the Sculpture Images folder:\n  " + SCULPTURE_IMAGES)
    img_dir = os.path.join(WEBSITE_FOLDER, "sculptures-test", "img")
    if not os.path.isdir(img_dir):
        stop("Can't find the website folder:\n  " + WEBSITE_FOLDER + "\nSee the READ FIRST file for the one-off setup.")

    print("Getting the latest website from GitHub...")
    subprocess.run(["git", "-C", WEBSITE_FOLDER, "pull", "--ff-only"], check=False)

    photos_map_path = os.path.join(WEBSITE_FOLDER, "sculptures-test", "data", "photos.json")
    try:
        photos_map = json.load(open(photos_map_path, encoding="utf-8"))
    except (OSError, ValueError):
        photos_map = {}

    done = []
    for name in sorted(os.listdir(SCULPTURE_IMAGES)):
        folder = os.path.join(SCULPTURE_IMAGES, name)
        code = name.strip().upper()
        if not os.path.isdir(folder) or not code.startswith(GROUPS):
            continue  # only folders named like MET-GIRAFFE-B are pieces
        use = os.path.join(folder, USE_FOLDER)
        if not os.path.isdir(use):
            print(f"  {code}: no '{USE_FOLDER}' folder, skipped")
            continue
        sources = sorted(f for f in os.listdir(use) if f.lower().endswith(PHOTO_TYPES))
        if not sources:
            print(f"  {code}: no photos in '{USE_FOLDER}', skipped")
            continue
        web = []
        for i, f in enumerate(sources, start=1):
            out_name = f"{code}-{i}.webp"
            try:
                clean_photo(os.path.join(use, f), os.path.join(img_dir, out_name))
                web.append("img/" + out_name)
            except Exception as e:  # one bad photo should not stop the rest
                print(f"  {code}: could not read {f} ({e})")
        qr_file = os.path.join(folder, f"QR - {code}.png")
        if not os.path.exists(qr_file):
            make_qr(code, qr_file)
            print(f"  {code}: QR code made")
        photos_map[code] = web
        done.append(f"{code} ({len(web)} photos)")

    if not done:
        stop("No piece folders found. Folder names must start with MET-, WOO-, PLA- or ROP-.")

    json.dump(photos_map, open(photos_map_path, "w", encoding="utf-8"), indent=2)
    print("\nUploading to GitHub...")
    subprocess.run(["git", "-C", WEBSITE_FOLDER, "add", "sculptures-test/img", "sculptures-test/data/photos.json"], check=False)
    subprocess.run(["git", "-C", WEBSITE_FOLDER, "commit", "-m", "Photos added: " + ", ".join(done)], check=False)
    r = subprocess.run(["git", "-C", WEBSITE_FOLDER, "push"], check=False)
    print("\nDone: " + ", ".join(done))
    print("The website shows them within a couple of minutes." if r.returncode == 0 else "Upload did not finish. Check your internet and run it again.")
    input("\nPress Enter to close.")


if __name__ == "__main__":
    main()
