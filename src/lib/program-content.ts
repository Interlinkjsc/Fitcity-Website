// Nội dung pillar RIÊNG từng chương trình (S5/T5.1) — E-E-A-T, chống mỏng content.
// Mỗi slug: hero (claim súc tích) + ai phù hợp + lợi ích (icon tròn) + lộ trình theo giai đoạn
// + đo lường trước–sau + FAQ. Không bịa số liệu doanh nghiệp; nói về phương pháp vận động trẻ em.

import type { IconName } from '../components/Icon.astro';

export type Accent = 'lime' | 'brand' | 'leaf' | 'sky';

export interface Benefit { icon: IconName; color: Accent; title: string; desc: string }
export interface Phase { label: string; title: string; desc: string }
export interface Faq { q: string; a: string }

export interface ProgramLocale {
  heroLead: string;          // 1–2 câu dưới title khổng lồ
  accent: Accent;            // màu nhấn của chương trình
  forWho: string[];          // "phù hợp với con nếu…"
  benefits: Benefit[];       // 3–4 lợi ích (icon tròn)
  approach: string[];        // 2 đoạn phương pháp (E-E-A-T)
  phases: Phase[];           // lộ trình theo giai đoạn
  measure: { title: string; desc: string; before: string; after: string };
  faq: Faq[];
}

export const PROGRAM_LOCALE: Record<string, ProgramLocale> = {
  gymkid: {
    accent: 'brand',
    heroLead:
      'Bài tập vận động nền tảng giúp con khoẻ, nhanh nhẹn và phát triển chiều cao — thiết kế theo từng nhóm tuổi, an toàn tuyệt đối.',
    forWho: [
      'Con ít vận động, hay mệt, thể lực yếu hơn bạn cùng lứa',
      'Phụ huynh muốn con tăng trưởng chiều cao đúng giai đoạn vàng',
      'Con cần môi trường vận động vui, có bạn, có HLV theo sát',
    ],
    benefits: [
      { icon: 'growth', color: 'brand', title: 'Kích thích tăng trưởng', desc: 'Bài bật nhảy & kéo giãn tác động lên sụn tăng trưởng, hỗ trợ phát triển chiều cao đúng giai đoạn.' },
      { icon: 'strength', color: 'lime', title: 'Tăng thể lực toàn diện', desc: 'Sức bền, sức mạnh và sự nhanh nhẹn cải thiện theo từng tuần, con khoẻ hơn rõ rệt.' },
      { icon: 'gymnast', color: 'leaf', title: 'Phối hợp & linh hoạt', desc: 'Phát triển khả năng giữ thăng bằng, phối hợp tay–chân–mắt — nền tảng cho mọi môn thể thao.' },
      { icon: 'shield', color: 'sky', title: 'An toàn theo độ tuổi', desc: 'Tải trọng và động tác hiệu chỉnh theo lứa tuổi, HLV theo sát từng con, không ép sức.' },
    ],
    approach: [
      'GymKid không phải tập gym người lớn thu nhỏ. Toàn bộ bài tập dùng trọng lượng cơ thể, dụng cụ đúng kích cỡ trẻ em và cường độ điều chỉnh theo từng nhóm tuổi — ưu tiên kỹ thuật đúng và niềm vui vận động thay vì thành tích.',
      'HLV có 9+ năm làm việc với trẻ em sẽ đánh giá thể lực và tư thế đầu khoá, từ đó xếp con vào nhóm phù hợp và theo dõi tiến bộ qua từng buổi — tăng tải từ từ, an toàn cho hệ cơ xương đang phát triển.',
    ],
    phases: [
      { label: 'Tuần 1–2', title: 'Làm quen & đánh giá', desc: 'Đánh giá thể lực, tư thế, độ linh hoạt; con làm quen với lớp, bạn và HLV.' },
      { label: 'Tuần 3–8', title: 'Xây nền tảng', desc: 'Bài tập sức bền – linh hoạt – phối hợp tăng dần, hình thành thói quen vận động đúng.' },
      { label: 'Tuần 9+', title: 'Phát triển & bứt phá', desc: 'Tăng cường bật nhảy, sức mạnh có kiểm soát; theo dõi chiều cao & thể lực theo khoá.' },
    ],
    measure: {
      title: 'Đo bằng số liệu, không nói suông',
      desc: 'Đầu và cuối mỗi khoá, FitCity đo các chỉ số vận động (sức bền, độ linh hoạt, bật cao) và ghi nhận chiều cao — báo cáo tiến bộ gửi phụ huynh.',
      before: 'Thể lực đầu khoá',
      after: 'Sau 12 tuần',
    },
    faq: [
      { q: 'Trẻ tập gym có bị lùn không?', a: 'Không. GymKid dùng trọng lượng cơ thể và bài tập bật nhảy – kéo giãn, được khoa học thể thao ghi nhận là hỗ trợ phát triển chiều cao, không dùng tải nặng gây áp lực lên cột sống như tập tạ người lớn.' },
      { q: 'Con mấy tuổi thì tập được?', a: 'GymKid nhận trẻ từ 6 đến 16 tuổi, chia nhóm 6–8, 9–12 và 13–16 để bài tập phù hợp thể chất từng lứa.' },
      { q: 'Một tuần nên tập mấy buổi?', a: '2–3 buổi/tuần là lý tưởng để con tiến bộ đều mà vẫn có thời gian phục hồi. HLV sẽ tư vấn lịch phù hợp với con.' },
    ],
  },
  boxingkid: {
    accent: 'sky',
    heroLead:
      'Boxing dành riêng cho trẻ — nâng cao sức bền, sức mạnh toàn thân và phản xạ, rèn sự tự tin và kỹ năng tự vệ an toàn theo từng nhóm tuổi.',
    forWho: [
      'Con cần tăng thể lực, sức bền và sự dẻo dai',
      'Phụ huynh muốn con rèn phản xạ, tự tin và kỷ luật vận động',
      'Con thích vận động mạnh mẽ, năng động, có mục tiêu rõ ràng',
    ],
    benefits: [
      { icon: 'boxing-glove', color: 'sky', title: 'Sức bền & thể lực', desc: 'Bài boxing nhịp cao cải thiện sức bền tim mạch và thể lực toàn thân theo từng tuần.' },
      { icon: 'strength', color: 'brand', title: 'Sức mạnh toàn thân', desc: 'Phối hợp tay – chân – core trong từng cú đấm, phát triển sức mạnh cân đối, an toàn.' },
      { icon: 'bolt', color: 'lime', title: 'Phản xạ & nhanh nhẹn', desc: 'Bài tập né – đỡ – ra đòn rèn tốc độ phản xạ và khả năng tập trung của con.' },
      { icon: 'shield', color: 'leaf', title: 'Tự vệ an toàn', desc: 'Kỹ năng tự vệ cơ bản trong môi trường có kiểm soát, không đối kháng gây chấn thương.' },
    ],
    approach: [
      'BoxingKid không phải đấm bốc thi đấu. Toàn bộ bài tập dùng pad, bao cát và động tác phù hợp thể chất trẻ — tập trung vào kỹ thuật đúng, thể lực và niềm vui vận động, không đối kháng trực tiếp giữa các con.',
      'HLV nhiều năm làm việc với trẻ em đánh giá thể lực đầu khoá, xếp nhóm theo lứa tuổi và tăng cường độ từ từ — an toàn cho hệ cơ xương đang phát triển, theo sát từng con qua mỗi buổi.',
    ],
    phases: [
      { label: 'Tuần 1–2', title: 'Làm quen & nền tảng', desc: 'Học tư thế đứng, di chuyển và các đòn cơ bản; đánh giá thể lực đầu khoá.' },
      { label: 'Tuần 3–8', title: 'Xây thể lực & kỹ thuật', desc: 'Tổ hợp đòn, bài tập sức bền – sức mạnh tăng dần, cải thiện phản xạ.' },
      { label: 'Tuần 9+', title: 'Phát triển & tự tin', desc: 'Bài phối hợp phức tạp hơn, nâng thể lực và sự tự tin; theo dõi tiến bộ theo khoá.' },
    ],
    measure: {
      title: 'Đo bằng số liệu, không nói suông',
      desc: 'Đầu và cuối mỗi khoá, FitCity đo các chỉ số vận động (sức bền, sức mạnh, tốc độ phản xạ) — báo cáo tiến bộ gửi phụ huynh.',
      before: 'Thể lực đầu khoá',
      after: 'Sau 12 tuần',
    },
    faq: [
      { q: 'Con học boxing có bị thương không?', a: 'BoxingKid tập với pad và bao cát, không đối kháng trực tiếp giữa các con, có HLV theo sát và trang bị bảo hộ — ưu tiên an toàn tuyệt đối.' },
      { q: 'Con mấy tuổi thì tập được?', a: 'BoxingKid nhận trẻ từ 6 đến 16 tuổi, chia nhóm theo lứa để bài tập phù hợp thể chất từng con.' },
      { q: 'Boxing có hợp với bé gái không?', a: 'Hoàn toàn hợp. Đây là bài tập thể lực và phản xạ tuyệt vời cho cả bé trai lẫn bé gái, giúp con khoẻ và tự tin hơn.' },
    ],
  },
  pilateskid: {
    accent: 'leaf',
    heroLead:
      'Pilates dành riêng cho trẻ — điều chỉnh cơ lõi, kéo giãn cột sống và cải thiện thăng bằng, nền tảng cho một dáng người đẹp và khoẻ.',
    forWho: [
      'Con ngồi học nhiều, hay gù lưng hoặc than mỏi lưng – cổ',
      'Phụ huynh muốn con có dáng đứng – ngồi đẹp, cột sống khoẻ',
      'Con cần cải thiện thăng bằng, sự dẻo dai và kiểm soát cơ thể',
    ],
    benefits: [
      { icon: 'lotus', color: 'leaf', title: 'Cơ lõi khoẻ', desc: 'Kích hoạt nhóm cơ trung tâm giữ cột sống thẳng — gốc rễ của một dáng người vững và đẹp.' },
      { icon: 'spine', color: 'lime', title: 'Cột sống linh hoạt', desc: 'Bài kéo giãn nhẹ nhàng tăng tầm vận động đốt sống, giảm căng cứng do ngồi học lâu.' },
      { icon: 'balance', color: 'sky', title: 'Thăng bằng & kiểm soát', desc: 'Con học cách cảm nhận và điều khiển cơ thể chính xác, phối hợp hơi thở với chuyển động.' },
      { icon: 'leaf', color: 'brand', title: 'Nhẹ nhàng, không xâm lấn', desc: 'Cường độ vừa sức, không va chạm, phù hợp cả với trẻ ít vận động hay nhạy cảm.' },
    ],
    approach: [
      'PilatesKid điều chỉnh phương pháp Pilates cổ điển cho cơ thể đang lớn của trẻ: động tác chậm, có kiểm soát, tập trung vào hơi thở và sự chính xác thay vì cường độ. Mỗi bài hướng tới một dáng người cân đối và cột sống khoẻ.',
      'HLV chuyên Pilates trẻ em đánh giá tư thế và độ linh hoạt đầu khoá, thiết kế bài tập cá nhân hoá theo điểm yếu của từng con — gù lưng, vai lệch hay cơ lõi yếu — và theo dõi cải thiện qua từng tuần.',
    ],
    phases: [
      { label: 'Tuần 1–2', title: 'Cảm nhận cơ thể', desc: 'Học thở đúng, kích hoạt cơ lõi, nhận biết tư thế trung tính của cột sống.' },
      { label: 'Tuần 3–8', title: 'Xây kiểm soát', desc: 'Chuỗi bài tăng dần độ khó, cải thiện thăng bằng, độ dẻo và sức bền cơ lõi.' },
      { label: 'Tuần 9+', title: 'Hoàn thiện dáng', desc: 'Tích hợp chuyển động phức tạp hơn; dáng đứng – ngồi của con cải thiện rõ.' },
    ],
    measure: {
      title: 'Theo dõi tư thế trước – sau',
      desc: 'FitCity đánh giá độ cong cột sống, cân bằng vai và tầm vận động đầu & cuối kỳ — phụ huynh nhìn thấy thay đổi bằng hình ảnh và số đo.',
      before: 'Tư thế đầu khoá',
      after: 'Sau khoá học',
    },
    faq: [
      { q: 'Pilates có giúp con cao hơn không?', a: 'Pilates kéo giãn và làm khoẻ nhóm cơ giữ cột sống, giúp con đứng thẳng và "cao lên" về mặt tư thế, đồng thời tạo điều kiện tốt cho cột sống phát triển khoẻ mạnh.' },
      { q: 'Con trai có tập Pilates được không?', a: 'Hoàn toàn được. PilatesKid phù hợp cả bé trai lẫn bé gái — đây là bài tập nền tảng về cơ lõi và tư thế mà nhiều vận động viên nam cũng tập.' },
      { q: 'Con chưa dẻo có theo kịp không?', a: 'Được. Bài tập bắt đầu từ mức cơ bản và tăng dần; chính sự thiếu dẻo dai là lý do nên tập, HLV sẽ điều chỉnh theo khả năng của con.' },
    ],
  },
  'chinh-tu-the': {
    accent: 'sky',
    heroLead:
      'Lộ trình vận động trị liệu KHÔNG xâm lấn khắc phục gù lưng, vẹo cột sống và cổ rùa — đánh giá đầu khoá, theo dõi cải thiện theo tuần.',
    forWho: [
      'Con gù lưng, vai lệch, đầu nhô trước (cổ rùa) do dùng điện thoại',
      'Phụ huynh lo ngại dấu hiệu vẹo cột sống nhẹ ở con',
      'Con than đau mỏi lưng – cổ – vai dù còn nhỏ tuổi',
    ],
    benefits: [
      { icon: 'posture', color: 'sky', title: 'Đánh giá tư thế bài bản', desc: 'Phân tích cột sống, vai, cổ và xương chậu đầu khoá để xác định đúng vấn đề của con.' },
      { icon: 'target', color: 'lime', title: 'Lộ trình cá nhân hoá', desc: 'Bài tập chọn riêng theo dạng sai lệch của con — không áp dụng rập khuôn.' },
      { icon: 'sprout', color: 'leaf', title: 'Không xâm lấn', desc: 'Hoàn toàn bằng vận động trị liệu và kéo giãn, không nẹp, không can thiệp gây đau.' },
      { icon: 'chart', color: 'brand', title: 'Theo dõi theo tuần', desc: 'Ghi nhận cải thiện độ cong, cân bằng vai qua từng tuần — minh bạch với phụ huynh.' },
    ],
    approach: [
      'Chương trình chỉnh tư thế của FitCity dựa trên nguyên tắc vận động trị liệu: làm khoẻ nhóm cơ yếu, kéo giãn nhóm cơ co rút, và tái lập trình thói quen giữ tư thế đúng. Mọi bài tập đều không xâm lấn, an toàn cho trẻ đang phát triển.',
      'HLV vận động trị liệu trẻ em đánh giá tư thế đầu khoá bằng quan sát và hình ảnh, phân loại dạng sai lệch (gù, ưỡn, vẹo, cổ rùa) rồi xây lộ trình riêng. Với trường hợp nghi ngờ vẹo cột sống thực thể, FitCity khuyến nghị phụ huynh thăm khám y khoa song song.',
    ],
    phases: [
      { label: 'Buổi đầu', title: 'Đánh giá & phân loại', desc: 'Quan sát tư thế tĩnh – động, chụp ảnh đối chiếu, xác định nhóm cơ cần can thiệp.' },
      { label: 'Tuần 1–6', title: 'Kích hoạt & kéo giãn', desc: 'Làm khoẻ cơ lưng – cổ – core, kéo giãn nhóm cơ co rút; sửa thói quen ngồi.' },
      { label: 'Tuần 7+', title: 'Ổn định & duy trì', desc: 'Củng cố tư thế đúng thành phản xạ; tái đánh giá và cập nhật báo cáo cải thiện.' },
    ],
    measure: {
      title: 'Báo cáo cải thiện minh bạch',
      desc: 'Ảnh và số đo tư thế đầu khoá được lưu để đối chiếu. Mỗi vài tuần, FitCity tái đánh giá độ cong cột sống, góc vai và vị trí đầu — gửi báo cáo cho phụ huynh.',
      before: 'Tư thế trước',
      after: 'Sau lộ trình',
    },
    faq: [
      { q: 'Con bị gù lưng / cổ rùa có chữa được không?', a: 'Với sai lệch tư thế do thói quen (gù, cổ rùa) ở trẻ đang phát triển, vận động trị liệu đúng cách cải thiện rõ rệt. Cải thiện phụ thuộc mức độ ban đầu và sự đều đặn tập luyện.' },
      { q: 'FitCity có chữa vẹo cột sống không?', a: 'FitCity hỗ trợ cải thiện tư thế và làm khoẻ cơ nâng đỡ cột sống. Với vẹo cột sống thực thể (scoliosis), chúng tôi khuyến nghị phụ huynh khám chuyên khoa và phối hợp song song, không thay thế điều trị y khoa.' },
      { q: 'Bao lâu thì thấy cải thiện?', a: 'Nhiều phụ huynh ghi nhận thay đổi về dáng sau 6–8 tuần tập đều. Tư thế bền vững cần duy trì lâu hơn để thành phản xạ tự nhiên.' },
    ],
  },
};

const FALLBACK: ProgramLocale = {
  accent: 'lime',
  heroLead: 'Chương trình vận động thiết kế riêng cho trẻ 6–16 tuổi, an toàn và có HLV theo sát.',
  forWho: ['Con cần môi trường vận động an toàn, vui và hiệu quả'],
  benefits: [],
  approach: [],
  phases: [],
  measure: { title: 'Theo dõi tiến bộ', desc: 'Đánh giá đầu & cuối khoá, báo cáo gửi phụ huynh.', before: 'Trước', after: 'Sau' },
  faq: [],
};

export function programLocale(slug: string): ProgramLocale {
  return PROGRAM_LOCALE[slug] ?? FALLBACK;
}
