/* =====================================================================
   CÀI ĐẶT WEB NGHIỆN SĂN SALE
   Muốn đổi thông tin trên web thì chỉ cần sửa file này.
   Sửa xong lưu lại, tải lại trang là thấy.
   ===================================================================== */
window.NSS_CONFIG = {
  tenWeb: "Nghiện Săn Sale",

  /* ---------- MÃ AFFILIATE (bắt buộc để có hoa hồng) ----------
     Shopee: vào affiliate.shopee.vn → góc trên bên phải → copy "Affiliate ID"
     (một dãy số), dán vào giữa hai dấu ngoặc kép bên dưới.
     Để trống thì web vẫn chạy, nhưng link KHÔNG ghi nhận hoa hồng. */
  shopeeAffiliateId: "17368900703",

  /* Lazada / TikTok Shop: dán mẫu "deep link" lấy từ nền tảng affiliate
     (ví dụ AccessTrade). Trong mẫu ghi {url} ở chỗ link sản phẩm và {sub}
     ở chỗ mã thành viên. Để trống = web báo khách nhắn admin để lấy link. */
  lazadaLinkMau: "",
  tiktokLinkMau: "",

  /* ---------- MÁY CHỦ NHỎ (Cloudflare Worker) ----------
     Có máy chủ thì dán link TikTok hoặc Lazada sẽ hiện ảnh, tên, giá và tiền hoàn chính xác
     (TikTok qua AccessTrade, Lazada qua Lazada Open API). Cách cài: xem may-chu/HUONG-DAN.md.
     Dán địa chỉ máy chủ vào đây, ví dụ "https://nss-api.ten-ban.workers.dev".
     Để trống = TikTok dùng tiktokLinkMau ở trên (hoặc báo khách nhắn admin). */
  mayChu: "https://nss-api.halehong2003.workers.dev",

  /* Có máy chủ thì web có Đăng nhập bằng Google (lần đầu khách nhập thêm số điện thoại).
     googleClientId: mã "Client ID" tạo ở Google Cloud, dạng ...apps.googleusercontent.com
     (mã này công khai, không phải mật khẩu). Cách tạo: may-chu/HUONG-DAN.md bước 6.
     Phải giống hệt GOOGLE_CLIENT_ID cài trên máy chủ. */
  googleClientId: "487404469021-e6mhchmkmaavdpvdkf511ngj7prmljn2.apps.googleusercontent.com",

  /* true  = khách phải đăng nhập mới lấy được link hoàn tiền (giống sanhoantien)
     false = không bắt buộc, khách chưa đăng nhập thì dùng mã lưu trên máy */
  batBuocDangNhap: true,

  /* ---------- TIỀN HOÀN ----------
     phanTramChiaKhach: bạn chia lại cho khách bao nhiêu % hoa hồng.
     hoaHong: sàn trả hoa hồng khoảng bao nhiêu % giá trị đơn [thấp nhất, cao nhất],
     chỉ dùng để ƯỚC TÍNH tiền hoàn cho khách xem. */
  phanTramChiaKhach: 100, // chia khách 100% hoa hồng (người dùng đổi lại 06/12/2026)
  hoaHong: {
    shopee: [2, 10],
    lazada: [2, 8],
    tiktok: [2, 10],
  },
  rutToiThieu: 50000,

  /* ---------- LIÊN HỆ / NHÓM ---------- */
  // Số thành viên nhóm Facebook (cập nhật khi nhóm đông hơn)
  fbThanhVien: "331,2K",
  lienHe: {
    facebook: "https://www.facebook.com/groups/616762932236833",
    tiktok: "https://www.tiktok.com/@namsandeal98", // kênh Nam Săn Deal; để trống = ẩn nút TikTok
  },
  // Link cho các nút "Nhắn admin" (nút chat tròn, tra cứu, rút tiền, hỗ trợ).
  // Tạm để nhóm Facebook; có Zalo cá nhân hoặc Messenger thì dán link đó vào đây.
  hoTro: "https://www.facebook.com/groups/616762932236833",

  /* ---------- THÔNG BÁO HỆ THỐNG (popup hiện khi khách mở web) ----------
     bat: true = hiện, false = tắt.
     ma: mỗi thông báo một mã. Khách đã đóng thì không hiện lại;
         muốn báo tin MỚI cho mọi người thì đổi sang mã khác (vd "tb-2").
     nut / link: chữ trên nút và chỗ bấm vào (vd "#vi", "#ma-giam-gia" hoặc link Facebook). */
  thongBao: {
    bat: true,
    ma: "vi-tu-dong-12-2026",
    tieuDe: "🎉 Ví hoàn tiền tự động đã ra mắt!",
    noiDung: "Đơn bạn mua qua link hoàn tiền sẽ được cập nhật vào mục Ví, kèm số tiền hoàn của từng đơn. Sàn duyệt đơn xong là bạn rút được về ngân hàng, từ 50.000đ.",
    nut: "Xem Ví của tôi",
    link: "#vi",
  },

  /* ---------- MÃ GIẢM GIÁ ----------
     Mã Shopee được GitHub tự lấy 2 tiếng/lần vào file data/ma-giam-gia.json,
     không cần sửa ở đây.
     Danh sách dưới đây dùng để:
       - Tự thêm mã riêng (Lazada, TikTok, mã độc quyền…): thêm một khối { ... }
         KHÔNG có minhHoa. Mã này luôn hiện và xếp lên đầu.
       - Mã có minhHoa: true chỉ hiện khi chưa tải được mã tự động.
     Mã hết hạn (hetHan) tự ẩn khỏi web. san: "shopee" | "lazada" | "tiktok"
     link (không bắt buộc): bấm Sao chép sẽ mở luôn link này qua link affiliate. */
  maGiamGia: [
    { san: "shopee", giam: "30%", toiDa: "50K", donTu: "80K", moTa: "Giảm 30% cho đơn từ 80K, tối đa 50K", ma: "VIDU30", hetHan: "2026-12-31", daDung: 41, nhan: "Toàn sàn", minhHoa: true },
    { san: "lazada", giam: "40K", toiDa: "", donTu: "200K", moTa: "Giảm 40K cho đơn từ 200K", ma: "VIDU40K", hetHan: "2026-12-25", daDung: 62, nhan: "LazMall", minhHoa: true },
    { san: "tiktok", giam: "20%", toiDa: "100K", donTu: "150K", moTa: "Giảm 20% cho đơn từ 150K, tối đa 100K", ma: "VIDU20", hetHan: "2026-12-20", daDung: 25, nhan: "Shop chọn lọc", minhHoa: true },
    { san: "shopee", giam: "35%", toiDa: "25K", donTu: "20K", moTa: "Giảm 35% cho đơn từ 20K, tối đa 25K", ma: "VIDU35", hetHan: "2026-12-28", daDung: 78, nhan: "Shop nổi bật", minhHoa: true },
    { san: "lazada", giam: "15%", toiDa: "300K", donTu: "500K", moTa: "Giảm 15% cho đơn từ 500K, tối đa 300K", ma: "VIDU15", hetHan: "2026-12-31", daDung: 10, nhan: "Điện tử", minhHoa: true },
    { san: "shopee", giam: "100K", toiDa: "", donTu: "1TR", moTa: "Giảm 100K cho đơn từ 1 triệu", ma: "VIDU100K", hetHan: "2026-12-12", daDung: 90, nhan: "Ngày đôi 12.12", minhHoa: true },
  ],
};
