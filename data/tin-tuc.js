/* =====================================================================
   CẨM NANG MUA SẮM (mục "Tin tức & bí quyết săn sale")

   Thêm bài mới: chép một khối { ... } rồi sửa nội dung, đặt LÊN ĐẦU danh sách
   (bài đầu danh sách là bài mới nhất, hiện đầu tiên ở trang chủ).
     slug      tên bài trên đường link, chỉ chữ thường không dấu và dấu gạch ngang
     tieuDe    tiêu đề bài
     moTa      1–2 câu tóm tắt, hiện dưới tiêu đề và trong khung "tóm tắt" của bài
     chuyenMuc tên danh mục (dùng để lọc ở trang Blog)
     the       các thẻ của bài, ví dụ ["Shopee Cashback", "Săn Mã Giảm Giá"]
     ghim      true = bài lớn ở mục "Bài viết nổi bật" (chỉ ghim 1 bài)
     noiBat    true = bài nhỏ bên cạnh bài ghim ở mục "Bài viết nổi bật"
     tacGia    người viết (bỏ trống = "Admin NghienSanSale")
     anh       ảnh bìa trong thư mục images/tin-tuc (tỉ lệ 16:9)
     ngay      ngày đăng, dạng năm-tháng-ngày
     noiDung   nội dung bài viết bằng HTML: <h2>, <p>, <ul><li>, <ol><li>, <b>
               Mỗi <h2> thành một dòng trong "Mục lục bài viết".
               {chia} = % hoàn cho khách, {rut} = số tiền rút tối thiểu (lấy từ config.js)
   Lượt xem, lượt thích và bình luận là số thật, do máy chủ (may-chu/worker.js) đếm.
   ===================================================================== */
window.TIN_TUC = [
  {
    slug: "cach-san-ma-giam-gia-shopee-1-trieu-dong",
    tieuDe: "Cách săn mã giảm giá Shopee 1 triệu đồng cực dễ dàng",
    moTa: "Mã giảm 1 triệu của Shopee có rất ít và hết chỉ trong vài giây. Đây là cách chuẩn bị trước, canh đúng giờ và thanh toán thật nhanh để giành được mã, mà vẫn nhận được tiền hoàn.",
    chuyenMuc: "Bí quyết săn sale Shopee",
    the: ["Shopee Cashback", "Săn Mã Giảm Giá", "Kinh Nghiệm Mua Sắm"],
    ghim: true,
    anh: "images/tin-tuc/cach-san-ma-giam-gia-shopee-1-trieu-dong.webp",
    ngay: "2026-06-17",
    noiDung: `
<p>Mã giảm giá 1 triệu đồng (dân săn sale hay gọi là "mã 1tr") là loại mã Shopee chỉ tung ra với số lượng rất ít trong các đợt sale lớn. Mã thường dành cho đơn có giá trị cao và hết sạch chỉ sau vài giây. Muốn giành được, bạn phải chuẩn bị từ trước chứ không thể đợi đến giờ mới vào app.</p>
<h2>1. Biết mã 1 triệu xuất hiện khi nào</h2>
<ul>
  <li><b>Ngày đôi và sale lớn:</b> 9.9, 10.10, 11.11, 12.12 và các đợt sale cuối năm là lúc mã lớn xuất hiện nhiều nhất.</li>
  <li><b>Khung giờ mở mã:</b> mã lớn hay mở vào đầu ngày (0h) và giữa trưa (12h). Lịch cụ thể của từng đợt được Shopee đăng trên trang sự kiện vài ngày trước.</li>
  <li><b>Điều kiện:</b> mã 1 triệu luôn có đơn tối thiểu cao và có thể chỉ áp dụng cho Shopee Mall hoặc một số ngành hàng. Bạn đọc kỹ điều kiện trước khi chọn sản phẩm.</li>
</ul>
<h2>2. Chuẩn bị trước giờ G</h2>
<ol>
  <li>Cập nhật app Shopee lên bản mới nhất và đăng nhập sẵn.</li>
  <li>Chọn trước sản phẩm đủ giá trị đơn tối thiểu. Chỉ thả tim hoặc giữ link, <b>chưa thêm vào giỏ</b>.</li>
  <li>Lưu sẵn địa chỉ nhận hàng và phương thức thanh toán để lúc đặt không phải nhập lại.</li>
  <li>Dùng wifi mạnh hoặc 4G ổn định, đặt đồng hồ điện thoại theo giờ tự động.</li>
</ol>
<h2>3. Lấy link hoàn tiền trước khi thêm vào giỏ</h2>
<p>Khoảng 5–10 phút trước giờ mở mã, bạn dán link sản phẩm vào ô <b>Link sản phẩm</b> trên NghienSanSale, bấm <b>Lấy link hoàn tiền</b> rồi mở bằng app Shopee. Lúc này mới thêm sản phẩm vào giỏ. Làm đúng thứ tự này, bạn vừa dùng được mã giảm giá, vừa nhận lại {chia}% hoa hồng của đơn.</p>
<h2>4. Đến giờ: lưu mã và thanh toán ngay</h2>
<ul>
  <li>Vào trang lưu mã sớm 1–2 phút, bấm <b>Lưu</b> ngay khi nút sáng lên.</li>
  <li>Lưu được mã chưa có nghĩa là chắc chắn dùng được. Mã có giới hạn lượt dùng, ai thanh toán trước thì được trước. Vì vậy lưu xong là vào giỏ, chọn mã và bấm <b>Đặt hàng</b> luôn.</li>
  <li>Nếu báo hết lượt, bạn thử mã nhỏ hơn hoặc chờ khung giờ kế tiếp.</li>
</ul>
<h2>5. Kết hợp thêm để tiết kiệm nhiều hơn</h2>
<p>Cùng với mã giảm của Shopee, một đơn còn dùng được mã của shop và mã miễn phí vận chuyển. Sau khi đơn hoàn tất, tiền hoàn được cộng vào ví NghienSanSale, đủ {rut} là rút về được.</p>
<p><b>Lưu ý:</b> đừng mua thêm món không cần chỉ để đủ đơn tối thiểu. Mã lớn chỉ thật sự có lời khi đó là món bạn đã định mua.</p>
`,
  },
  {
    slug: "cashback-shopee-la-gi",
    tieuDe: "Cashback Shopee là gì? Hướng dẫn nhận hoàn tiền khi mua sắm",
    moTa: "Cashback (hoàn tiền) là khoản tiền bạn nhận lại sau khi mua hàng Shopee qua link giới thiệu. Bài này giải thích tiền từ đâu ra và cách nhận từng bước.",
    chuyenMuc: "Mẹo hoàn tiền & Tiết kiệm",
    the: ["Shopee Cashback", "Tiết Kiệm Chi Phí", "Kinh Nghiệm Mua Sắm"],
    noiBat: true,
    anh: "images/tin-tuc/cashback-shopee-la-gi.webp",
    ngay: "2026-06-15",
    noiDung: `
<p>Bạn mua một món đồ trên Shopee với giá như mọi khi, vài tuần sau nhận lại thêm một khoản tiền. Đó là <b>cashback</b>, hay hoàn tiền. Nghe như quảng cáo, nhưng đây là cách tiếp thị liên kết (affiliate) mà Shopee đang áp dụng công khai.</p>
<h2>Cashback Shopee là gì?</h2>
<p>Cashback là phần tiền được trả lại cho người mua sau khi đơn hàng thành công. Bạn không cần nhập mã hay đổi điểm: chỉ cần mua qua link hoàn tiền, phần còn lại web tự ghi nhận.</p>
<h2>Tiền hoàn từ đâu ra?</h2>
<p>Shopee trả <b>hoa hồng</b> cho người giới thiệu khách tới mua hàng. Khi bạn mua qua link của NghienSanSale, Shopee ghi nhận đơn đó do NghienSanSale giới thiệu và trả hoa hồng cho chúng tôi. Thay vì giữ hết, NghienSanSale <b>chia lại cho bạn {chia}% hoa hồng</b>. Khoản đó chính là tiền hoàn.</p>
<h2>Mua qua link có bị đắt hơn không?</h2>
<p>Không. Giá sản phẩm, mã giảm giá, phí vận chuyển và quyền đổi trả vẫn y như khi bạn tự vào app mua. Hoa hồng do Shopee trả từ chi phí quảng cáo của họ, bạn không phải trả thêm đồng nào.</p>
<h2>Cách nhận hoàn tiền Shopee từng bước</h2>
<ol>
  <li>Trong app Shopee, mở sản phẩm, bấm <b>Chia sẻ → Sao chép liên kết</b>.</li>
  <li>Mở NghienSanSale, dán link vào ô <b>Link sản phẩm</b> rồi bấm <b>Lấy link hoàn tiền</b>.</li>
  <li>Bấm nút mở Shopee, thêm vào giỏ và thanh toán như bình thường.</li>
</ol>
<p><b>Mẹo nhỏ:</b> nếu sản phẩm đã nằm sẵn trong giỏ, hãy xóa đi rồi mới bấm link hoàn tiền, và thanh toán ngay sau khi bấm link. Làm vậy đơn được ghi nhận chắc chắn hơn.</p>
<h2>Bao lâu thì nhận được tiền?</h2>
<ol>
  <li><b>Sau 1–2 ngày:</b> Shopee ghi nhận đơn ở trạng thái tạm tính.</li>
  <li><b>Khi đơn hoàn tất:</b> bạn nhận hàng, hết thời gian đổi trả, Shopee đối soát và duyệt hoa hồng. Bước này thường mất vài tuần.</li>
  <li><b>Rút tiền:</b> tiền hoàn đã duyệt được cộng vào ví, đủ {rut} là rút về MoMo hoặc ngân hàng.</li>
</ol>
<h2>Khi nào đơn không có tiền hoàn?</h2>
<ul>
  <li>Đơn bị hủy, hoặc bạn trả hàng và được hoàn tiền.</li>
  <li>Sản phẩm không tham gia tiếp thị liên kết (web sẽ báo khi bạn dán link).</li>
  <li>Bạn bấm link của người khác sau khi bấm link của NghienSanSale, nên đơn được tính cho người đó.</li>
</ul>
`,
  },
  {
    slug: "top-5-nganh-hang-hoan-tien-shopee-cao-nhat",
    tieuDe: "Top 5 ngành hàng có tỷ lệ hoàn tiền Shopee cao nhất hiện nay",
    moTa: "Cùng số tiền bỏ ra, có ngành hàng được hoàn nhiều hơn hẳn. Xem những nhóm hàng thường có mức hoàn cao, nhóm nào hoàn thấp và cách biết chính xác số tiền được hoàn.",
    chuyenMuc: "Tin tức thương mại điện tử",
    the: ["Shopee Cashback", "Tiết Kiệm Chi Phí"],
    anh: "images/tin-tuc/top-5-nganh-hang-hoan-tien-shopee-cao-nhat.webp",
    ngay: "2026-06-13",
    noiDung: `
<p>Không phải món nào trên Shopee cũng được hoàn tiền như nhau. Mức hoàn phụ thuộc vào hoa hồng Shopee trả cho từng ngành hàng, cộng thêm phần hoa hồng riêng mà nhiều shop trả thêm để được giới thiệu. Dưới đây là những nhóm hàng <b>thường</b> có mức hoàn cao. Mức hoa hồng thay đổi theo từng thời điểm và từng shop, nên bạn xem đây là gợi ý để tham khảo.</p>
<h2>1. Thời trang và phụ kiện thời trang</h2>
<p>Quần áo, giày dép, túi xách, trang sức là nhóm có mức hoa hồng tốt và có rất nhiều shop trả thêm hoa hồng riêng. Đây cũng là nhóm được mua thường xuyên nhất, nên tiền hoàn cộng dồn rất nhanh.</p>
<h2>2. Sắc đẹp và chăm sóc cá nhân</h2>
<p>Mỹ phẩm, đồ dưỡng da, chăm sóc tóc, nước hoa thường có mức hoàn cao, nhất là hàng của các shop Mall đang chạy chương trình tiếp thị liên kết. Nhóm này hay có thêm mã giảm giá của hãng, nên một đơn được giảm cả hai đầu.</p>
<h2>3. Nhà cửa và đời sống</h2>
<p>Đồ gia dụng nhỏ, dụng cụ nhà bếp, đồ trang trí, chăn ga gối là nhóm có mức hoàn khá. Đơn giá vừa phải và hay mua kèm nhiều món nên tổng tiền hoàn mỗi đơn đáng kể.</p>
<h2>4. Đồ dùng mẹ và bé</h2>
<p>Quần áo trẻ em, đồ chơi, đồ dùng cho bé là nhóm được mua đều đặn hằng tháng. Lưu ý: một số mặt hàng như sữa công thức cho trẻ nhỏ có thể không được tính hoa hồng, bạn dán link để kiểm tra trước.</p>
<h2>5. Phụ kiện điện thoại và máy tính</h2>
<p>Ốp lưng, cáp sạc, tai nghe, giá đỡ, chuột, bàn phím có mức hoàn cao hơn nhiều so với bản thân chiếc điện thoại hay máy tính. Nếu bạn mua phụ kiện, đừng quên lấy link hoàn tiền.</p>
<h2>Ngành hàng thường hoàn thấp</h2>
<ul>
  <li><b>Điện thoại, máy tính, đồ điện tử giá cao:</b> tỷ lệ hoa hồng thấp. Bù lại giá trị đơn lớn, nên số tiền hoàn vẫn có thể đáng kể.</li>
  <li><b>Một số sản phẩm không tham gia tiếp thị liên kết:</b> web sẽ báo "Sản phẩm không có hoàn tiền" khi bạn dán link.</li>
</ul>
<h2>Cách biết chính xác mỗi đơn được hoàn bao nhiêu</h2>
<p>Cách nhanh nhất là dán link sản phẩm vào ô <b>Link sản phẩm</b> ở trang chủ NghienSanSale. Web sẽ báo mức hoàn dự kiến cho đúng sản phẩm đó. NghienSanSale chia lại cho bạn {chia}% hoa hồng của mỗi đơn, tiền hoàn đủ {rut} là rút được.</p>
`,
  },
];
