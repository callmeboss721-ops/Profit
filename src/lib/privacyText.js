import { IS_STORE_APP } from './storeApp';

/** The short policy shown in the app. The full one is public/privacy.html: change both together. */
export const PRIVACY_SECTIONS = [
  {
    title: 'ข้อมูลที่เก็บ',
    body: 'รายการเงิน กระเป๋า งบ เป้าหมาย นัดหมาย และรูปสลิปที่คุณบันทึกเอง เก็บไว้ในเครื่องนี้ ไม่ต้องสมัครบัญชีก็ใช้ได้',
  },
  {
    title: 'เมื่อล็อกอินบัญชีคลาวด์',
    body: 'อีเมล รายการ และรูปสลิปจะถูกส่งไปเก็บที่ Supabase ผู้ให้บริการฐานข้อมูลของเรา เพื่อให้ใช้ได้หลายเครื่อง แต่ละบัญชีเปิดได้เฉพาะข้อมูลของตัวเอง',
  },
  {
    title: 'การอ่านสลิปและ AI CFO',
    body: IS_STORE_APP
      ? 'แอปอ่านสลิปและคิดคำตอบ AI CFO ในเครื่องของคุณ ไม่ส่งรูปหรือตัวเลขให้บริการ AI ภายนอก'
      : 'ปกติอ่านสลิปและคิดคำตอบในเครื่องของคุณ ถ้าคุณใส่ Gemini API Key เองหรือใช้ AI บนคลาวด์ รูปสลิปหรือยอดสรุปที่ถามจะถูกส่งให้ Google',
  },
  {
    title: 'บริการภายนอกที่แอปเรียก',
    body: 'ดึงอัตราแลกเปลี่ยนจาก CoinGecko, Coinbase และ ExchangeRate-API ถ้าคุณใส่ที่อยู่กระเป๋าคริปโตเพื่อดูยอด ที่อยู่นั้นจะถูกส่งไปยังเครือข่ายสาธารณะของเหรียญนั้น ผู้ให้บริการเหล่านี้เห็นหมายเลข IP ของคุณ',
  },
  {
    title: 'ไม่มีโฆษณา ไม่ขายข้อมูล',
    body: 'แอปไม่มีโฆษณา ไม่มีตัวติดตามพฤติกรรม และไม่ขายข้อมูลของคุณ',
  },
  {
    title: 'ลบข้อมูลและบัญชี',
    body: 'ลบบัญชีได้ที่ เมนู > บัญชีคลาวด์ > ลบบัญชีและข้อมูล รายการและรูปสลิปบนคลาวด์จะถูกลบทันที ส่วนข้อมูลในเครื่องเลือกลบพร้อมกันได้ หรือหายไปเมื่อลบแอป',
  },
];

export const PRIVACY_ENGLISH =
  'OS EMPIRE keeps your records on this device. If you sign in to a cloud account, your email, records and slip images are stored with Supabase so you can use them on other devices, and only your account can open them. ' +
  (IS_STORE_APP
    ? 'Slips are read and AI CFO answers are worked out on your device; nothing is sent to an outside AI service. '
    : 'Slips are read on your device unless you add your own Gemini API key or use cloud AI, in which case the image or summary you ask about is sent to Google. ') +
  'There are no ads, no tracking and no sale of data. You can delete your account and all its data in the app at any time.';
