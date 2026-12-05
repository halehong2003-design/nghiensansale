"""Tự lấy mã giảm giá Shopee đang hiện trên sanhoantien.com và lưu vào data/ma-giam-gia.json.

GitHub chạy file này 2 tiếng/lần (xem .github/workflows/lay-ma-giam-gia.yml).
Chạy tay trên máy:  python tools/lay_ma_giam_gia.py

- Lấy không được mã nào (web nguồn lỗi hoặc đổi giao diện) → giữ nguyên file cũ, báo lỗi.
- Mã không đổi gì → không ghi file (GitHub không tạo bản cập nhật thừa).
"""
import html
import json
import re
import sys
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

NGUON = "https://sanhoantien.com/"
FILE_RA = Path(__file__).resolve().parent.parent / "data" / "ma-giam-gia.json"
GIO_VN = timezone(timedelta(hours=7))
HAN_TOI_DA = 365  # hạn dài hơn 1 năm thì coi như không ghi hạn


def tai_trang(url):
    req = urllib.request.Request(url, headers={
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
                      "(KHTML, like Gecko) Chrome/131.0 Safari/537.36",
        "Accept-Language": "vi-VN,vi;q=0.9",
    })
    with urllib.request.urlopen(req, timeout=30) as res:
        return res.read().decode("utf-8", "replace")


def chu(s):
    """Bỏ thẻ HTML, giải mã ký tự đặc biệt, gộp khoảng trắng."""
    s = re.sub(r"<[^>]+>", " ", s or "")
    return re.sub(r"\s+", " ", html.unescape(s)).strip()


def doc_tien(s):
    """'50,000đ' → 50000 ; '80k' → 80000 ; '1,000K' → 1000000."""
    m = re.search(r"([\d.,]+)\s*([kK]|tr|TR|Tr)?", s or "")
    if not m:
        return None
    so = float(m.group(1).replace(",", "").replace(".", ""))
    don_vi = (m.group(2) or "").lower()
    return int(so * (1000 if don_vi == "k" else 1_000_000 if don_vi == "tr" else 1))


def viet_tien(n):
    """50000 → '50K' ; 1000000 → '1TR' ; 1500000 → '1,5TR'."""
    if not n:
        return ""
    if n >= 1_000_000:
        return f"{n / 1_000_000:g}".replace(".", ",") + "TR"
    if n >= 1000:
        return f"{n / 1000:g}".replace(".", ",") + "K"
    return f"{n}đ"


def bo_utm(url):
    """Bỏ phần theo dõi utm_ của web nguồn khỏi link."""
    p = urlsplit(url)
    q = [(k, v) for k, v in parse_qsl(p.query) if not k.lower().startswith("utm_")]
    return urlunsplit((p.scheme, p.netloc, p.path, urlencode(q), ""))


def san_cua(url):
    host = urlsplit(url).netloc.lower()
    if "lazada" in host:
        return "lazada"
    if "tiktok" in host:
        return "tiktok"
    return "shopee"


def lay_mot(the, hom_nay):
    def tim(pattern):
        m = re.search(pattern, the, re.S)
        return m.group(1) if m else ""

    ma = tim(r"writeText\('([A-Za-z0-9_-]+)'\)")
    if not ma:
        return None
    link = html.unescape(tim(r'<a href="([^"]+)"'))
    giam = chu(tim(r'text-2xl font-black[^"]*">(.*?)</span>')).upper()
    toi_da = viet_tien(doc_tien(chu(tim(r">\s*Tối đa\s*(.*?)</span>"))))
    don_tu = viet_tien(doc_tien(chu(tim(r"ĐƠN TỪ\s*(.*?)</span>"))))
    mo_ta = chu(tim(r'<h4[^>]*title="([^"]*)"')) or chu(tim(r"<h4[^>]*>(.*?)</h4>"))
    da_dung = tim(r"Đã dùng\s*(\d+)\s*%")
    nhan = chu(tim(r'text-shopee font-bold px-1\.5[^"]*">(.*?)</span>'))

    han_chu = chu(tim(r'data-lucide="clock"[^>]*></i>(.*?)</span>')).upper()
    so_ngay = re.search(r"CÒN\s*(\d+)\s*NGÀY", han_chu)
    if so_ngay:
        n = int(so_ngay.group(1))
        # web mình đếm cả hôm nay, nên lùi 1 ngày để số "Còn x ngày" khớp với web nguồn
        het_han = "" if n > HAN_TOI_DA else (hom_nay + timedelta(days=max(n - 1, 0))).isoformat()
    elif han_chu:  # "CÒN x GIỜ", "HẾT HẠN HÔM NAY"...
        het_han = hom_nay.isoformat()
    else:
        het_han = ""

    v = {
        "san": san_cua(link) if link else "shopee",
        "giam": giam,
        "toiDa": toi_da,
        "donTu": don_tu,
        "moTa": mo_ta,
        "ma": ma,
        "hetHan": het_han,
        "daDung": int(da_dung) if da_dung else 0,
        "nhan": nhan,
    }
    if link:
        v["link"] = bo_utm(link)
    return v


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    hom_nay = datetime.now(GIO_VN).date()
    trang = tai_trang(NGUON)

    ds, da_co = [], set()
    for the in trang.split("<!-- Card Voucher -->")[1:]:
        v = lay_mot(the, hom_nay)
        if v and v["ma"] not in da_co:
            da_co.add(v["ma"])
            ds.append(v)

    if not ds:
        print("LỖI: không lấy được mã nào – web nguồn có thể đã đổi giao diện. Giữ nguyên file cũ.")
        sys.exit(1)

    cu = None
    if FILE_RA.exists():
        try:
            cu = json.loads(FILE_RA.read_text(encoding="utf-8"))
        except ValueError:
            cu = None
    if cu and cu.get("ma") == ds:
        print(f"Không có gì mới ({len(ds)} mã).")
        return

    FILE_RA.parent.mkdir(parents=True, exist_ok=True)
    du_lieu = {"capNhat": datetime.now(GIO_VN).isoformat(timespec="minutes"), "ma": ds}
    FILE_RA.write_text(json.dumps(du_lieu, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"Đã lưu {len(ds)} mã vào {FILE_RA.name}:")
    for v in ds:
        print(f"  {v['ma']:<22} {v['giam']:>5}  đơn từ {v['donTu'] or '-':<5} hạn {v['hetHan'] or 'dài'}  {v['nhan']}")


if __name__ == "__main__":
    main()
