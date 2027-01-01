'use client';

import { useState } from 'react';

const empirePositions = {
  empire: 'top-[32%] left-[50%]',
  cyber: 'top-[52%] left-[25%]',
  paradise: 'top-[54%] left-[76%]',
  tech: 'top-[28%] left-[66%]',
};

const cityPositions = {
  empire: 'top-[42%] left-[54%] md:top-[45%]',
  cyber: 'top-[60%] left-[26%] md:top-[58%] md:left-[30%]',
  paradise: 'top-[48%] left-[77%] md:top-[45%] md:left-[75%]',
  tech: 'top-[35%] left-[37%] md:top-[25%] md:left-[38%]',
};

export function LivingIslandOverlay({ data = {}, go, city = false, empireBase = false }) {
  const [activeZone, setActiveZone] = useState(null);

  const zones = [
    { id: 'empire', label: 'Empire', top: '38%', left: '48%', go: 'overview' },
    { id: 'cyber', label: 'Cyber', top: '42%', left: '22%', go: 'wallets' },
    { id: 'paradise', label: 'Paradise', top: '55%', left: '72%', go: 'goals' },
    { id: 'tech', label: 'Tech', top: '62%', left: '38%', go: 'ai' },
  ];

  const handleZoneClick = (zone) => {
    setActiveZone(zone.id);
    setTimeout(() => setActiveZone(null), 400);
    go?.(zone.go);
  };

  const content = (
    <>
      {/* Soft overlay for readability; preserve the colors of the day and night island artwork. */}
      {!empireBase && <div className="absolute inset-0 bg-gradient-to-t from-[#07111E]/60 via-transparent to-[#07111E]/20" />}

      {/* Clickable zones */}
      {zones.map((zone) => (
        <button
          key={zone.id}
          type="button"
          onClick={() => handleZoneClick(zone)}
          className={`absolute w-12 h-12 ${empireBase ? empirePositions[zone.id] : city ? cityPositions[zone.id] : ''} -translate-x-1/2 -translate-y-1/2 rounded-full transition-all duration-300
            ${activeZone === zone.id 
              ? 'scale-125 bg-[#F5B82E]/40 ring-2 ring-[#F5B82E]' 
              : 'bg-white/10 hover:bg-white/20 ring-1 ring-white/30'
            }`}
          style={city || empireBase ? undefined : { top: zone.top, left: zone.left }}
          aria-label={zone.label}
        />
      ))}

      {/* Status overlay */}
      <div className="absolute bottom-2.5 left-3 text-xs text-white/80 bg-black/40 backdrop-blur-sm px-2.5 py-1 rounded-lg">
        {data.transactions || 0} รายการ · {(data.runwayMonths || 0).toFixed(1)} เดือน
      </div>
    </>
  );

  return content;
}

/**
 * Premium Living Island — image-based floating island (matches reference quality)
 * Clickable zones overlay for navigation.
 * Replace the src below with your final island image (or use a local /public asset).
 */
export default function LivingIsland({ data = {}, go }) {
  return (
    <div className="relative w-full h-[280px] md:h-[360px] rounded-2xl overflow-hidden bg-[#07111E]">
      {/* Premium floating island image */}
      <img
        src="https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1200&q=80"
        alt="OS EMPIRE Living Island"
        className="absolute inset-0 w-full h-full object-cover"
      />

      <LivingIslandOverlay data={data} go={go} />
    </div>
  );
}
