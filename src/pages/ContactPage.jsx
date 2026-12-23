import React, { useState, useEffect } from 'react';
import GlassFolder from '../components/ui/glass-folder-cards';
import ReflectBackground from '../components/lightswind/reflect-background';
import ImageLightbox from '../components/ImageLightbox';
import { categories } from '../data/portfolio';
import './ContactPage.css';

// Đưa các gói chụp lên đầu tiên theo yêu cầu
const shopProducts = [
  {
    id: 'pkg-chup',
    title: 'Gói chụp cơ bản',
    subtitle: 'Phù hợp với các nhu cầu chụp ảnh cá nhân, đời sống, kỷ niệm và concept đơn giản.',
    priceLine: '399.000 🐟 / buổi\nƯu đãi chỉ từ 149.000🐟/h',
    originalPrice: 'Theo giờ chỉ từ 189.000🐟/h',
    image: 'https://res.cloudinary.com/g55oyjhn/image/upload/v1790935995/DSC00990.avif',
    art: 'glacier',
    defaultAlbumId: 'chan-dung',
    pricingDetail: {
      title: 'Bảng Giá & Chi Tiết Dịch Vụ — Chụp Ảnh Cá Nhân / Lifestyle',
      tag: 'Gói trọn buổi: 399.000 🐟 / buổi · Giá theo giờ: Gốc 189.000🐟/h → Ưu đãi 149.000🐟/h',
      items: [
        'Thời gian chụp: 01 buổi chụp thoải mái (~4 tiếng) hoặc book linh hoạt theo giờ.',
        'Địa điểm: Quán cafe, công viên, đường phố Sài Gòn theo concept yêu thích.',
        'Hỗ trợ bắt khoảnh khắc: Chỉ dẫn tạo dáng theo tính cách Từng Mẫu, Hướng dẫn tạo dáng theo phong cách nhân vật (Cos), tôn nét đẹp riêng của bạn.',
        'Bàn giao: Toàn bộ file gốc độ phân giải cao + 15 đến 20 ảnh blend màu chỉnh sửa theo yêu cầu.',
        '🎁 CHÍNH SÁCH ƯU ĐÃI THEO GIỜ: Giá tiêu chuẩn 189.000🐟/h. ĐẶC BIỆT: Giảm ngay còn 149.000🐟/h khi khách hàng đồng ý hỗ trợ photo toàn quyền sử dụng hình ảnh buổi chụp để quảng bá trên mạng xã hội & portfolio cá nhân.',
      ],
      note: 'Phù hợp: Tả thực, Chân dung nghệ thuật, Kỷ niệm ngày lễ, Sinh nhật, Couple tình cảm, Ảnh đời thường aesthetic.',
    },
    masterText: {
      headline: 'Chân Dung & Đời Sống — Lưu Giữ Những Khoảnh Khắc Nguyên Bản',
      lead: 'Vẻ đẹp chân thật nhất là vẻ đẹp khi bạn là chính mình: tự do, an nhiên và tràn đầy cảm xúc.',
      sections: [
        {
          title: '01 / NẮM BẮT KHOẢNH KHẮC THẬT (CANDID MOMENTS)',
          content:
            'Thay vì những tư thế tạo dáng rập khuôn cứng nhắc, chúng tôi tạo không khí trò chuyện gần gũi để bắt trọn những nụ cười bất chợt, ánh mắt dịu dàng và những chuyển động tự nhiên nhất của bạn.',
        },
        {
          title: '02 / CHẤT MÀU PHIM TRẦM ẤM & HOÀI NIỆM',
          content:
            'Tone màu được lấy cảm hứng từ phim nhựa analog: độ hạt grain mịn màng, vùng sáng mềm mại và sắc xanh hoài niệm, tạo cảm giác bền vững cùng thời gian.',
        },
        {
          title: '03 / TRỌN VẸN KỶ NIỆM',
          content:
            'Từng bức ảnh sau buổi chụp là một lát cắt ký ức được nâng niu, sẵn sàng để in album photobook hoặc lưu giữ trong thư viện cá nhân.',
        },
      ],
    },
  },
  {
    id: 'pkg-theo-yeu-cau',
    title: 'Gói chụp theo yêu cầu',
    subtitle: 'Dành cho các yêu cầu chụp ảnh có concept, kế hoạch hoặc quy mô riêng.',
    originalPrice: 'Theo giờ chỉ từ 259.000🐟/h',
    priceLine: 'Ưu đãi chỉ từ 209.000🐟/h',
    image: 'https://res.cloudinary.com/g55oyjhn/image/upload/v1788545041/Still_2026-09-05_010136_1.3.1.jpg',
    art: 'aurora',
    defaultAlbumId: 'ky-yeu',
    pricingDetail: {
      title: 'Bảng Giá & Quy Trình — Concept Theo Yêu Cầu',
      tag: 'Tùy biến dự án · Từ 499.000🐟/buổi · Theo giờ: Gốc 259.000🐟/h → Ưu đãi 209.000🐟/h',
      items: [
        'Xây dựng Concept riêng: Trao đổi phong cách, bảng màu (color palette), trang phục và đạo cụ phù hợp.',
        'Chọn lọc địa điểm & bối cảnh đặc biệt: Studio chuyên nghiệp, ngoại cảnh thiên nhiên, kiến trúc độc đáo.',
        'Chăm chút từng khung hình: Đo sáng chính xác, định hình mood & tone theo chuẩn Lookbook quốc tế.',
        'Hậu kỳ chuyên sâu: Retouch tỉ mỉ từng chi tiết da (high-end frequency separation), căn chỉnh phom dáng tự nhiên.',
        '🎁 CHÍNH SÁCH ƯU ĐÃI: Giá gốc từ 499.000🐟/buổi. ĐẶC BIỆT: Ưu đãi theo giờ chỉ từ 209.000🐟/h khi trao đổi concept sớm hoặc đồng ý hỗ trợ photo sử dụng hình ảnh quảng bá.',
      ],
      note: 'Phù hợp: Thời trang (Fashion Lookbook), Kỷ yếu concept cao cấp, Brand Ambassador, Profile doanh nhân.',
    },
    masterText: {
      headline: 'Concept & Nghệ Thuật Tạo Hình — Tuyên Ngôn Cá Tính Độc Bản',
      lead: 'Mỗi dự án concept là một công trình nghệ thuật thị giác độc lập được may đo riêng cho từng câu chuyện thương hiệu.',
      sections: [
        {
          title: '01 / TƯ DUY NGHỆ THUẬT & ĐỊNH HƯỚNG CONCEPT',
          content:
            'Từ ý tưởng sơ khai, chúng tôi cùng bạn phát triển moodboard hoàn chỉnh: từ ánh sáng tương phản cao (chiaroscuro), sắc thái avant-garde đến sự tối giản tinh tế của phong cách Scandinavian.',
        },
        {
          title: '02 / KỸ THUẬT RETOUCH CHUYÊN SÂU',
          content:
            'Áp dụng quy trình xử lý da chuyên nghiệp (Dodge & Burn, Frequency Separation), giữ nguyên vân da tự nhiên và làm nổi bật chất liệu vải, trang sức một cách sắc nét nhất.',
        },
        {
          title: '03 / BẢN SẮC KHÁC BIỆT',
          content:
            'Kết quả mang lại không chỉ là bộ ảnh đẹp, mà là một tài sản hình ảnh có giá trị truyền thông và khẳng định vị thế thương hiệu cá nhân của bạn.',
        },
      ],
    },
  },
  {
    id: 'pkg-video',
    title: 'Gói quay video',
    subtitle: 'Phù hợp với quay content, review, cá nhân và các nhu cầu quay đơn giản.',
    priceLine: '299.000 🐟 / buổi',
    image: 'https://res.cloudinary.com/g55oyjhn/image/upload/v1786775685/Tiktok.webp',
    art: 'ember',
    defaultAlbumId: 'tiec-bai-bien-cos',
    pricingDetail: {
      title: 'Bảng Giá & Chi Tiết Dịch Vụ — Quay Video',
      tag: 'Gói cơ bản · 299.000 🐟 / buổi',
      items: [
        'Thời gian làm việc: 01 buổi (2 - 3 tiếng) linh hoạt theo địa điểm chỉ định.',
        'Thiết bị: Camera chất lượng cao 4K / Full HD, mic thu âm không dây chống ồn.',
        'Hỗ trợ trong buổi quay: Tư vấn góc máy, hướng dẫn cử chỉ/tạo dáng, chọn bối cảnh sáng đẹp.',
        'Sản phẩm bàn giao: 02 - 04 video ngắn hoàn chỉnh (đã dựng, căn màu, âm thanh cơ bản) hoặc toàn bộ raw footage.',
      ],
      note: 'Phù hợp: Content Creator, Reviewer, Shop Online, TikToker, cá nhân xây kênh.',
    },
    masterText: {
      headline: 'Master Storytelling — Video Ngắn Chạm Cảm Xúc',
      lead: 'Trong kỷ nguyên số, một thước phim 30 giây đủ sức truyền tải trọn vẹn phong cách sống và dấu ấn cá nhân của bạn.',
      sections: [
        {
          title: '01 / ĐỊNH HƯỚNG TẦNG HÌNH ẢNH (VISUAL IDENTITY)',
          content:
            'Mỗi khung hình không chỉ đơn thuần là ghi hình, mà là sự cân nhắc tỉ mỉ về nguồn sáng, bố cục đường dẫn và nhịp điệu chuyển động. Chúng tôi kết hợp các góc máy cận và trung để làm nổi bật thần thái tự nhiên nhất.',
        },
        {
          title: '02 / XỬ LÝ HẬU KỲ CHUYÊN NGHIỆP',
          content:
            'Quy trình dựng nhịp theo tiết tấu âm thanh, xử lý dynamic zoom tinh tế và phân giải màu cinematic giúp video của bạn nổi bật giữa dòng tin tức mạng xã hội.',
        },
        {
          title: '03 / TỐI ƯU ĐA NỀN TẢNG',
          content:
            'Tỷ lệ khung hình chuẩn 9:16 cho Reels / TikTok / Shorts với bitrate sắc nét, đảm bảo không bị suy giảm chất lượng khi đăng tải.',
        },
      ],
    },
  },
  {
    id: 'pkg-cinematic',
    title: 'Gói Cinematic',
    subtitle: 'Dành cho các sản phẩm video cần lên ý tưởng, quay và hậu kỳ theo yêu cầu.',
    priceLine: 'Từ 1.899.000 🐟',
    image: 'https://res.cloudinary.com/g55oyjhn/image/upload/v1790936046/DSC01094.avif',
    art: 'dusk',
    defaultAlbumId: 'vincom-mall-cos',
    pricingDetail: {
      title: 'Bảng Giá & Quy Trình — Cinematic Project',
      tag: 'Dự án sản xuất · Từ 1.899.000 🐟',
      items: [
        'Họp ý tưởng & Moodboard: Thảo luận concept, xây dựng kịch bản phân cảnh (storyboard chi tiết).',
        'Thiết bị điện ảnh: Ống kính prime/cinema, hệ thống gimbal ổn định, đèn studio setup ánh sáng chuyên sâu.',
        'Color Grading chuẩn Hollywood: Phối màu theo tông LUT độc quyền, tách lớp màu da và background.',
        'Sound Design & Sound Effects: Phối hợp nhạc nền có bản quyền và hiệu ứng âm thanh môi trường sống động.',
      ],
      note: 'Phù hợp: Fashion film, MV ca nhạc, Video thương hiệu cá nhân, Phim ngắn nghệ thuật, Brand Story.',
    },
    masterText: {
      headline: 'Điện Ảnh Hóa Từng Khung Hình — Nghệ Thuật Kể Chuyện Bằng Ánh Sáng',
      lead: 'Không chỉ là quay phim, đây là sự hòa quyện giữa ngôn ngữ điện ảnh, tâm lý nhân vật và triết lý thẩm mỹ đương đại.',
      sections: [
        {
          title: '01 / NGÔN NGỮ ĐIỆN ẢNH & NHỊP ĐIỆU CẢM XÚC',
          content:
            'Mỗi chuyển động của máy quay (camera movement) đều mang một ý đồ biểu đạt: những cú tracking tĩnh lặng, tilt-up kiêu hãnh hay góc nghiêng dutch-angle nội tâm. Tất cả phục vụ cho thông điệp cốt lõi của bạn.',
        },
        {
          title: '02 / NGHỆ THUẬT COLOR GRADING ĐA LỚP',
          content:
            'Màu sắc là linh hồn của Cinematic. Chúng tôi sử dụng bảng màu điện ảnh với độ sâu tương phản mềm, giữ trọn sắc thái da tự nhiên và làm nổi bật chiều sâu không gian ba chiều.',
        },
        {
          title: '03 / HOÀN THIỆN ĐẦU RA 4K DCI',
          content:
            'Master xuất file chuẩn DCI 4K HDR, sẵn sàng trình chiếu sự kiện, màn hình lớn cũng như truyền thông cao cấp trên mọi nền tảng kỹ thuật số.',
        },
      ],
    },
  },
];

const serviceTerms = [
  {
    title: 'ĐẶT CỌC VÀ THANH TOÁN',
    items: [
      'Khách hàng vui lòng đặt cọc 50% tổng giá trị dịch vụ để xác nhận và giữ lịch.',
      'Lịch chụp/quay chỉ được xác nhận sau khi Photographer nhận được tiền cọc.',
      'Tiền cọc không được hoàn lại trong trường hợp Khách hàng chủ động hủy lịch, trừ các trường hợp bất khả kháng hoặc thỏa thuận khác giữa hai bên.',
      'Phần chi phí còn lại được thanh toán sau khi Photographer hoàn thành và bàn giao sản phẩm theo thỏa thuận.',
      'Mọi chi phí phát sinh ngoài phạm vi gói dịch vụ ban đầu phải được thông báo và thống nhất trước khi thực hiện.',
    ],
  },
  {
    title: 'DỜI LỊCH VÀ HỦY LỊCH',
    items: [
      'Khách hàng được hỗ trợ thay đổi lịch miễn phí 01 lần nếu thông báo trước tối thiểu 07 ngày so với lịch đã xác nhận.',
      'Các lần thay đổi lịch tiếp theo có thể phát sinh phụ phí tùy theo tình hình thực tế và thỏa thuận giữa hai bên.',
      'Lịch mới phụ thuộc vào thời gian trống của Photographer.',
      'Trong trường hợp bất khả kháng như thời tiết không thuận lợi, thiên tai, sự cố sức khỏe hoặc các tình huống khách quan khác khiến buổi chụp/quay không thể diễn ra, hai bên sẽ ưu tiên hỗ trợ dời lịch mà không phát sinh phí.',
      'Trường hợp Photographer không thể thực hiện dịch vụ và không thể bố trí lịch thay thế phù hợp, Photographer có trách nhiệm hoàn lại khoản tiền Khách hàng đã thanh toán cho phần dịch vụ chưa thực hiện.',
      'Nếu Khách hàng chủ động hủy dịch vụ, việc xử lý tiền cọc và các khoản chi phí đã phát sinh sẽ được thực hiện theo thỏa thuận giữa hai bên và quy định pháp luật hiện hành.',
    ],
  },
  {
    title: 'SẢN PHẨM BÀN GIAO VÀ CHỈNH SỬA',
    items: [
      '3.1. Sản phẩm bàn giao',
      'Ảnh xem và lựa chọn (nếu có) sẽ được gửi trong vòng 72 giờ kể từ khi kết thúc buổi chụp.',
      'Ảnh hoàn thiện được bàn giao theo thời gian đã thống nhất trong gói dịch vụ, tính từ thời điểm Khách hàng hoàn tất việc lựa chọn ảnh.',
      'Đối với dịch vụ Videography và Cinematic, thời gian bàn giao video được thỏa thuận riêng tùy theo độ dài và mức độ phức tạp của sản phẩm.',
      'Sản phẩm mặc định được bàn giao dưới định dạng JPG đối với ảnh và MP4 đối với video, trừ khi có thỏa thuận khác.',
      'File RAW, footage gốc và file dự án hậu kỳ không nằm trong sản phẩm bàn giao mặc định.',
      'Số lượng sản phẩm bàn giao được xác định theo phạm vi của từng gói dịch vụ đã thống nhất.',
      '3.2. Chỉnh sửa',
      'Photographer hỗ trợ tối đa 03 lần chỉnh sửa đối với sản phẩm đã bàn giao, trong phạm vi Concept/Style ban đầu.',
      'Chỉnh sửa được hiểu là những thay đổi về màu sắc, ánh sáng, bố cục hoặc các chi tiết phù hợp với định hướng đã thống nhất.',
      'Các yêu cầu thay đổi Concept/Style, dựng lại video, chỉnh sửa chuyên sâu hoặc phát sinh ngoài phạm vi ban đầu sẽ được báo giá riêng.',
      'Khách hàng vui lòng tổng hợp yêu cầu chỉnh sửa trong từng lần phản hồi để đảm bảo tiến độ xử lý.',
    ],
  },
  {
    title: 'BẢN QUYỀN VÀ QUYỀN SỬ DỤNG HÌNH ẢNH',
    items: [
      'Photographer là tác giả của các tác phẩm hình ảnh do mình trực tiếp sáng tạo và thực hiện, được bảo hộ theo quy định pháp luật về sở hữu trí tuệ.',
      'Khách hàng được quyền sử dụng sản phẩm đã bàn giao cho các mục đích cá nhân và truyền thông cá nhân.',
      'Khách hàng không được sử dụng sản phẩm cho mục đích thương mại, chuyển nhượng hoặc cấp quyền sử dụng cho bên thứ ba khi chưa có sự đồng ý của Photographer, trừ trường hợp pháp luật có quy định khác.',
      'Quyền sử dụng sản phẩm của Khách hàng không đồng nghĩa với việc chuyển giao quyền tác giả hoặc các quyền sở hữu trí tuệ của Photographer.',
      'Photographer không tự ý sử dụng hình ảnh của Khách hàng cho mục đích quảng bá nếu chưa có sự đồng ý phù hợp từ Khách hàng.',
      '4.1. Chính sách quyền hình ảnh quảng bá và ưu đãi dịch vụ',
      'Khách hàng được lựa chọn một trong hai hình thức sử dụng dịch vụ:',
      'Private Session – Bảo mật hình ảnh',
      '• Khách hàng không đồng ý cho Photographer sử dụng, đăng tải hoặc khai thác hình ảnh từ buổi chụp/quay vào mục đích quảng bá, truyền thông và xây dựng portfolio.',
      '• Photographer có trách nhiệm tôn trọng quyền riêng tư và không công khai hình ảnh khi chưa có sự đồng ý của Khách hàng.',
      'Portfolio Session – Đồng hành quảng bá',
      '• Khách hàng tự nguyện đồng ý cho phép Photographer sử dụng những hình ảnh đã được hai bên thống nhất để đăng tải trên mạng xã hội, portfolio và các nền tảng quảng bá dịch vụ.',
      '• Phạm vi và mục đích sử dụng hình ảnh cần được xác nhận trước khi thực hiện dịch vụ.',
      '• Mức giá ưu đãi tương ứng được quy định tại bảng giá dịch vụ hiện hành.',
      'Việc đồng ý sử dụng hình ảnh quảng bá là hoàn toàn tự nguyện và không đồng nghĩa với việc Khách hàng chuyển giao quyền sở hữu hoặc các quyền cá nhân đối với hình ảnh của mình.',
      'Đối với hình ảnh có nhiều người, người đồng ý cần có quyền phù hợp để cho phép sử dụng hình ảnh của những người xuất hiện trong ảnh. Trường hợp người được chụp chưa thành niên, cần có sự đồng ý của người đại diện phù hợp theo quy định pháp luật.',
    ],
  },
  {
    title: 'TÁC PHONG VÀ THỜI GIAN LÀM VIỆC',
    items: [
      'Thời gian chụp/quay được tính từ thời điểm bắt đầu đã thống nhất trong lịch hẹn.',
      'Khách hàng có trách nhiệm có mặt đúng giờ để đảm bảo tiến độ công việc.',
      'Trường hợp Khách hàng đến muộn, thời gian chụp/quay vẫn được tính theo lịch đã xác nhận, trừ khi hai bên có thỏa thuận khác.',
      'Nếu Khách hàng đến muộn quá 60 phút mà không có thông báo hoặc không thể liên hệ, Photographer có quyền xem xét hủy buổi chụp. Việc xử lý tiền cọc thực hiện theo thỏa thuận hủy lịch và quy định pháp luật hiện hành.',
      'Thời gian phát sinh ngoài thời lượng gói dịch vụ sẽ được tính phụ phí theo bảng giá hiện hành và cần có sự đồng thuận của Khách hàng.',
      'Khách hàng có trách nhiệm chuẩn bị trang phục, phụ kiện, địa điểm và các nội dung liên quan theo thỏa thuận trước buổi chụp/quay.',
    ],
  },
  {
    title: 'LƯU TRỮ VÀ BẢO QUẢN DỮ LIỆU',
    items: [
      'Toàn bộ sản phẩm hoàn thiện được lưu trữ trong vòng 60 ngày kể từ ngày bàn giao cuối cùng.',
      'Sau thời gian lưu trữ, Photographer không có nghĩa vụ tiếp tục duy trì dữ liệu và không chịu trách nhiệm đối với các trường hợp mất mát phát sinh sau thời hạn này, trừ trường hợp pháp luật có quy định khác.',
      'Khách hàng có trách nhiệm tải xuống và tự sao lưu sản phẩm sau khi nhận bàn giao.',
      'Khách hàng nên kiểm tra đầy đủ sản phẩm ngay sau khi nhận để kịp thời thông báo nếu có lỗi kỹ thuật hoặc thiếu sót.',
      'Đối với những dữ liệu cần bảo mật hoặc có yêu cầu xóa riêng, hai bên sẽ thống nhất phương án xử lý phù hợp.',
    ],
  },
  {
    title: 'TRÁCH NHIỆM VÀ CÁC TRƯỜNG HỢP PHÁT SINH',
    items: [
      '7.1. Trách nhiệm của Photographer',
      'Thực hiện dịch vụ với sự cẩn thận, chuyên môn và chất lượng phù hợp với phạm vi gói đã thỏa thuận.',
      'Chủ động chuẩn bị thiết bị và các công cụ cần thiết phục vụ công việc.',
      'Thông báo cho Khách hàng khi có sự cố ảnh hưởng đến tiến độ hoặc chất lượng sản phẩm.',
      'Bảo mật thông tin và tôn trọng quyền riêng tư của Khách hàng theo thỏa thuận.',
      '7.2. Trách nhiệm của Khách hàng',
      'Cung cấp thông tin, Concept, địa điểm và các yêu cầu cần thiết trước buổi chụp/quay.',
      'Có mặt đúng thời gian và phối hợp trong quá trình thực hiện dịch vụ.',
      'Thanh toán đầy đủ các khoản chi phí theo thỏa thuận.',
      'Đảm bảo có quyền sử dụng hoặc cho phép sử dụng các địa điểm, đạo cụ và tài liệu do mình cung cấp.',
      '7.3. Chi phí phát sinh',
      'Các chi phí như vé vào cửa, thuê địa điểm, trang phục, đạo cụ, di chuyển xa và các khoản phát sinh khác không nằm trong giá dịch vụ mặc định.',
      'Mọi khoản phát sinh cần được thông báo và thống nhất với Khách hàng trước khi thực hiện.',
      '7.4. Sự cố và trường hợp ngoài ý muốn',
      'Trong trường hợp xảy ra sự cố kỹ thuật, hư hỏng thiết bị, mất dữ liệu hoặc tình huống khách quan ảnh hưởng đến chất lượng và tiến độ sản phẩm, hai bên sẽ trao đổi để thống nhất phương án khắc phục phù hợp.',
      'Photographer có trách nhiệm chủ động thực hiện các biện pháp hợp lý nhằm hạn chế thiệt hại và đảm bảo quyền lợi của Khách hàng.',
      'Việc xử lý các trường hợp không thể hoàn thành dịch vụ sẽ được căn cứ vào mức độ công việc đã thực hiện, chi phí thực tế và thỏa thuận giữa hai bên, phù hợp với quy định pháp luật.',
    ],
  },
  {
    title: 'XÁC NHẬN ĐIỀU KHOẢN',
    items: [
      'Khách hàng có trách nhiệm đọc và tìm hiểu các điều khoản trước khi xác nhận sử dụng dịch vụ.',
      'Việc đặt cọc và xác nhận lịch được xem là sự đồng thuận đối với các nội dung dịch vụ đã được hai bên thống nhất, trong phạm vi pháp luật cho phép.',
      'Các thỏa thuận riêng về Concept, thời gian, sản phẩm bàn giao, chi phí và quyền sử dụng hình ảnh (nếu có) cần được xác nhận rõ ràng giữa hai bên.',
      'Mọi thay đổi hoặc bổ sung điều khoản cần được hai bên thống nhất.',
    ],
  },
];

const ContactPage = ({ theme = 'light', onCategorySelect }) => {
  // activeModal: { type: 'pricing' | 'master', product }
  const [activeModal, setActiveModal] = useState(null);
  // previewImage: { src, alt } | null
  const [previewImage, setPreviewImage] = useState(null);
  // Delay nội dung nặng để GooeyNav animation chạy xong trước (~650ms)
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setReady(true), 650);
    return () => clearTimeout(t);
  }, []);

  const handleContact = (product) => {
    window.open('https://zalo.me/0348007036', '_blank', 'noopener,noreferrer');
  };

  const isDark = theme === 'dark';
  const folderTone = isDark ? 'dark' : 'light';

  // Hiển thị giá trên mặt trước của Folder
  const renderFolderMeta = (product) => {
    if (product.id === 'pkg-chup') {
      return (
        <span style={{ display: 'flex', flexDirection: 'column', gap: '2px', alignItems: 'flex-start' }}>
          <span>399.000 🐟 / buổi</span>
          <span style={{ textDecoration: 'line-through', opacity: 0.5, fontSize: '11px', lineHeight: 1.1 }}>
            Theo giờ chỉ từ 189.000🐟/h
          </span>
          <span>Ưu đãi chỉ từ 149.000🐟/h</span>
        </span>
      );
    }
    if (product.id === 'pkg-theo-yeu-cau') {
      return (
        <span style={{ display: 'flex', flexDirection: 'column', gap: '2px', alignItems: 'flex-start' }}>
          <span>Từ 499.000🐟/buổi</span>
          <span style={{ textDecoration: 'line-through', opacity: 0.5, fontSize: '11px', lineHeight: 1.1 }}>
            Theo giờ chỉ từ 259.000🐟/h
          </span>
          <span>Ưu đãi chỉ từ 209.000🐟/h</span>
        </span>
      );
    }
    return <span>{product.priceLine}</span>;
  };

  // Hiển thị giá trên nút Bảng giá
  const renderPriceTag = (product) => {
    if (product.id === 'pkg-chup') {
      return (
        <span className="contact-folder-price-tag" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', lineHeight: 1.35, gap: '2px' }}>
          <span>399.000 🐟 / buổi</span>
          <span style={{ textDecoration: 'line-through', opacity: 0.6, fontSize: '11px', lineHeight: 1.1 }}>
            Theo giờ chỉ từ 189.000🐟/h
          </span>
          <span>Ưu đãi chỉ từ 149.000🐟/h</span>
        </span>
      );
    }
    if (product.id === 'pkg-theo-yeu-cau') {
      return (
        <span className="contact-folder-price-tag" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', lineHeight: 1.35, gap: '2px' }}>
          <span>Từ 499.000🐟/buổi</span>
          <span style={{ textDecoration: 'line-through', opacity: 0.6, fontSize: '11px', lineHeight: 1.1 }}>
            Theo giờ chỉ từ 259.000🐟/h
          </span>
          <span>Ưu đãi chỉ từ 209.000🐟/h</span>
        </span>
      );
    }
    return (
      <span className="contact-folder-price-tag" style={{ whiteSpace: "pre-line", textAlign: "right", lineHeight: 1.35 }}>
        {product.priceLine}
      </span>
    );
  };

  // Hiển thị giá trong popup Modal
  const renderModalPrice = (product) => {
    if (product.id === 'pkg-chup') {
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
          <span className="contact-modal-price" style={{ fontSize: '15px' }}>399.000 🐟 / buổi</span>
          <span style={{ textDecoration: 'line-through', opacity: 0.5, fontSize: '13px', lineHeight: 1.2 }}>
            Theo giờ chỉ từ 189.000🐟/h
          </span>
          <span className="contact-modal-price" style={{ fontSize: '16px' }}>Ưu đãi chỉ từ 149.000🐟/h</span>
        </div>
      );
    }
    if (product.id === 'pkg-theo-yeu-cau') {
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
          <span className="contact-modal-price" style={{ fontSize: '15px' }}>Từ 499.000🐟/buổi</span>
          <span style={{ textDecoration: 'line-through', opacity: 0.5, fontSize: '13px', lineHeight: 1.2 }}>
            Theo giờ chỉ từ 259.000🐟/h
          </span>
          <span className="contact-modal-price" style={{ fontSize: '16px' }}>Ưu đãi chỉ từ 209.000🐟/h</span>
        </div>
      );
    }
    return (
      <span className="contact-modal-price" style={{ whiteSpace: "pre-line", lineHeight: 1.4 }}>
        {product.priceLine}
      </span>
    );
  };

  const handleSheetSelect = (product, fileIndex) => {
    if (fileIndex === 0) {
      // (1) Mở trực tiếp ảnh mẫu gắn kèm của gói
      setPreviewImage({
        src: product.image,
        alt: `${product.title} - Ảnh mẫu`,
      });
    } else if (fileIndex === 1) {
      setActiveModal({ type: 'pricing', product });
    } else {
      setActiveModal({ type: 'master', product });
    }
  };

  return (
    <div className="contact-page">
      {/* Lightbox xem ảnh mẫu trực tiếp khi bấm vào mục 1 */}
      {previewImage && (
        <ImageLightbox
          src={previewImage.src}
          alt={previewImage.alt}
          onClose={() => setPreviewImage(null)}
        />
      )}

      {/* 2. PRICING & SERVICES MODAL */}
      {activeModal && activeModal.type === 'pricing' && (
        <div className="contact-modal-overlay" onClick={() => setActiveModal(null)}>
          <div className="contact-modal-card contact-modal-card--pricing" onClick={(e) => e.stopPropagation()}>
            {/* Lớp ReflectBackground gợn sóng tinh tế, nhẹ nhàng */}
            <div className="contact-subtle-reflect-bg" aria-hidden="true">
              <ReflectBackground backdropBlurAmount="2xl" />
            </div>

            <button className="contact-modal-close" onClick={() => setActiveModal(null)}>
              ← ĐÓNG
            </button>
            <div className="contact-pricing-modal-body">
              <span className="contact-pricing-badge">{activeModal.product.pricingDetail.tag}</span>
              <h2 className="contact-pricing-title">{activeModal.product.pricingDetail.title}</h2>
              <ul className="contact-pricing-list">
                {activeModal.product.pricingDetail.items.map((item, idx) => (
                  <li key={idx} className="contact-pricing-item">
                    <span className="contact-pricing-check">✓</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <div className="contact-pricing-note">
                <strong>Ghi chú:</strong> {activeModal.product.pricingDetail.note}
              </div>
              <div className="contact-modal-purchase" style={{ marginTop: 24 }}>
                {renderModalPrice(activeModal.product)}
                <button className="contact-modal-btn" onClick={() => handleContact(activeModal.product)}>
                  TƯ VẤN & BÁO GIÁ ZALO
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. MASTER EDITORIAL MODAL */}
      {activeModal && activeModal.type === 'master' && (
        <div className="contact-modal-overlay" onClick={() => setActiveModal(null)}>
          <div className="contact-modal-card contact-modal-card--master" onClick={(e) => e.stopPropagation()}>
            {/* Lớp ReflectBackground nhẹ nhàng, thanh lịch dưới nền giấy mỹ thuật */}
            <div className="contact-subtle-reflect-bg contact-subtle-reflect-bg--master" aria-hidden="true">
              <ReflectBackground backdropBlurAmount="3xl" />
            </div>

            {/* Nếp gấp gập góc tài liệu designer (Dog-ear folded corner) */}
            <div className="contact-document-fold" aria-hidden="true" />
            <div className="contact-document-fold-edge" aria-hidden="true" />

            <button className="contact-modal-close" onClick={() => setActiveModal(null)}>
              ← ĐÓNG
            </button>

            <div className="contact-master-content-body">
              <div className="contact-master-badge">MASTER EDITORIAL & ART DIRECTION</div>
              <h1 className="contact-master-headline">{activeModal.product.masterText.headline}</h1>
              <p className="contact-master-lead">{activeModal.product.masterText.lead}</p>

              <hr className="contact-master-divider" />

              <div className="contact-master-sections">
                {activeModal.product.masterText.sections.map((sec, i) => (
                  <div key={i} className="contact-master-sec-block">
                    <h3 className="contact-master-sec-title">{sec.title}</h3>
                    <p className="contact-master-sec-desc">{sec.content}</p>
                  </div>
                ))}
              </div>

              <div className="contact-master-actions">
                <button className="contact-modal-btn" onClick={() => handleContact(activeModal.product)}>
                  TRAO ĐỔI Ý TƯỞNG CÙNG EKIP
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SHOP GRID WITH 2 COLUMNS ON MOBILE & ACTION="NONE" (KHÔNG BUTTON 3 CHẤM, FILE NHÔ SẴN) */}
      <div className="contact-shop-content">
        <div className="contact-header-section">
          <h1 className="contact-page-title">CHỤP ẢNH & QUAY PHIM</h1>
        </div>

        {/* Delay mount GlassFolder đến khi GooeyNav animation xong (~650ms) */}
        {ready && <div className="contact-glass-folders-grid">
          {shopProducts.map((product, idx) => {
            const folderFiles = [
              {
                name: '1. Ảnh mẫu',
                meta: 'Xem ảnh',
                image: product.image,
              },
              {
                name: '2. Bảng Giá & Chi Tiết',
                meta: product.priceLine,
                art: product.art,
              },
              {
                name: '3. Master Editorial Story',
                meta: 'Nội dung định hướng',
              },
            ];

            return (
              <div key={product.id} className="contact-glass-folder-wrapper">
                <div className="contact-folder-desktop-view">
                  <GlassFolder
                    label={product.title}
                    meta={renderFolderMeta(product)}
                    tone={folderTone}
                    art={product.art}
                    files={folderFiles}
                    action="none"
                    onFileSelect={(file, fileIndex) => handleSheetSelect(product, fileIndex)}
                    width={310}
                    appear={true}
                    appearDelay={idx * 60}
                  />
                </div>
                <div className="contact-folder-mobile-view">
                  <GlassFolder
                    label={product.title}
                    meta={renderFolderMeta(product)}
                    tone={folderTone}
                    art={product.art}
                    files={folderFiles}
                    action="none"
                    onFileSelect={(file, fileIndex) => handleSheetSelect(product, fileIndex)}
                    width={280}
                    appear={false}
                  />
                </div>

                <button
                  type="button"
                  className="contact-folder-quick-btn"
                  onClick={() => setActiveModal({ type: 'pricing', product })}
                >
                  <span className="contact-folder-quick-title">Bảng giá</span>
                  {renderPriceTag(product)}
                </button>
              </div>
            );
          })}
        </div>}

        <section className="contact-terms" aria-labelledby="contact-terms-title">
          <h2 className="contact-terms-title" id="contact-terms-title">
            Terms of Service
          </h2>
          <p style={{ opacity: 0.75, fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
            ĐIỀU KHOẢN DỊCH VỤ PHOTOGRAPHY &amp; VIDEOGRAPHY
          </p>
          <p style={{ opacity: 0.7, fontSize: '13px', marginBottom: '20px' }}>
            Các điều khoản dưới đây được thiết lập nhằm đảm bảo quyền lợi, trách nhiệm và sự thống nhất giữa Photographer và Khách hàng trong quá trình sử dụng dịch vụ.
          </p>
          <ol className="contact-terms-list">
            {serviceTerms.map((section) => (
              <li className="contact-terms-section" key={section.title}>
                <h3>{section.title}</h3>
                <ul>
                  {section.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
          <div style={{ marginTop: '28px', paddingTop: '18px', borderTop: '1px solid rgba(128,128,128,0.2)', textAlign: 'center', fontSize: '13px', opacity: 0.75 }}>
            <p style={{ fontWeight: 600, marginBottom: '4px' }}>THANK YOU FOR CHOOSING OUR SERVICE.</p>
            <p style={{ fontStyle: 'italic', marginBottom: '2px' }}>Photography · Videography · Cinematic</p>
            <p style={{ fontStyle: 'italic' }}>Capture moments. Tell stories. Preserve memories.</p>
          </div>
        </section>
      </div>
    </div>
  );
};

export default ContactPage;
