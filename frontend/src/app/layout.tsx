import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import "./globals.css";
import { NavigationProgress } from "@/components/ui/navigation-progress";
import { GoogleAuthProviderWrapper } from "@/features/auth/components/google-auth-provider";

const inter = Inter({
  subsets: ["latin", "vietnamese"],
  variable: "--font-inter",
  display: "swap",
  weight: ["300", "400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: {
    default: "SportZone – Cửa hàng thể thao trực tuyến",
    template: "%s | SportZone",
  },
  description:
    "Mua sắm sản phẩm thể thao chính hãng: giày, quần áo, dụng cụ thể thao từ Nike, Adidas, Mizuno và hàng trăm thương hiệu khác.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className={inter.variable}>
      <body className="antialiased">
        <NavigationProgress />
        <GoogleAuthProviderWrapper>
          {children}
        </GoogleAuthProviderWrapper>
        <ToastContainer
          position="top-right"
          autoClose={3500}
          hideProgressBar={false}
          newestOnTop
          closeOnClick
          rtl={false}
          pauseOnFocusLoss
          draggable
          pauseOnHover
          theme="light"
          aria-label="Thông báo"
        />
      </body>
    </html>
  );
}