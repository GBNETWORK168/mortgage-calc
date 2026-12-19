/* 把互動版畫面每一頁匯出成 PDF（桌機版面、精確數字）。依賴 script-pdf.js 與 vendor/html2canvas.min.js */
(function () {
  "use strict";

  /* 共用：鎖定背景捲動、把全螢幕框對齊 visualViewport（避免放大或捲動後畫面被切到左上），
     並在開啟時清掉 PDF 匯出留下的固定寬高。 */
  var savedScroll = null;
  var fitBound = false;

  function pvRoot() { return document.getElementById("pv"); }

  function lockScroll() {
    if (!savedScroll) savedScroll = { x: window.scrollX || 0, y: window.scrollY || 0 };
    document.body.style.top = "-" + savedScroll.y + "px";
    document.body.style.left = "-" + savedScroll.x + "px";
    document.documentElement.classList.add("pv-lock");
  }

  function unlockScroll() {
    document.documentElement.classList.remove("pv-lock");
    document.body.style.top = "";
    document.body.style.left = "";
    var pos = savedScroll;
    savedScroll = null;
    if (!pos) return;
    var tries = 0;
    var restore = function () { window.scrollTo(pos.x, pos.y); };
    restore();
    var tick = function () {
      restore();
      if (++tries < 8) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    window.addEventListener("popstate", restore, { once: true });
    setTimeout(restore, 0);
    setTimeout(restore, 60);
  }

  function clearExportStyles(root) {
    root = root || pvRoot();
    if (!root) return;
    unwrapExportScale(root);
    root.classList.remove("pv-export");
    root.classList.remove("pv-export-snap");
    root.style.width = "";
    root.style.height = "";
    root.style.top = "";
    root.style.left = "";
    root.style.right = "";
    root.style.bottom = "";
  }

  function fitOverlay() {
    var root = pvRoot();
    if (!root || root.hidden || root.classList.contains("pv-export")) return;
    var vv = window.visualViewport;
    if (!vv) return;
    root.style.position = "fixed";
    root.style.top = vv.offsetTop + "px";
    root.style.left = vv.offsetLeft + "px";
    root.style.right = "auto";
    root.style.bottom = "auto";
    root.style.width = vv.width + "px";
    root.style.height = vv.height + "px";
  }

  function bindFit() {
    if (fitBound) return;
    fitBound = true;
    var vv = window.visualViewport;
    if (vv) {
      vv.addEventListener("resize", fitOverlay);
      vv.addEventListener("scroll", fitOverlay);
    }
    window.addEventListener("resize", fitOverlay);
    fitOverlay();
  }

  function unbindFit() {
    if (!fitBound) return;
    fitBound = false;
    var vv = window.visualViewport;
    if (vv) {
      vv.removeEventListener("resize", fitOverlay);
      vv.removeEventListener("scroll", fitOverlay);
    }
    window.removeEventListener("resize", fitOverlay);
    var root = pvRoot();
    if (root && !root.classList.contains("pv-export")) {
      root.style.top = "";
      root.style.left = "";
      root.style.right = "";
      root.style.bottom = "";
      root.style.width = "";
      root.style.height = "";
    }
  }

  function attachOverlay(root) {
    if (root && root.parentNode !== document.documentElement) {
      document.documentElement.appendChild(root);
    }
  }

  function scrollTab(tab) {
    var tabs = tab && tab.parentElement;
    if (!tab || !tabs || !tabs.classList.contains("pv-tabs")) return;
    var tr = tab.getBoundingClientRect();
    var cr = tabs.getBoundingClientRect();
    tabs.scrollLeft += (tr.left + tr.width / 2) - (cr.left + cr.width / 2);
  }

  window.PvOverlay = {
    lock: lockScroll,
    unlock: unlockScroll,
    fit: fitOverlay,
    bindFit: bindFit,
    unbindFit: unbindFit,
    attach: attachOverlay,
    clearExport: clearExportStyles,
    scrollTab: scrollTab
  };

  var CAP_W = 1440;
  var CAP_H = 810;
  var MIN_H = 810;

  function pageCount(root) {
    return root.querySelectorAll(".pv-page").length;
  }

  function currentPage(root) {
    var pages = root.querySelectorAll(".pv-page");
    for (var i = 0; i < pages.length; i++) {
      if (pages[i].classList.contains("on")) return i;
    }
    return 0;
  }

  function closeCues(root) {
    root.querySelectorAll("details.pv-cue").forEach(function (d) { d.open = false; });
    /* html2canvas 常會畫出已收合 details 的內文，匯出時改為真正隱藏 */
    root.querySelectorAll(".pv-cue .cue-b, .pv-cue .cue-tools").forEach(function (el) {
      el.setAttribute("data-export-hide", "1");
      el.hidden = true;
      el.style.display = "none";
    });
  }
  function restoreCues(root) {
    root.querySelectorAll("[data-export-hide]").forEach(function (el) {
      el.removeAttribute("data-export-hide");
      el.hidden = false;
      el.style.display = "";
    });
  }

  function unwrapExportScale(root) {
    if (!root || !root.querySelectorAll) return;
    root.querySelectorAll(".pv-stage").forEach(function (stage) {
      var sc = stage.querySelector(":scope > .pv-export-scale");
      if (!sc) return;
      while (sc.firstChild) stage.insertBefore(sc.firstChild, sc);
      stage.removeChild(sc);
    });
  }

  /* 在 1440×810 視窗裡排版；內容超過高度就整塊等比縮小，絕不拉伸。 */
  function fitExportScale(root) {
    unwrapExportScale(root);
    var stage = root.querySelector(".pv-stage");
    if (!stage) return 1;
    stage.scrollTop = 0;
    var needed = stage.scrollHeight;
    var avail = stage.clientHeight;
    if (avail <= 0 || needed <= avail + 2) return 1;
    var s = avail / needed;
    var sc = document.createElement("div");
    sc.className = "pv-export-scale";
    while (stage.firstChild) sc.appendChild(stage.firstChild);
    stage.appendChild(sc);
    sc.style.transform = "scale(" + s + ")";
    sc.style.transformOrigin = "top center";
    sc.style.width = "100%";
    sc.style.marginBottom = ((s - 1) * needed) + "px";
    return s;
  }

  function measureHeight(root) {
    var top = root.querySelector(".pv-top");
    var foot = root.querySelector(".pv-foot");
    var stage = root.querySelector(".pv-stage");
    var page = root.querySelector(".pv-page.on");
    var disc = root.querySelector(".pv-disc");
    var h = (top ? top.getBoundingClientRect().height : 0) + (foot ? foot.getBoundingClientRect().height : 0);
    var content = 0;
    if (page) content += page.getBoundingClientRect().height;
    if (disc) {
      var cs = window.getComputedStyle(disc);
      content += disc.getBoundingClientRect().height + (parseFloat(cs.marginTop) || 0) + (parseFloat(cs.marginBottom) || 0);
    }
    if (stage) {
      var scs = window.getComputedStyle(stage);
      content += (parseFloat(scs.paddingTop) || 0) + (parseFloat(scs.paddingBottom) || 0);
    }
    return Math.ceil(Math.max(MIN_H, h + content + 2));
  }

  function nextFrame() {
    return new Promise(function (resolve) {
      requestAnimationFrame(function () { requestAnimationFrame(resolve); });
    });
  }

  function wait(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }

  /* html2canvas 對帶 CSS transform 的 SVG 文字常常錯位；改為原尺寸擷取後，用 canvas 等比縮進 1440×810。 */
  function fitCanvasToPage(src) {
    var out = document.createElement("canvas");
    out.width = CAP_W * 2;
    out.height = CAP_H * 2;
    var ctx = out.getContext("2d");
    ctx.fillStyle = "#EEF7FC";
    ctx.fillRect(0, 0, out.width, out.height);
    if (!src || !src.width || !src.height) return out;
    var s = Math.min(out.width / src.width, out.height / src.height);
    var dw = src.width * s;
    var dh = src.height * s;
    var dx = Math.round((out.width - dw) / 2);
    var dy = 0;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(src, 0, 0, src.width, src.height, dx, dy, dw, dh);
    return out;
  }

  function setBtnState(buttons, text, done) {
    buttons.forEach(function (b) {
      if (!b) return;
      if (text != null) b.textContent = text;
      if (done) {
        b.classList.add("copied");
      } else {
        b.classList.remove("copied");
        b.disabled = false;
      }
    });
  }

  function restoreLabel(b) {
    if (!b) return;
    if (b.id === "pv-download") b.textContent = "下載 PDF";
    else if (b.id === "download-present-pdf") b.textContent = "下載互動版 PDF";
  }

  async function download(opts, btn) {
    var root = document.getElementById("pv");
    var api = window.McPresent;
    if (!root || !api || !window.ScriptPdf) return;
    var stem = (opts && opts.fileStem) || root.getAttribute("data-pdf-stem") || "互動版";
    var mainBtn = document.getElementById("download-present-pdf");
    var pvBtn = document.getElementById("pv-download");
    var buttons = [];
    [btn, mainBtn, pvBtn].forEach(function (b) {
      if (b && buttons.indexOf(b) < 0) buttons.push(b);
    });
    buttons.forEach(function (b) { b.disabled = true; b.textContent = "產出中…"; });

    var wasOpen = !root.hidden;
    var prev = currentPage(root);
    var addedLock = false;

    try {
      await ScriptPdf.loadHtml2Canvas();
      if (!window.html2canvas) throw new Error("html2canvas 未載入");
      if (document.fonts && document.fonts.ready) {
        try { await document.fonts.ready; } catch (e) {}
      }

      if (!wasOpen) {
        root.hidden = false;
        if (window.PvOverlay) PvOverlay.attach(root);
        if (window.PvOverlay) PvOverlay.lock();
        else document.documentElement.classList.add("pv-lock");
        addedLock = true;
        if (typeof window.McPresentRefresh === "function") window.McPresentRefresh();
      }
      if (window.PvOverlay) PvOverlay.unbindFit();

      root.classList.add("pv-export");
      closeCues(root);
      root.style.width = CAP_W + "px";
      root.style.height = CAP_H + "px";
      root.style.top = "0";
      root.style.left = "0";
      root.style.right = "auto";
      root.style.bottom = "auto";
      await nextFrame();

      var n = pageCount(root);
      if (!n) throw new Error("沒有互動版頁面可匯出");
      /* 把所有頁面用到的網頁字型先載好（Google Fonts 依字元分段、用到才載），否則排版與繪圖字寬會不一致 */
      await ScriptPdf.ensureFonts(document, root.textContent);

      var jpegs = [];
      var i;
      root.classList.add("pv-export-snap");
      for (i = 0; i < n; i++) {
        api.show(i);
        closeCues(root);
        unwrapExportScale(root);
        var stage = root.querySelector(".pv-stage");
        if (stage) stage.scrollTop = 0;
        root.style.width = CAP_W + "px";
        root.style.height = "auto";
        await nextFrame();
        /* 等切頁動畫／transition 結束（匯出 CSS 已關閉，仍多等一拍避免殘影） */
        await wait(280);
        await nextFrame();
        var capH = Math.max(CAP_H, Math.ceil(root.scrollHeight || 0), Math.ceil(root.getBoundingClientRect().height || 0));
        root.style.height = capH + "px";
        await nextFrame();
        var canvas = await window.html2canvas(root, {
          scale: 2,
          useCORS: true,
          backgroundColor: "#EEF7FC",
          width: CAP_W,
          height: capH,
          windowWidth: CAP_W,
          windowHeight: capH,
          scrollX: 0,
          scrollY: 0,
          logging: false,
          onclone: (function (w, h) {
            return function (doc) {
              var pv = doc.getElementById("pv");
              if (!pv) return;
              pv.hidden = false;
              pv.removeAttribute("hidden");
              pv.classList.add("pv-export");
              pv.classList.add("pv-export-snap");
              pv.style.width = w + "px";
              pv.style.height = h + "px";
              pv.style.display = "flex";
              pv.style.overflow = "visible";
              pv.querySelectorAll("details.pv-cue").forEach(function (d) { d.open = false; });
              pv.querySelectorAll(".pv-cue .cue-b, .pv-cue .cue-tools").forEach(function (el) {
                el.hidden = true;
                el.style.display = "none";
              });
              var st = pv.querySelector(".pv-stage");
              if (st) { st.scrollTop = 0; st.style.overflow = "visible"; }
              var freeze = doc.createElement("style");
              freeze.textContent = ".pv.pv-export,.pv.pv-export *{animation:none!important;transition:none!important}";
              pv.appendChild(freeze);
              /* 每頁頁尾加上投資型保險必要警語（不放 logo） */
              var uosFoot = pv.querySelector(".pv-uos-disclaimer");
              if (!uosFoot) {
                uosFoot = doc.createElement("div");
                uosFoot.className = "pv-uos-disclaimer";
                uosFoot.style.cssText = "padding:6px 24px 8px;font-size:12px;line-height:1.4;color:#4E6E85;background:#E8F4FB;border-top:1px solid #CDE3F0;text-align:center;flex-shrink:0;";
                uosFoot.textContent = "過去報酬不代表未來。最大損失為全部本金。配息率非保證，實際金額依標的公告與淨值為準；保險成本依年齡與淨危險保額逐年變動。";
                pv.appendChild(uosFoot);
              }
              /* 給客戶看的成品：「當場調整」的拉桿與 +／− 改成純數值呈現 */
              pv.querySelectorAll(".pv-ctrl h3").forEach(function (h) { h.textContent = "試算條件"; });
              /* 字型載入、SVG 字型、文字寬度對齊（避免單位壓到數字、文字被切） */
              return ScriptPdf.prepareClone(doc, pv);
            };
          })(CAP_W, capH)
        });
        jpegs.push(await ScriptPdf.canvasToJpeg(fitCanvasToPage(canvas), 0.92));
      }

      await ScriptPdf.downloadImages({
        jpegs: jpegs,
        fileStem: stem,
        pageWidth: 1440,
        pageHeight: 810,
        background: [238 / 255, 247 / 255, 252 / 255]
      });
      setBtnState(buttons, "已下載", true);
      setTimeout(function () {
        buttons.forEach(function (b) { restoreLabel(b); b.classList.remove("copied"); b.disabled = false; });
      }, 1600);
    } catch (err) {
      console.error(err);
      buttons.forEach(function (b) { restoreLabel(b); b.classList.remove("copied"); b.disabled = false; });
      alert("PDF 產出失敗，請再試一次。");
    } finally {
      restoreCues(root);
      unwrapExportScale(root);
      root.classList.remove("pv-export");
      root.classList.remove("pv-export-snap");
      root.style.width = "";
      root.style.height = "";
      root.style.top = "";
      root.style.left = "";
      root.style.right = "";
      root.style.bottom = "";
      if (wasOpen) {
        api.show(prev);
        if (window.PvOverlay) { PvOverlay.bindFit(); PvOverlay.fit(); }
      } else {
        root.hidden = true;
        if (addedLock) {
          if (window.PvOverlay) PvOverlay.unlock();
          else document.documentElement.classList.remove("pv-lock");
        }
      }
    }
  }

  window.PresentPdf = { download: download };
})();
