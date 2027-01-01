import { useEffect, useMemo, useState } from "react";
import DATA from "./data.json";

const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const useSet = (key) => {
  const [s, setS] = useState(() => new Set(load(key, [])));
  useEffect(() => localStorage.setItem(key, JSON.stringify([...s])), [key, s]);
  const toggle = (v) => setS((p) => { const n = new Set(p); n.has(v) ? n.delete(v) : n.add(v); return n; });
  const add = (v) => setS((p) => new Set(p).add(v));
  return [s, toggle, add];
};
const uniq = (k) => [...new Set(DATA.map((d) => d[k]))].sort();
const LEVELS = uniq("trinh_do"), TOPICS = uniq("chu_de");
const haystack = new Map(DATA.map((d) => [d.stt, (d.cau_truc + d.nghia + JSON.stringify(d.vi_du)).toLowerCase()]));
const rand = (n) => Math.floor(Math.random() * n);
const MODES = [["list", "📖 Danh sách"], ["card", "🃏 Flashcard"], ["quiz", "✏️ Trắc nghiệm"], ["bm", "⭐ Đã lưu"]];

function say(t) {
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(t);
  u.lang = "en-US"; u.rate = 0.9;
  speechSynthesis.speak(u);
}
const Spk = ({ t }) => (
  <button className="spk" onClick={(e) => { e.stopPropagation(); say(t); }}>🔊</button>
);
const Meta = ({ d }) => (
  <div className="meta"><span className="tag">{d.trinh_do}</span>#{d.stt} · {d.chu_de}</div>
);
const Full = ({ d }) => (
  <>
    <div className="en">{d.cau_truc}<Spk t={d.cau_truc} /></div>
    <div className="vi">{d.nghia}</div>
    {(d.vi_du || []).map((e, i) => (
      <div className="ex" key={i}>{e.en}<Spk t={e.en} /><br /><i>{e.vi}</i></div>
    ))}
    {d.ghi_chu && <div className="note">{d.ghi_chu}</div>}
  </>
);
const Actions = ({ d, known, bm, onKnown, onBm }) => (
  <>
    <button className={known.has(d.stt) ? "done" : "pri"} onClick={(e) => { e.stopPropagation(); onKnown(d.stt); }}>
      {known.has(d.stt) ? "✓ Đã thuộc" : "Đánh dấu đã thuộc"}
    </button>
    <button className={"star" + (bm.has(d.stt) ? " on" : "")} title="Lưu / bỏ lưu" onClick={(e) => { e.stopPropagation(); onBm(d.stt); }}>
      {bm.has(d.stt) ? "⭐" : "☆"}
    </button>
  </>
);

function newQuiz(list) {
  const d = list[rand(list.length)];
  const opts = [d];
  while (opts.length < Math.min(4, DATA.length)) {
    const x = DATA[rand(DATA.length)];
    if (!opts.includes(x)) opts.push(x);
  }
  return { d, opts: opts.sort(() => Math.random() - 0.5), pick: null };
}

function List({ list, ...p }) {
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [list]);
  const sl = list.slice(0, page * 20);
  return (
    <>
      {sl.map((d) => (
        <div className="card" key={d.stt}><Meta d={d} /><Full d={d} /><div className="row"><Actions d={d} {...p} /></div></div>
      ))}
      {sl.length < list.length && <button className="more pri" onClick={() => setPage(page + 1)}>Xem thêm</button>}
    </>
  );
}

function Cards({ list, ...p }) {
  const [cur, setCur] = useState(0);
  const [flip, setFlip] = useState(false);
  useEffect(() => { setCur(0); setFlip(false); }, [list]);
  const go = (n, r) => { setCur(r ? rand(list.length) : (cur + n + list.length) % list.length); setFlip(false); };
  const d = list[cur] || list[0];
  return (
    <>
      <div className="card fc" onClick={() => setFlip(!flip)}>
        <Meta d={d} />
        {flip ? <Full d={d} /> : (<><div className="vi" style={{ fontSize: 22 }}>{d.nghia}</div><div className="meta">(bấm để xem đáp án)</div></>)}
      </div>
      <div className="row">
        <button onClick={() => go(-1)}>← Trước</button>
        <button onClick={() => go(1)}>Sau →</button>
        <button onClick={() => go(0, 1)}>Ngẫu nhiên</button>
        <Actions d={d} {...p} />
        <span className="meta" style={{ alignSelf: "center" }}>{cur + 1}/{list.length}</span>
      </div>
    </>
  );
}

function Quiz({ list, markKnown }) {
  const [q, setQ] = useState(() => newQuiz(list));
  useEffect(() => setQ(newQuiz(list)), [list]);
  const { d, opts, pick } = q;
  const ans = (i) => { setQ({ ...q, pick: i }); if (opts[i] === d) markKnown(d.stt); };
  return (
    <div className="card">
      <Meta d={d} />
      <div className="vi" style={{ fontSize: 20 }}>{d.nghia}</div>
      {opts.map((o, i) => (
        <button key={o.stt} className={"opt " + (pick != null ? (o === d ? "ok" : i === pick ? "bad" : "") : "")} disabled={pick != null} onClick={() => ans(i)}>{o.cau_truc}</button>
      ))}
      {pick != null && (
        <>
          <div className="ex">{(d.vi_du || []).map((e, i) => <div key={i}>{e.en}</div>)}</div>
          <div className="row"><button className="pri" onClick={() => setQ(newQuiz(list))}>Câu tiếp →</button></div>
        </>
      )}
    </div>
  );
}

export default function App() {
  const [known, toggleKnown, markKnown] = useSet("known");
  const [bm, toggleBm] = useSet("bm");
  const [mode, setMode] = useState("list");
  const [lv, setLv] = useState("");
  const [tp, setTp] = useState("");
  const [st, setSt] = useState("");
  const [q, setQ] = useState("");
  const [dark, setDark] = useState(() => !!localStorage.getItem("dark"));
  useEffect(() => {
    document.body.classList.toggle("dark", dark);
    dark ? localStorage.setItem("dark", "1") : localStorage.removeItem("dark");
  }, [dark]);

  const list = useMemo(() => {
    const s = q.toLowerCase();
    return DATA.filter((d) =>
      (!lv || d.trinh_do === lv) && (!tp || d.chu_de === tp) && (!s || haystack.get(d.stt).includes(s)) &&
      (mode === "bm" ? bm.has(d.stt)
        : !st || (st === "bm" ? bm.has(d.stt) : (st === "known") === known.has(d.stt))));
  }, [mode, lv, tp, st, q, bm, known]);
  // Keep list identity stable across known/bm toggles in non-filtering views
  const stable = useMemo(() => list, [list.map((d) => d.stt).join(",")]); // eslint-disable-line

  const p = { known, bm, onKnown: toggleKnown, onBm: toggleBm, markKnown };
  return (
    <div className="layout">
      <aside>
        <h1>📚 Mẫu câu B2–C2</h1>
        <nav className="tabs">
          {MODES.map(([m, label]) => (
            <button key={m} className={mode === m ? "on" : ""} onClick={() => setMode(m)}>
              {label}{m === "bm" && bm.size ? ` (${bm.size})` : ""}
            </button>
          ))}
        </nav>
        <div className="lbl">Bộ lọc</div>
        <select value={lv} onChange={(e) => setLv(e.target.value)}>
          <option value="">Mọi trình độ</option>{LEVELS.map((v) => <option key={v}>{v}</option>)}
        </select>
        <select value={tp} onChange={(e) => setTp(e.target.value)}>
          <option value="">Mọi chủ đề</option>{TOPICS.map((v) => <option key={v}>{v}</option>)}
        </select>
        <select value={st} onChange={(e) => setSt(e.target.value)}>
          <option value="">Tất cả</option><option value="new">Chưa thuộc</option>
          <option value="known">Đã thuộc</option><option value="bm">⭐ Đã lưu</option>
        </select>
        <input placeholder="🔍 Tìm kiếm..." value={q} onChange={(e) => setQ(e.target.value)} />
        <button onClick={() => setDark(!dark)}>🌙 Đổi giao diện</button>
        <div className="bar"><div style={{ width: (known.size / DATA.length) * 100 + "%" }} /></div>
        <div id="stat">{stable.length} câu đang hiển thị · đã thuộc {known.size}/{DATA.length} · ⭐ {bm.size}</div>
      </aside>
      <div className="content">
        <main>
          {!stable.length ? (
            <div className="card">{mode === "bm" ? "Chưa có câu nào được lưu. Bấm ☆ ở mỗi câu để lưu." : "Không có kết quả."}</div>
          ) : mode === "card" ? <Cards list={stable} {...p} />
            : mode === "quiz" ? <Quiz list={stable} {...p} />
            : <List list={stable} {...p} />}
        </main>
      </div>
    </div>
  );
}
