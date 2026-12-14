"use client";

import Link from "next/link";
import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { useSettings, type Settings } from "./Providers";
import { naira, waLink } from "@/lib/format";

export type StaticKey = "about" | "contact" | "faq" | "shipping" | "terms" | "privacy";

function Shell({ title, intro, children }: { title: string; intro?: string; children: React.ReactNode }) {
  return (
    <div className="container-x max-w-3xl py-8 sm:py-12">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
      {intro && <p className="mt-3 text-base text-muted">{intro}</p>}
      <div className="mt-8 space-y-8 text-[15px] leading-relaxed text-ink/90 [&_h2]:mb-2 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-ink [&_li]:ml-5 [&_li]:list-disc [&_li]:pl-1 [&_a]:text-brand [&_a]:underline">
        {children}
      </div>
    </div>
  );
}

const Sec = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section>
    <h2>{title}</h2>
    <div className="space-y-2">{children}</div>
  </section>
);

function About({ s }: { s: Settings }) {
  return (
    <Shell title={`About ${s.storeName}`} intro={`${s.storeName} is a Nigerian store for fashion and jewellery accessories — pieces you can wear every day, at honest, fixed prices.`}>
      <Sec title="What we do">
        <p>We stock necklaces, earrings, bracelets, rings, watches, bags, belts, sunglasses and hair accessories, chosen for quality you can see and prices you can afford. Every price on the site is in Naira and what you see is what you pay.</p>
      </Sec>
      <Sec title="How shopping works">
        <ul>
          <li>Browse and add to your cart — no account needed.</li>
          <li>Pay securely with Paystack using card, bank transfer or USSD.</li>
          <li>We pack and deliver to your state. Track every order with your order number.</li>
        </ul>
      </Sec>
      <Sec title="Find us">
        <p>{s.address}</p>
        <p>Questions? <Link href="/contact">Contact us</Link> or message us on <a href={waLink(s.whatsapp, `Hello ${s.storeName}!`)} target="_blank" rel="noopener noreferrer">WhatsApp</a>.</p>
      </Sec>
    </Shell>
  );
}

function Contact({ s }: { s: Settings }) {
  const items = [
    { icon: MessageCircle, label: "WhatsApp (fastest)", value: "Chat with us", href: waLink(s.whatsapp, `Hello ${s.storeName}, I need help.`), external: true },
    { icon: Phone, label: "Phone", value: s.phone, href: `tel:${s.phone.replace(/\s/g, "")}` },
    { icon: Mail, label: "Email", value: s.email, href: `mailto:${s.email}` },
  ];
  return (
    <Shell title="Contact us" intro="We reply fast. For anything about an order, please include your order number.">
      <div className="grid gap-3 sm:grid-cols-3">
        {items.map(({ icon: Icon, label, value, href, external }) => (
          <a key={label} href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="!no-underline rounded-2xl border border-line p-5 transition hover:border-brand hover:bg-brand-50">
            <Icon className="mb-3 h-6 w-6 text-brand" />
            <p className="text-xs text-muted">{label}</p>
            <p className="break-words font-semibold text-ink">{value}</p>
          </a>
        ))}
      </div>
      <div className="flex items-start gap-3 rounded-2xl bg-brand-50 p-5">
        <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-brand" />
        <div>
          <p className="font-semibold">Our address</p>
          <p className="text-muted">{s.address}</p>
        </div>
      </div>
      <p>Already ordered? <Link href="/track">Track your order</Link>.</p>
    </Shell>
  );
}

function Faq({ s }: { s: Settings }) {
  const qa: [string, React.ReactNode][] = [
    ["Do I need an account to order?", "No. You can check out as a guest with your name, phone, email and delivery address."],
    ["How do I pay?", "Payments are handled by Paystack. You can pay with a debit card, bank transfer or USSD. We never see or store your card details."],
    ["How much is delivery?", <>Delivery depends on your state and is shown at checkout before you pay.{s.freeDeliveryThreshold > 0 && <> Orders of {naira(s.freeDeliveryThreshold)} or more ship free.</>}</>],
    ["How long does delivery take?", <>See our <Link href="/shipping-returns">Shipping &amp; Returns</Link> page for estimated delivery times.</>],
    ["How do I track my order?", <>Use the <Link href="/track">Track Order</Link> page with your order number and the email or phone number you used at checkout.</>],
    ["Can I return an item?", <>Yes, within the return window for eligible items. Details are on <Link href="/shipping-returns">Shipping &amp; Returns</Link>.</>],
    ["What if a product is out of stock?", "Out-of-stock items can't be added to your cart. Message us on WhatsApp and we'll tell you when it's coming back."],
    ["Is my payment safe?", "Yes. Every payment is confirmed directly with Paystack by our server before your order is marked as paid."],
  ];
  return (
    <Shell title="Frequently asked questions">
      <div className="divide-y divide-line rounded-2xl border border-line">
        {qa.map(([q, a]) => (
          <details key={q} className="group p-4">
            <summary className="cursor-pointer list-none font-semibold marker:hidden">
              <span className="flex items-center justify-between gap-3">{q}<span className="text-brand transition group-open:rotate-45">+</span></span>
            </summary>
            <div className="mt-2 text-muted">{a}</div>
          </details>
        ))}
      </div>
      <p>Still stuck? <Link href="/contact">Contact us</Link>.</p>
    </Shell>
  );
}

function Shipping({ s }: { s: Settings }) {
  return (
    <Shell title="Shipping & Returns" intro="Clear rules, no surprises.">
      <Sec title="Delivery">
        <ul>
          <li>We deliver to all 36 states and the FCT.</li>
          <li>Your delivery fee is based on your state and is shown at checkout before you pay.</li>
          {s.freeDeliveryThreshold > 0 && <li>Orders of {naira(s.freeDeliveryThreshold)} and above get free delivery.</li>}
          <li>Orders are processed after payment is confirmed. Estimated delivery: 1–3 working days within and near {s.address.split(",")[0]}, and 3–7 working days for other states.</li>
          <li>You can follow progress any time on the <Link href="/track">Track Order</Link> page.</li>
        </ul>
      </Sec>
      <Sec title="Returns & exchanges">
        <ul>
          <li>Contact us within 7 days of receiving your order if an item is wrong, damaged or not as described.</li>
          <li>Items must be unused, in original packaging, with proof of purchase (your order number).</li>
          <li>For hygiene reasons, earrings and hair accessories can only be returned if unopened or faulty.</li>
          <li>We will exchange for the same item, a different size or colour, or refund to your original payment method once we receive and check the item.</li>
        </ul>
      </Sec>
      <Sec title="Cancellations & refunds">
        <p>Orders can be cancelled before they are shipped. Refunds go back through Paystack to your original payment method and may take a few working days to reach your bank.</p>
      </Sec>
      <Sec title="Need help?">
        <p><Link href="/contact">Contact us</Link> or <a href={waLink(s.whatsapp, `Hello ${s.storeName}, I have a question about shipping/returns.`)} target="_blank" rel="noopener noreferrer">WhatsApp us</a> with your order number.</p>
      </Sec>
    </Shell>
  );
}

function Terms({ s }: { s: Settings }) {
  return (
    <Shell title="Terms & Conditions" intro={`Please read these terms before ordering from ${s.storeName}.`}>
      <Sec title="1. Using this site">
        <p>By placing an order you confirm that the information you give is accurate and that you are at least 18 years old or have a parent or guardian&apos;s permission.</p>
      </Sec>
      <Sec title="2. Prices & payment">
        <p>All prices are in Nigerian Naira (₦) and are fixed. We recompute your total on our server at checkout, including delivery and any coupon. Payment is processed by Paystack; an order is only confirmed once Paystack confirms your payment to us.</p>
      </Sec>
      <Sec title="3. Availability">
        <p>Stock is reserved only after payment is confirmed. If an item becomes unavailable after payment, we will contact you to offer a replacement or a full refund.</p>
      </Sec>
      <Sec title="4. Delivery">
        <p>Delivery estimates are not guaranteed. Please provide a complete, reachable address and phone number. See <Link href="/shipping-returns">Shipping &amp; Returns</Link>.</p>
      </Sec>
      <Sec title="5. Returns & refunds">
        <p>Returns and refunds are governed by our <Link href="/shipping-returns">Shipping &amp; Returns</Link> policy.</p>
      </Sec>
      <Sec title="6. Product information">
        <p>We try to show colours and sizes accurately, but screens differ. Slight variations in colour can occur.</p>
      </Sec>
      <Sec title="7. Liability">
        <p>To the extent permitted by Nigerian law, our liability for any order is limited to the amount you paid for it.</p>
      </Sec>
      <Sec title="8. Contact">
        <p>Questions about these terms: <a href={`mailto:${s.email}`}>{s.email}</a>.</p>
      </Sec>
    </Shell>
  );
}

function Privacy({ s }: { s: Settings }) {
  return (
    <Shell title="Privacy Policy" intro={`How ${s.storeName} handles your personal data, in line with the Nigeria Data Protection Act.`}>
      <Sec title="What we collect">
        <p>When you order: your name, phone number, email, delivery address (state and LGA) and the items you buy. Your cart and wishlist are stored only in your own browser.</p>
      </Sec>
      <Sec title="Payments">
        <p>Card and bank details are entered on Paystack&apos;s secure payment window. We never see or store them. We keep your Paystack transaction reference and amount to confirm payment and handle refunds.</p>
      </Sec>
      <Sec title="How we use your data">
        <ul>
          <li>To process, deliver and support your order.</li>
          <li>To let you track your order.</li>
          <li>To prevent fraud and meet legal obligations.</li>
        </ul>
        <p>We do not sell your data.</p>
      </Sec>
      <Sec title="Sharing">
        <p>We share only what is needed with Paystack (payments), delivery partners (name, phone, address) and our hosting providers.</p>
      </Sec>
      <Sec title="Your rights">
        <p>You can ask to see, correct or delete your personal data at any time by emailing <a href={`mailto:${s.email}`}>{s.email}</a>. Some records must be kept for accounting and legal reasons.</p>
      </Sec>
      <Sec title="Cookies & storage">
        <p>We use your browser&apos;s local storage for your cart, wishlist and chosen delivery state. We do not use advertising trackers.</p>
      </Sec>
    </Shell>
  );
}

export default function StaticPageView({ page }: { page: StaticKey }) {
  const s = useSettings();
  switch (page) {
    case "about":
      return <About s={s} />;
    case "contact":
      return <Contact s={s} />;
    case "faq":
      return <Faq s={s} />;
    case "shipping":
      return <Shipping s={s} />;
    case "terms":
      return <Terms s={s} />;
    case "privacy":
      return <Privacy s={s} />;
  }
}
