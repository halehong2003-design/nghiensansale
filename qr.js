/* =====================================================================
   TẠO MÃ QR (tự viết, không cần thư viện ngoài)
   Dùng: NSS_QR.ve(canvas, "https://...")  → vẽ mã QR lên canvas, trả true nếu được.
   Chế độ byte (UTF-8), mức sửa lỗi M, tự chọn phiên bản 1–40 và mặt nạ tốt nhất.
   Cách làm theo chuẩn ISO/IEC 18004 (dựa trên thuật toán của Nayuki, giấy phép MIT).
   ===================================================================== */
(function () {
  "use strict";

  // Mức sửa lỗi M: số mã sửa lỗi mỗi khối và số khối, theo phiên bản 1..40
  const ECC_MOI_KHOI = [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28];
  const SO_KHOI = [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49];
  const BIT_MUC_M = 0;

  const bit = (x, i) => ((x >>> i) & 1) !== 0;

  function soModuleDuLieu(v) {
    let n = (16 * v + 128) * v + 64;
    if (v >= 2) {
      const a = Math.floor(v / 7) + 2;
      n -= (25 * a - 10) * a - 55;
      if (v >= 7) n -= 36;
    }
    return n;
  }
  const soMaDuLieu = (v) => Math.floor(soModuleDuLieu(v) / 8) - ECC_MOI_KHOI[v] * SO_KHOI[v];

  // ---- Reed–Solomon trên GF(256), đa thức 0x11D ----
  function nhan(x, y) {
    let z = 0;
    for (let i = 7; i >= 0; i--) {
      z = (z << 1) ^ ((z >>> 7) * 0x11d);
      z ^= ((y >>> i) & 1) * x;
    }
    return z;
  }
  function boChia(bac) {
    const kq = new Array(bac).fill(0);
    kq[bac - 1] = 1;
    let goc = 1;
    for (let i = 0; i < bac; i++) {
      for (let j = 0; j < kq.length; j++) {
        kq[j] = nhan(kq[j], goc);
        if (j + 1 < kq.length) kq[j] ^= kq[j + 1];
      }
      goc = nhan(goc, 0x02);
    }
    return kq;
  }
  function phanDu(duLieu, chia) {
    const kq = chia.map(() => 0);
    for (const b of duLieu) {
      const f = b ^ kq.shift();
      kq.push(0);
      chia.forEach((c, i) => { kq[i] ^= nhan(c, f); });
    }
    return kq;
  }

  function taoMa(chu, matNaEp) {
    const bytes = Array.from(new TextEncoder().encode(String(chu)));

    // Chọn phiên bản nhỏ nhất chứa vừa
    let v = 1, soBit = 0;
    for (; v <= 40; v++) {
      soBit = 4 + (v <= 9 ? 8 : 16) + bytes.length * 8;
      if (soBit <= soMaDuLieu(v) * 8) break;
    }
    if (v > 40) return null;

    // Chuỗi bit: chế độ byte (0100) + độ dài + dữ liệu + kết thúc + đệm
    const bits = [];
    const them = (gt, n) => { for (let i = n - 1; i >= 0; i--) bits.push((gt >>> i) & 1); };
    them(4, 4);
    them(bytes.length, v <= 9 ? 8 : 16);
    bytes.forEach((b) => them(b, 8));
    const sucChua = soMaDuLieu(v) * 8;
    them(0, Math.min(4, sucChua - bits.length));
    them(0, (8 - (bits.length % 8)) % 8);
    for (let p = 0xec; bits.length < sucChua; p ^= 0xec ^ 0x11) them(p, 8);
    const duLieu = [];
    for (let i = 0; i < bits.length; i += 8) {
      let b = 0;
      for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
      duLieu.push(b);
    }

    // Chia khối, thêm mã sửa lỗi, xen kẽ
    const nKhoi = SO_KHOI[v], eccLen = ECC_MOI_KHOI[v];
    const tongMa = Math.floor(soModuleDuLieu(v) / 8);
    const nNgan = nKhoi - (tongMa % nKhoi);
    const dNgan = Math.floor(tongMa / nKhoi);
    const chia = boChia(eccLen);
    const khoi = [];
    for (let i = 0, k = 0; i < nKhoi; i++) {
      const d = duLieu.slice(k, k + dNgan - eccLen + (i < nNgan ? 0 : 1));
      k += d.length;
      const ecc = phanDu(d, chia);
      if (i < nNgan) d.push(0);
      khoi.push(d.concat(ecc));
    }
    const ma = [];
    for (let i = 0; i < khoi[0].length; i++) {
      khoi.forEach((kh, j) => { if (i !== dNgan - eccLen || j >= nNgan) ma.push(kh[i]); });
    }

    // Vẽ lưới
    const n = v * 4 + 17;
    const o = []; const coDinh = [];
    for (let y = 0; y < n; y++) { o.push(new Array(n).fill(false)); coDinh.push(new Array(n).fill(false)); }
    const dat = (x, y, den) => { o[y][x] = den; coDinh[y][x] = true; };

    for (let i = 0; i < n; i++) { dat(6, i, i % 2 === 0); dat(i, 6, i % 2 === 0); }
    const timDiem = (cx, cy) => {
      for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
        const x = cx + dx, y = cy + dy, d = Math.max(Math.abs(dx), Math.abs(dy));
        if (x >= 0 && x < n && y >= 0 && y < n) dat(x, y, d !== 2 && d !== 4);
      }
    };
    timDiem(3, 3); timDiem(n - 4, 3); timDiem(3, n - 4);
    if (v > 1) {
      const a = Math.floor(v / 7) + 2;
      const buoc = Math.floor((v * 8 + a * 3 + 5) / (a * 4 - 4)) * 2;
      const vt = [6];
      for (let p = n - 7; vt.length < a; p -= buoc) vt.splice(1, 0, p);
      for (let i = 0; i < a; i++) for (let j = 0; j < a; j++) {
        if ((i === 0 && j === 0) || (i === 0 && j === a - 1) || (i === a - 1 && j === 0)) continue;
        for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
          dat(vt[i] + dx, vt[j] + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
        }
      }
    }
    const veDinhDang = (matNa) => {
      const d = (BIT_MUC_M << 3) | matNa;
      let r = d;
      for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
      const b = ((d << 10) | r) ^ 0x5412;
      for (let i = 0; i <= 5; i++) dat(8, i, bit(b, i));
      dat(8, 7, bit(b, 6)); dat(8, 8, bit(b, 7)); dat(7, 8, bit(b, 8));
      for (let i = 9; i < 15; i++) dat(14 - i, 8, bit(b, i));
      for (let i = 0; i < 8; i++) dat(n - 1 - i, 8, bit(b, i));
      for (let i = 8; i < 15; i++) dat(8, n - 15 + i, bit(b, i));
      dat(8, n - 8, true);
    };
    veDinhDang(0);
    if (v >= 7) {
      let r = v;
      for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1f25);
      const b = (v << 12) | r;
      for (let i = 0; i < 18; i++) {
        const a = n - 11 + (i % 3), c = Math.floor(i / 3);
        dat(a, c, bit(b, i)); dat(c, a, bit(b, i));
      }
    }

    // Đặt dữ liệu theo đường zigzag
    let k = 0;
    for (let phai = n - 1; phai >= 1; phai -= 2) {
      if (phai === 6) phai = 5;
      for (let dc = 0; dc < n; dc++) for (let j = 0; j < 2; j++) {
        const x = phai - j;
        const len = ((phai + 1) & 2) === 0;
        const y = len ? n - 1 - dc : dc;
        if (!coDinh[y][x] && k < ma.length * 8) {
          o[y][x] = bit(ma[k >>> 3], 7 - (k & 7));
          k++;
        }
      }
    }

    // Thử 8 mặt nạ, chọn cái ít điểm phạt nhất
    const datMatNa = (m) => {
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        let dao;
        switch (m) {
          case 0: dao = (x + y) % 2 === 0; break;
          case 1: dao = y % 2 === 0; break;
          case 2: dao = x % 3 === 0; break;
          case 3: dao = (x + y) % 3 === 0; break;
          case 4: dao = (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; break;
          case 5: dao = ((x * y) % 2) + ((x * y) % 3) === 0; break;
          case 6: dao = (((x * y) % 2) + ((x * y) % 3)) % 2 === 0; break;
          default: dao = (((x + y) % 2) + ((x * y) % 3)) % 2 === 0;
        }
        if (dao && !coDinh[y][x]) o[y][x] = !o[y][x];
      }
    };
    const diemPhat = () => {
      let p = 0, den = 0;
      const dong = (lay) => {
        for (let a = 0; a < n; a++) {
          let chay = 1;
          for (let b = 1; b <= n; b++) {
            if (b < n && lay(a, b) === lay(a, b - 1)) chay++;
            else { if (chay >= 5) p += chay - 2; chay = 1; }
          }
          // mẫu giống ô định vị 1011101 có 4 ô sáng một bên
          for (let b = 0; b + 7 <= n; b++) {
            if (lay(a, b) && !lay(a, b + 1) && lay(a, b + 2) && lay(a, b + 3) && lay(a, b + 4) && !lay(a, b + 5) && lay(a, b + 6)) {
              let truoc = true, sau = true;
              for (let t = 1; t <= 4; t++) {
                if (b - t >= 0 && lay(a, b - t)) truoc = false;
                if (b + 6 + t < n && lay(a, b + 6 + t)) sau = false;
              }
              if (truoc || sau) p += 40;
            }
          }
        }
      };
      dong((a, b) => o[a][b]);
      dong((a, b) => o[b][a]);
      for (let y = 0; y < n - 1; y++) for (let x = 0; x < n - 1; x++) {
        const c = o[y][x];
        if (c === o[y][x + 1] && c === o[y + 1][x] && c === o[y + 1][x + 1]) p += 3;
      }
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (o[y][x]) den++;
      const tong = n * n;
      p += (Math.ceil(Math.abs(den * 20 - tong * 10) / tong) - 1) * 10;
      return p;
    };
    let tot = 0, itNhat = Infinity;
    for (let m = 0; m < 8; m++) {
      if (matNaEp >= 0 && m !== matNaEp) continue;
      datMatNa(m); veDinhDang(m);
      const p = diemPhat();
      if (p < itNhat) { itNhat = p; tot = m; }
      datMatNa(m); // bỏ mặt nạ (đảo lại)
    }
    datMatNa(tot); veDinhDang(tot);
    return o;
  }

  // Vẽ lên canvas: chừa lề 4 ô trắng quanh mã để máy quét đọc dễ
  function ve(canvas, chu, kichThuoc) {
    const o = taoMa(chu);
    if (!o || !canvas) return false;
    const n = o.length, le = 4, tong = n + le * 2;
    const cao = kichThuoc || 600;
    const o1 = Math.max(1, Math.floor(cao / tong));
    canvas.width = canvas.height = o1 * tong;
    const g = canvas.getContext("2d");
    g.fillStyle = "#fff";
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.fillStyle = "#111";
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      if (o[y][x]) g.fillRect((x + le) * o1, (y + le) * o1, o1, o1);
    }
    return true;
  }

  window.NSS_QR = { taoMa, ve };
})();
