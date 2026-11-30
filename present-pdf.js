/* 把互動版畫面每一頁匯出成 PDF（桌機版面、精確數字）。依賴 script-pdf.js 與 vendor/html2canvas.min.js */
(function () {
  "use strict";

  var CAP_W = 1440;
  var MIN_H = 900;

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
        document.documentElement.classList.add("pv-lock");
        addedLock = true;
        if (typeof window.McPresentRefresh === "function") window.McPresentRefresh();
      }

      root.classList.add("pv-export");
      closeCues(root);
      root.style.width = CAP_W + "px";
      root.style.height = MIN_H + "px";
      await nextFrame();

      var n = pageCount(root);
      if (!n) throw new Error("沒有互動版頁面可匯出");
      var heights = [];
      var i;
      for (i = 0; i < n; i++) {
        api.show(i);
        closeCues(root);
        var stage0 = root.querySelector(".pv-stage");
        if (stage0) stage0.scrollTop = 0;
        root.style.height = MIN_H + "px";
        await nextFrame();
        heights.push(measureHeight(root));
      }

      var jpegs = [];
      for (i = 0; i < n; i++) {
        (function () { /* keep loop vars block-scoped for onclone */ })();
        var H = heights[i];
        api.show(i);
        closeCues(root);
        var stage = root.querySelector(".pv-stage");
        if (stage) stage.scrollTop = 0;
        root.style.width = CAP_W + "px";
        root.style.height = H + "px";
        await wait(80);
        var canvas = await window.html2canvas(root, {
          scale: 2,
          useCORS: true,
          backgroundColor: "#EEF7FC",
          width: CAP_W,
          height: H,
          windowWidth: CAP_W,
          windowHeight: H,
          scrollX: 0,
          scrollY: 0,
          logging: false,
          onclone: (function (capW, capH) {
            return function (doc) {
              var pv = doc.getElementById("pv");
              if (!pv) return;
              pv.hidden = false;
              pv.removeAttribute("hidden");
              pv.classList.add("pv-export");
              pv.style.width = capW + "px";
              pv.style.height = capH + "px";
              pv.style.display = "flex";
              pv.querySelectorAll("details.pv-cue").forEach(function (d) { d.open = false; });
              pv.querySelectorAll(".pv-cue .cue-b, .pv-cue .cue-tools").forEach(function (el) {
                el.hidden = true;
                el.style.display = "none";
              });
              var st = pv.querySelector(".pv-stage");
              if (st) st.scrollTop = 0;
            };
          })(CAP_W, H)
        });
        jpegs.push(await ScriptPdf.canvasToJpeg(canvas, 0.92));
      }

      await ScriptPdf.downloadImages({ jpegs: jpegs, fileStem: stem });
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
      root.classList.remove("pv-export");
      root.style.width = "";
      root.style.height = "";
      if (wasOpen) {
        api.show(prev);
      } else {
        root.hidden = true;
        if (addedLock) document.documentElement.classList.remove("pv-lock");
      }
    }
  }

  window.PresentPdf = { download: download };
})();
