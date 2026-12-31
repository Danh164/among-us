# Ai Là Nội Gián? – Thế Giới Động Vật

Game suy luận ẩn vai bằng tiếng Việt cho 4–10 người trên trình duyệt. Mỗi người dùng một máy tính hoặc điện thoại. Phòng có thể thêm bot để đủ người.

## Chọn nhân vật

Bạn có thể chọn mèo, thỏ, gấu trúc, chó, cáo, heo, chim cánh cụt, gấu nâu, koala, vịt, khỉ hoặc voi. Mèo có thêm 10 màu lông để chọn. Mọi nhân vật đều có cùng tốc độ và tầm tương tác.

Chạm vào chân dung ở trang chủ hoặc ảnh của bạn trong phòng chờ để đổi nhân vật. Mỗi mẫu chỉ dành cho một người trong phòng. Nếu mẫu đã có người dùng, game sẽ chọn một mẫu còn trống. Bạn có thể đổi lại trước khi chủ phòng bắt đầu. Tên mặc định đổi theo nhân vật, còn tên bạn tự nhập sẽ được giữ nguyên.

## Chơi online trên Vercel

Mở [game online](https://among-us-one-azure.vercel.app), tạo phòng rồi gửi liên kết hoặc QR cho bạn bè. Có thể dùng Wi-Fi hoặc mạng di động. Khi đổi mạng, giữ nguyên thẻ trình duyệt để game tự kết nối lại.

Vercel chạy `npm run build` và phục vụ WebSocket ở `/api/play`. Đặt `TURSO_DATABASE_URL` và `TURSO_AUTH_TOKEN` trong môi trường Production, rồi triển khai lại. Máy chủ tự tạo bảng `game_rooms_v1` để đồng bộ các tiến trình. Phòng ngừng cập nhật quá 60 giây sẽ hết hạn và được dọn khi máy chủ xử lý phòng tiếp theo. Không có hai biến này, từng tiến trình chỉ giữ phòng trong bộ nhớ riêng.

## Chơi khác mạng từ Mac

1. Cài Node.js 22 trở lên và chạy `brew install cloudflared` một lần.
2. Nhấp đúp **Choi Online.command**. Game chạy trên cổng nội bộ 3001 và mở một địa chỉ HTTPS công khai tạm thời qua Cloudflare. Nếu trang chưa tải xong, chờ vài giây rồi tải lại.
3. Tạo phòng trên trang HTTPS vừa mở. Gửi **Sao chép liên kết** hoặc QR cho bạn bè dùng Wi-Fi khác hoặc 4G/5G. Mọi người cần dùng chung địa chỉ game. Mã phòng chỉ có hiệu lực trên máy chủ đã tạo phòng.
4. Giữ máy Mac thức và cửa sổ Terminal mở. Control + C dừng chia sẻ và đóng các phòng. Mỗi lần mở lại sẽ có địa chỉ mới. Chỉ chia sẻ với người tin cậy vì ai có liên kết cũng có thể mở game.

## Chơi cùng Wi-Fi trên Mac

Nhấp đúp **Choi Ai La Noi Gian.command** trong thư mục game. Nếu máy chủ đã chạy, tệp này mở game trong trình duyệt. Nếu mở máy chủ mới, hãy giữ cửa sổ Terminal đó trong khi chơi. Nhấn Control + C để dừng máy chủ.

1. Chọn một trong 12 loài bằng mũi tên hoặc chạm chân dung để mở bảng chọn, nhập tên rồi bấm **Tạo phòng**. Chọn **Chơi thử với máy** để chơi cùng 4 bot với vai **Nội gián**, **Thủy thủ** hoặc **Ngẫu nhiên**.
2. Kết nối bạn bè vào cùng Wi-Fi. Dùng **Sao chép liên kết** hoặc cho bạn quét QR trong phòng chờ. Nếu đã mở trang game trên cùng máy chủ, chọn **Vào phòng** và nhập mã 5 ký tự.
3. Chủ phòng chọn bản đồ và số nhiệm vụ mỗi thủy thủ, rồi bấm **Bắt đầu**. Khi chưa đủ 4 người, **Bắt đầu với bot** sẽ bổ sung bot cho đủ 5. Chủ phòng cũng có thể thêm hoặc mời từng người rời phòng trước khi chơi.
4. Khi ván kết thúc, chủ phòng có thể chọn **Chơi tiếp** để quay lại phòng chờ.

Nếu điện thoại không kết nối được, hãy kiểm tra các máy có cùng mạng nội bộ và có thể thấy nhau. Một số mạng Wi-Fi khách chặn kết nối giữa các thiết bị. Địa chỉ localhost chỉ dùng trên máy chạy game. Với máy nhiều card mạng, dùng địa chỉ IP của máy chủ trên mạng Wi-Fi đang chia sẻ, kèm cổng 3000. Cho phép kết nối đến Node.js trên mạng tin cậy nếu macOS hỏi.

## Bản đồ 3D và nhiệm vụ

Chọn **Ngẫu nhiên** để bốc bản đồ chung khi bắt đầu mỗi ván, tránh lặp lại bản đồ vừa chơi. Chủ phòng có thể chỉnh **Hồi chiêu Ra tay** từ 5 đến 60 giây (mặc định 21 giây). Lúc bắt đầu và sau cuộc họp, thời gian chờ tối đa là 12,5 giây.

Mặc định mỗi thủy thủ nhận 4 nhiệm vụ ngẫu nhiên ở **Vịnh San Hô**. Chủ phòng có thể đổi thành 3 hoặc 5 nhiệm vụ trong phòng chờ.

Trình duyệt hỗ trợ WebGL 2 sẽ hiển thị nhân vật và địa hình 3D. Các máy khác dùng bản đồ nhìn từ trên xuống với cùng tọa độ và luật chơi nên vẫn có thể vào cùng phòng.

Mở **Cài đặt** ở góc trên bên phải để đổi **Đồ họa 3D** ngay cả khi đang chơi. Trình duyệt ghi nhớ lựa chọn.

- **Tự động** là mặc định. Game giảm hiệu ứng và độ phân giải khi tốc độ khung hình xuống thấp trong vài giây, rồi tăng lại khi máy chạy ổn định.
- **Cao** ưu tiên độ nét, bóng tiếp xúc, quầng sáng và phản chiếu cảnh vật trên mặt nước.
- **Mượt** giảm độ phân giải, bỏ phản chiếu và các hiệu ứng xử lý toàn màn hình. Chọn chế độ này nếu máy nóng hoặc có hiện tượng giật hình.

Game chuẩn bị cảnh khi hiện vai. Nếu trình duyệt mất kết nối với bộ xử lý đồ họa trong ván, game chuyển sang bản đồ 2D. Khi bật chế độ giảm chuyển động trên thiết bị, mặt nước, ánh sáng và cây cối sẽ đứng yên.

| Bản đồ | Số trạm | Lối tắt |
| --- | --- | --- |
| Vịnh San Hô | 8 | 2 đường ngầm nối các góc đối diện |
| Boong tàu | 8 | 2 cặp lỗ cống nối hai đầu tàu và hai mạn đối diện |
| Trạm Tinh Vân | 8 | 2 cặp cổng không gian và 1 cặp lỗ cống |
| Kênh Ngầm | 8 | 3 cặp lỗ cống |
| Đảo Băng | 8 | 2 cặp cổng không gian và 1 cặp lỗ cống |
| Đầm Sen | 8 | 1 cặp cổng không gian, 1 đường ngầm và 1 cặp lỗ cống |
| Miệng Núi Lửa | 8 | 1 cặp cổng không gian và 2 cặp lỗ cống |

Trên **Boong tàu**, lối giữa nối Kho cá ở đuôi tàu với trạm phát tín hiệu ở mũi tàu. Năm lối ngang cho phép bạn đổi mạn và đi vòng qua các hầm hàng. Chuông gọi họp nằm ở la bàn giữa tàu.

Nhấn **M** hoặc chạm bản đồ nhỏ, chọn **Lối tắt** và chạm một cửa để tự đi đến. Bấm **V** hoặc nút hành động cạnh cửa để đến cửa có cùng chữ cái. Chỉ những cửa bạn được dùng mới có nút và xuất hiện trong danh sách lối tắt.

- Cổng xanh dành cho cả hai phe, hồi sau 16 giây.
- Lỗ cống và hầm tím dành riêng cho nội gián, hồi sau 20 và 24 giây tương ứng.
- Tất cả lối tắt dùng chung thời gian hồi của từng người. Cửa mở sau 6 giây đầu của mỗi lượt chơi. Hồn ma không dùng được lối tắt.

Mỗi bản đồ có 16 trò ở 8 trạm. Máy chủ chọn mỗi trạm tối đa một lần cho từng người và giữ nguyên loại trò suốt ván. Khi chơi 4 nhiệm vụ, bạn nhận 2 trò ở mỗi cột dưới đây. Tên trạm trong bảng lấy từ Vịnh San Hô.

| Trạm | Trò thứ nhất | Trò thứ hai |
| --- | --- | --- |
| Phòng hải đồ | Chạm các số theo thứ tự từ 1 đến 6. | **Vượt đá ngầm** · Lái thuyền từng ô, nhặt hai sao rồi tới cờ. |
| Pháo đài | Xoay cả bốn nòng pháo hướng lên. | **Bắn bia nổi** · Chạm trúng bia đỏ đang đổi chỗ 5 lần. |
| Hải đăng | Nhớ thứ tự đèn sáng rồi nhấn lại. | **Dò sóng** · Chỉnh tần số và biên độ để hai sóng trùng nhau. |
| Chợ cá | Lật thẻ và tìm bốn cặp giống nhau. | **Vớt cá theo mẫu** · Tìm đúng màu và hoa văn của cá qua 3 lượt. |
| Xưởng tàu | Ghép hai đầu dây có cùng ký hiệu. | **Nối ống nước** · Xoay các đoạn ống để nước chảy từ trái sang phải. |
| Nhà bếp | Chốt lửa khi kim đi qua vùng xanh 3 lần. | **Cọ chảo** · Vuốt qua vết cháy hoặc chạm từng vết để làm sạch chảo. |
| Kho báu | Chọn 3 đồng vàng có tổng bằng số cần tìm. | **Mở két vàng** · Tăng hoặc giảm từng số theo gợi ý để mở cả ba chốt. |
| Bến neo | Nhấn nút trái hoặc phải đang sáng để kéo neo. | **Gỡ xích neo** · Đổi chỗ các mỏ neo để xích không còn vắt chéo. |

## Luật và điều khiển

- **Thủy thủ** thắng khi cả đội hoàn tất nhiệm vụ hoặc loại hết nội gián. Hồn ma vẫn có thể hoàn thành nhiệm vụ.
- **Nội gián** có thể tạo sương mù trong 10 giây và ra tay khi đến gần thủy thủ. Giữ H hoặc nút **Giữ xem vai** để xem mục tiêu và thời gian hồi chiêu. Nội gián có thể làm nhiệm vụ ngụy trang mà không tăng tiến độ chung. Phe này thắng khi số nội gián còn sống bằng hoặc nhiều hơn số thủy thủ còn sống. Từ 7 người có 2 nội gián.
- **Họp tàu** bằng cách báo dấu vết hoặc đến la bàn ở trung tâm bản đồ để gọi họp. Mỗi người có một lần rung chuông mỗi ván. Người sống có tối đa 45 giây để nhắn tin và bỏ một phiếu. Người có nhiều phiếu nhất bị loại nếu không hòa và vượt số phiếu bỏ qua. Hồn ma chỉ theo dõi.

| Thao tác | Bàn phím |
| --- | --- |
| Đi lại | WASD hoặc phím mũi tên |
| Mở hoặc đóng bản đồ | M |
| Tăng tốc trong 2,3 giây, hồi sau 14 giây | Phím cách |
| Làm nhiệm vụ, gọi họp | E |
| Báo dấu vết | R |
| Giữ xem vai, thả để ẩn | H |
| Nội gián ra tay, thủy thủ tới nhiệm vụ gần nhất | Q |
| Tạo sương mù | F |
| Chạy tới chuông và thắp đèn phá sương | G |
| Đi qua cổng, lỗ cống hoặc đường ngầm ở gần | V |
| Đóng bản đồ, dừng di chuyển hoặc hủy nhiệm vụ | Esc |

Trên điện thoại, kéo cần ở góc trái hoặc chạm điểm đến. Chạm tên nhiệm vụ hoặc dấu chấm than để tự đi theo đường chấm trắng và mở nhiệm vụ khi đến nơi. Chạm bản đồ nhỏ để xem toàn cảnh và chọn điểm đến. Chấm xanh là vị trí của bạn, các trạm màu vàng là nhiệm vụ còn lại. Dùng cần hoặc phím di chuyển để đổi hướng bất cứ lúc nào.

## Âm thanh và tầm nhìn

Mở **Cài đặt** ở góc phải để chỉnh **Nhạc nền**, **Hiệu ứng** hoặc tắt tất cả. Khi tắt âm thanh, biểu tượng loa tắt thay cho bánh răng. Trình duyệt ghi nhớ lựa chọn trên máy. Nhạc bắt đầu sau lần tương tác đầu tiên và tạm dừng khi bạn chuyển sang thẻ khác.

Nhạc nhỏ dần khi giải nhiệm vụ và khi cả đội thảo luận. Nhạc nổi rõ hơn khi có sương hoặc cuộc họp chỉ còn 10 giây. Khi nhận vai, gọi họp hoặc kết thúc ván, mỗi bên sẽ nghe âm báo phù hợp.

Vùng ngoài tầm nhìn tối dần theo khoảng cách. Khi có sương, vùng sáng của thủy thủ thu hẹp, nhưng bạn vẫn xem được bản đồ nhỏ và các nút hành động.

Trên mọi bản đồ, khi còn hơn 2 giây sương, thủy thủ còn sống có thể nhấn **G** hoặc chọn **Tới đèn** để tự đi tới chuông ở trung tâm. Nếu đã ở gần, chọn **Thắp đèn**. Đứng yên 2 giây để khôi phục tầm nhìn cho cả đội. Di chuyển, bị hạ, mất kết nối hoặc có cuộc họp sẽ ngắt thao tác. Thắp đèn không tiêu hao lượt gọi họp. Một bot đi ngang chuông cũng có thể giúp sau 3 giây đầu.

## Chạy bằng Terminal

Cần Node.js 22+ và npm trên máy chủ. Máy của bạn bè chỉ cần trình duyệt.

```sh
npm ci
npm start
```

Mở [game trên máy chủ](http://localhost:3000). Có thể dùng `PORT=3100 npm start` để đổi cổng. Chạy `npm test` để kiểm tra luật chơi.

Máy chủ Node.js phục vụ giao diện và WebSocket tại /api/play trên cùng cổng. Game dùng bộ nhớ tạm, không cần tài khoản. Tải lại cùng thẻ trình duyệt để trở lại trong khoảng 35 giây kể từ khi máy chủ nhận thấy mất kết nối. Chủ phòng mất kết nối quá 6 giây sẽ được thay bằng một người đang online nếu có. Dừng máy chủ sẽ đóng tất cả các phòng.

## Tài nguyên

Tranh tiêu đề, boong tàu và Vịnh San Hô được tạo bằng ImageGen. [Mô tả tạo tranh](ART.md). Nhạc nền *Truy đuổi trên vịnh* và các hiệu ứng sử dụng âm thanh tạo bằng Sound. Bản nhạc đã được cắt và nối để phát lặp trong 68 giây. Tiếng bấm và tiếng thưởng được cắt từ `public/art/sounds.wav` và ghép cùng bốn đoạn nhạc báo mới trong `public/art/signals.mp3`. Mô hình 3D dùng Three.js. Giao diện và chế độ dự phòng dùng hình nhân vật và biểu tượng SVG.
