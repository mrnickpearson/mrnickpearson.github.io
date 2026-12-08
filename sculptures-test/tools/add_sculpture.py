r"""
=======================================================================
ADD SCULPTURE - v2   (MrNickPearson.com sculpture test site, 8 Dec 2026)
-----------------------------------------------------------------------
What it does, every time you double-click ADD SCULPTURE.bat:

A. PIECE PHOTOS. For every piece folder in _ Sculpture Images
   (folders named like MET-GIRAFFE-B):
     1. Takes the photos in its "1 use" folder.
     2. Makes web copies (WebP, max 1400px), strips ALL metadata (GPS,
        dates, camera) and adds only Artist / Copyright MrNickPearson.Com.
     3. Names them CODE-1.webp, CODE-2.webp ... (no dates in names).
     4. Keeps a copy of each in Website files\Sculpture photos.
     5. Makes a print-ready QR code in Website files\QR codes, pointing
        at https://mrnickpearson.com/sculptures?id=CODE with the code
        printed underneath (only the first time).

B. PORTFOLIO GALLERY. Every photo sitting in _ Portfolio Gallery
   (inside _ Sculpture Images) becomes a swipe photo on the About part
   of the website, after the ones on the Gallery tab of the sheet.
     - The caption is the photo's file name, without the .jpg on the end.
       Rename a photo to change its caption.
     - Photos show in file name order. Put 01, 02 ... in front to choose
       the order (the numbers and the first space are left off the caption).
     - Take a photo out of the folder and it leaves the website next run.
     - A compressed copy of each is kept in Website files\Gallery photos.

C. Uploads the website copies to GitHub. The website picks them up by
   itself within a couple of minutes.

Originals in Drive are never changed, moved or deleted.
Prices, sizes and words go in the Google Sheet, not here.

ONE-OFF SETUP (see "00 READ FIRST - Sculpture System - v2.txt"):
  - Python installed, then in a command window, once:
        python -m pip install pillow qrcode
  - Git installed, and the website copied to WEBSITE_FOLDER below
Then just double-click "ADD SCULPTURE.bat".
=======================================================================
"""
import json
import os
import re
import shutil
import subprocess
import sys

# ---------- SETTINGS: change these lines only if folders move ----------
SCULPTURE_IMAGES  = r"G:\My Drive\_ OPEN STUDIOS\_ Sculpture Images"
PORTFOLIO_GALLERY = os.path.join(SCULPTURE_IMAGES, "_ Portfolio Gallery")
WEBSITE_FILES     = r"G:\My Drive\_ OPEN STUDIOS\_ MrNickPearson.com\Website files"
WEBSITE_FOLDER    = os.path.join(os.path.expanduser("~"), "Documents", "GitHub", "mrnickpearson.github.io")
# ------------------------------------------------------------------------

# For Claude's tests on another computer only: these let a test point the
# tool at practice folders. You never need them.
SCULPTURE_IMAGES  = os.environ.get("NP_SCULPTURE_IMAGES", SCULPTURE_IMAGES)
PORTFOLIO_GALLERY = os.environ.get("NP_PORTFOLIO_GALLERY", os.path.join(SCULPTURE_IMAGES, "_ Portfolio Gallery"))
WEBSITE_FILES     = os.environ.get("NP_WEBSITE_FILES", WEBSITE_FILES)
WEBSITE_FOLDER    = os.environ.get("NP_WEBSITE_FOLDER", WEBSITE_FOLDER)
NO_UPLOAD         = "--no-upload" in sys.argv   # test run: does everything except GitHub

SITE_BASE   = "https://mrnickpearson.com/sculptures?id="
USE_FOLDER  = "1 use"
PHOTO_TYPES = (".jpg", ".jpeg", ".png", ".webp", ".heic")
GROUPS      = ("MET-", "WOO-", "PLA-", "ROP-")


def stop(msg):
    print("\n" + msg)
    if not NO_UPLOAD:
        input("\nPress Enter to close.")
    sys.exit(1)


try:
    from PIL import Image, ImageOps, ImageDraw, ImageFont
    import qrcode
except ImportError:
    stop("Missing helpers. Open a command window and type:\n    python -m pip install pillow qrcode\nthen run ADD SCULPTURE again.")

try:  # iPhone HEIC photos, only if the extra helper is installed (python -m pip install pillow-heif)
    from pillow_heif import register_heif_opener
    register_heif_opener()
except ImportError:
    pass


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


def caption_from(file_name):
    """'03 UV Scorpion, surgical steel.jpg' -> 'UV Scorpion, surgical steel'"""
    base = os.path.splitext(file_name)[0]
    return re.sub(r"^\d+[\s._-]*", "", base).strip() or base


def slug(text):
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")[:60] or "photo"


def photos_in(folder):
    return sorted(f for f in os.listdir(folder)
                  if f.lower().endswith(PHOTO_TYPES) and os.path.isfile(os.path.join(folder, f)))


def main():
    if not os.path.isdir(SCULPTURE_IMAGES):
        stop("Can't find the _ Sculpture Images folder:\n  " + SCULPTURE_IMAGES)
    img_dir = os.path.join(WEBSITE_FOLDER, "sculptures-test", "img")
    data_dir = os.path.join(WEBSITE_FOLDER, "sculptures-test", "data")
    if not os.path.isdir(img_dir):
        stop("Can't find the website folder:\n  " + WEBSITE_FOLDER + "\nSee the READ FIRST file for the one-off setup.")
    backup_pieces = os.path.join(WEBSITE_FILES, "Sculpture photos")
    backup_gallery = os.path.join(WEBSITE_FILES, "Gallery photos")
    qr_dir = os.path.join(WEBSITE_FILES, "QR codes")
    for d in (backup_pieces, backup_gallery, qr_dir):
        os.makedirs(d, exist_ok=True)

    if not NO_UPLOAD:
        print("Getting the latest website from GitHub...")
        subprocess.run(["git", "-C", WEBSITE_FOLDER, "pull", "--ff-only"], check=False)

    # ---- A. Piece photos ----
    photos_map_path = os.path.join(data_dir, "photos.json")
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
        sources = photos_in(use)
        if not sources:
            print(f"  {code}: no photos in '{USE_FOLDER}', skipped")
            continue
        web = []
        for i, f in enumerate(sources, start=1):
            out_name = f"{code}-{i}.webp"
            try:
                clean_photo(os.path.join(use, f), os.path.join(img_dir, out_name))
                shutil.copy2(os.path.join(img_dir, out_name), os.path.join(backup_pieces, out_name))
                web.append("img/" + out_name)
            except Exception as e:  # one bad photo should not stop the rest
                print(f"  {code}: could not read {f} ({e}). If it is an iPhone HEIC photo, save it as JPG.")
        qr_file = os.path.join(qr_dir, f"QR - {code}.png")
        if not os.path.exists(qr_file):
            make_qr(code, qr_file)
            print(f"  {code}: QR code made in Website files\\QR codes")
        photos_map[code] = web
        done.append(f"{code} ({len(web)} photos)")
    json.dump(photos_map, open(photos_map_path, "w", encoding="utf-8"), indent=2)

    # ---- B. Portfolio gallery ----
    gallery = []
    keep = set()
    if os.path.isdir(PORTFOLIO_GALLERY):
        for f in photos_in(PORTFOLIO_GALLERY):
            cap = caption_from(f)
            out_name = "gallery-" + slug(os.path.splitext(f)[0]) + ".webp"
            try:
                clean_photo(os.path.join(PORTFOLIO_GALLERY, f), os.path.join(img_dir, out_name))
                shutil.copy2(os.path.join(img_dir, out_name), os.path.join(backup_gallery, out_name))
                gallery.append({"img": "img/" + out_name, "caption": cap})
                keep.add(out_name)
            except Exception as e:
                print(f"  Gallery: could not read {f} ({e}). If it is an iPhone HEIC photo, save it as JPG.")
        print(f"  Portfolio Gallery: {len(gallery)} photos")
    else:
        os.makedirs(PORTFOLIO_GALLERY, exist_ok=True)
        print("  Portfolio Gallery folder made (empty). Drop photos in it to add them to the About gallery.")
    # Photos taken out of the folder leave the website
    removed = []
    for f in os.listdir(img_dir):
        if f.startswith("gallery-") and f.endswith(".webp") and f not in keep:
            os.remove(os.path.join(img_dir, f))
            removed.append(f)
    json.dump(gallery, open(os.path.join(data_dir, "gallery-extra.json"), "w", encoding="utf-8"), indent=2, ensure_ascii=False)

    if not done and not gallery and not removed:
        stop("Nothing to add. Piece folders must start with MET-, WOO-, PLA- or ROP- and have a '1 use' folder,\n"
             "or put photos in _ Portfolio Gallery.")

    summary = ", ".join(done + ([f"gallery {len(gallery)} photos"] if gallery or removed else []))
    if NO_UPLOAD:
        print("\nTest run finished (nothing uploaded): " + summary)
        return
    print("\nUploading to GitHub...")
    subprocess.run(["git", "-C", WEBSITE_FOLDER, "add", "-A", "sculptures-test/img", "sculptures-test/data/photos.json",
                    "sculptures-test/data/gallery-extra.json"], check=False)
    subprocess.run(["git", "-C", WEBSITE_FOLDER, "commit", "-m", "Photos added: " + summary], check=False)
    r = subprocess.run(["git", "-C", WEBSITE_FOLDER, "push"], check=False)
    print("\nDone: " + summary)
    print("The website shows them within a couple of minutes." if r.returncode == 0 else "Upload did not finish. Check your internet and run it again.")
    input("\nPress Enter to close.")


if __name__ == "__main__":
    main()
