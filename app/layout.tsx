import "./globals.css";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "KIRIMI TRADERS",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#F2F3F5",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="m-0 p-0 w-full h-[100dvh] overflow-hidden bg-[#F2F3F5]">
        {children}
      </body>
    </html>
  );
}