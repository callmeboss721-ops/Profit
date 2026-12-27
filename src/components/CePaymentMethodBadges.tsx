import React from 'react';
import { resolveCeAsset } from '@/lib/asset-map';

export type PaymentMethodId = 'visa' | 'mastercard' | 'promptpay' | 'truemoney' | 'kbank' | 'cash';

export const PAYMENT_METHOD_LABELS: Record<PaymentMethodId, string> = {
  truemoney: 'TrueMoney',
  promptpay: 'PromptPay QR',
  visa: 'VISA',
  mastercard: 'Mastercard',
  kbank: 'KBank',
  cash: 'เงินสด',
};

const METHODS: PaymentMethodId[] = ['truemoney', 'promptpay', 'visa', 'mastercard', 'kbank', 'cash'];

const MARKS: Record<PaymentMethodId, string> = {
  truemoney: 'pay-truemoney',
  promptpay: 'pay-promptpay-qr',
  visa: 'pay-visa-chip',
  mastercard: 'pay-mastercard',
  kbank: 'pay-kbank',
  cash: 'pay-cash-stack',
};

/** 128px rounded 3D payment tiles (`/assets/ui/png/v21/mini/*.webp`). */
export function CePaymentBadge({
  method,
  size = 24,
}: {
  method: PaymentMethodId;
  size?: number;
}) {
  const key = METHODS.includes(method) ? method : 'cash';
  return (
    <img
      src={resolveCeAsset(MARKS[key])}
      alt=""
      width={size}
      height={size}
      aria-hidden="true"
      draggable={false}
      decoding="sync"
      data-layer={`icon/pay-${key}`}
      className="pay-mark"
      style={{ width: size, height: size }}
    />
  );
}
