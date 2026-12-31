import json, glob, os
here = os.path.dirname(os.path.abspath(__file__))
items = []
for f in sorted(glob.glob(os.path.join(here, "../database/*/*_part_*.json"))):
    items += json.load(open(f, encoding="utf-8"))["mau_cau"]
items.sort(key=lambda x: x["stt"])
open(os.path.join(here, "data.js"), "w", encoding="utf-8").write("const DATA=" + json.dumps(items, ensure_ascii=False) + ";")
print(len(items), "mẫu câu")
