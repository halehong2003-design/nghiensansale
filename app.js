/* =====================================================================
   NGHIỆN SĂN SALE – phần chạy chức năng
   (cài đặt nằm ở config.js, không cần sửa file này)
   ===================================================================== */
(() => {
  "use strict";

  const C = window.NSS_CONFIG || {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  const SAN = {
    shopee: { ten: "Shopee", chu: "S", host: /(^|\.)(shopee\.vn|shp\.ee|shope\.ee)$/i },
    lazada: { ten: "Lazada", chu: "L", host: /(^|\.)(lazada\.vn|lzd\.co)$/i },
    tiktok: { ten: "TikTok Shop", chu: "T", host: /(^|\.)tiktok\.com$/i },
  };

  /* ---------- Lưu trên máy (an toàn khi trình duyệt chặn) ---------- */
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* bỏ qua */ } },
  };

  /* ---------- Định dạng ---------- */
  const tien = (n) => Math.round(n).toLocaleString("vi-VN") + "đ";
  const phanTram = (n) => n.toLocaleString("vi-VN", { maximumFractionDigits: 1 }) + "%";
  const gonTien = (n) => (n >= 1000 && n % 1000 === 0 ? n / 1000 + "K" : tien(n));
  const chia = Number(C.phanTramChiaKhach) || 0;

  /* ---------- Mã thành viên ---------- */
  function maThanhVien() {
    let ma = store.get("nss_member", "");
    if (!/^NSS[A-Z0-9]{6}$/.test(ma)) {
      const chuCai = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
      const so = new Uint8Array(6);
      (window.crypto || window.msCrypto).getRandomValues(so);
      ma = "NSS" + [...so].map((b) => chuCai[b % chuCai.length]).join("");
      store.set("nss_member", ma);
    }
    return ma;
  }
  // Địa chỉ máy chủ nhỏ (may-chu/worker.js). Trống = web chạy một mình, không có tài khoản.
  const MAY_CHU = () => String(C.mayChu || "").trim().replace(/\/+$/, "");

  // Mã lưu trên máy (dùng khi chưa có tài khoản). Đăng nhập rồi thì dùng mã của tài khoản.
  const MA_MAY = maThanhVien();
  let phien = store.get("nss_phien", "");
  let tv = store.get("nss_tv", null);
  let MEMBER = MAY_CHU() && tv && tv.ma ? tv.ma : MA_MAY;

  /* ---------- Điền thông tin từ config ---------- */
  function dienConfig() {
    $$("[data-member]").forEach((el) => (el.textContent = MEMBER));
    $$('[data-cfg="chia"]').forEach((el) => (el.textContent = chia));
    $$('[data-cfg="rut"]').forEach((el) => (el.textContent = gonTien(C.rutToiThieu || 50000)));
    $$('[data-cfg="rut-full"]').forEach((el) => (el.textContent = tien(C.rutToiThieu || 50000)));
    if (C.fbThanhVien) $$('[data-cfg="fb-tv"]').forEach((el) => (el.textContent = C.fbThanhVien));
    const lh = C.lienHe || {};
    $$("[data-link]").forEach((el) => {
      const url = el.dataset.link === "hoTro" ? C.hoTro : lh[el.dataset.link];
      if (url) el.href = url;
      else el.hidden = true;
    });
  }

  /* ---------- Thông báo nhỏ ---------- */
  let toastTimer;
  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.add("is-show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("is-show"), Math.max(2200, String(msg).length * 55));
  }

  async function saoChep(text, msg = "Đã sao chép") {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.cssText = "position:fixed;opacity:0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); } catch { /* bỏ qua */ }
      ta.remove();
    }
    toast(msg);
  }

  /* =====================================================================
     LẤY LINK HOÀN TIỀN
     ===================================================================== */
  function tachLink(text) {
    const s = (text || "").trim();
    let m = s.match(/https?:\/\/[^\s<>"']+/i);
    let raw = m ? m[0] : null;
    if (!raw) {
      m = s.match(/(?:[a-z0-9-]+\.)+(?:vn|com|ee|co)\/[^\s<>"']*/i);
      if (m) raw = "https://" + m[0];
    }
    if (!raw) return null;
    raw = raw.replace(/[),.;!?]+$/, "");
    try { return new URL(raw); } catch { return null; }
  }

  function nhanSan(url) {
    for (const [key, s] of Object.entries(SAN)) if (s.host.test(url.hostname)) return key;
    return null;
  }

  // Link sản phẩm Shopee đầy đủ: bỏ phần đuôi theo dõi của người khác
  function lamSach(url, san) {
    if (san === "shopee" && /^(www\.)?shopee\.vn$/i.test(url.hostname)) return url.origin + url.pathname;
    return url.href;
  }

  function taoLink(san, sanPham) {
    if (san === "shopee") {
      const id = String(C.shopeeAffiliateId || "").trim();
      if (!id) return { link: sanPham, thieuMa: true };
      const q = new URLSearchParams({ origin_link: sanPham, affiliate_id: id, sub_id: MEMBER });
      return { link: "https://s.shopee.vn/an_redir?" + q.toString(), thieuMa: false };
    }
    const mau = String((san === "lazada" ? C.lazadaLinkMau : C.tiktokLinkMau) || "").trim();
    if (!mau) return null;
    return {
      link: mau.replace("{url}", encodeURIComponent(sanPham)).replace("{sub}", encodeURIComponent(MEMBER)),
      thieuMa: false,
    };
  }

  const form = $("#paste-form");
  const input = $("#paste-input");
  const errBox = $("#paste-error");
  const result = $("#result");
  let sanHienTai = "shopee";

  function baoLoi(msg) {
    errBox.textContent = msg;
    errBox.hidden = !msg;
    input.closest(".paste-field").classList.toggle("is-error", !!msg);
  }

  /* Sàn nào lấy được link + giá + tiền hoàn chính xác qua máy chủ (may-chu/worker.js) */
  const SAN_MAY_CHU = ["tiktok", "lazada"];
  // Link rút gọn Shopee: bọc thẳng vào link affiliate thì Shopee làm mất mã thành viên,
  // nên nhờ máy chủ đổi ra link sản phẩm đầy đủ trước.
  const RUT_GON_SHOPEE = /^(s\.shopee\.vn|shp\.ee|vn\.shp\.ee|shope\.ee)$/i;
  let lanDan = 0; // đánh số mỗi lần dán link: kết quả cũ về muộn thì bỏ qua

  // Chỉ hiện đúng một khối trong kết quả: "ready" | "soon" | "none" | "loading"
  function hienKhoi(ten) {
    $("#r-ready").hidden = ten !== "ready";
    $("#r-soon").hidden = ten !== "soon";
    $("#r-none").hidden = ten !== "none";
    $("#r-loading").hidden = ten !== "loading";
    $(".ok-dot").classList.toggle("is-wait", ten !== "ready");
  }

  function xuLyLink() {
    const url = tachLink(input.value);
    if (!input.value.trim()) return baoLoi("Bạn chưa dán link sản phẩm.");
    if (!url) return baoLoi("Link chưa đúng. Hãy dán link sản phẩm Shopee, Lazada hoặc TikTok Shop.");
    const san = nhanSan(url);
    if (!san) return baoLoi("Hiện mới hỗ trợ Shopee, Lazada và TikTok Shop.");
    baoLoi("");

    // Web có máy chủ thì phải đăng nhập mới lấy link (tiền hoàn về đúng tài khoản)
    if (canDangNhap()) {
      choLink = true;
      moAuth("Đăng ký hoặc đăng nhập để tiền hoàn về đúng tài khoản của bạn. Xong bước này link sẽ hiện ngay.");
      return;
    }

    sanHienTai = san;
    const sanPham = lamSach(url, san);
    const ten = SAN[san].ten;
    const lan = ++lanDan;

    $("#r-plat").textContent = ten;
    form.hidden = true;
    result.hidden = false;

    const rutGon = san === "shopee" && RUT_GON_SHOPEE.test(url.hostname);
    if (MAY_CHU() && (SAN_MAY_CHU.includes(san) || rutGon)) {
      $("#r-title").textContent = "Đang kiểm tra link " + ten;
      hienKhoi("loading");
      cuonToiKetQua();
      hoiMayChu(san, sanPham).then((kq) => {
        if (lan !== lanDan || result.hidden) return; // khách đã dán link khác hoặc đóng
        if (san === "shopee") {
          if (kq && kq.ok && kq.sanPham) return hienKetQua(san, kq.sanPham, taoLink(san, kq.sanPham), kq.ten ? kq : null);
          return hienLoi("Chưa đọc được link này",
            ((kq && kq.loi) || "Không kết nối được máy chủ.") + " Bạn thử lại, hoặc mở sản phẩm trên trình duyệt rồi copy link đầy đủ.");
        }
        if (kq && kq.ok) return hienKetQua(san, sanPham, { link: kq.link, thieuMa: false }, kq);
        if (kq && kq.khongHoaHong) {
          return hienLoi("Sản phẩm không có hoàn tiền", kq.loi + " Bạn thử sản phẩm cùng loại của shop khác trên " + ten + " nhé.");
        }
        hienKetQua(san, sanPham, taoLink(san, sanPham)); // máy chủ lỗi: dùng cách cũ
      });
      return;
    }
    hienKetQua(san, sanPham, taoLink(san, sanPham));
  }

  // Cuộn để thấy trọn thẻ kết quả: đầu thẻ nằm ngay dưới thanh trên (không bị che),
  // trên điện thoại thì nút "Mở ... mua hàng" hiện luôn, khỏi phải cuộn tìm.
  function cuonToiKetQua() {
    const the = $("#paste-card");
    const r = the.getBoundingClientRect();
    const tren = $(".topbar").offsetHeight + 8;
    const nav = $(".bottom-nav");
    const duoi = window.innerHeight - (nav && nav.offsetParent ? nav.offsetHeight : 0) - 8;
    if (r.top >= tren && r.bottom <= duoi) return; // đã thấy trọn thì thôi
    const muot = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollBy({ top: r.top - tren, behavior: muot ? "smooth" : "auto" });
  }

  async function hoiMayChu(san, sanPham) {
    const q = new URLSearchParams({ url: sanPham, sub: MEMBER });
    const hetGio = new AbortController();
    const dem = setTimeout(() => hetGio.abort(), 15000);
    try {
      const res = await fetch(MAY_CHU() + "/" + san + "?" + q.toString(), { signal: hetGio.signal });
      return await res.json();
    } catch {
      return null;
    } finally {
      clearTimeout(dem);
    }
  }

  // kq: { link, thieuMa } hoặc null (sàn chưa có link mẫu). sp: thông tin chính xác từ máy chủ (nếu có)
  function hienKetQua(san, sanPham, kq, sp) {
    const ten = SAN[san].ten;
    if (!kq) {
      $("#r-title").textContent = "Đã nhận link " + ten;
      $("#r-soon-plat").textContent = ten;
      hienKhoi("soon");
      return;
    }

    // Ảnh to, tên đầy đủ, giá sản phẩm
    const coSp = !!(sp && sp.ten);
    $("#r-title").textContent = coSp ? "Đã tìm thấy sản phẩm" : "Link hợp lệ nhận hoàn tiền";
    hienKhoi("ready");
    $("#r-product").hidden = !coSp;
    if (coSp) {
      const img = $("#r-img");
      $("#r-img-wrap").hidden = !sp.anh;
      img.onerror = () => ($("#r-img-wrap").hidden = true); // ảnh lỗi thì ẩn khung ảnh
      if (sp.anh) img.src = sp.anh;
      else img.removeAttribute("src");
      img.alt = sp.ten;
      $("#r-name").textContent = sp.ten;
      $("#r-gia").textContent = sp.gia ? tien(sp.gia) : "";
      $("#r-gia-box").hidden = !sp.gia;
      const goc = $("#r-gia-goc"); // giá gốc gạch ngang khi đang giảm giá
      goc.textContent = sp.gia && sp.giaGoc > sp.gia ? tien(sp.giaGoc) : "";
      goc.hidden = !goc.textContent;
    }

    // Tiền hoàn: chính xác nếu máy chủ trả hoa hồng, không thì ước tính theo khoảng %
    const hoan = sp && sp.hoaHong ? Math.floor((sp.hoaHong * chia) / 100) : 0; // đúng đến từng đồng, khớp số sàn báo
    const tyLe = sp && sp.tyLe ? (sp.tyLe * chia) / 100 : 0;
    const sub = $("#r-rate-sub");
    if (hoan > 0 && tyLe > 0) {
      // % là số chính xác (khớp app sàn); số tiền chỉ ước tính vì sàn tính theo tiền khách trả lúc đặt
      $("#r-rate-label").textContent = "Tỷ lệ hoàn";
      $("#r-rate").textContent = phanTram(tyLe) + " giá trị đơn";
      sub.textContent = "Ước tính khoảng " + tien(hoan) + " theo giá hiện tại";
      sub.hidden = false;
    } else if (hoan > 0) {
      $("#r-rate-label").textContent = "Tiền hoàn ước tính";
      $("#r-rate").textContent = tien(hoan);
      sub.hidden = true;
    } else if (tyLe > 0) {
      $("#r-rate-label").textContent = "Tỷ lệ hoàn";
      $("#r-rate").textContent = phanTram(tyLe);
      sub.hidden = true;
    } else {
      const [lo, hi] = (C.hoaHong && C.hoaHong[san]) || [2, 8];
      $("#r-rate-label").textContent = "Tỷ lệ hoàn ước tính";
      $("#r-rate").textContent = phanTram((lo * chia) / 100) + " – " + phanTram((hi * chia) / 100);
      sub.hidden = true;
    }
    $("#r-calc").hidden = hoan > 0 || tyLe > 0; // đã có số chính xác thì không cần tự nhập giá
    $("#r-note").hidden = !(hoan > 0 || tyLe > 0);
    $("#r-price").value = "";
    $("#r-estimate").hidden = true;

    $("#r-warn").hidden = !kq.thieuMa;
    $("#r-link").value = kq.link;
    $("#r-open").href = kq.link;
    $("#r-open-text").textContent = "Mở " + ten + " mua hàng";
    veQR(kq.link, ten);

    luuLichSu({ san, sanPham, link: kq.link, ten: coSp ? sp.ten : "", t: Date.now() });
    cuonToiKetQua();
  }

  function hienLoi(tieuDe, noiDung) {
    $("#r-title").textContent = tieuDe;
    $("#r-none-text").textContent = noiDung;
    hienKhoi("none");
  }

  form.addEventListener("submit", (e) => { e.preventDefault(); xuLyLink(); });
  input.addEventListener("input", () => baoLoi(""));
  input.addEventListener("paste", () => setTimeout(() => { if (tachLink(input.value)) xuLyLink(); }, 50));

  // Ước tính tiền hoàn theo giá
  $("#r-price").addEventListener("input", (e) => {
    const so = Number(e.target.value.replace(/\D/g, "").slice(0, 10));
    e.target.value = so ? so.toLocaleString("vi-VN") : "";
    const out = $("#r-estimate");
    if (!so) { out.hidden = true; return; }
    const [lo, hi] = (C.hoaHong && C.hoaHong[sanHienTai]) || [2, 8];
    const a = Math.round((so * lo * chia) / 10000 / 100) * 100;
    const b = Math.round((so * hi * chia) / 10000 / 100) * 100;
    out.innerHTML = "Tiền hoàn dự kiến: <b>" + tien(a) + " – " + tien(b) + "</b>";
    out.hidden = false;
  });

  function datLai() {
    lanDan++;
    result.hidden = true;
    form.hidden = false;
    input.value = "";
    baoLoi("");
  }

  /* ---------- Lịch sử link (trang Ví) ---------- */
  function luuLichSu(muc) {
    const ds = store.get("nss_history", []).filter((x) => x.sanPham !== muc.sanPham);
    ds.unshift(muc);
    store.set("nss_history", ds.slice(0, 20));
    veLichSu();
  }

  function veLichSu() {
    const ds = store.get("nss_history", []);
    const ul = $("#history");
    ul.innerHTML = "";
    ds.forEach((x) => {
      const s = SAN[x.san] || SAN.shopee;
      const li = document.createElement("li");
      const ngay = new Date(x.t).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" });
      li.innerHTML =
        '<span class="h-plat h-plat--' + x.san + '">' + s.chu + "</span>" +
        '<div class="h-info"><strong>' + s.ten + " · " + ngay + "</strong><span></span></div>" +
        '<div class="h-actions">' +
        '<button type="button" aria-label="Sao chép link"><svg><use href="#i-copy"/></svg></button>' +
        '<a target="_blank" rel="noopener" aria-label="Mở link"><svg><use href="#i-external"/></svg></a>' +
        "</div>";
      li.querySelector(".h-info span").textContent = x.ten || x.sanPham;
      li.querySelector("a").href = x.link;
      li.querySelector("button").addEventListener("click", () => saoChep(x.link, "Đã sao chép link hoàn tiền"));
      ul.appendChild(li);
    });
    $("#history-empty").hidden = ds.length > 0;
    $("#clear-history").hidden = ds.length === 0;
  }

  /* =====================================================================
     TÀI KHOẢN (chỉ có khi config.mayChu có địa chỉ máy chủ)
     Đăng ký bằng họ tên, email, số điện thoại và mật khẩu (thay Google từ 06/12/2026).
     ===================================================================== */
  let choLink = false; // khách dán link lúc chưa đăng nhập: đăng nhập xong thì lấy link luôn

  // Đăng nhập xong = có tài khoản VÀ đã có số điện thoại
  const daVao = () => !!(tv && tv.sdt);
  const canDangNhap = () => !!MAY_CHU() && C.batBuocDangNhap !== false && !daVao();

  async function goiTk(duong, body) {
    const opt = { method: body ? "POST" : "GET", headers: {} };
    if (phien) opt.headers.Authorization = "Bearer " + phien;
    if (body) {
      opt.headers["Content-Type"] = "application/json";
      opt.body = JSON.stringify(body);
    }
    try {
      const res = await fetch(MAY_CHU() + duong, opt);
      const data = await res.json().catch(() => null);
      // Phiên hết hạn / bị đăng xuất ở máy khác
      if (res.status === 401 && phien && !/\/(dang-nhap|dang-ky)$/.test(duong)) datPhien("", null);
      return data && typeof data === "object" ? data : { ok: false, loi: "Máy chủ trả lời lạ, thử lại sau." };
    } catch {
      return { ok: false, loi: "Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại." };
    }
  }

  function datPhien(p, thongTin) {
    const doiPhien = (p || "") !== phien;
    phien = p || "";
    tv = thongTin || null;
    store.set("nss_phien", phien);
    store.set("nss_tv", tv);
    MEMBER = MAY_CHU() && tv && tv.ma ? tv.ma : MA_MAY;
    if (doiPhien) { vi = null; viTaiLuc = 0; }
    veTaiKhoan();
    veGhiBL();
    veVi();
    if (doiPhien && daVao() && !$("#view-vi").hidden) taiVi();
  }

  // Ảnh đại diện trong vòng tròn (tài khoản Google cũ; không có ảnh thì giữ biểu tượng người)
  function veAnh(hop, anh) {
    if (!hop) return;
    let img = hop.querySelector(".ava-anh");
    if (!anh) { if (img) img.remove(); return; }
    if (!img) {
      img = document.createElement("img");
      img.className = "ava-anh";
      img.alt = "";
      img.referrerPolicy = "no-referrer";
      img.addEventListener("error", () => img.remove());
      hop.appendChild(img);
    }
    if (img.getAttribute("src") !== anh) img.src = anh;
  }

  function veTaiKhoan() {
    const co = !!MAY_CHU();
    const vao = co && daVao();
    $$("[data-member]").forEach((el) => (el.textContent = MEMBER));
    $("#top-login").hidden = !co || vao;
    $("#top-user").hidden = !vao;
    $("#tk-khach").hidden = !co || vao;
    $("#tk-vao").hidden = !vao;
    $("#tk-dang-xuat").hidden = !vao;
    $("#tk-ten").hidden = !vao;
    $("#tk-note").textContent = vao
      ? "Gắn với tài khoản của bạn, đăng nhập máy nào cũng dùng được."
      : "Lưu trên điện thoại này. Mọi link bạn lấy đều tự gắn mã này.";
    const anh = vao ? tv.anh : "";
    veAnh($(".top-user-ava", $("#top-user")), anh);
    veAnh($(".member-card .avatar"), anh);
    if (!vao) return;
    const hoTen = String(tv.hoTen || tv.email || "");
    $("#top-user-ten").textContent = hoTen.split(" ").pop() || hoTen;
    $("#tk-ten").textContent = hoTen;
    $("#tk-email").textContent = tv.email || "";
    $("#tk-sdt").textContent = tv.sdt || "";
    const f = $("#tk-nhan-tien");
    ["hoTen", "nganHang", "soTk", "chuTk"].forEach((k) => {
      if (document.activeElement !== f.elements[k]) f.elements[k].value = tv[k] || "";
    });
  }

  /* ---------- Hộp đăng ký / đăng nhập (email + mật khẩu, thay Google từ 06/12/2026) ---------- */
  function baoLoiAuth(msg) {
    $("#auth-err").textContent = msg;
    $("#auth-err").hidden = !msg;
  }

  // buoc: "dk" (đăng ký), "vao" (đăng nhập); tài khoản Google cũ chưa có số điện thoại thì hiện bước số điện thoại
  let buocAuth = "dk";
  function hienBuocAuth(buoc) {
    if (buoc) buocAuth = buoc;
    const canSdt = !!(MAY_CHU() && tv && !tv.sdt && phien);
    const b = canSdt ? "sdt" : buocAuth;
    $("#auth-dk").hidden = b !== "dk";
    $("#auth-vao").hidden = b !== "vao";
    $("#auth-sdt").hidden = b !== "sdt";
    $("#auth-title").textContent = b === "dk" ? "Đăng ký tài khoản" : b === "vao" ? "Đăng nhập" : "Thêm số điện thoại";
    $("#auth-phu").textContent = b === "dk"
      ? "Tạo tài khoản Nghiện Săn Sale để nhận lại tiền hoàn mỗi đơn mua hàng"
      : b === "vao" ? "Chào mừng bạn quay lại Nghiện Săn Sale" : "Để admin liên hệ khi trả tiền hoàn";
    $("#auth-huy").setAttribute("href", b === "vao" ? "#i-login" : "#i-user-plus");
    baoLoiAuth("");
    if (b === "sdt") {
      $("#auth-ten").textContent = tv.hoTen || "";
      $("#auth-email").textContent = tv.email || "";
      veAnh($("#auth-ava"), tv.anh);
    }
    const o = $("#auth-" + b).querySelector("input");
    setTimeout(() => o && o.focus({ preventScroll: true }), 60);
  }

  function moAuth(lyDo = "", buoc) {
    if (!MAY_CHU()) return;
    $("#auth-why").textContent = lyDo;
    $("#auth-why").hidden = !lyDo;
    mo("#auth");
    // Máy này từng đăng nhập thì mở sẵn ô đăng nhập, khách mới thì mở ô đăng ký
    hienBuocAuth(buoc || (store.get("nss_da_co_tk", false) ? "vao" : "dk"));
  }

  // Nút con mắt: hiện / ẩn mật khẩu
  function xemMatKhau(nut) {
    const o = nut.parentElement.querySelector("input");
    const hien = o.type === "password";
    o.type = hien ? "text" : "password";
    nut.querySelector("use").setAttribute("href", hien ? "#i-eye-off" : "#i-eye");
    nut.setAttribute("aria-label", hien ? "Ẩn mật khẩu" : "Hiện mật khẩu");
  }

  async function guiAuth(form, nut, duong, body) {
    nut.disabled = true;
    baoLoiAuth("");
    const kq = await goiTk(duong, body);
    nut.disabled = false;
    if (!kq.ok) return baoLoiAuth(kq.loi || "Có lỗi, bạn thử lại sau.");
    store.set("nss_da_co_tk", true);
    datPhien(kq.phien, kq.tv);
    form.reset();
    form.querySelectorAll("input[type=text][name^=matKhau]").forEach((o) => (o.type = "password"));
    if (!kq.tv.sdt) return hienBuocAuth(); // tài khoản Google cũ: nhập số điện thoại
    return kq;
  }

  $("#auth-dk").addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = e.target;
    const v = Object.fromEntries(new FormData(f));
    const hoTen = v.hoTen.trim().replace(/\s+/g, " ");
    const email = v.email.trim().toLowerCase();
    const sdt = chuanSdt(v.sdt);
    if (hoTen.length < 2) return baoLoiAuth("Bạn nhập họ và tên nhé.");
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email)) return baoLoiAuth("Email chưa đúng, ví dụ tenban@gmail.com.");
    if (!sdt) return baoLoiAuth("Số điện thoại chưa đúng. Nhập 10 số, ví dụ 0912345678.");
    if (v.matKhau.length < 6) return baoLoiAuth("Mật khẩu cần ít nhất 6 ký tự.");
    if (v.matKhau !== v.matKhau2) return baoLoiAuth("Hai mật khẩu chưa giống nhau, bạn nhập lại nhé.");
    if (!f.elements.dongY.checked) return baoLoiAuth("Bạn tick vào ô đồng ý với chính sách để đăng ký nhé.");
    const kq = await guiAuth(f, $("#auth-dk-nut"), "/tai-khoan/dang-ky", { hoTen, email, sdt, matKhau: v.matKhau, maCu: MA_MAY });
    if (kq) xongDangNhap("Đăng ký xong! Mã thành viên của bạn: " + kq.tv.ma);
  });

  $("#auth-vao").addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = e.target;
    const tk = f.elements.tk.value.trim();
    const matKhau = f.elements.matKhau.value;
    if (!tk || !matKhau) return baoLoiAuth("Bạn nhập email (hoặc số điện thoại) và mật khẩu nhé.");
    const kq = await guiAuth(f, $("#auth-vao-nut"), "/tai-khoan/dang-nhap", { tk, matKhau });
    if (kq) xongDangNhap("Chào " + kq.tv.hoTen + "!");
  });

  function xongDangNhap(loiChao) {
    dong("#auth");
    toast(loiChao);
    if (choLink) {
      choLink = false;
      xuLyLink();
    }
    if (choBinhLuan) {
      choBinhLuan = false;
      $("#bl-form").requestSubmit();
    }
  }

  // Giống máy chủ: 0912345678, 091 234 5678, +84912345678 → "0912345678"; sai → ""
  function chuanSdt(s) {
    let t = String(s || "").replace(/[\s.()-]/g, "");
    if (/^\+?84\d{9}$/.test(t)) t = "0" + t.replace(/^\+?84/, "");
    else if (/^[35789]\d{8}$/.test(t)) t = "0" + t;
    return /^0[35789]\d{8}$/.test(t) ? t : "";
  }

  $("#auth-sdt").addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = e.target;
    const sdt = chuanSdt(f.elements.sdt.value);
    if (!sdt) return baoLoiAuth("Số điện thoại chưa đúng. Nhập 10 số, ví dụ 0912345678.");
    const nut = $("#auth-sdt-nut");
    nut.disabled = true;
    baoLoiAuth("");
    const kq = await goiTk("/tai-khoan/sdt", { sdt });
    nut.disabled = false;
    if (!kq.ok) {
      if (!phien) hienBuocAuth("vao"); // phiên hết hạn: đăng nhập lại
      return baoLoiAuth(kq.loi || "Chưa lưu được, bạn thử lại sau.");
    }
    datPhien(phien, kq.tv);
    f.reset();
    xongDangNhap("Đăng ký xong! Mã thành viên của bạn: " + kq.tv.ma);
  });

  /* ---------- Trang tài khoản: lưu thông tin nhận tiền ---------- */
  $("#tk-nhan-tien").addEventListener("submit", async (e) => {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(e.target));
    if (!v.hoTen.trim()) return toast("Bạn nhập họ tên nhé");
    const nut = e.target.querySelector("button[type=submit]");
    nut.disabled = true;
    const kq = await goiTk("/tai-khoan/cap-nhat", v);
    nut.disabled = false;
    if (!kq.ok) return toast(kq.loi || "Chưa lưu được, thử lại sau");
    datPhien(phien, kq.tv);
    toast("Đã lưu thông tin nhận tiền");
  });

  async function dangXuat(im) {
    if (phien) await goiTk("/tai-khoan/dang-xuat", {});
    datPhien("", null);
    if (im !== true) toast("Đã đăng xuất");
  }

  // Bước số điện thoại: "Dùng tài khoản khác"
  async function doiTaiKhoan() {
    await dangXuat(true);
    hienBuocAuth("vao");
  }

  // Mở web: hỏi lại máy chủ thông tin tài khoản mới nhất
  function khoiDongTaiKhoan() {
    veTaiKhoan();
    if (MAY_CHU() && phien) goiTk("/tai-khoan").then((kq) => { if (kq.ok && phien) datPhien(phien, kq.tv); });
  }

  /* =====================================================================
     VÍ HOÀN TIỀN: đơn TikTok Shop + Lazada tự ghi nhận, số dư, rút tiền
     (máy chủ: GET /vi, POST /vi/rut – máy chủ tự lấy đơn từ sàn 30 phút/lần)
     ===================================================================== */
  let vi = null;        // dữ liệu ví tải lần gần nhất
  let viTaiLuc = 0;
  let viDangTai = false;
  let viHen = 0;
  const TT_DON = { cho: "Chờ duyệt", duyet: "Đã duyệt", huy: "Đã hủy", tam_giu: "Tạm giữ" };
  const TT_RUT = { cho: "Đang xử lý", da_tra: "Đã chuyển", tu_choi: "Từ chối" };
  const ngayGio = (giay) => {
    const d = new Date(giay * 1000);
    const h = (n) => String(n).padStart(2, "0");
    return h(d.getHours()) + ":" + h(d.getMinutes()) + " " + h(d.getDate()) + "/" + h(d.getMonth() + 1);
  };
  const coTkNhan = () => !!(tv && tv.nganHang && tv.soTk && tv.chuTk);

  function dongVi(cls, trai, tieuDe, phu, soTien, tt, ttChu) {
    const li = document.createElement("li");
    li.className = "vi-muc vi-muc--" + tt;
    li.innerHTML =
      trai + '<div class="h-info"><strong></strong><span></span></div>' +
      '<div class="vi-phai"><b></b><span class="vi-tt vi-tt--' + tt + '"></span></div>';
    li.querySelector("strong").textContent = tieuDe;
    li.querySelector(".h-info span").textContent = phu;
    li.querySelector(".vi-phai b").textContent = soTien;
    li.querySelector(".vi-tt").textContent = ttChu;
    if (cls) li.classList.add(cls);
    return li;
  }

  function veVi() {
    const co = !!MAY_CHU();
    const vao = co && daVao();
    $("#vi-khach").hidden = !co || vao;
    $("#vi-the").hidden = !vao;
    $("#vi-vao").hidden = !vao;
    if (!vao) return;
    const d = vi;
    const so = (k) => (d ? tien(d[k] || 0) : "…");
    $("#vi-co-the-rut").textContent = so("coTheRut");
    $("#vi-cho").textContent = so("tamTinh");
    $("#vi-dang-rut").textContent = so("dangRut");
    $("#vi-da-rut").textContent = so("daRut");
    $("#vi-cap-nhat").textContent = d && d.capNhat ? "Cập nhật " + ngayGio(d.capNhat) : "";
    if (d) {
      const min = d.rutToiThieu || C.rutToiThieu || 50000;
      $("#vi-note").textContent =
        d.dangRut > 0 ? "Yêu cầu rút " + tien(d.dangRut) + " đang chờ admin chuyển (1–3 ngày làm việc)."
        : !coTkNhan() ? "Lưu ngân hàng hoặc ví MoMo ở mục Tài khoản để rút tiền."
        : d.coTheRut >= min ? "Bấm Rút tiền để nhận " + tien(d.coTheRut) + " về " + tv.nganHang + "."
        : "Rút từ " + tien(min) + ". Tiền vào mục Có thể rút khi sàn duyệt đơn.";
    }
    $("#vi-nut-rut").classList.toggle("is-tat", !d || d.dangRut > 0 || d.coTheRut < (d.rutToiThieu || 0));

    const ul = $("#vi-don");
    ul.innerHTML = "";
    const don = d ? d.don || [] : [];
    don.forEach((x) => {
      const s = SAN[x.san] || SAN.tiktok;
      ul.appendChild(dongVi(
        "", '<span class="h-plat h-plat--' + (SAN[x.san] ? x.san : "tiktok") + '">' + s.chu + "</span>",
        x.ten || "Sản phẩm " + s.ten,
        s.ten + " · " + ngayGio(x.luc) + (x.giaTri ? " · đơn " + tien(x.giaTri) : ""),
        "+" + tien(x.tienHoan), x.trangThai, TT_DON[x.trangThai] || TT_DON.cho
      ));
    });
    $("#vi-don-trong").hidden = !d || don.length > 0;

    const rut = d ? d.rut || [] : [];
    $("#vi-rut-khung").hidden = !rut.length;
    const ur = $("#vi-rut");
    ur.innerHTML = "";
    rut.forEach((r) => {
      ur.appendChild(dongVi(
        "vi-muc--rut", '<span class="h-plat h-plat--rut"><svg><use href="#i-bank"/></svg></span>',
        "Rút về " + r.nganHang + " " + r.soTk,
        ngayGio(r.luc) + (r.ghiChu ? " · " + r.ghiChu : ""),
        tien(r.soTien), r.trangThai, TT_RUT[r.trangThai] || TT_RUT.cho
      ));
    });
  }

  async function taiVi(bam, lanSau) {
    if (!MAY_CHU() || !daVao() || viDangTai) return;
    viDangTai = true;
    const nut = $("#vi-nut-tai");
    nut.disabled = true;
    nut.classList.add("dang-tai");
    const kq = await goiTk("/vi");
    viDangTai = false;
    nut.disabled = false;
    nut.classList.remove("dang-tai");
    if (!kq.ok) {
      if (bam === true || !vi) toast(kq.loi || "Chưa tải được ví, thử lại sau");
      return veVi();
    }
    vi = kq;
    viTaiLuc = Date.now();
    veVi();
    if (bam === true) toast("Đã cập nhật ví");
    // Lần lấy đơn trước đã lâu: máy chủ vừa đi lấy đơn mới, đợi chút rồi tải lại một lần
    clearTimeout(viHen);
    if (!lanSau && (!kq.capNhat || Date.now() / 1000 - kq.capNhat > 15 * 60)) viHen = setTimeout(() => taiVi(false, true), 9000);
  }

  function moVi() {
    veVi();
    if (daVao() && (!vi || Date.now() - viTaiLuc > 60 * 1000)) taiVi();
  }

  async function bamRut() {
    if (!daVao()) return moAuth();
    if (!vi) return taiVi(true);
    const min = vi.rutToiThieu || C.rutToiThieu || 50000;
    if (vi.dangRut > 0) return toast("Yêu cầu rút " + tien(vi.dangRut) + " đang chờ admin chuyển");
    if (vi.coTheRut < min) return toast("Cần từ " + tien(min) + " trong mục Có thể rút");
    if (!coTkNhan()) {
      toast("Bạn lưu thông tin nhận tiền trước nhé");
      location.hash = "#tai-khoan";
      return;
    }
    if (!confirm("Rút " + tien(vi.coTheRut) + " về " + tv.nganHang + " · " + tv.soTk + " · " + tv.chuTk + "?")) return;
    const nut = $("#vi-nut-rut");
    nut.disabled = true;
    const kq = await goiTk("/vi/rut", {});
    nut.disabled = false;
    if (!kq.ok) {
      toast(kq.loi || "Chưa gửi được yêu cầu, thử lại sau");
      return taiVi();
    }
    toast("Đã gửi yêu cầu rút " + tien(kq.soTien) + ". Admin chuyển trong 1–3 ngày làm việc.");
    taiVi();
  }

  /* =====================================================================
     MÃ GIẢM GIÁ
     ===================================================================== */
  const homNay = new Date();
  homNay.setHours(0, 0, 0, 0);

  // Danh sách mã đang hiện. Lúc đầu là mã trong config.js; tải được file mã tự động thì thay bằng file đó.
  let dsMa = C.maGiamGia || [];
  let locMa = "all";

  // GitHub tự cập nhật file data/ma-giam-gia.json 2 tiếng/lần (tools/lay_ma_giam_gia.py).
  // Mã bạn tự thêm trong config.js (không có minhHoa) luôn được giữ và xếp lên đầu.
  async function taiMaTuDong() {
    try {
      const res = await fetch("data/ma-giam-gia.json", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      const tuDong = (data.ma || []).filter((v) => v && v.ma);
      if (!tuDong.length) return;
      const tuThem = (C.maGiamGia || []).filter((v) => !v.minhHoa);
      const daCo = new Set(tuThem.map((v) => v.ma));
      dsMa = tuThem.concat(tuDong.filter((v) => !daCo.has(v.ma)));
      const capNhat = new Date(data.capNhat);
      const dong = $("#ma-cap-nhat");
      if (dong && !isNaN(capNhat)) {
        const p = {};
        new Intl.DateTimeFormat("vi-VN", {
          hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", hour12: false, timeZone: "Asia/Ho_Chi_Minh",
        }).formatToParts(capNhat).forEach((x) => (p[x.type] = x.value));
        dong.textContent = "Mã cập nhật lúc " + p.hour + ":" + p.minute + " ngày " + p.day + "/" + p.month;
        dong.hidden = false;
      }
      veTatCaMa(locMa);
    } catch {
      /* không tải được thì giữ mã trong config.js */
    }
  }

  function maConHan() {
    return dsMa
      .map((v) => {
        const het = new Date(v.hetHan + "T23:59:59");
        return { ...v, conNgay: Math.ceil((het - homNay) / 86400000) };
      })
      .filter((v) => !v.hetHan || v.conNgay >= 0);
  }

  function thePhieu(v) {
    const el = document.createElement("article");
    el.className = "voucher";
    el.dataset.san = v.san;
    const ten = (SAN[v.san] || {}).ten || v.san;
    el.innerHTML =
      '<div class="v-left"><small>ƯU ĐÃI</small><strong></strong><span class="v-max"></span><span class="v-min"></span></div>' +
      '<div class="v-body">' +
      '<div class="v-top"><span class="tag tag--' + v.san + '"></span><span class="tag tag--label"></span></div>' +
      '<p class="v-desc"></p>' +
      '<div class="v-meta"><div class="bar"><i></i></div><span class="v-used"></span><span class="v-days"></span></div>' +
      '<div class="v-foot"><code class="v-code"></code><button class="btn btn-grad" type="button"><svg><use href="#i-copy"/></svg>Sao chép</button></div>' +
      "</div>";
    el.querySelector(".v-left strong").textContent = v.giam;
    el.querySelector(".v-max").textContent = v.toiDa ? "Tối đa " + v.toiDa : "";
    el.querySelector(".v-min").textContent = v.donTu ? "Đơn từ " + v.donTu : "";
    el.querySelector(".tag--" + v.san).textContent = ten;
    const nhan = el.querySelector(".tag--label");
    if (v.nhan) nhan.textContent = v.nhan; else nhan.remove();
    if (v.minhHoa) {
      const demo = document.createElement("span");
      demo.className = "tag tag--demo";
      demo.textContent = "Mã minh họa";
      el.querySelector(".v-top").appendChild(demo);
    }
    el.querySelector(".v-desc").textContent = v.moTa || "";
    const dung = Math.max(0, Math.min(100, Number(v.daDung) || 0));
    el.querySelector(".bar i").style.width = dung + "%";
    el.querySelector(".v-used").textContent = "Đã dùng " + dung + "%";
    el.querySelector(".v-days").textContent = v.hetHan ? (v.conNgay === 0 ? "Hết hạn hôm nay" : "Còn " + v.conNgay + " ngày") : "";
    el.querySelector(".v-code").textContent = v.ma;
    // Có link kèm mã thì sao chép xong mở luôn sàn qua link affiliate của mình (được tính hoa hồng)
    const mo = v.link ? taoLink(v.san, v.link) : null;
    const btn = el.querySelector("button");
    if (mo && !mo.thieuMa) btn.title = "Sao chép mã và mở " + ten;
    btn.addEventListener("click", () => {
      if (mo && !mo.thieuMa) {
        saoChep(v.ma, "Đã sao chép mã " + v.ma + ", đang mở " + ten + "…");
        window.open(mo.link, "_blank", "noopener");
      } else {
        saoChep(v.ma, "Đã sao chép mã " + v.ma);
      }
    });
    return el;
  }

  function veMa(boxId, ds) {
    const box = $(boxId);
    box.innerHTML = "";
    if (!ds.length) {
      box.innerHTML = '<p class="vouchers-empty">Chưa có mã nào. Vào nhóm Facebook để nhận mã mới nhất nhé!</p>';
      return;
    }
    ds.forEach((v) => box.appendChild(thePhieu(v)));
  }

  function veTatCaMa(loc = "all") {
    const ds = maConHan();
    veMa("#home-vouchers", ds.slice(0, 4));
    veMa("#all-vouchers", loc === "all" ? ds : ds.filter((v) => v.san === loc));
  }

  $$("[data-filter]").forEach((b) =>
    b.addEventListener("click", () => {
      $$("[data-filter]").forEach((x) => x.classList.toggle("is-active", x === b));
      locMa = b.dataset.filter;
      veTatCaMa(locMa);
    })
  );

  /* =====================================================================
     HƯỚNG DẪN LẤY LINK
     ===================================================================== */
  const HUONG_DAN = {
    shopee: [
      "Mở app <b>Shopee</b>, vào trang sản phẩm bạn muốn mua.",
      "Bấm biểu tượng <b>Chia sẻ</b> ở góc trên, chọn <b>Sao chép liên kết</b>.",
      "Quay lại Nghiện Săn Sale, bấm <b>Dán</b> rồi <b>Lấy link hoàn tiền</b>.",
      "Bấm <b>Mở Shopee mua hàng</b>, thêm vào giỏ và thanh toán như bình thường.",
    ],
    lazada: [
      "Mở app <b>Lazada</b>, vào trang sản phẩm bạn muốn mua.",
      "Bấm biểu tượng <b>Chia sẻ</b>, chọn <b>Sao chép liên kết</b>.",
      "Quay lại Nghiện Săn Sale, bấm <b>Dán</b> rồi <b>Lấy link hoàn tiền</b>.",
      "Bấm <b>Mở Lazada mua hàng</b> và thanh toán như bình thường.",
    ],
    tiktok: [
      "Trong <b>TikTok</b>, mở sản phẩm ở giỏ hàng của video hoặc trong TikTok Shop.",
      "Bấm <b>Chia sẻ</b> rồi chọn <b>Sao chép liên kết</b>.",
      "Quay lại Nghiện Săn Sale, bấm <b>Dán</b> rồi <b>Lấy link hoàn tiền</b>.",
      "Bấm <b>Mở TikTok Shop mua hàng</b> và thanh toán như bình thường.",
    ],
  };

  function veHuongDan(san) {
    $$("[data-guide]").forEach((b) => b.classList.toggle("is-active", b.dataset.guide === san));
    $("#guide-steps").innerHTML = HUONG_DAN[san].map((s) => "<li><p>" + s + "</p></li>").join("");
  }
  $$("[data-guide]").forEach((b) => b.addEventListener("click", () => veHuongDan(b.dataset.guide)));

  /* ---------- Mở / đóng hộp ---------- */
  let lastFocus = null;
  function mo(id) {
    lastFocus = document.activeElement;
    const el = $(id);
    el.hidden = false;
    document.body.style.overflow = "hidden";
    const f = el.querySelector("button, a");
    if (f) f.focus({ preventScroll: true });
  }
  function dong(id) {
    $(id).hidden = true;
    if (!$$(".modal, .drawer, .tim-nhanh").some((m) => !m.hidden)) document.body.style.overflow = "";
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
  }
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (!$("#guide").hidden) dong("#guide");
    if (!$("#drawer").hidden) dong("#drawer");
    if (!$("#auth").hidden) { choLink = false; dong("#auth"); }
    if (!$("#thong-bao").hidden) dongThongBao();
    if (!$("#tim-nhanh").hidden) dong("#tim-nhanh");
  });

  /* =====================================================================
     CÀI LÊN MÀN HÌNH CHÍNH
     ===================================================================== */
  const daCai = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
  const laIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  let promptCai = null;

  function hienCai(kieu, ep = false) {
    if (daCai) { if (ep) toast("Bạn đang dùng bản đã cài rồi 🎉"); return; }
    const tat = store.get("nss_install_closed", 0);
    if (!ep && Date.now() - tat < 7 * 86400000) return;
    $("#install-ios").hidden = kieu !== "ios";
    $("#install-android").hidden = kieu !== "android";
    $("#install-card").hidden = false;
    if (ep) {
      location.hash = "#trang-chu";
      setTimeout(() => $("#install-card").scrollIntoView({ behavior: "smooth", block: "center" }), 80);
    }
  }

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    promptCai = e;
    hienCai("android");
  });
  window.addEventListener("appinstalled", () => { $("#install-card").hidden = true; toast("Đã cài Nghiện Săn Sale!"); });
  if (laIOS) hienCai("ios");

  /* =====================================================================
     BLOG / CẨM NANG MUA SẮM (bài viết lấy từ data/tin-tuc.js)
     Lượt xem, lượt thích và bình luận là số thật do máy chủ đếm (may-chu/worker.js).
     Chưa có máy chủ thì không hiện các con số này, ô bình luận tạm khóa.
     ===================================================================== */
  const BAI = Array.isArray(window.TIN_TUC) ? window.TIN_TUC.filter((b) => b && b.slug) : [];
  const thoat = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const ngayVN = (s) => { const [y, m, d] = String(s || "").split("-"); return d ? `${d}/${m}/${y}` : thoat(s); };
  const noiDungBai = (b) => String(b.noiDung || "").replaceAll("{chia}", chia).replaceAll("{rut}", tien(C.rutToiThieu || 50000));
  const TAC_GIA = "Admin NghienSanSale";
  const icon = (id) => `<svg><use href="#${id}" /></svg>`;
  const SEP = '<svg class="bl-crumb-sep"><use href="#i-chevron" /></svg>';
  const linkBai = (b) => "#bai-viet/" + encodeURIComponent(b.slug);
  const urlBai = (b) => location.href.split("#")[0] + linkBai(b);
  const soDep = (n) => Number(n || 0).toLocaleString("en-US"); // 1,874 (giống sanhoantien)
  const boDau = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase();
  const MAU = ["#F5317F", "#FF8A00", "#6A2BE0", "#2F6BFF", "#12B76A"];
  const DS_MUC = [...new Set(BAI.map((b) => b.chuyenMuc).filter(Boolean))];
  const mauMuc = (m) => MAU[Math.max(0, DS_MUC.indexOf(m)) % MAU.length];
  const nhanMuc = (b) => (b.chuyenMuc ? `<span class="bl-nhan" style="--mau:${mauMuc(b.chuyenMuc)}">${thoat(b.chuyenMuc)}</span>` : "");

  // Số liệu thật từ máy chủ: { slug: { xem, thich, bl } }. null = chưa có máy chủ hoặc chưa tải được.
  let SO = null;
  const xemMoi = {}; // lượt xem vừa đếm trên máy này (để không bị số cũ trong bộ nhớ đệm đè)
  function so(b) {
    const s = { xem: 0, thich: 0, bl: 0, ...((SO && SO[b.slug]) || {}) };
    if (xemMoi[b.slug]) s.xem = Math.max(s.xem, xemMoi[b.slug]);
    return s;
  }
  const ganSo = (b, k, v) => { if (SO) SO[b.slug] = { ...so(b), [k]: v }; };
  const daThich = new Set(store.get("nss_thich", []));

  // Số liệu mẫu (data/du-lieu-mau.js): lượt xem, lượt thích, bình luận có sẵn cho bài tập.
  // Có máy chủ thì số thật được CỘNG THÊM vào số mẫu, bình luận thật hiện trên bình luận mẫu.
  // Không dùng nữa: xóa dòng <script src="data/du-lieu-mau.js"> trong index.html.
  const DL_MAU = window.DU_LIEU_MAU || {};
  const goc = (slug, k) => {
    const m = DL_MAU[slug];
    if (!m) return 0;
    return k === "bl" ? (m.binhLuan || []).length : Number(m[k]) || 0;
  };
  const congMau = (ds) => {
    const kq = { ...ds };
    for (const slug of Object.keys(DL_MAU)) {
      const s = kq[slug] || {};
      kq[slug] = { xem: (s.xem || 0) + goc(slug, "xem"), thich: (s.thich || 0) + goc(slug, "thich"), bl: (s.bl || 0) + goc(slug, "bl") };
    }
    return kq;
  };
  // "2026-06-19 09:47" (giờ Việt Nam) -> số giây
  const giayMau = (t) => Date.parse(String(t || "").trim().replace(" ", "T") + ":00+07:00") / 1000 || 0;
  const blMau = (slug) => ((DL_MAU[slug] || {}).binhLuan || []).map((c, i) => ({
    id: "mau-" + (i + 1),
    ten: c.ten,
    noiDung: c.noiDung,
    luc: giayMau(c.luc),
    traLoi: c.traLoi || "",
    traLoiLuc: c.traLoi ? giayMau(c.traLoiLuc) : 0,
  }));
  if (Object.keys(DL_MAU).length) {
    SO = congMau({});
    // Chưa có máy chủ: bài đã bấm thích trên máy này thì cộng 1
    if (!MAY_CHU()) for (const slug of daThich) if (SO[slug]) SO[slug].thich += 1;
  }

  function metaBai(b, coTacGia) {
    const x = so(b).xem;
    return `<div class="tt-meta">${coTacGia ? `<span>${icon("i-user")}${thoat(b.tacGia || TAC_GIA)}</span>` : ""}<span>${icon("i-calendar")}${ngayVN(b.ngay)}</span>${SO && x ? `<span>${icon("i-eye")}${soDep(x)} lượt xem</span>` : ""}</div>`;
  }
  function demBai(b) {
    if (!SO) return "";
    const s = so(b);
    return `<span class="tt-dem"><span title="Lượt thích">${icon("i-thumb")}${soDep(s.thich)}</span><span title="Bình luận">${icon("i-chat")}${soDep(s.bl)}</span></span>`;
  }

  // Thẻ bài: lon = bài lớn ở mục "Bài viết nổi bật"
  function theBai(b, lon = false) {
    const link = linkBai(b);
    const ghim = lon && b.ghim ? `<span class="bl-nhan bl-nhan--ghim">${icon("i-pin")}Ghim</span>` : "";
    return `<article class="tt-card${lon ? " tt-card--lon" : ""}">
      <a class="tt-img" href="${link}" tabindex="-1" aria-hidden="true"><img src="${thoat(b.anh)}" alt="" ${lon ? "" : 'loading="lazy" '}width="960" height="540" /><span class="tt-nhan">${nhanMuc(b)}${ghim}</span></a>
      <div class="tt-body">
        ${metaBai(b, lon)}
        <h3><a href="${link}">${thoat(b.tieuDe)}</a></h3>
        <p>${thoat(b.moTa)}</p>
        <div class="tt-chan"><a class="tt-more" href="${link}">${lon ? "Đọc bài viết" : "Đọc tiếp"} ${icon("i-arrow-right")}</a>${demBai(b)}</div>
      </div>
    </article>`;
  }

  // Thẻ nhỏ nằm ngang (cột phải của "Bài viết nổi bật")
  function theNho(b) {
    const link = linkBai(b);
    return `<article class="bl-nho">
      <a class="bl-nho-anh" href="${link}" tabindex="-1" aria-hidden="true"><img src="${thoat(b.anh)}" alt="" loading="lazy" width="960" height="540" /></a>
      <div class="bl-nho-chu">
        <span class="bl-nho-muc" style="--mau:${mauMuc(b.chuyenMuc)}">${thoat(b.chuyenMuc)}</span>
        <h3><a href="${link}">${thoat(b.tieuDe)}</a></h3>
        <p>${thoat(b.moTa)}</p>
        ${metaBai(b)}
      </div>
    </article>`;
  }

  /* ---------- Trang Blog: lọc theo danh mục, thẻ, từ khóa ---------- */
  const loc = { muc: "", the: "", tim: "" };
  const coLoc = () => !!(loc.muc || loc.the || loc.tim.trim());
  function hopLoc(b) {
    if (loc.muc && b.chuyenMuc !== loc.muc) return false;
    if (loc.the && !(b.the || []).includes(loc.the)) return false;
    const tu = boDau(loc.tim).split(/\s+/).filter(Boolean);
    if (!tu.length) return true;
    const chu = boDau([b.tieuDe, b.moTa, b.chuyenMuc, ...(b.the || [])].join(" "));
    return tu.every((t) => chu.includes(t));
  }

  function veTinTuc() {
    // Trang chủ: 3 bài mới nhất
    $("#cam-nang").hidden = !BAI.length;
    $("#tt-home").innerHTML = BAI.slice(0, 3).map((b) => theBai(b)).join("");

    // Bài viết nổi bật: bài ghim (không có thì bài mới nhất) + các bài đánh dấu noiBat
    const dangLoc = coLoc();
    const lon = BAI.find((b) => b.ghim) || BAI[0];
    $("#bl-noi-bat").hidden = dangLoc || !lon;
    if (lon) {
      $("#bl-nb-lon").innerHTML = theBai(lon, true);
      $("#bl-nb-nho").innerHTML = BAI.filter((b) => b !== lon && b.noiBat).slice(0, 3).map(theNho).join("");
    }

    // Bài viết mới nhất, hoặc kết quả lọc
    const tim = loc.tim.trim();
    $("#bl-moi-chu").textContent = !dangLoc ? "Bài viết mới nhất" : tim ? `Kết quả cho “${tim}”` : loc.muc || "#" + loc.the;
    $("#bl-bo-loc").hidden = !dangLoc;
    const ds = BAI.filter(hopLoc);
    $("#tt-all").innerHTML = ds.length
      ? ds.map((b) => theBai(b)).join("")
      : '<p class="tt-trong">Không tìm thấy bài viết phù hợp. Bạn thử từ khóa khác nhé.</p>';

    // Cột phải: danh mục, xem nhiều nhất, thẻ phổ biến
    $("#bl-muc").innerHTML = DS_MUC.map((m) => {
      const on = m === loc.muc;
      return `<li><button type="button" class="${on ? "is-active" : ""}" data-loc-muc="${thoat(m)}" aria-pressed="${on}">${icon("i-folder")}<span>${thoat(m)}</span><b>${BAI.filter((b) => b.chuyenMuc === m).length}</b></button></li>`;
    }).join("");

    const top = SO ? BAI.filter((b) => so(b).xem > 0).sort((x, y) => so(y).xem - so(x).xem).slice(0, 3) : [];
    $("#bl-w-xem").hidden = !top.length;
    $("#bl-xem").innerHTML = top
      .map((b) => `<li><a href="${linkBai(b)}"><img src="${thoat(b.anh)}" alt="" loading="lazy" width="960" height="540" /><span><b>${thoat(b.tieuDe)}</b><small>${icon("i-eye")}${soDep(so(b).xem)} lượt xem</small></span></a></li>`)
      .join("");

    const demThe = {};
    BAI.forEach((b) => (b.the || []).forEach((t) => (demThe[t] = (demThe[t] || 0) + 1)));
    $("#bl-the").innerHTML = Object.keys(demThe)
      .sort((x, y) => demThe[y] - demThe[x])
      .map((t) => `<button type="button" class="${t === loc.the ? "is-active" : ""}" data-loc-the="${thoat(t)}" aria-pressed="${t === loc.the}">#${thoat(t)}</button>`)
      .join("");
  }

  function boLoc() {
    loc.muc = loc.the = loc.tim = "";
    $("#bl-tim").value = "";
  }
  $("#bl-tim").addEventListener("input", (e) => {
    loc.tim = e.target.value;
    loc.muc = loc.the = "";
    veTinTuc();
  });
  $("#bl-bo-loc").addEventListener("click", () => { boLoc(); veTinTuc(); });

  // Bấm danh mục / thẻ (ở trang Blog hoặc trong bài viết) → lọc ở trang Blog
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-loc-muc], [data-loc-the], [data-loc-bo]");
    if (!el) return;
    e.preventDefault();
    const trongBlog = !!el.closest("#view-tin-tuc");
    const { locMuc, locThe } = el.dataset;
    const muc = locMuc !== undefined && !(trongBlog && loc.muc === locMuc) ? locMuc : "";
    const the = locThe !== undefined && !(trongBlog && loc.the === locThe) ? locThe : "";
    boLoc();
    loc.muc = muc;
    loc.the = the;
    veTinTuc();
    if (location.hash !== "#tin-tuc") location.hash = "#tin-tuc";
    else if (coLoc()) $("#bl-moi").scrollIntoView({ behavior: "smooth", block: "start" });
  });

  /* ---------- Trang đọc bài ---------- */
  let baiDangXem = null;

  function moBai(slug) {
    const b = BAI.find((x) => x.slug === slug);
    if (!b) return false;
    baiDangXem = b;
    const s = so(b);

    // Mục lục: mỗi <h2> trong bài là một dòng
    const tam = document.createElement("div");
    tam.innerHTML = noiDungBai(b);
    const h2 = [...tam.querySelectorAll("h2")];
    const coSoSan = h2.some((h) => /^\d+[.)]\s/.test(h.textContent.trim()));
    h2.forEach((h, i) => (h.id = "muc-" + (i + 1)));
    const mucLuc = h2.length
      ? `<ol class="bv-toc-ds">${h2.map((h, i) => `<li><a href="#${h.id}" data-toi="${h.id}">${coSoSan ? "" : i + 1 + ". "}${thoat(h.textContent.trim())}</a></li>`).join("")}</ol>`
      : "";

    $("#bv-crumb").innerHTML =
      `<a href="#trang-chu">${icon("i-home")}Trang chủ</a>${SEP}<a href="#tin-tuc" data-loc-bo>Blog tin tức</a>${SEP}` +
      (b.chuyenMuc ? `<a href="#tin-tuc" data-loc-muc="${thoat(b.chuyenMuc)}">${thoat(b.chuyenMuc)}</a>${SEP}` : "") +
      `<span aria-current="page">${thoat(b.tieuDe)}</span>`;

    const thich = daThich.has(b.slug);
    const u = encodeURIComponent(urlBai(b));
    const t = encodeURIComponent(b.tieuDe);
    $("#bv").innerHTML = `
      <div class="bv-meta">${nhanMuc(b)}<span>${icon("i-user")}${thoat(b.tacGia || TAC_GIA)}</span><span>${icon("i-calendar")}${ngayVN(b.ngay)}</span><span id="bv-xem"${SO ? "" : " hidden"}>${icon("i-eye")}<b>${soDep(s.xem)}</b> lượt xem</span></div>
      <h1>${thoat(b.tieuDe)}</h1>
      ${b.moTa ? `<blockquote class="bv-tom-tat">${thoat(b.moTa)}</blockquote>` : ""}
      ${mucLuc ? `<details class="bv-toc bv-toc--trong"><summary>${icon("i-list")}<span>Mục lục bài viết</span>${icon("i-chevron")}</summary>${mucLuc}</details>` : ""}
      <img class="bv-anh" src="${thoat(b.anh)}" alt="${thoat(b.tieuDe)}" width="960" height="540" />
      <div class="bv-noi-dung">${tam.innerHTML}</div>
      ${(b.the || []).length ? `<div class="bv-the">${b.the.map((x) => `<a href="#tin-tuc" data-loc-the="${thoat(x)}">#${thoat(x)}</a>`).join("")}</div>` : ""}
      <div class="bv-chan">
        <button class="bv-thich${thich ? " is-on" : ""}" type="button" id="bv-thich" data-action="thich-bai" aria-pressed="${thich}"${SO ? "" : " hidden"}>${icon("i-thumb")}Thích bài viết <b>${soDep(s.thich)}</b></button>
        <div class="bv-chia">
          <span>Chia sẻ:</span>
          <a class="bv-chia-fb" href="https://www.facebook.com/sharer/sharer.php?u=${u}" target="_blank" rel="noopener" aria-label="Chia sẻ lên Facebook">${icon("b-fb")}</a>
          <a class="bv-chia-x" href="https://twitter.com/intent/tweet?url=${u}&amp;text=${t}" target="_blank" rel="noopener" aria-label="Chia sẻ lên X">${icon("b-x")}</a>
          <a class="bv-chia-tg" href="https://t.me/share/url?url=${u}&amp;text=${t}" target="_blank" rel="noopener" aria-label="Chia sẻ qua Telegram">${icon("b-tg")}</a>
          <button class="bv-chia-chep" type="button" data-action="chep-link-bai" aria-label="Sao chép link bài viết">${icon("i-copy")}</button>
          ${navigator.share ? `<button class="bv-chia-khac" type="button" data-action="chia-khac" aria-label="Chia sẻ qua Zalo, Messenger…">${icon("i-share")}</button>` : ""}
        </div>
      </div>`;
    $("#bv-toc-ben").innerHTML = mucLuc ? `<h3 class="bl-w-tieu">${icon("i-list")}Mục lục bài viết</h3>${mucLuc}` : "";
    $("#bv-toc-ben").hidden = !mucLuc;
    $("#view-bai-viet").dataset.title = b.tieuDe + " – Blog Nghiện Săn Sale";

    // Bài liên quan: cùng danh mục trước
    const khac = BAI.filter((x) => x !== b);
    $("#tt-khac").innerHTML = khac
      .filter((x) => x.chuyenMuc === b.chuyenMuc)
      .concat(khac.filter((x) => x.chuyenMuc !== b.chuyenMuc))
      .slice(0, 3)
      .map((x) => theBai(x))
      .join("");

    $("#bl-noi-dung").value = "";
    $("#bl-loi").hidden = true;
    taiBinhLuan(b);
    demLuotXem(b);
    return true;
  }

  // Bấm dòng trong mục lục: cuộn tới đoạn đó (không đổi địa chỉ trang)
  document.addEventListener("click", (e) => {
    const a = e.target.closest("[data-toi]");
    if (!a) return;
    e.preventDefault();
    const muc = document.getElementById(a.dataset.toi);
    if (muc) muc.scrollIntoView({ behavior: itChuyenDong ? "auto" : "smooth", block: "start" });
  });

  // Tô đậm dòng mục lục của đoạn đang đọc
  let choVe = false;
  window.addEventListener("scroll", () => {
    if (choVe || $("#view-bai-viet").hidden) return;
    choVe = true;
    requestAnimationFrame(() => {
      choVe = false;
      let dang = "";
      for (const h of $$("#bv .bv-noi-dung h2")) if (h.getBoundingClientRect().top < 150) dang = h.id;
      $$("[data-toi]").forEach((a) => a.classList.toggle("is-active", a.dataset.toi === dang));
    });
  }, { passive: true });

  /* ---------- Số liệu thật: lượt xem, lượt thích ---------- */
  async function taiSoLieu() {
    if (!MAY_CHU()) return;
    try {
      const kq = await (await fetch(MAY_CHU() + "/bai-viet/so-lieu")).json();
      if (!kq || !kq.ok) return;
      SO = congMau(kq.so || {});
      veTinTuc();
      capNhatSoBai();
    } catch { /* không tải được thì thôi, không hiện số */ }
  }

  // Mỗi máy chỉ tính 1 lượt xem cho mỗi bài
  async function demLuotXem(b) {
    if (!MAY_CHU()) return;
    const da = store.get("nss_da_xem", []);
    if (da.includes(b.slug)) return;
    const kq = await goiTk("/bai-viet/xem", { slug: b.slug });
    if (!kq.ok) return;
    store.set("nss_da_xem", da.concat(b.slug).slice(-300));
    xemMoi[b.slug] = kq.xem + goc(b.slug, "xem");
    capNhatSoBai();
  }

  function capNhatSoBai() {
    const b = baiDangXem;
    if (!b) return;
    const x = $("#bv-xem");
    if (x) {
      x.hidden = !SO;
      x.querySelector("b").textContent = soDep(so(b).xem);
    }
    const nut = $("#bv-thich");
    if (nut) {
      const on = daThich.has(b.slug);
      nut.hidden = !SO;
      nut.classList.toggle("is-on", on);
      nut.setAttribute("aria-pressed", on);
      nut.querySelector("b").textContent = soDep(so(b).thich);
    }
  }

  // Nút "Thích bài viết": bấm lần nữa là bỏ thích
  async function bamThich() {
    const b = baiDangXem;
    if (!b || !SO) return;
    const bo = daThich.has(b.slug);
    if (bo) daThich.delete(b.slug);
    else daThich.add(b.slug);
    store.set("nss_thich", [...daThich].slice(-300));
    ganSo(b, "thich", Math.max(0, so(b).thich + (bo ? -1 : 1)));
    capNhatSoBai();
    if (!MAY_CHU()) return; // chưa có máy chủ: chỉ nhớ trên máy này
    const kq = await goiTk("/bai-viet/thich", { slug: b.slug, bo });
    if (kq.ok) {
      ganSo(b, "thich", kq.thich + goc(b.slug, "thich"));
      if (baiDangXem === b) capNhatSoBai();
    }
  }

  async function chiaSeKhac() {
    const b = baiDangXem;
    if (!b || !navigator.share) return;
    try { await navigator.share({ title: b.tieuDe, text: b.moTa, url: urlBai(b) }); } catch { /* khách bấm hủy */ }
  }

  /* ---------- Bình luận (chỉ thành viên đã đăng nhập) ---------- */
  let dsBL = [];
  let choBinhLuan = false; // bấm gửi lúc chưa đăng nhập: đăng nhập xong thì gửi luôn

  function lucTruoc(giay) {
    const s = Math.max(0, Date.now() / 1000 - giay);
    if (s < 60) return "Vừa xong";
    if (s < 3600) return Math.floor(s / 60) + " phút trước";
    if (s < 86400) return Math.floor(s / 3600) + " giờ trước";
    if (s < 86400 * 7) return Math.floor(s / 86400) + " ngày trước";
    return new Date(giay * 1000).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
  }
  const chuDau = (ten) => ((String(ten || "").trim().split(/\s+/).pop() || "?")[0] || "?").toUpperCase();
  const mauTen = (ten) => MAU[[...String(ten || "")].reduce((n, c) => n + c.codePointAt(0), 0) % MAU.length];
  const doanVan = (s) => thoat(s).replace(/\n/g, "<br />");

  function veMotBL(c) {
    const tl = c.traLoi
      ? `<div class="bv-bl-tl">
          <div class="bv-bl-dau"><img src="images/logo-128.png" alt="" width="22" height="22" /><b>NghienSanSale</b><span class="bv-bl-qtv">Quản trị viên</span>${c.traLoiLuc ? `<time>${lucTruoc(c.traLoiLuc)}</time>` : ""}</div>
          <p>${doanVan(c.traLoi)}</p>
        </div>`
      : "";
    return `<li class="bv-bl-mot">
      <span class="bv-bl-ava" style="--mau:${mauTen(c.ten)}" aria-hidden="true">${thoat(chuDau(c.ten))}</span>
      <div class="bv-bl-than">
        <div class="bv-bl-dau"><b>${thoat(c.ten)}</b><time datetime="${new Date(c.luc * 1000).toISOString()}">${lucTruoc(c.luc)}</time></div>
        <p>${doanVan(c.noiDung)}</p>
        ${tl}
      </div>
    </li>`;
  }

  // Dòng nhỏ cạnh nút gửi (đổi theo trạng thái đăng nhập)
  function veGhiBL() {
    const co = !!MAY_CHU();
    $("#bl-noi-dung").disabled = !co;
    $("#bl-gui").disabled = !co;
    $("#bl-ghi").textContent = !co
      ? "Bình luận sẽ mở khi web chạy chính thức."
      : daVao()
        ? "Bình luận với tên " + tv.hoTen + "."
        : "Cần đăng nhập để bình luận. Họ tên của bạn sẽ hiện công khai.";
  }

  function veBinhLuan(dangTai) {
    veGhiBL();
    $("#bl-dem").textContent = dsBL.length;
    $("#bl-ds").innerHTML = dangTai
      ? '<li class="bv-bl-trong">Đang tải bình luận...</li>'
      : dsBL.length
        ? dsBL.map(veMotBL).join("")
        : `<li class="bv-bl-trong">${MAY_CHU() ? "Chưa có bình luận nào. Hãy là người đầu tiên chia sẻ suy nghĩ của bạn!" : "Chưa có bình luận nào."}</li>`;
  }

  async function taiBinhLuan(b) {
    const mau = blMau(b.slug);
    dsBL = mau;
    if (!MAY_CHU()) return veBinhLuan();
    veBinhLuan(true);
    const kq = await goiTk("/bai-viet/binh-luan?slug=" + encodeURIComponent(b.slug));
    if (baiDangXem !== b) return;
    if (kq.ok) dsBL = (kq.binhLuan || []).concat(mau);
    veBinhLuan();
    if (!kq.ok && !mau.length) $("#bl-ds").innerHTML = '<li class="bv-bl-trong">Chưa tải được bình luận. Bạn tải lại trang thử nhé.</li>';
  }

  function baoLoiBL(msg) {
    $("#bl-loi").textContent = msg;
    $("#bl-loi").hidden = !msg;
  }

  $("#bl-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const b = baiDangXem;
    if (!b || !MAY_CHU()) return;
    const o = $("#bl-noi-dung");
    const nd = o.value.trim();
    baoLoiBL("");
    if (nd.length < 3) {
      baoLoiBL("Bạn viết bình luận trước rồi bấm gửi nhé.");
      o.focus();
      return;
    }
    if (!daVao()) {
      choBinhLuan = true;
      moAuth("Đăng nhập để gửi bình luận.");
      return;
    }
    const nut = $("#bl-gui");
    nut.disabled = true;
    const kq = await goiTk("/bai-viet/binh-luan", { slug: b.slug, noiDung: nd });
    nut.disabled = false;
    if (!kq.ok) {
      if (!daVao()) {
        choBinhLuan = true;
        moAuth("Phiên đăng nhập đã hết, bạn đăng nhập lại để gửi bình luận.");
        return;
      }
      baoLoiBL(kq.loi || "Chưa gửi được, bạn thử lại sau nhé.");
      return;
    }
    if (baiDangXem === b) {
      o.value = "";
      dsBL = (kq.binhLuan || []).concat(blMau(b.slug));
      veBinhLuan();
    }
    ganSo(b, "bl", (kq.binhLuan || []).length + goc(b.slug, "bl"));
    toast("Đã gửi bình luận. Cảm ơn bạn!");
  });

  /* =====================================================================
     CHUYỂN TRANG (#trang-chu, #ma-giam-gia, #tin-tuc (Blog), #bai-viet/<tên bài>, #vi, #tai-khoan)
     ===================================================================== */
  const VIEWS = ["trang-chu", "ma-giam-gia", "tin-tuc", "bai-viet", "vi", "tai-khoan"];

  function dieuHuong() {
    const hash = decodeURIComponent(location.hash.slice(1));
    let view = VIEWS.includes(hash) && hash !== "bai-viet" ? hash : "trang-chu";
    let dich = null;
    if (hash.startsWith("bai-viet/")) view = moBai(hash.slice(9)) ? "bai-viet" : "tin-tuc";
    else if (hash && !VIEWS.includes(hash)) dich = document.getElementById(hash);
    if (dich && !dich.closest("#view-trang-chu")) view = dich.closest(".view")?.id.replace("view-", "") || view;

    VIEWS.forEach((v) => ($("#view-" + v).hidden = v !== view));
    if (view === "vi") moVi();
    const navView = view === "bai-viet" ? "tin-tuc" : view;
    $$("[data-nav]").forEach((a) => a.classList.toggle("is-active", a.dataset.nav === navView));
    document.title = $("#view-" + view).dataset.title;

    if (dich) setTimeout(() => dich.scrollIntoView({ behavior: "smooth", block: "start" }), 30);
    else window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", () => { document.body.classList.add("chuyen-trang"); dieuHuong(); });

  function oDanLink() {
    if (location.hash && location.hash !== "#trang-chu") location.hash = "#trang-chu";
    if (!result.hidden) datLai();
    setTimeout(() => {
      $("#paste-card").scrollIntoView({ behavior: "smooth", block: "center" });
      input.focus({ preventScroll: true });
    }, 60);
  }

  /* =====================================================================
     MÃ QR CHO LINK HOÀN TIỀN (máy tính: quét bằng điện thoại để mua)
     ===================================================================== */
  const laMayTinh = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  function veQR(link, tenSan) {
    const khung = $("#r-qr");
    const ok = !!(window.NSS_QR && link && window.NSS_QR.ve($("#r-qr-anh"), link, 480));
    khung.hidden = !ok;
    if (!ok) return;
    $("#r-qr-san").textContent = tenSan;
    khung.open = laMayTinh; // trên điện thoại thì gập lại cho gọn
  }
  function taiQR() {
    const qr = $("#r-qr-anh");
    const le = 36, chan = 78;
    const c = document.createElement("canvas");
    c.width = qr.width + le * 2;
    c.height = qr.height + le * 2 + chan;
    const g = c.getContext("2d");
    g.fillStyle = "#fff";
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(qr, le, le);
    g.textAlign = "center";
    g.fillStyle = "#191B3D";
    g.font = "700 26px 'Be Vietnam Pro', system-ui, sans-serif";
    g.fillText("Quét để mua – nhận lại tiền hoàn", c.width / 2, qr.height + le + 30);
    g.fillStyle = "#F5317F";
    g.font = "800 24px 'Be Vietnam Pro', system-ui, sans-serif";
    g.fillText("Nghiện Săn Sale", c.width / 2, qr.height + le + 64);
    c.toBlob((b) => {
      if (!b) { toast("Chưa tạo được ảnh, bạn thử lại nhé"); return; }
      const a = document.createElement("a");
      a.href = URL.createObjectURL(b);
      a.download = "ma-qr-hoan-tien.png";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      toast("Đã tải ảnh mã QR về máy");
    }, "image/png");
  }

  /* =====================================================================
     CHẾ ĐỘ TỐI (lưu trên máy, lần sau mở web vẫn giữ)
     ===================================================================== */
  const laToi = () => document.documentElement.dataset.theme === "toi";
  function datGiaoDien(toi, luu = true) {
    const html = document.documentElement;
    if (toi) html.dataset.theme = "toi";
    else delete html.dataset.theme;
    const meta = $('meta[name="theme-color"]');
    if (meta) meta.content = toi ? "#0D0F22" : "#F5317F";
    $$(".nut-toi").forEach((b) => b.setAttribute("aria-checked", String(toi)));
    if (luu) store.set("nss_giao_dien", toi ? "toi" : "sang");
  }
  function doiGiaoDien() {
    const html = document.documentElement;
    html.classList.add("doi-mau"); // đổi màu từ từ cho dịu mắt
    datGiaoDien(!laToi());
    setTimeout(() => html.classList.remove("doi-mau"), 450);
    toast(laToi() ? "Đã bật chế độ tối 🌙" : "Đã tắt chế độ tối ☀️");
  }

  /* =====================================================================
     THÔNG BÁO HỆ THỐNG (popup, sửa nội dung ở config.js → thongBao)
     ===================================================================== */
  const maThongBao = () => String((C.thongBao && (C.thongBao.ma || C.thongBao.tieuDe)) || "");
  function hienThongBao() {
    const tb = C.thongBao;
    if (!tb || !tb.bat || !tb.tieuDe) return;
    if (store.get("nss_tb_da_xem", "") === maThongBao()) return;
    if (location.hash.startsWith("#bai-viet/")) return; // đang đọc bài thì không làm phiền
    setTimeout(() => {
      // đang mở hộp khác (đăng nhập, hướng dẫn…) thì để lần sau
      if ($$(".modal, .drawer, .tim-nhanh").some((m) => !m.hidden)) return;
      $("#tb-tieu-de").textContent = tb.tieuDe;
      $("#tb-noi-dung").textContent = tb.noiDung || "";
      const nut = $("#tb-nut");
      nut.textContent = tb.nut || "Tuyệt vời";
      nut.href = tb.link || "#";
      mo("#thong-bao");
    }, 1200);
  }
  function dongThongBao() {
    store.set("nss_tb_da_xem", maThongBao());
    dong("#thong-bao");
  }
  function bamThongBao() {
    const link = String((C.thongBao && C.thongBao.link) || "");
    dongThongBao();
    if (link.startsWith("#")) location.hash = link;
    else if (/^https?:\/\//i.test(link)) window.open(link, "_blank", "noopener");
  }

  /* =====================================================================
     NÚT LÊN ĐẦU TRANG (vòng tròn chạy theo độ cuộn)
     ===================================================================== */
  function nutLenDau() {
    const nut = $("#len-dau");
    const chay = $(".len-dau-chay");
    if (!nut || !chay) return;
    const chuVi = 2 * Math.PI * 21;
    chay.style.strokeDasharray = String(chuVi);
    nut.hidden = false;
    let cho = false;
    const ve = () => {
      cho = false;
      const y = window.scrollY;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      nut.classList.toggle("is-hien", y > 500);
      chay.style.strokeDashoffset = String(chuVi * (1 - (max > 0 ? Math.min(1, y / max) : 0)));
    };
    window.addEventListener("scroll", () => { if (!cho) { cho = true; requestAnimationFrame(ve); } }, { passive: true });
    window.addEventListener("hashchange", () => setTimeout(ve, 60));
    nut.addEventListener("click", () => window.scrollTo({ top: 0, behavior: itChuyenDong ? "auto" : "smooth" }));
    ve();
  }

  /* =====================================================================
     THANH TẢI MỎNG TRÊN CÙNG (hiện khi web đang hỏi máy chủ / chuyển trang)
     ===================================================================== */
  const thanhTai = (() => {
    const el = $("#tai-tren");
    let dang = 0;
    let hen;
    return {
      bat() {
        if (!el || dang++ > 0) return;
        clearTimeout(hen);
        el.classList.remove("xong", "chay");
        void el.offsetWidth; // chạy lại từ đầu
        el.classList.add("chay");
      },
      tat() {
        if (!el || dang === 0 || --dang > 0) return;
        el.classList.remove("chay");
        el.classList.add("xong");
        hen = setTimeout(() => el.classList.remove("xong"), 600);
      },
    };
  })();
  if (window.fetch) {
    const fetchGoc = window.fetch.bind(window);
    window.fetch = (...thamSo) => {
      thanhTai.bat();
      return fetchGoc(...thamSo).finally(() => thanhTai.tat());
    };
  }
  window.addEventListener("hashchange", () => { thanhTai.bat(); setTimeout(() => thanhTai.tat(), 280); });

  /* =====================================================================
     TÌM NHANH (Ctrl + K, phím "/", hoặc nút kính lúp)
     ===================================================================== */
  const DEN = (hash) => () => { if (location.hash === hash) dieuHuong(); else location.hash = hash; };
  const LOI_TAT = [
    { ten: "Dán link lấy hoàn tiền", mo: "Shopee, Lazada, TikTok Shop", ico: "i-link", tu: "dan link lay link hoan tien shopee lazada tiktok mua hang", lam: () => oDanLink() },
    { ten: "Ví hoàn tiền", mo: "Số dư, đơn hàng, lịch sử rút", ico: "i-wallet", tu: "vi hoan tien so du don hang tien ve", lam: DEN("#vi") },
    { ten: "Mã giảm giá", mo: "Voucher Shopee, Lazada, TikTok Shop", ico: "i-ticket", tu: "ma giam gia voucher khuyen mai coupon code", lam: DEN("#ma-giam-gia") },
    { ten: "Hướng dẫn lấy link sản phẩm", mo: "Cách copy link trong app", ico: "i-info", tu: "huong dan cach lay link copy chia se", lam: () => HANH_DONG["open-guide"]() },
    { ten: "Lưu ý khi mua hàng", mo: "5 điều để không mất tiền hoàn", ico: "i-alert", tu: "luu y mat tien hoan gio hang adblock", lam: DEN("#luu-y") },
    { ten: "Tiền hoàn về như thế nào?", mo: "Khi nào được duyệt, khi nào rút được", ico: "i-clock", tu: "quy trinh tien hoan bao lau duyet khi nao rut", lam: DEN("#quy-trinh") },
    { ten: "Rút tiền về ngân hàng", mo: "Tối thiểu " + gonTien(C.rutToiThieu || 50000), ico: "i-bank", tu: "rut tien ngan hang chuyen khoan", lam: DEN("#vi") },
    { ten: "Cẩm nang mua sắm", mo: "Bài viết, mẹo săn sale", ico: "i-book", tu: "cam nang blog tin tuc bai viet meo", lam: DEN("#tin-tuc") },
    { ten: "Tài khoản của tôi", mo: "Thông tin nhận tiền, đăng xuất", ico: "i-user", tu: "tai khoan ca nhan thong tin ngan hang so tai khoan dang xuat", lam: DEN("#tai-khoan") },
    { ten: "Trang chủ", ico: "i-home", tu: "trang chu home", lam: DEN("#trang-chu") },
    { ten: "Vào nhóm Facebook", mo: "Cộng đồng săn sale", ico: "i-users", tu: "nhom facebook cong dong group", lam: DEN("#nhom-facebook") },
    { ten: "Nhắn admin hỗ trợ", ico: "i-chat", tu: "nhan admin ho tro lien he chat zalo", lam: () => C.hoTro && window.open(C.hoTro, "_blank", "noopener"), an: () => !C.hoTro },
    { ten: "Cài app lên màn hình chính", ico: "i-download", tu: "cai app ung dung man hinh chinh tai", lam: () => HANH_DONG["show-install"]() },
    { ten: "Bật / tắt chế độ tối", ico: "i-moon", tu: "che do toi dark mode giao dien sang ban dem mau", lam: () => doiGiaoDien() },
    { ten: "Đăng nhập / Đăng ký", ico: "i-login", tu: "dang nhap dang ky tai khoan login", lam: () => moAuth(), an: () => !MAY_CHU() || daVao() },
  ];
  let tnDs = [];
  let tnChon = 0;

  function moTim() {
    if (!$("#drawer").hidden) dong("#drawer");
    const o = $("#tn-input");
    o.value = "";
    locTim();
    mo("#tim-nhanh");
    setTimeout(() => o.focus({ preventScroll: true }), 30);
  }

  function locTim() {
    const q = $("#tn-input").value.trim();
    const tu = boDau(q).split(/\s+/).filter(Boolean);
    const khop = (chu) => tu.every((t) => chu.includes(t));
    const ds = [];
    if (q && tachLink(q)) {
      ds.push({ ten: "Lấy link hoàn tiền cho link này", mo: q.length > 70 ? q.slice(0, 70) + "…" : q, ico: "i-zap", loai: "Dán link", lam: () => layLinkTuTim(q) });
    }
    const coTheDung = LOI_TAT.filter((m) => !(m.an && m.an()));
    if (!tu.length) {
      coTheDung.slice(0, 8).forEach((m) => ds.push({ ...m, loai: "Chức năng" }));
    } else {
      coTheDung.filter((m) => khop(boDau(m.ten + " " + (m.mo || "") + " " + m.tu)))
        .slice(0, 6).forEach((m) => ds.push({ ...m, loai: "Chức năng" }));
      BAI.filter((b) => khop(boDau(b.tieuDe + " " + (b.moTa || "") + " " + (b.chuyenMuc || "") + " " + (b.the || []).join(" "))))
        .slice(0, 6).forEach((b) => ds.push({ ten: b.tieuDe, mo: b.chuyenMuc || "Bài viết", ico: "i-book", loai: "Bài viết", lam: DEN("#bai-viet/" + b.slug) }));
    }
    tnDs = ds;
    tnChon = 0;
    $("#tn-nhom").textContent = !q ? "Gợi ý truy cập nhanh" : ds.length ? "Kết quả tìm kiếm" : "";
    const ul = $("#tn-ds");
    ul.textContent = "";
    if (!ds.length) {
      const li = document.createElement("li");
      li.className = "tn-trong";
      const b = document.createElement("b");
      b.textContent = "Không tìm thấy kết quả nào";
      const p = document.createElement("span");
      p.textContent = "Không có chức năng hay bài viết nào khớp với “" + q + "”. Thử từ khác, hoặc dán link sản phẩm vào đây.";
      li.append(b, p);
      ul.append(li);
      return;
    }
    ds.forEach((m, i) => {
      const li = document.createElement("li");
      li.id = "tn-" + i;
      li.setAttribute("role", "option");
      li.innerHTML = '<span class="tn-ico"><svg><use href="#' + m.ico + '" /></svg></span><span class="tn-chu"><b></b><small></small></span><span class="tn-loai"></span>';
      li.querySelector("b").textContent = m.ten;
      li.querySelector("small").textContent = m.mo || "";
      li.querySelector(".tn-loai").textContent = m.loai;
      li.addEventListener("click", () => chonTim(i));
      li.addEventListener("mousemove", () => { if (tnChon !== i) { tnChon = i; toSangTim(); } });
      ul.append(li);
    });
    toSangTim();
  }

  function toSangTim() {
    $$("#tn-ds [role=option]").forEach((li, i) => {
      li.classList.toggle("is-chon", i === tnChon);
      li.setAttribute("aria-selected", String(i === tnChon));
      if (i === tnChon) li.scrollIntoView({ block: "nearest" });
    });
    $("#tn-input").setAttribute("aria-activedescendant", tnDs.length ? "tn-" + tnChon : "");
  }

  function chonTim(i) {
    const m = tnDs[i];
    if (!m) return;
    dong("#tim-nhanh");
    m.lam();
  }

  function layLinkTuTim(q) {
    const chay = () => {
      if (!result.hidden) datLai();
      input.value = q;
      xuLyLink();
    };
    if (location.hash && location.hash !== "#trang-chu") { location.hash = "#trang-chu"; setTimeout(chay, 80); }
    else chay();
  }

  $("#tn-input").addEventListener("input", locTim);
  $("#tn-input").addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!tnDs.length) return;
      tnChon = (tnChon + (e.key === "ArrowDown" ? 1 : -1) + tnDs.length) % tnDs.length;
      toSangTim();
    } else if (e.key === "Enter") {
      e.preventDefault();
      chonTim(tnChon);
    }
  });
  document.addEventListener("keydown", (e) => {
    const goPhim = e.target.closest && e.target.closest("input, textarea, select, [contenteditable]");
    if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if ($("#tim-nhanh").hidden) moTim(); else dong("#tim-nhanh");
    } else if (e.key === "/" && !goPhim && !e.ctrlKey && !e.metaKey && !$$(".modal, .drawer, .tim-nhanh").some((m) => !m.hidden)) {
      e.preventDefault();
      moTim();
    }
  });

  /* ---------- Bấm các nút có data-action ---------- */
  const HANH_DONG = {
    "focus-paste": oDanLink,
    "open-drawer": () => mo("#drawer"),
    "close-drawer": () => dong("#drawer"),
    "open-guide": () => { veHuongDan(sanHienTai in HUONG_DAN ? sanHienTai : "shopee"); mo("#guide"); },
    "close-guide": () => dong("#guide"),
    "guide-done": () => { dong("#guide"); oDanLink(); },
    reset: () => { datLai(); input.focus(); },
    "copy-link": () => saoChep($("#r-link").value, "Đã sao chép link hoàn tiền"),
    "copy-member": () => saoChep(MEMBER, "Đã sao chép mã " + MEMBER),
    "open-auth": () => moAuth(),
    "close-auth": () => { choLink = false; choBinhLuan = false; dong("#auth"); },
    "thich-bai": bamThich,
    "chep-link-bai": () => baiDangXem && saoChep(urlBai(baiDangXem), "Đã sao chép link bài viết"),
    "chia-khac": chiaSeKhac,
    "dang-xuat": dangXuat,
    "doi-tk": doiTaiKhoan,
    "auth-dk": () => ($("#auth").hidden ? moAuth("", "dk") : hienBuocAuth("dk")),
    "auth-vao": () => ($("#auth").hidden ? moAuth("", "vao") : hienBuocAuth("vao")),
    "clear-history": () => { store.set("nss_history", []); veLichSu(); toast("Đã xóa lịch sử link"); },
    "rut-tien": bamRut,
    "tai-vi": () => taiVi(true),
    "tai-qr": taiQR,
    "doi-giao-dien": doiGiaoDien,
    "mo-tim": moTim,
    "dong-tim": () => dong("#tim-nhanh"),
    "dong-thong-bao": dongThongBao,
    "bam-thong-bao": bamThongBao,
    "close-install": () => { $("#install-card").hidden = true; store.set("nss_install_closed", Date.now()); },
    "show-install": () => hienCai(promptCai ? "android" : "ios", true),
    install: async () => {
      if (!promptCai) return;
      promptCai.prompt();
      await promptCai.userChoice.catch(() => null);
      promptCai = null;
      $("#install-card").hidden = true;
    },
    paste: async () => {
      try {
        const text = await navigator.clipboard.readText();
        if (!text) throw new Error("trống");
        input.value = text.trim();
        xuLyLink();
      } catch {
        input.focus();
        toast("Nhấn giữ vào ô để dán link nhé");
      }
    },
  };

  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-action]");
    if (!el) return;
    if (el.dataset.action === "xem-mk") { e.preventDefault(); xemMatKhau(el); return; }
    const fn = HANH_DONG[el.dataset.action];
    if (!fn) return;
    if (el.tagName === "A" && el.dataset.action === "close-drawer") { fn(); return; }
    e.preventDefault();
    fn();
  });

  // Bấm lại link tới một mục đang mở (vd "Lưu ý khi mua" lần 2): địa chỉ không đổi nên phải tự cuộn
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || !location.hash || a.getAttribute("href") !== location.hash) return;
    const dich = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (!dich || dich.classList.contains("view")) return;
    e.preventDefault();
    if (!$("#drawer").hidden) dong("#drawer");
    dich.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  /* =====================================================================
     HIỆU ỨNG 3D
     ===================================================================== */
  const itChuyenDong = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Thẻ nghiêng theo chuột (chỉ trên máy tính)
  const THE_NGHIENG = "[data-tilt], .feature, .steps li, .voucher, .quick-stats li, .wallet-card, .member-card";
  if (!itChuyenDong && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    let dangNghieng = null;
    document.addEventListener("pointermove", (e) => {
      const el = e.target.closest(THE_NGHIENG);
      if (dangNghieng && dangNghieng !== el) { dangNghieng.style.transform = ""; dangNghieng = null; }
      if (!el) return;
      dangNghieng = el;
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      const manh = el.hasAttribute("data-tilt") ? 10 : 7;
      el.style.transform = "perspective(900px) rotateX(" + (-y * manh).toFixed(2) + "deg) rotateY(" + (x * manh).toFixed(2) + "deg) translateY(-3px)";
    });
    document.addEventListener("pointerleave", () => { if (dangNghieng) dangNghieng.style.transform = ""; dangNghieng = null; });
  }

  // Các khối hiện dần khi cuộn tới
  function hienDan() {
    if (itChuyenDong || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver((ds) => {
      ds.forEach((d) => {
        if (!d.isIntersecting) return;
        const el = d.target;
        el.classList.add("is-in");
        io.unobserve(el);
        // hiện xong thì bỏ hiệu ứng để thẻ nghiêng theo chuột không bị trễ
        setTimeout(() => { el.classList.remove("reveal", "is-in"); el.style.transitionDelay = ""; }, 1000);
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    $$(".section-head, .quick-stats li, .steps li, .notes details, .timeline li, .feature, .fb-text, .fb-card, .community, #home-vouchers .voucher")
      .forEach((el, i) => {
        if (el.classList.contains("reveal")) return;
        el.classList.add("reveal");
        el.style.transitionDelay = (i % 4) * 70 + "ms";
        io.observe(el);
      });
  }

  // Nút chat nổi: cuộn xuống thì thu lại cho khỏi che chữ, cuộn lên thì hiện lại
  function nutChatTuAn() {
    const fab = $(".chat-fab");
    if (!fab) return;
    let yCu = window.scrollY;
    window.addEventListener("scroll", () => {
      const y = window.scrollY;
      if (Math.abs(y - yCu) < 10) return;
      fab.classList.toggle("is-an", y > yCu && y > 160);
      yCu = y;
    }, { passive: true });
  }

  /* ---------- Chạy ---------- */
  dienConfig();
  veTinTuc();
  veGhiBL();
  taiSoLieu();
  khoiDongTaiKhoan();
  veTatCaMa();
  veLichSu();
  dieuHuong();
  hienDan();
  nutChatTuAn();
  taiMaTuDong();
  datGiaoDien(laToi(), false);
  nutLenDau();
  hienThongBao();

  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
    window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
  }
})();
