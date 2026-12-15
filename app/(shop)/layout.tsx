import Header from "@/components/Header";
import Footer, { WhatsAppFab } from "@/components/Footer";
import CartDrawer from "@/components/CartDrawer";
import MobileNav from "@/components/MobileNav";
import TermsPopup from "@/components/TermsPopup";
import AdBox from "@/components/AdBox";

export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:rounded-full focus:bg-brand focus:px-4 focus:py-2 focus:text-white">
        Skip to content
      </a>
      <Header />
      <main id="main" className="min-h-[60vh] pb-28 lg:pb-0">
        {children}
      </main>
      <Footer />
      <CartDrawer />
      <MobileNav />
      <WhatsAppFab />
      <TermsPopup />
      <AdBox />
    </>
  );
}
