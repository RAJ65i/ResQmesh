import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ResQMesh X — Intelligent Disaster Response Platform",
  description:
    "When Networks Fail, ResQMesh Connects Lives. Offline-first ESP32-LoRa emergency communication, GPS tracking, explainable AI prioritization, digital twin simulation, and rescue coordination.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="font-sans antialiased bg-navy-950 text-slate-100 selection:bg-signal-cyan/30 selection:text-white">
        {children}
      </body>
    </html>
  );
}
