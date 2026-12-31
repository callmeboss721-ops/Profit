/*
 * Game levels per tab, counted only from the person's own records. `steps` is what
 * each level needs; a level never needs anything that is not already saved.
 */
export const TRACKS = {
  city: { title: 'เมืองของคุณ', icon: '🏙️', unit: 'รายการ', steps: [0, 1, 10, 30, 60, 120, 250, 500, 1000], names: ['ที่ดินเปล่า', 'หมู่บ้าน', 'ชุมชน', 'ย่านการค้า', 'ตัวเมือง', 'นครใหญ่', 'มหานคร', 'ศูนย์กลางการเงิน', 'อาณาจักร'] },
  vault: { title: 'คลังสมบัติ', icon: '🪙', unit: 'บาท', money: true, steps: [0, 1000, 5000, 20000, 50000, 100000, 300000, 1000000], names: ['คลังว่าง', 'ถุงเหรียญ', 'หีบเงิน', 'ตู้เซฟ', 'ห้องมั่นคง', 'คลังทองแดง', 'คลังเงิน', 'คลังทอง'] },
  summit: { title: 'ยอดเขาเป้าหมาย', icon: '🚩', unit: '%', steps: [0, 1, 10, 25, 50, 75, 100], names: ['ตีนเขา', 'ก้าวแรก', 'ค่ายพัก', 'ไหล่เขา', 'ครึ่งทาง', 'ใกล้ยอด', 'พิชิตยอด'] },
  core: { title: 'แกนความรู้ AI', icon: '🔮', unit: 'วันที่จด', steps: [0, 1, 3, 7, 14, 30, 60, 100, 180, 365], names: ['รอข้อมูล', 'จุดประกาย', 'เริ่มเรียนรู้', 'จับจังหวะ', 'รู้นิสัย', 'ที่ปรึกษา', 'นักวางแผน', 'นักพยากรณ์', 'ปราชญ์', 'ตำนาน'] },
};

export function levelOf(track, value) {
  const { steps, names } = TRACKS[track];
  let i = 0;
  while (i + 1 < steps.length && value >= steps[i + 1]) i += 1;
  const next = steps[i + 1];
  return {
    level: i + 1,
    name: names[i],
    left: next === undefined ? 0 : Math.ceil(next - value),
    pct: next === undefined ? 1 : Math.max(0, Math.min(1, (value - steps[i]) / (next - steps[i]))),
  };
}
