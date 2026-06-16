// Nội dung ĐỊA PHƯƠNG HOÁ riêng từng chi nhánh (T4.7 — chống trùng content).
// Mỗi slug có: tag, mô tả/intro RIÊNG (mention landmark thật của quận), tên HLV phụ trách,
// nhãn gallery & "vì sao chọn". Landmark = địa danh công khai có thật của quận (không bịa số liệu DN).
// + Generator timetable riêng từng chi nhánh (deterministic theo slug, không clone trang khác).

export interface BranchLocale {
  tag: string;
  intro: string;       // đoạn mở đầu hero (1 câu súc tích)
  about: string[];     // 2 đoạn mô tả RIÊNG cho chi nhánh
  landmark: string;    // câu định vị theo địa danh quận
  coachName: string;   // HLV phụ trách (mỗi nơi 1 người)
  highlights: string[];// 3 điểm nổi bật cơ sở (gallery caption gợi ý)
}

export const BRANCH_LOCALE: Record<string, BranchLocale> = {
  'cau-giay': {
    tag: 'Lớp vận động & chỉnh tư thế trẻ em',
    intro: 'Không gian tập rộng rãi giữa trung tâm Cầu Giấy — tiện đưa đón ngay sau giờ tan học.',
    about: [
      'FitCity Cầu Giấy nằm trong khu dân cư đông đúc gần Công viên Cầu Giấy và Đại học Quốc gia, thuận tiện cho các gia đình quanh đường Trần Thái Tông, Cầu Giấy, Xuân Thủy đưa con đi tập buổi chiều.',
      'Sàn tập giảm chấn, thiết bị đúng kích cỡ trẻ em và lớp nhóm nhỏ giúp con từ 5 tới 16 tuổi vận động an toàn, từ GymKid tăng chiều cao đến PilatesKid chỉnh dáng.',
    ],
    landmark: 'Gần Công viên Cầu Giấy · Đại học Quốc gia Hà Nội',
    coachName: 'HLV Nguyễn Minh Quân (7+ năm vận động trẻ)',
    highlights: ['Phòng tập chính có sàn giảm chấn', 'Khu chờ phụ huynh', 'Góc đánh giá tư thế đầu khoá'],
  },
  'thanh-xuan': {
    tag: 'Lớp vận động & chỉnh tư thế trẻ em',
    intro: 'Ngay khu Royal City – Nguyễn Trãi, lịch học chiều và cuối tuần linh hoạt cho con.',
    about: [
      'FitCity Thanh Xuân phục vụ các gia đình quanh Royal City, Nguyễn Trãi và Khương Trung — khu dân cư mật độ cao nên lớp được chia khung giờ để tránh quá tải.',
      'Chương trình tập trung vào PilatesKid và chỉnh tư thế cho lứa học sinh ngồi học nhiều, hay gù lưng – cổ rùa, kèm báo cáo tiến bộ gửi phụ huynh mỗi kỳ.',
    ],
    landmark: 'Gần Royal City · trục Nguyễn Trãi',
    coachName: 'HLV Phạm Thu Hà (chuyên Pilates trẻ em)',
    highlights: ['Studio Pilates riêng', 'Khu khởi động linh hoạt', 'Phòng tư vấn phụ huynh'],
  },
  'dong-da': {
    tag: 'Lớp vận động & chỉnh tư thế trẻ em',
    intro: 'Gần Văn Miếu – Kim Liên, không gian ấm cúng cho con làm quen vận động.',
    about: [
      'FitCity Đống Đa toạ lạc tại khu trung tâm gần Văn Miếu – Quốc Tử Giám và hồ Kim Liên, thuận tiện cho các trường tiểu học, THCS quanh Tôn Đức Thắng, Nguyễn Lương Bằng.',
      'Đây là cơ sở mạnh về lộ trình chỉnh tư thế không xâm lấn: đánh giá cột sống – vai – chân vòng kiềng đầu khoá và theo dõi cải thiện theo từng tuần.',
    ],
    landmark: 'Gần Văn Miếu – Quốc Tử Giám · hồ Kim Liên',
    coachName: 'HLV Lê Đức Anh (vận động trị liệu trẻ em)',
    highlights: ['Khu đánh giá tư thế', 'Phòng tập nhóm nhỏ', 'Góc giãn cơ – kéo giãn cột sống'],
  },
  'ha-dong': {
    tag: 'Lớp vận động & chỉnh tư thế trẻ em',
    intro: 'Khu Aeon Mall Hà Đông – Tố Hữu, rộng rãi, dễ gửi xe khi đưa con đi tập.',
    about: [
      'FitCity Hà Đông nằm gần Aeon Mall Hà Đông và trục Tố Hữu – Lê Văn Lương kéo dài, phục vụ các khu đô thị đông dân như Văn Phú, Dương Nội.',
      'Cơ sở thiết kế cho GymKid: bài tập sức bền – bật nhảy – linh hoạt kích thích tăng trưởng, an toàn theo từng nhóm tuổi với HLV theo sát.',
    ],
    landmark: 'Gần Aeon Mall Hà Đông · khu đô thị Dương Nội',
    coachName: 'HLV Trần Hải Nam (thể lực & vận động trẻ)',
    highlights: ['Sàn bật nhảy chuyên dụng', 'Khu cardio mini', 'Chỗ gửi xe rộng'],
  },
  'long-bien': {
    tag: 'Lớp vận động & chỉnh tư thế trẻ em',
    intro: 'Bên kia sông Hồng, gần Vincom Long Biên — tiện cho các khu đô thị mới.',
    about: [
      'FitCity Long Biên phục vụ cư dân các khu đô thị Việt Hưng, Sài Đồng và quanh Vincom Long Biên, nơi nhiều gia đình trẻ tìm lớp vận động cho con gần nhà.',
      'Lớp kết hợp GymKid và PilatesKid theo lứa tuổi, ưu tiên xây nền tảng tư thế chuẩn từ sớm trước khi con bước vào giai đoạn ngồi học nhiều.',
    ],
    landmark: 'Gần Vincom Long Biên · khu đô thị Việt Hưng',
    coachName: 'HLV Đỗ Quỳnh Chi (vận động cơ bản trẻ em)',
    highlights: ['Phòng tập sáng thoáng', 'Khu vận động cơ bản', 'Góc chờ phụ huynh'],
  },
  'nam-tu-liem': {
    tag: 'Lớp vận động & chỉnh tư thế trẻ em',
    intro: 'Khu Mỹ Đình – Keangnam, thuận tiện cho các trường quốc tế lân cận.',
    about: [
      'FitCity Nam Từ Liêm nằm gần Sân vận động Mỹ Đình và toà Keangnam, phục vụ khu dân cư The Manor, Mỹ Đình và nhiều trường quốc tế quanh đó.',
      'Cơ sở cân bằng cả ba hướng tập — GymKid, PilatesKid, chỉnh tư thế — với lịch chiều và cuối tuần phù hợp lịch học dày của học sinh khu vực.',
    ],
    landmark: 'Gần SVĐ Mỹ Đình · Keangnam Landmark 72',
    coachName: 'HLV Vũ Khánh Linh (vận động & tư thế trẻ)',
    highlights: ['Phòng tập đa năng', 'Studio Pilates', 'Khu đánh giá tư thế'],
  },
  'quan-1': {
    tag: 'Lớp vận động & chỉnh tư thế trẻ em',
    intro: 'Trung tâm Quận 1, gần phố đi bộ Nguyễn Huệ — tiện cho phụ huynh đi làm đón con.',
    about: [
      'FitCity Quận 1 ở khu trung tâm TP.HCM gần chợ Bến Thành và phố đi bộ Nguyễn Huệ, thuận tiện cho các gia đình làm việc trong khu lõi thành phố.',
      'Đây là cơ sở lớn nhất khu vực phía Nam, đủ không gian cho cả GymKid, PilatesKid và lộ trình chỉnh tư thế với hơn 20 lớp mỗi tuần.',
    ],
    landmark: 'Gần chợ Bến Thành · phố đi bộ Nguyễn Huệ',
    coachName: 'HLV Nguyễn Hoàng Phúc (7+ năm vận động trẻ)',
    highlights: ['Sảnh đón hiện đại', 'Phòng tập chính rộng', 'Studio Pilates riêng'],
  },
  'quan-3': {
    tag: 'Lớp vận động & chỉnh tư thế trẻ em',
    intro: 'Gần Hồ Con Rùa, không gian yên tĩnh giữa khu dân trí cao.',
    about: [
      'FitCity Quận 3 nằm trong khu dân cư quanh Hồ Con Rùa và Võ Thị Sáu, gần nhiều trường học nên phụ huynh dễ kết hợp đưa đón con.',
      'Cơ sở mạnh về PilatesKid và chỉnh tư thế, phù hợp lứa học sinh cấp 2 – cấp 3 cần cải thiện dáng ngồi, giảm gù lưng và cổ rùa.',
    ],
    landmark: 'Gần Hồ Con Rùa · trục Võ Thị Sáu',
    coachName: 'HLV Trương Mỹ Duyên (chuyên tư thế trẻ)',
    highlights: ['Studio Pilates yên tĩnh', 'Phòng đánh giá tư thế', 'Khu giãn cơ'],
  },
  'quan-7': {
    tag: 'Lớp vận động & chỉnh tư thế trẻ em',
    intro: 'Khu Phú Mỹ Hưng – Crescent Mall, rộng rãi và nhiều cây xanh cho trẻ.',
    about: [
      'FitCity Quận 7 phục vụ cộng đồng Phú Mỹ Hưng và quanh Crescent Mall — khu đô thị nhiều gia đình trẻ và trường quốc tế bậc nhất phía Nam.',
      'Lớp được thiết kế cân bằng vận động và chỉnh tư thế, không gian thoáng đãng giúp con thoải mái khởi động và làm quen với các bài tập theo nhóm.',
    ],
    landmark: 'Gần Crescent Mall · khu đô thị Phú Mỹ Hưng',
    coachName: 'HLV Lâm Gia Bảo (vận động & thể lực trẻ)',
    highlights: ['Phòng tập nhiều ánh sáng', 'Khu vận động nhóm', 'Sân khởi động'],
  },
  'binh-thanh': {
    tag: 'Lớp vận động & chỉnh tư thế trẻ em',
    intro: 'Dưới chân Landmark 81 – Vinhomes Central Park, tiện cho cư dân khu vực.',
    about: [
      'FitCity Bình Thạnh nằm gần Landmark 81 và Vinhomes Central Park, phục vụ cư dân khu đô thị ven sông Sài Gòn và các khu dân cư quanh Điện Biên Phủ.',
      'Cơ sở ưu tiên GymKid và PilatesKid, xây nền tảng vận động và tư thế chuẩn cho trẻ trong môi trường đô thị bận rộn.',
    ],
    landmark: 'Gần Landmark 81 · Vinhomes Central Park',
    coachName: 'HLV Phan Thanh Tùng (vận động trẻ em)',
    highlights: ['Phòng tập view thoáng', 'Studio Pilates', 'Khu chờ phụ huynh'],
  },
  'thu-duc': {
    tag: 'Lớp vận động & chỉnh tư thế trẻ em',
    intro: 'Khu công nghệ cao – Vincom Thủ Đức, gần nhiều khu dân cư mới.',
    about: [
      'FitCity Thủ Đức phục vụ TP. Thủ Đức rộng lớn, gần Khu công nghệ cao và Vincom Thủ Đức, nơi nhiều khu dân cư mới đang phát triển nhanh.',
      'Lớp kết hợp cả ba hướng tập với HLV theo nhóm nhỏ, đặc biệt chú trọng đánh giá tư thế đầu khoá để con bắt đầu đúng từ những buổi đầu tiên.',
    ],
    landmark: 'Gần Khu công nghệ cao · Vincom Thủ Đức',
    coachName: 'HLV Hoàng Ngọc Mai (vận động & tư thế trẻ)',
    highlights: ['Phòng tập rộng', 'Khu đánh giá tư thế', 'Sân khởi động ngoài trời'],
  },
};

const FALLBACK: BranchLocale = {
  tag: 'Lớp vận động & chỉnh tư thế trẻ em',
  intro: 'Không gian tập an toàn cho trẻ 5–16 tuổi, lịch chiều & cuối tuần linh hoạt.',
  about: [
    'Cơ sở FitCity với sàn giảm chấn, thiết bị đúng kích cỡ trẻ em và lớp nhóm nhỏ để con vận động an toàn.',
    'Lộ trình GymKid · PilatesKid · chỉnh tư thế, kèm đánh giá tư thế đầu khoá và báo cáo tiến bộ gửi phụ huynh.',
  ],
  landmark: 'Tiện đưa đón sau giờ học',
  coachName: 'Đội ngũ HLV 7+ năm vận động trẻ',
  highlights: ['Phòng tập an toàn', 'Khu chờ phụ huynh', 'Góc đánh giá tư thế'],
};

export function localeFor(slug: string): BranchLocale {
  return BRANCH_LOCALE[slug] ?? FALLBACK;
}

// Timetable riêng từng chi nhánh (T4.5) — deterministic theo slug, mỗi nơi 1 lịch khác nhau.
export interface Slot { day: string; time: string; program: string; age: string }

const PROGRAMS = ['GymKid', 'PilatesKid', 'Chỉnh tư thế'] as const;
const AGES = ['5–8', '9–12', '13–16'] as const;
const WEEKDAY_TIMES = ['17:00', '17:30', '18:00', '18:30'];
const WEEKEND_TIMES = ['08:30', '09:00', '10:00', '10:30', '14:30', '15:00'];

// hash ổn định từ slug → seed
function seed(slug: string): number {
  let h = 0;
  for (let i = 0; i < slug.length; i++) h = (h * 31 + slug.charCodeAt(i)) >>> 0;
  return h;
}

export function timetableFor(slug: string): Slot[] {
  const s = seed(slug);
  const slots: Slot[] = [];
  const weekdays = ['T2', 'T3', 'T4', 'T5', 'T6'];
  weekdays.forEach((day, i) => {
    const k = s + i * 7;
    slots.push({
      day,
      time: WEEKDAY_TIMES[k % WEEKDAY_TIMES.length],
      program: PROGRAMS[(k >> 2) % PROGRAMS.length],
      age: AGES[(k >> 4) % AGES.length],
    });
  });
  // cuối tuần: mỗi ngày 2 khung
  ['T7', 'CN'].forEach((day, d) => {
    for (let j = 0; j < 2; j++) {
      const k = s + 100 + d * 13 + j * 5;
      slots.push({
        day,
        time: WEEKEND_TIMES[k % WEEKEND_TIMES.length],
        program: PROGRAMS[(k >> 3) % PROGRAMS.length],
        age: AGES[(k >> 5) % AGES.length],
      });
    }
  });
  return slots;
}
