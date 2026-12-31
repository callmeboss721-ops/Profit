import { useEffect, useRef } from 'react';

/** The AI CFO's advisor: it floats, blinks, and leans with the phone or the pointer. */
export default function CyberOwl({ busy = false }) {
  const box = useRef(null);
  useEffect(() => {
    // Phones that report tilt without a permission prompt only; others follow the pointer.
    const lean = (x, y) => {
      box.current?.style.setProperty('--lx', `${Math.max(-6, Math.min(6, x))}deg`);
      box.current?.style.setProperty('--ly', `${Math.max(-6, Math.min(6, y))}deg`);
    };
    const gyro = (e) => e.gamma != null && lean(e.gamma / 6, (e.beta - 45) / 8);
    const point = (e) => lean((e.clientX / window.innerWidth) * 12 - 6, (e.clientY / window.innerHeight) * 8 - 4);
    window.addEventListener('deviceorientation', gyro, { passive: true });
    window.addEventListener('pointermove', point, { passive: true });
    return () => {
      window.removeEventListener('deviceorientation', gyro);
      window.removeEventListener('pointermove', point);
    };
  }, []);
  return (
    <div className="owl">
      <div ref={box} className="owl-lean" aria-hidden="true">
        <div className="owl-float">
          <img src="/assets/ui/v45/owl.webp" alt="" width="269" height="400" draggable={false} />
          <i className="owl-lid owl-lid--l" />
          <i className="owl-lid owl-lid--r" />
          <i className="owl-glint" />
        </div>
      </div>
      <p>{busy ? 'ขอส่องตัวเลขสักครู่...' : 'อยากรู้เรื่องเงินเรื่องไหน เลือกคำถามด้านล่างได้เลย'}</p>
    </div>
  );
}
