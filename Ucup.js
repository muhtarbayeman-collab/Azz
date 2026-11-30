(async () => {
  const API = "https://api.izzxd.my.id/api/ai/gemini?model=hydrogen&apikey=az-kalcer034&pesan=";
  const CONCURRENCY = 5;

  let paused = false;
  let closed = false;
  let okCount = 0;
  let doneCount = 0;
  let errCount = 0;

  // Hapus overlay lama jika masih ada
  document.getElementById("ai-full")?.remove();

  const mk = (tag, style, text) => {
    const el = document.createElement(tag);
    el.style.cssText = style;
    if (text) el.innerText = text;
    return el;
  };

  // Overlay Full Layar
  const overlay = mk("div", "position:fixed;inset:0;background:rgba(10,10,15,0.96);color:#fff;font-family:system-ui,monospace;z-index:2147483647;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:20px;box-sizing:border-box;backdrop-filter:blur(6px);");
  overlay.id = "ai-full";

  const card = mk("div", "background:#18181b;border:1px solid #27272a;border-radius:16px;padding:24px;width:100%;max-width:340px;text-align:center;box-shadow:0 10px 30px rgba(0,0,0,0.8);");
  const title = mk("div", "font-size:18px;font-weight:bold;color:#4ade80;margin-bottom:8px;", "AI Auto Solver");
  const status = mk("div", "font-size:14px;color:#e4e4e7;margin-bottom:16px;", "Mendeteksi soal...");

  // Progress Bar
  const barWrap = mk("div", "width:100%;height:10px;background:#27272a;border-radius:999px;overflow:hidden;margin-bottom:20px;");
  const barFill = mk("div", "width:0%;height:100%;background:#22c55e;transition:width 0.2s ease;");
  barWrap.appendChild(barFill);

  // Tombol Kontrol
  const btnWrap = mk("div", "display:flex;gap:10px;justify-content:center;");
  const btnPause = mk("button", "flex:1;background:#d97706;color:#fff;border:0;border-radius:8px;padding:10px;font-weight:bold;cursor:pointer;font-size:13px;", "Pause");
  const btnClose = mk("button", "flex:1;background:#dc2626;color:#fff;border:0;border-radius:8px;padding:10px;font-weight:bold;cursor:pointer;font-size:13px;", "Batal / Out");

  btnWrap.append(btnPause, btnClose);
  card.append(title, status, barWrap, btnWrap);
  overlay.appendChild(card);
  document.body.appendChild(overlay);

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  btnPause.onclick = () => {
    paused = !paused;
    btnPause.innerText = paused ? "Lanjut" : "Pause";
    btnPause.style.background = paused ? "#16a34a" : "#d97706";
  };

  btnClose.onclick = () => {
    closed = true;
    overlay.remove();
  };

  // Scan Soal
  const qs = [...document.querySelectorAll('div[role="listitem"]')]
    .map((el) => ({
      q: el.innerText.replace(/\n+/g, " ").slice(0, 400),
      opts: [...el.querySelectorAll('div[role="radio"], div[role="checkbox"]')]
        .map((x) => ({
          el: x,
          val: (x.getAttribute("data-value") || x.innerText || "").trim(),
        }))
        .filter((x) => x.val),
    }))
    .filter((x) => x.opts.length > 0);

  if (!qs.length) {
    status.innerText = "Tidak ada soal terdeteksi!";
    await sleep(1500);
    overlay.remove();
    return;
  }

  const total = qs.length;
  status.innerText = `Terdeteksi ${total} soal. Memulai...`;
  let idx = 0;

  const worker = async () => {
    while (!closed) {
      while (paused && !closed) await sleep(200);
      if (closed || idx >= total) break;

      const cur = qs[idx++];
      const prompt = `Pilih 1 jawaban benar, balas HANYA teks opsinya persis:\n${cur.q}\nOpsi: ${cur.opts.map((x) => x.val).join(" | ")}`;

      try {
        const res = await fetch(API + encodeURIComponent(prompt));
        let ans = await res.text();
        try {
          const j = JSON.parse(ans);
          ans = j.result || j.data || j.response || j.answer || j.message || j.text || ans;
          if (typeof ans === "object") ans = JSON.stringify(ans);
        } catch {}

        ans = String(ans).trim().toLowerCase();
        const match =
          cur.opts.find((x) => x.val.toLowerCase() === ans) ||
          [...cur.opts].sort((a, b) => b.val.length - a.val.length).find((x) => ans.includes(x.val.toLowerCase()));

        if (match) {
          match.el.click();
          okCount++;
        }
      } catch {
        errCount++;
      }

      doneCount++;
      const pct = Math.round((doneCount / total) * 100);
      barFill.style.width = `${pct}%`;
      status.innerText = `Mengerjakan ${doneCount}/${total} (OK: ${okCount}` + (errCount ? `, Err: ${errCount}` : "") + ")";
    }
  };

  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, total) }, worker));

  if (!closed) {
    barFill.style.width = "100%";
    title.innerText = "Success!";
    status.innerText = `Selesai! ${okCount}/${total} terjawab. Menutup...`;
    btnWrap.remove();
    await sleep(1500);
    overlay.remove();
  }
})();
