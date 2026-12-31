import Stage3D from './Stage3D';

/** The overview's centrepiece: this month's money as a city, with today's figure under it. */
export default function CityHero({ amount, total, hide }) {
  const blur = `v17-blur ${hide ? 'is-hidden' : ''}`;
  return (
    <div className="city">
      <Stage3D variant="city" hint="ลากเพื่อหมุน · แตะตึกเพื่อดูรายจ่าย" />
      <div className="emp-plaque">
        <span className="emp-plaque-label">ใช้ได้วันนี้</span>
        <span className={`emp-figure ${blur}`} style={{ '--n': Math.max(7, amount.length) }} aria-hidden={hide || undefined}>
          <b>{amount}</b>
        </span>
        <span className="emp-plaque-sub">
          จาก <span className={blur} aria-hidden={hide || undefined}>{total}</span>
        </span>
      </div>
      <section className="flow" aria-label="กระแสเงินเดือนนี้">
        <h3><span>กระแสเงินเดือนนี้</span><i className="is-in">รับ</i><i className="is-out">จ่าย</i></h3>
        <Stage3D variant="graph" hint="แตะกราฟ แท่งรายวัน หรือวงหมวด" />
      </section>
    </div>
  );
}
