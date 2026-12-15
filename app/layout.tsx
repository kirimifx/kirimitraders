import type { Metadata } from "next";
import "./globals.css";
import "./custom.css";

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export const metadata: Metadata = {
  title: "Kirimi Traders",
  description: "Kirimi Traders - Live Deriv Trading Hub",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, padding: 0, width: "100vw", maxWidth: "100vw", overflowX: "hidden", background: "#070B14" }}>
        <div style={{ width: "100vw", maxWidth: "100vw", margin: 0, padding: 0, overflowX: "hidden" }}>
          {children}
        </div>
      </body>
    </html>
  );
}
