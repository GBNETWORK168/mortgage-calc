/* 房產活化頁：UNDA（富邦人壽年年吉祥變額萬能壽險・甲型）選項與「FPE vs UNDA 整體效益比較」
   只讀主頁算好的 window.MC_MODEL / window.MC_YEARLY，不改動任何 FPE 計算；預設商品仍是 FPE。 */
(function () {
  "use strict";
  var E = window.UNDA_ENGINE;
  var $ = function (id) { return document.getElementById(id); };
  function fmt(n) { return (n == null || !isFinite(n)) ? "—" : Math.round(n).toLocaleString("zh-TW") + " 元"; }
  function fmtN(n) { return (n == null || !isFinite(n)) ? "—" : Math.round(n).toLocaleString("zh-TW"); }
  function fmtW(yuan) {
    if (yuan == null || !isFinite(yuan)) return "—";
    var w = Math.round(yuan / 1000) / 10;
    return w.toLocaleString("zh-TW", { maximumFractionDigits: 1 }) + " 萬";
  }
  function fmtDiff(yuan) {
    if (yuan == null || !isFinite(yuan)) return "—";
    var s = yuan > 0 ? "+" : (yuan < 0 ? "−" : "");
    return s + fmtW(Math.abs(yuan));
  }
  var rup = function (x, step) { return Math.ceil(x / step - 1e-9) * step; };
  var rdn = function (x, step) { return Math.floor(x / step + 1e-9) * step; };

  var MIN_AGE = 15, MAX_AGE = 64, MIN_TP = 24000, LUMP_MIN = 10000, PREM_CAP = 6e7, FACE_CAP = 6e7;

  /* 依同一預算、同一目標保額，自動分配目標保費與單筆增額保費
     budget：總預算（元，與 FPE 兩年總繳相同），第 1 年一次全部投入（＝目標保費第 1 期＋其餘全部單筆增額）
     目標保費每年續繳，繳費年期 payYears（預設＝房貸年期）；第 2 年起的續期目標保費由 UNDA 帳戶內配息型標的的配息支付：
     帳戶假設報酬率（含配息）產生的投資收益累積為「可撥出配息」，每年初從帳戶撥出 min(目標保費, 可撥出配息) 再當作目標保費繳回（扣目標保費前置費用率）
     原則：目標保費前置費用第 1–5 年 59%/34%/24%/14%/14%（含轉帳減 1%），單筆增額只收 5%（200 萬以上 4%），
     所以目標保費取「保額 ÷ 最高倍數」與 24,000 兩者較高（法規最低），其餘放單筆增額；
     單筆增額每年不得超過目標保費 100 倍，且投入後帳戶價值 × 最低比率不得超過保額。 */
  function plan(age, gender, targetYuan, budget, rate, payYears) {
    var r = { ok: false, notes: [] };
    if (!E) { r.reason = "UNDA 試算引擎未載入"; return r; }
    if (!(age >= MIN_AGE && age <= MAX_AGE)) { r.reason = "UNDA（甲型）投保年齡 0–64 歲；本試算以成人規則計算，限 15–64 歲"; return r; }
    if (!(targetYuan > 0)) { r.reason = "保額與壽險比例為 0，不配置保額"; return r; }
    if (!(budget > 0)) { r.reason = "沒有可投入的保費預算"; return r; }
    var sex = gender === "男" ? "M" : "F";
    var mul = (sex === "M" ? E.MUL_M : E.MUL_F)[age], mn = mul[0], mx = mul[1], avg = (mn + mx) / 2;
    var X = E.corridor(age);
    var yearBudget = Math.floor(budget);
    var face = Math.min(FACE_CAP, rup(targetYuan, 1000));
    if (targetYuan > FACE_CAP) r.notes.push("保額上限 6,000 萬，已以 6,000 萬計算");
    var faceMinFor24k = Math.min(FACE_CAP, rup(rup(avg * MIN_TP, 1), 1000));
    if (face < faceMinFor24k) { r.notes.push("目標保額低於最低目標保費 24,000 對應的最低保額，保額提高為 " + fmtW(faceMinFor24k)); face = faceMinFor24k; }
    var tp = Math.max(MIN_TP, rup(face / mx, 100));
    if (yearBudget < tp) {
      // 預算不足以支付目標保額所需的最低目標保費：以全部預算當目標保費，保額降為 目標保費 × 最高倍數
      if (yearBudget < MIN_TP) { r.reason = "預算約 " + fmt(yearBudget) + "，低於最低目標保費 24,000"; return r; }
      tp = rdn(yearBudget, 100);
      var f2 = rdn(tp * mx, 1000);
      r.notes.push("預算不足以支付目標保額 " + fmtW(face) + " 所需最低目標保費 " + fmt(Math.max(MIN_TP, rup(face / mx, 100))) + "／年，保額降為 " + fmtW(f2));
      r.faceShort = true;
      face = f2;
    }
    var lump = yearBudget - tp;
    if (lump > 0 && lump < LUMP_MIN) {
      // 單筆增額每次至少 1 萬：不足 1 萬就併入目標保費（不超過 保額 ÷ 平均倍數）
      var tpHi = rdn(face / avg, 100);
      var add = Math.min(lump, Math.max(0, tpHi - tp));
      add = rdn(add, 100);
      tp += add; lump -= add;
      if (lump > 0 && lump < LUMP_MIN) { r.notes.push("零頭 " + fmt(lump) + " 不足單筆增額最低 1 萬，未投入，併入配息"); lump = 0; }
    }
    var lumpCapY1 = Math.floor(Math.min(tp * 100, face / X - tp));
    var lumpCap = Math.max(0, Math.min(tp * 100, lumpCapY1));
    var unused = 0;
    if (lump > lumpCap) { unused = (lump - lumpCap); r.notes.push("單筆增額超過上限（目標保費 100 倍、最低比率 " + Math.round(X * 100) + "%），" + fmt(lump - lumpCap) + " 未投入，併入配息"); lump = lumpCap; }
    var maxPay = Math.max(1, 110 - age);
    payYears = Math.round(payYears);
    if (!(payYears >= 1)) payYears = 1;
    if (payYears > maxPay) payYears = maxPay;
    var rows = E.runEngine({ n: 1, prem: tp, sex: sex, typ: "A", face: face, years: payYears, rate: rate,
      divPay: payYears >= 2 ? { amt: tp, s: 2, e: payYears } : null,
      reg: null, lump: lump > 0 ? { amt: lump, s: 1, e: 1 } : null, lumpMax: lump > 0 ? lumpCap : 0,
      pd: 0.01, pd1: 0.01, pd2: 0.01, dy: 0, age: age, wd: [] });
    var paid = rows.length ? rows[0].prem : 0; // 第 1 年實際投入（目標保費第 1 期＋單筆增額）
    var plannedPaid = (tp + lump);
    if (Math.abs(paid - plannedPaid) > 1) { unused += plannedPaid - paid; r.notes.push("有 " + fmt(plannedPaid - paid) + " 依最低比率規定無法投入，併入配息"); }
    var divShort = [];
    rows.forEach(function (x) { if (x.divOut && x.divOut.paid < x.divOut.want - 0.5) divShort.push("第 " + x.y + " 年"); });
    var lapse = null;
    var last = rows[rows.length - 1];
    if (last && last.av === 0) lapse = { y: last.y, age: last.age };
    r.ok = true;
    Object.assign(r, { age: age, sex: sex, mn: mn, mx: mx, avg: avg, X: X, face: face, tp: tp, lump: lump, lumpCap: lumpCap,
      yearBudget: yearBudget, budget: budget, paid: paid, lumpRate: E.exRate(lump), unused: unused, rows: rows, lapse: lapse, rate: rate, payYears: payYears, maxPay: maxPay, divShort: divShort,
      tpMinByFace: Math.max(MIN_TP, rup(face / mx, 100)) });
    return r;
  }
  window.UndaPlan = plan;

  function rowAt(rows, t) { return (rows && t >= 1 && t <= rows.length) ? rows[t - 1] : null; }
  function cumFee(rows, t) {
    var s = 0; for (var i = 0; i < Math.min(t, rows.length); i++) s += rows[i].exp + rows[i].adm + rows[i].coi; return s;
  }

  function renderUnda(m, P) {
    var meta = $("unda-meta"), body = $("unda-body"), msg = $("unda-msg"), alloc = $("unda-alloc"), wrap = $("unda-wrap");
    if (!P || !P.ok) {
      if (msg) { msg.textContent = (P && P.reason) ? ("UNDA 無法試算：" + P.reason) : "請先完成上方試算。"; msg.classList.remove("hidden"); }
      if (alloc) alloc.innerHTML = ""; if (body) body.innerHTML = ""; if (meta) meta.textContent = "";
      if (wrap) wrap.classList.add("hidden");
      return;
    }
    if (msg) msg.classList.add("hidden");
    if (wrap) wrap.classList.remove("hidden");
    var sexW = P.sex === "M" ? "男" : "女";
    var kv = [
      ["同一預算（= FPE 兩年總繳）", fmt(P.budget) + "，第 1 年一次全部投入"],
      ["基本保額（甲型）", fmt(P.face) + (P.faceShort ? "（預算不足，已降低）" : "（= 目標保障 × 保額與壽險比例）")],
      ["目標保費（每年繳）", fmt(P.tp) + "／年，共 " + P.payYears + " 年（" + P.age + " 歲" + sexW + "保額倍數 " + P.mn + "～" + P.mx + " 倍，取 保額 ÷ " + P.mx + " 與 24,000 較高者）"],
      ["單筆增額保費（第 1 年一次）", P.lump > 0 ? (fmt(P.lump) + "（上限 " + fmt(P.lumpCap) + "；費用率 " + Math.round(P.lumpRate * 1000) / 10 + "%）") : "0"],
      ["第 2 年起續期目標保費", P.payYears >= 2 ? ("第 2～" + P.payYears + " 年每年 " + fmt(P.tp) + "，由 UNDA 帳戶內配息型標的的配息支付，客戶不用另外拿錢" + (P.divShort && P.divShort.length ? "；" + P.divShort.join("、") + " 配息不足，只繳帳戶配息實際額度" : "；目前試算每年配息都足夠")) : "只繳 1 年"],
      ["假設投資報酬率", (Math.round(P.rate * 10000) / 100) + "%（年化，按月複利；非保證）"],
      ["停效風險", P.lapse ? ("第 " + P.lapse.y + " 年（" + P.lapse.age + " 歲）帳戶價值不足扣保險成本而停效") : "至 110 歲帳戶價值皆足以扣保險成本"]
    ];
    if (alloc) alloc.innerHTML = kv.map(function (p) { return "<tr><th>" + p[0] + "</th><td>" + p[1] + "</td></tr>"; }).join("") +
      (P.notes.length ? "<tr><th>提醒</th><td class=\"unda-note-cell\">" + P.notes.join("；") + "</td></tr>" : "");
    if (meta) meta.textContent = "富邦人壽年年吉祥變額萬能壽險（UNDA 甲型）、新台幣、" + P.age + " 歲" + sexW + "、保額 " + fmtW(P.face) + "；目標保費 " + fmtN(P.tp) + "＋單筆增額 " + fmtN(P.lump) + "，第 1 年一次投入；目標保費每年繳、共 " + P.payYears + " 年，第 2 年起由帳戶內配息支付；假設報酬率 " + (Math.round(P.rate * 10000) / 100) + "%";
    var show = Math.max(m.years || 20, 30);
    var html = "";
    for (var t = 1; t <= P.rows.length && t <= Math.max(show, 66 - P.age); t++) {
      var x = P.rows[t - 1];
      html += "<tr><td class=\"c\">" + t + "</td><td class=\"c\">" + x.age + "</td><td>" + fmtN(x.prem) + "</td><td>" + fmtN(x.cum) + "</td><td>" + fmtN(x.exp) + "</td><td>" + fmtN(x.adm) + "</td><td>" + fmtN(x.coi) +
        "</td><td>" + fmtN(x.av) + "</td><td>" + fmtN(x.av) + "</td><td>" + fmtN(x.death) + "</td></tr>";
    }
    if (P.lapse && P.lapse.y <= Math.max(show, 66 - P.age)) html += "<tr class=\"unda-lapse\"><td colspan=\"10\">第 " + P.lapse.y + " 年（" + P.lapse.age + " 歲）帳戶價值歸零，契約停效（未再繳保費的情況）</td></tr>";
    if (body) body.innerHTML = html;
  }

  function renderCmp(m, P) {
    var tb = $("cmp-u-body"), head = $("cmp-u-head"), msg = $("cmp-u-msg"), wrap = $("cmp-u-wrap"), sum = $("cmp-u-sum");
    var Y = window.MC_YEARLY;
    if (!P || !P.ok || !Y || !Y.rows) {
      if (msg) { msg.textContent = (P && P.reason) ? ("無法比較：" + P.reason.replace(/^UNDA 無法試算：/, "")) : "請先完成上方房產價值與配息試算，即可帶出比較表。"; msg.classList.remove("hidden"); }
      if (wrap) wrap.classList.add("hidden"); if (sum) sum.textContent = "";
      return;
    }
    if (msg) msg.classList.add("hidden"); if (wrap) wrap.classList.remove("hidden");
    var pts = [];
    function add(t, label) { if (t >= 1 && !pts.some(function (p) { return p.t === t; })) pts.push({ t: t, label: label }); }
    add(1, "第 1 年"); add(2, "第 2 年");
    add(5, "第 5 年"); add(10, "第 10 年"); add(20, "第 20 年");
    var t65 = 66 - m.age; if (t65 >= 1) add(t65, "65 歲（第 " + t65 + " 年）");
    if (m.years && m.years !== 20) add(m.years, "貸款期末（第 " + m.years + " 年）");
    pts.sort(function (a, b) { return a.t - b.t; });
    var fx = m.fx || window.FPE_FX;
    var cashYear = m.cashYearYuan || 0;
    var extraCash = P.unused > 0 ? Math.round(P.unused * (m.divRatePct / 100)) : 0;
    function fpeAt(t) {
      var row = null;
      if (Y.rows && t <= Y.rows.length) row = Y.rows[t - 1];
      // FPE 解約金資料只有 30 年（與主頁逐年表同來源）
      return row ? { cv: row.twd, db: row.dbTwd } : { cv: null, db: null };
    }
    var lines = [
      { k: "累計已繳保費", sub: "UNDA 第 2 年起續期由保單內配息支付，客戶不用另外拿錢", f: function (t) { var full = m.protectWan * 10000; return t >= 2 ? full : Math.round(full / 2); }, u: function (t) { var x = rowAt(P.rows, t); return x ? x.cum : (P.rows.length ? P.rows[P.rows.length - 1].cum : null); } },
      { k: "解約金／帳戶價值", f: function (t) { return fpeAt(t).cv; }, u: function (t) { var x = rowAt(P.rows, t); return x ? x.av : (P.lapse ? 0 : null); } },
      { k: "身故保障", f: function (t) { return fpeAt(t).db; }, u: function (t) { var x = rowAt(P.rows, t); return x ? x.death : (P.lapse ? 0 : null); } },
      { k: "累計配息現金流（剩餘投入配息）", f: function (t) { return cashYear * t; }, u: function (t) { return (cashYear + extraCash) * t; } },
      { k: "合計（解約金＋累計配息）", f: function (t) { var c = fpeAt(t).cv; return c == null ? null : c + cashYear * t; }, u: function (t) { var x = rowAt(P.rows, t); var av = x ? x.av : (P.lapse ? 0 : null); return av == null ? null : av + (cashYear + extraCash) * t; }, hl: true },
      { k: "累計費用", f: function () { return null; }, u: function (t) { return cumFee(P.rows, t); }, fNote: "內含於保費" }
    ];
    if (head) head.innerHTML = "<tr><th>項目</th><th>商品</th>" + pts.map(function (p) { return "<th>" + p.label + "</th>"; }).join("") + "</tr>";
    var html = "";
    lines.forEach(function (L) {
      var cls = L.hl ? " class=\"hl\"" : "";
      html += "<tr" + cls + "><th rowspan=\"3\">" + L.k + (L.sub ? "<span class=\"cmp-sub\">" + L.sub + "</span>" : "") + "</th><td class=\"pn\">FPE</td>" + pts.map(function (p) { var v = L.f(p.t); return "<td>" + (v == null ? (L.fNote || "—") : fmtW(v)) + "</td>"; }).join("") + "</tr>";
      html += "<tr" + cls + "><td class=\"pn\">UNDA</td>" + pts.map(function (p) { var v = L.u(p.t); return "<td>" + (v == null ? "—" : fmtW(v)) + "</td>"; }).join("") + "</tr>";
      html += "<tr class=\"diff" + (L.hl ? " hl" : "") + "\"><td class=\"pn\">差額</td>" + pts.map(function (p) { var a = L.f(p.t), b = L.u(p.t); var d = (a == null || b == null) ? null : b - a; return "<td class=\"" + (d > 0 ? "pos" : (d < 0 ? "neg" : "")) + "\">" + fmtDiff(d) + "</td>"; }).join("") + "</tr>";
    });
    if (tb) tb.innerHTML = html;
    if (sum) {
      var t10 = 10, a = fpeAt(t10).cv, x = rowAt(P.rows, t10), b = x ? x.av : null;
      var s = "同預算 " + fmtW(P.budget) + "、同保額設定下：UNDA 第 1 年起身故保障就是保額 " + fmtW(P.face) + "（FPE 第 6 年約 " + fmtW(m.coverWan * 10000) + "）";
      if (a != null && b != null) s += "；第 10 年解約金 FPE 約 " + fmtW(a) + "、UNDA 約 " + fmtW(b) + "（差 " + fmtDiff(b - a) + "）";
      s += "。剩餘投入配息兩案相同" + (extraCash ? "（UNDA 未能投入的部分另併入配息）" : "") + "。";
      if (P.lapse) s += "UNDA 停繳後保險成本逐年上升，依此假設第 " + P.lapse.y + " 年（" + P.lapse.age + " 歲）停效，要維持保障需續繳。";
      sum.textContent = s;
    }
  }

  /* 比較區「FPE vs UNDA 整體效益比較」不受商品切換影響，預設 FPE 狀態也一直顯示；
     商品下拉只控制「UNDA 規劃：目標保費與單筆增額自動分配」卡片。 */
  /* 目標保費繳費年期：預設＝房貸年期（20／30），使用者改過就不再跟著房貸年期；最多到 110 歲 */
  var payFollows = true;
  function readPayYears(m) {
    var a = $("unda-payyears"), b = $("unda-payyears-cmp");
    if (payFollows && m && m.years) { if (a) a.value = String(m.years); if (b) b.value = String(m.years); }
    var v = parseInt(a ? a.value : (b ? b.value : ""), 10);
    if (!isFinite(v) || v < 1) v = (m && m.years) || 30;
    if (m && v > Math.max(1, 110 - m.age)) { v = Math.max(1, 110 - m.age); if (a) a.value = String(v); if (b) b.value = String(v); }
    var hint = $("unda-payyears-hint");
    if (hint && m) hint.textContent = (payFollows ? "目前跟著房貸年期 " + m.years + " 年" : "已自行設定") + "；最多 " + Math.max(1, 110 - m.age) + " 年（到 110 歲）";
    return v;
  }
  (function () {
    var a = $("unda-payyears"), b = $("unda-payyears-cmp");
    if (!a || !b) return;
    [[a, b], [b, a]].forEach(function (p) {
      ["input", "change"].forEach(function (ev) {
        p[0].addEventListener(ev, function () { payFollows = false; if (p[1].value !== p[0].value) p[1].value = p[0].value; refresh(); });
      });
    });
  })();
  function refresh() {
    var sel = $("ins-product");
    var useU = sel && sel.value === "UNDA";
    var uc = $("unda-card"); if (uc) uc.classList.toggle("hidden", !useU);
    var m = window.MC_MODEL;
    if (!m) { renderUnda(null, null); renderCmp(null, { ok: false, reason: "請先完成上方房產價值與配息試算" }); return; }
    var rp = parseFloat(($("unda-rate") || {}).value);
    if (!isFinite(rp)) rp = 6;
    rp = Math.max(-20, Math.min(30, rp));
    var py = readPayYears(m);
    var P = m.ratioOff ? { ok: false, reason: "保額與壽險比例為 0，不配置保額、也不買保單，所以沒有可比較的 FPE 與 UNDA。比例填大於 0 即可看到比較。" }
      : (m.age > MAX_AGE || m.age < MIN_AGE) ? { ok: false, reason: "目前年紀 " + m.age + " 歲，超出 UNDA（甲型）投保年齡 15–64 歲，無法用同樣條件比較。" }
      : (!(m.protectWan > 0) ? { ok: false, reason: "此年紀 FPE 無法帶入兩年總繳，沒有可比較的同一預算" }
      : plan(m.age, m.gender, m.targetWan * 10000, Math.round(m.protectWan * 10000), rp / 100, py));
    window.MC_UNDA = P;
    renderUnda(m, P);
    renderCmp(m, P);
  }
  // 兩個「UNDA 假設投資報酬率」欄位（設定區、比較區）互相同步
  (function () {
    var a = $("unda-rate"), b = $("unda-rate-cmp");
    if (!a || !b) return;
    b.value = a.value;
    [[a, b], [b, a]].forEach(function (p) {
      ["input", "change"].forEach(function (ev) {
        p[0].addEventListener(ev, function () { if (p[1].value !== p[0].value) p[1].value = p[0].value; refresh(); });
      });
    });
  })();
  window.UndaRefresh = refresh;
  ["ins-product"].forEach(function (id) {
    var el = $(id); if (!el) return;
    el.addEventListener("input", refresh); el.addEventListener("change", refresh);
  });
})();
