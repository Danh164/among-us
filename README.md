# Mèo Nội Gián

Game suy luận ẩn vai bằng tiếng Việt cho 4–10 người trên trình duyệt. Mỗi người dùng một máy tính hoặc điện thoại. Phòng có thể thêm mèo máy để đủ người.

## Chơi trên Mac

Nhấp đúp **Choi Meo Noi Gian.command** trong thư mục game. Nếu máy chủ đã chạy, tệp này mở game trong trình duyệt. Nếu mở máy chủ mới, hãy giữ cửa sổ Terminal đó trong khi chơi. Nhấn Control + C để dừng máy chủ.

1. Chọn mèo, nhập tên rồi bấm **Tạo phòng**. Muốn thử một mình, chọn **Chơi thử với máy**.
2. Kết nối bạn bè vào cùng Wi-Fi. Dùng **Sao chép liên kết** hoặc cho bạn quét QR trong phòng chờ. Nếu đã mở trang game trên cùng máy chủ, chọn **Vào phòng** và nhập mã 5 ký tự.
3. Chờ đủ bạn rồi bấm **Bắt đầu**. Khi chưa đủ 4 mèo, **Bắt đầu với bot** sẽ bổ sung mèo máy cho đủ 5. Chủ phòng cũng có thể thêm hoặc mời từng mèo rời phòng trước khi chơi.
4. Khi ván kết thúc, chủ phòng có thể chọn **Chơi tiếp** để quay lại phòng chờ.

Nếu điện thoại không kết nối được, hãy kiểm tra các máy có cùng mạng nội bộ và có thể thấy nhau. Một số mạng Wi-Fi khách chặn kết nối giữa các thiết bị. Địa chỉ localhost chỉ dùng trên máy chạy game. Với máy nhiều card mạng, dùng địa chỉ IP của máy chủ trên mạng Wi-Fi đang chia sẻ, kèm cổng 3000. Cho phép kết nối đến Node.js trên mạng tin cậy nếu macOS hỏi.

## Luật và điều khiển

- **Thủy thủ** làm 3 nhiệm vụ mỗi mèo. Chạm tên nhiệm vụ hoặc dấu chấm than để tự đi tới trạm. Có ba kiểu câu đố gồm chọn số theo thứ tự, xoay mũi tên và lật cặp thẻ. Thắng khi cả đội hoàn tất nhiệm vụ hoặc loại hết nội gián. Mèo ma vẫn có thể hoàn thành nhiệm vụ.
- **Nội gián** có thể tạo sương mù trong 10 giây và ra tay khi đến gần thủy thủ. Viền đỏ cho biết mục tiêu. Phe này thắng khi số nội gián còn sống bằng hoặc nhiều hơn số thủy thủ còn sống. Từ 7 mèo có 2 nội gián.
- **Họp tàu** bằng cách báo dấu vết hoặc đến la bàn giữa tàu để gọi họp. Mỗi mèo có một lần rung chuông mỗi ván. Người sống có tối đa 45 giây để nhắn tin và bỏ một phiếu. Mèo có nhiều phiếu nhất bị loại nếu không hòa và vượt số phiếu bỏ qua. Mèo ma chỉ theo dõi.

| Thao tác | Bàn phím |
| --- | --- |
| Đi lại | WASD hoặc phím mũi tên |
| Làm nhiệm vụ, gọi họp | E |
| Báo dấu vết | R |
| Ra tay | Q |
| Tạo sương mù | F |
| Hủy nhiệm vụ | Esc |

Có thể chạm hoặc nhấp để di chuyển và dùng các nút hành động trên màn hình.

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

Tranh tiêu đề và boong tàu được tạo bằng ImageGen. [Mô tả tạo tranh](ART.md). Hiệu ứng nút và phần thưởng sử dụng các đoạn âm thanh tạo bằng Sound. Các mèo và biểu tượng trong game được vẽ bằng SVG.
