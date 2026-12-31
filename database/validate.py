import collections
import glob
import json
import os

os.chdir(os.path.dirname(os.path.abspath(__file__)))
json.load(open("plan.json"))
allm = []
for level in ("B2", "C1", "C2"):
    for f in sorted(glob.glob(f"{level}/*.json")):
        d = json.load(open(f))
        m = d["mau_cau"]
        info = d["thong_tin"]
        assert m[0]["stt"] == info["stt_bat_dau"] and m[-1]["stt"] == info["stt_ket_thuc"], f
        for x in m:
            assert x["trinh_do"] == level, (f, x["stt"])
            assert len(x["vi_du"]) == 2 and all(v["en"] and v["vi"] for v in x["vi_du"]), (f, x["stt"])
            assert x["cau_truc"] and x["nghia"] and x["ghi_chu"], (f, x["stt"])
        allm += m
assert [x["stt"] for x in allm] == list(range(1, len(allm) + 1)), "STT không liên tục"
dup = [k for k, v in collections.Counter(x["cau_truc"].lower() for x in allm).items() if v > 1]
print("Tổng:", len(allm), "| Trùng cấu trúc:", dup or "không")
for level in ("B2", "C1", "C2"):
    c = collections.Counter(x["chu_de"] for x in allm if x["trinh_do"] == level)
    if c:
        print(level, sum(c.values()), dict(c))
