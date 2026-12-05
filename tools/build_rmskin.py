"""Pack rainmeter/GendomeFlick into a Rainmeter .rmskin installer (zip + RMSKIN footer)."""
import os
import struct
import sys
import zipfile

out = sys.argv[1] if len(sys.argv) > 1 else "GendomeFlick.rmskin"
src = os.path.join(os.path.dirname(__file__), "..", "rainmeter")
ini = (
    "[rmskin]\r\nName=Gendome Flick\r\nAuthor=Сергей Волков\r\nVersion=1.0\r\n"
    "MinimumRainmeter=4.5.0\r\nMinimumWindows=10.0\r\nLoadType=Skin\r\nLoad=GendomeFlick\\Rings.ini\r\n"
)
tmp = out + ".zip"
with zipfile.ZipFile(tmp, "w", zipfile.ZIP_DEFLATED) as z:
    z.writestr("RMSKIN.ini", ini.encode("utf-16"))
    for root, _, files in os.walk(os.path.join(src, "GendomeFlick")):
        for f in files:
            full = os.path.join(root, f)
            z.write(full, os.path.join("Skins", os.path.relpath(full, src)))
data = open(tmp, "rb").read()
os.remove(tmp)
with open(out, "wb") as f:
    f.write(data + struct.pack("<q", len(data)) + b"\x00RMSKIN\x00")
print(out, len(data))
