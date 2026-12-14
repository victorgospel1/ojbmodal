"use client";

type PaystackResponse = { reference: string; status: string };
type PaystackHandler = { openIframe: () => void };
type PaystackSetup = {
  key: string;
  email: string;
  amount: number; // kobo
  currency: "NGN";
  ref: string;
  metadata?: Record<string, unknown>;
  callback: (r: PaystackResponse) => void;
  onClose: () => void;
};
declare global {
  interface Window {
    PaystackPop?: { setup: (o: PaystackSetup) => PaystackHandler };
  }
}

let loading: Promise<void> | null = null;

export function loadPaystack(): Promise<void> {
  if (typeof window === "undefined") return Promise.reject(new Error("no window"));
  if (window.PaystackPop) return Promise.resolve();
  if (loading) return loading;
  loading = new Promise<void>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://js.paystack.co/v1/inline.js";
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => {
      loading = null;
      reject(new Error("Could not load Paystack. Check your internet connection and try again."));
    };
    document.head.appendChild(s);
  });
  return loading;
}

export async function openPaystack(opts: {
  email: string;
  amountKobo: number;
  reference: string;
  orderNumber: string;
  name: string;
  onSuccess: (reference: string) => void;
  onClose: () => void;
}) {
  const key = process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY;
  if (!key) throw new Error("Payments are not configured yet (missing Paystack public key).");
  await loadPaystack();
  if (!window.PaystackPop) throw new Error("Paystack failed to load");
  const handler = window.PaystackPop.setup({
    key,
    email: opts.email,
    amount: opts.amountKobo,
    currency: "NGN",
    ref: opts.reference,
    metadata: { orderNumber: opts.orderNumber, custom_fields: [{ display_name: "Order", variable_name: "order_number", value: opts.orderNumber }, { display_name: "Customer", variable_name: "customer", value: opts.name }] },
    // NOTE: Paystack rejects async callbacks, so these are plain functions.
    callback: (r) => opts.onSuccess(r.reference),
    onClose: () => opts.onClose(),
  });
  handler.openIframe();
}
