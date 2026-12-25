# Mèo Nội Gián

Game suy luận ẩn vai bằng tiếng Việt cho 4–10 người trên trình duyệt. Mỗi người dùng một máy tính hoặc điện thoại. Phòng có thể thêm mèo máy để đủ người.

## Chơi trên Mac

Nhấp đúp **Choi Meo Noi Gian.command** trong thư mục game. Nếu máy chủ đã chạy, tệp này mở game trong trình duyệt. Nếu mở máy chủ mới, hãy giữ cửa sổ Terminal đó trong khi chơi. Nhấn Control + C để dừng máy chủ.

1. Chọn mèo, nhập tên rồi bấm **Tạo phòng**. Muốn thử một mình, chọn **Chơi thử với máy**.
2. Kết nối bạn bè vào cùng Wi-Fi. Dùng **Sao chép liên kết** hoặc cho bạn quét QR trong phòng chờ. Nếu đã mở trang game trên cùng máy chủ, chọn **Vào phòng** và nhập mã 5 ký tự.
3. Chủ phòng chọn bản đồ và số nhiệm vụ mỗi thủy thủ, rồi bấm **Bắt đầu**. Khi chưa đủ 4 mèo, **Bắt đầu với bot** sẽ bổ sung mèo máy cho đủ 5. Chủ phòng cũng có thể thêm hoặc mời từng mèo rời phòng trước khi chơi.
4. Khi ván kết thúc, chủ phòng có thể chọn **Chơi tiếp** để quay lại phòng chờ.

Nếu điện thoại không kết nối được, hãy kiểm tra các máy có cùng mạng nội bộ và có thể thấy nhau. Một số mạng Wi-Fi khách chặn kết nối giữa các thiết bị. Địa chỉ localhost chỉ dùng trên máy chạy game. Với máy nhiều card mạng, dùng địa chỉ IP của máy chủ trên mạng Wi-Fi đang chia sẻ, kèm cổng 3000. Cho phép kết nối đến Node.js trên mạng tin cậy nếu macOS hỏi.

## Bản đồ 3D và nhiệm vụ

Mặc định mỗi thủy thủ nhận 4 nhiệm vụ ngẫu nhiên ở **Vịnh San Hô**. Chủ phòng có thể đổi thành 3 hoặc 5 nhiệm vụ trong phòng chờ.

Trình duyệt hỗ trợ WebGL 2 sẽ hiển thị mèo và địa hình 3D. Các máy khác dùng bản đồ nhìn từ trên xuống với cùng tọa độ và luật chơi nên vẫn có thể vào cùng phòng.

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
| Miệng Núi Lửa | 8 | 1 cặp cổng không gian và 2 cặp lỗ cống |

Trên **Boong tàu**, lối giữa nối Kho cá ở đuôi tàu với trạm phát tín hiệu ở mũi tàu. Năm lối ngang cho phép bạn đổi mạn và đi vòng qua các hầm hàng. Chuông gọi họp nằm ở la bàn giữa tàu.

Nhấn **M** hoặc chạm bản đồ nhỏ, chọn **Lối tắt** và chạm một cửa để tự đi đến. Bấm **V** hoặc nút hành động cạnh cửa để đến cửa có cùng chữ cái. Chỉ những cửa bạn được dùng mới có nút và xuất hiện trong danh sách lối tắt.

- Cổng xanh dành cho cả hai phe, hồi sau 16 giây.
- Lỗ cống và hầm tím dành riêng cho nội gián, hồi sau 20 và 24 giây tương ứng.
- Tất cả lối tắt dùng chung thời gian hồi của từng mèo. Cửa mở sau 6 giây đầu của mỗi lượt chơi. Mèo ma không dùng được lối tắt.

Mỗi bản đồ có 16 trò ở 8 trạm. Máy chủ chọn mỗi trạm tối đa một lần cho từng mèo và giữ nguyên loại trò suốt ván. Khi chơi 4 nhiệm vụ, bạn nhận 2 trò ở mỗi cột dưới đây. Tên trạm trong bảng lấy từ Vịnh San Hô.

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

- **Thủy thủ** thắng khi cả đội hoàn tất nhiệm vụ hoặc loại hết nội gián. Mèo ma vẫn có thể hoàn thành nhiệm vụ.
- **Nội gián** có thể tạo sương mù trong 10 giây và ra tay khi đến gần thủy thủ. Viền đỏ cho biết mục tiêu. Phe này thắng khi số nội gián còn sống bằng hoặc nhiều hơn số thủy thủ còn sống. Từ 7 mèo có 2 nội gián.
- **Họp tàu** bằng cách báo dấu vết hoặc đến la bàn ở trung tâm bản đồ để gọi họp. Mỗi mèo có một lần rung chuông mỗi ván. Người sống có tối đa 45 giây để nhắn tin và bỏ một phiếu. Mèo có nhiều phiếu nhất bị loại nếu không hòa và vượt số phiếu bỏ qua. Mèo ma chỉ theo dõi.

| Thao tác | Bàn phím |
| --- | --- |
| Đi lại | WASD hoặc phím mũi tên |
| Mở hoặc đóng bản đồ | M |
| Tăng tốc trong 2,3 giây, hồi sau 14 giây | Phím cách |
| Làm nhiệm vụ, gọi họp | E |
| Báo dấu vết | R |
| Ra tay | Q |
| Tạo sương mù | F |
| Chạy tới chuông và thắp đèn phá sương | G |
| Đi qua cổng, lỗ cống hoặc đường ngầm ở gần | V |
| Đóng bản đồ, dừng di chuyển hoặc hủy nhiệm vụ | Esc |

Trên điện thoại, kéo cần ở góc trái hoặc chạm điểm đến. Chạm tên nhiệm vụ hoặc dấu chấm than để tự đi theo đường chấm trắng và mở nhiệm vụ khi đến nơi. Chạm bản đồ nhỏ để xem toàn cảnh và chọn điểm đến. Chấm xanh là vị trí của bạn, các trạm màu vàng là nhiệm vụ còn lại. Dùng cần hoặc phím di chuyển để đổi hướng bất cứ lúc nào.

## Âm thanh và tầm nhìn

Mở **Cài đặt** ở góc phải để chỉnh **Nhạc nền**, **Hiệu ứng** hoặc tắt tất cả. Khi tắt âm thanh, biểu tượng loa tắt thay cho bánh răng. Trình duyệt ghi nhớ lựa chọn trên máy. Nhạc bắt đầu sau lần tương tác đầu tiên và tạm dừng khi bạn chuyển sang thẻ khác.

Nhạc nhỏ dần khi giải nhiệm vụ và khi cả đội thảo luận. Nhạc nổi rõ hơn khi có sương hoặc cuộc họp chỉ còn 10 giây. Khi nhận vai, gọi họp hoặc kết thúc ván, mỗi bên sẽ nghe âm báo phù hợp.

Vùng ngoài tầm nhìn tối dần theo khoảng cách. Khi có sương, vùng sáng của thủy thủ thu hẹp, nhưng bạn vẫn xem được bản đồ nhỏ và các nút hành động.

Trên cả sáu bản đồ, khi còn hơn 2 giây sương, thủy thủ còn sống có thể nhấn **G** hoặc chọn **Tới đèn** để tự đi tới chuông ở trung tâm. Nếu đã ở gần, chọn **Thắp đèn**. Đứng yên 2 giây để khôi phục tầm nhìn cho cả đội. Di chuyển, bị hạ, mất kết nối hoặc có cuộc họp sẽ ngắt thao tác. Thắp đèn không tiêu hao lượt gọi họp. Một mèo máy đi ngang chuông cũng có thể giúp sau 3 giây đầu.

## Chạy bằng Terminal

Cần Node.js 22+ và npm trên máy chủ. Máy của bạn bè chỉ cần trình duyệt.

```sh
npm ci
npm start
```

Mở [game trên máy chủ](http://localhost:3000). Có thể dùng `PORT=3100 npm start` để đổi cổng. Chạy `npm test` để kiểm tra luật chơi.

Máy chủ Node.js phục vụ giao diện và WebSocket tại /api/play trên cùng cổng. Game dùng bộ nhớ tạm, không cần tài khoản. Tải lại cùng thẻ trình duyệt để trở lại trong khoảng 35 giây kể từ khi máy chủ nhận thấy mất kết nối. Chủ phòng mất kết nối quá 6 giây sẽ được thay bằng một người đang online nếu có. Dừng máy chủ sẽ đóng tất cả các phòng.

## Chơi trên Vercel

Vercel chạy `npm run build` để tạo giao diện tĩnh trong `dist/`, gồm thư viện QR và phông chữ. Máy chủ WebSocket chạy riêng tại `/api/play` với Fluid compute. Từ trang game đã triển khai, gửi liên kết hoặc mã QR để bạn bè tham gia qua Internet.

Dữ liệu phòng hiện nằm trong bộ nhớ của một tiến trình. Nếu Vercel chuyển người chơi sang tiến trình khác hoặc đóng tiến trình, người chơi có thể mất phòng. Với nhóm chơi lâu, dùng máy chủ LAN hoặc một tiến trình Node.js chạy liên tục.

## Nhật ký người chơi

Mở `/admin` trên máy chủ game và nhập khóa quản trị. Bấm **Làm mới** để xem số liệu mới nhất, tìm theo tên hoặc mã và chọn một mèo để xem từng lượt truy cập theo giờ Việt Nam. **Xuất CSV** tải danh sách theo bộ lọc. Trình duyệt giữ khóa trong bộ nhớ đến khi đăng xuất hoặc rời trang.

- **Người chơi** được nhận diện bằng mã ngẫu nhiên trong trình duyệt. Người chưa vào phòng hiện là Khách. Đổi thiết bị hoặc xóa dữ liệu trình duyệt sẽ tạo mã mới. Nhiều người dùng chung một hồ sơ trình duyệt có thể được tính chung.
- **Lượt truy cập** mới bắt đầu sau ít nhất 30 phút không hoạt động. Tải lại trang hay mở thêm thẻ không cộng trùng thời gian. Mất tín hiệu hơn 45 giây thì ngừng tính khoảng gián đoạn.
- **Thời gian mở game** gồm cả trang chủ và phòng chờ. **Thời gian chơi** tính từ khi vào ván, bao gồm họp và kiểm phiếu. Cả hai chỉ tính khi thẻ hiển thị. Số ván là số lượt người tham gia, bỏ qua bot và kết nối lại cùng phiên.
- Tại trang chủ, chọn **Thống kê lượt chơi** để bật hoặc tắt. Khi tắt, game xóa mã trên trình duyệt và giữ lịch sử đã ghi. Game mặc định tắt thống kê nếu trình duyệt báo Do Not Track hoặc Global Privacy Control. Cơ sở dữ liệu thống kê không lưu địa chỉ IP, tin nhắn, mã phòng hoặc khóa nối lại phiên.

### Lưu dữ liệu và truy cập

- **Chạy trên máy** dùng SQLite trong `.data/stats.db`. Chạy `npm run stats:key` để xem khóa cho [trang quản trị cục bộ](http://localhost:3000/admin). Có thể đổi thư mục bằng `STATS_DIR` hoặc tự đặt khóa qua `STATS_ADMIN_KEY`.
- **Vercel** dùng chung cơ sở dữ liệu Turso cho `/api/play` và `/api/stats`. Khi tạo dự án mới, kết nối [Turso trên Vercel Marketplace](https://vercel.com/marketplace/tursocloud/database) và kiểm tra `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`. Đặt `STATS_ADMIN_KEY` là khóa ngẫu nhiên riêng trong biến môi trường nhạy cảm của Production, sau đó triển khai lại. Ứng dụng tự tạo bảng khi kết nối lần đầu. Khi thiếu kết nối, game vẫn chạy nhưng không ghi thống kê.
- Bản production của dự án này dùng khóa riêng. Trên máy đã thiết lập, chạy `pbcopy < .data/stats-key-production` trong thư mục dự án để sao chép khóa vào bảng nhớ tạm. Giữ một bản an toàn trong trình quản lý mật khẩu. Không đưa khóa vào Git, mã giao diện hoặc đường dẫn.

## Tài nguyên

Tranh tiêu đề, boong tàu và Vịnh San Hô được tạo bằng ImageGen. [Mô tả tạo tranh](ART.md). Nhạc nền *Truy đuổi trên vịnh* và các hiệu ứng sử dụng âm thanh tạo bằng Sound. Bản nhạc đã được cắt và nối để phát lặp trong 68 giây. Tiếng bấm và tiếng thưởng được cắt từ `public/art/sounds.wav` và ghép cùng bốn đoạn nhạc báo mới trong `public/art/signals.mp3`. Mô hình 3D dùng Three.js. Giao diện và chế độ dự phòng dùng hình mèo và biểu tượng SVG.
