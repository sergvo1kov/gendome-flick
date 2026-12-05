"""Zip the Stream Dock plugin folder for a release."""
import os
import sys
import zipfile

out = sys.argv[1] if len(sys.argv) > 1 else "VO1KOV_Gendome_StreamDock.zip"
root = os.path.join(os.path.dirname(__file__), "..", "streamdock")
with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
    for base, _, files in os.walk(os.path.join(root, "com.vo1kov.gendome.sdPlugin")):
        for f in files:
            if f == "log.txt":
                continue
            full = os.path.join(base, f)
            z.write(full, os.path.relpath(full, root))
print(out)
