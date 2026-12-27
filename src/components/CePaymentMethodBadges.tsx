import React from 'react';

export type PaymentMethodId = 'visa' | 'mastercard' | 'promptpay' | 'truemoney' | 'kbank' | 'cash';

export const PAYMENT_METHOD_LABELS: Record<PaymentMethodId, string> = {
  truemoney: 'TrueMoney',
  promptpay: 'PromptPay QR',
  visa: 'VISA',
  mastercard: 'Mastercard',
  kbank: 'KBank',
  cash: 'เงินสด',
};

const MARKS: Record<PaymentMethodId, { bg: string; glyph: React.ReactNode }> = {
  truemoney: {
    bg: 'linear-gradient(140deg, #ff8a1e 0%, #f04e23 52%, #d81f1f 100%)',
    glyph: (
      <path
        d="M4.4 7.4 7.2 16.6 12 9.8l4.8 6.8 2.8-9.2"
        fill="none"
        stroke="#fff"
        strokeWidth="2.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    ),
  },
  promptpay: {
    bg: 'linear-gradient(140deg, #22c3e6 0%, #0a9cc4 55%, #067a9f 100%)',
    glyph: (
      <>
        <rect x="4" y="4" width="6.6" height="6.6" rx="1.5" fill="#fff" />
        <rect x="13.4" y="4" width="6.6" height="6.6" rx="1.5" fill="#fff" />
        <rect x="4" y="13.4" width="6.6" height="6.6" rx="1.5" fill="#fff" />
        <rect x="6.1" y="6.1" width="2.4" height="2.4" rx=".6" fill="#0a93ba" />
        <rect x="15.5" y="6.1" width="2.4" height="2.4" rx=".6" fill="#0a93ba" />
        <rect x="6.1" y="15.5" width="2.4" height="2.4" rx=".6" fill="#0a93ba" />
        <rect x="13.4" y="13.4" width="2.7" height="2.7" rx=".7" fill="#fff" />
        <rect x="17.3" y="17.3" width="2.7" height="2.7" rx=".7" fill="#fff" />
        <rect x="13.4" y="17.6" width="2.2" height="2.4" rx=".6" fill="#fff" />
      </>
    ),
  },
  visa: {
    bg: 'linear-gradient(140deg, #2b46bd 0%, #1a2a86 55%, #111a5c 100%)',
    glyph: (
      <text
        x="12"
        y="15.3"
        textAnchor="middle"
        fontFamily="'Arial Black', Arial, Helvetica, sans-serif"
        fontSize="7.4"
        fontStyle="italic"
        fontWeight="800"
        letterSpacing="0.2"
        fill="#fff"
      >
        VISA
      </text>
    ),
  },
  mastercard: {
    bg: 'linear-gradient(140deg, #1d3557 0%, #10213a 100%)',
    glyph: (
      <>
        <circle cx="9.3" cy="12" r="5.2" fill="#eb001b" />
        <circle cx="14.7" cy="12" r="5.2" fill="#f79e1b" fillOpacity="0.94" />
      </>
    ),
  },
  kbank: {
    bg: 'linear-gradient(140deg, #1fb866 0%, #0f9a56 52%, #06713f 100%)',
    glyph: (
      <>
        <path d="M12 18.6v-6.2" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M12.4 13.4c.1-3.2 2.5-5.5 6.2-5.8.2 3.8-2.2 6.5-6.2 6.8Z" fill="#fff" />
        <path d="M11.6 15.8c-.1-2.7-2.1-4.6-5.2-4.9-.2 3.2 1.9 5.3 5.2 5.6Z" fill="#d9ffe9" />
      </>
    ),
  },
  cash: {
    bg: 'linear-gradient(140deg, #12a594 0%, #0c7a74 55%, #095b5c 100%)',
    glyph: (
      <>
        <rect x="3.2" y="6.6" width="17.6" height="10.8" rx="2.4" fill="none" stroke="#fff" strokeWidth="1.7" />
        <circle cx="12" cy="12" r="2.7" fill="#fff" />
        <circle cx="6.1" cy="12" r="1.05" fill="#fff" />
        <circle cx="17.9" cy="12" r="1.05" fill="#fff" />
      </>
    ),
  },
};

export function CePaymentBadge({
  method,
  size = 22,
}: {
  method: PaymentMethodId;
  size?: number;
}) {
  const mark = MARKS[method] || MARKS.cash;
  return (
    <span
      data-layer={`icon/pay-${method}`}
      className="pay-mark"
      style={{ width: size, height: size, background: mark.bg }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" width={size} height={size} focusable="false" aria-hidden="true">
        {mark.glyph}
      </svg>
    </span>
  );
}
