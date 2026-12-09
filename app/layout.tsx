import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "RentalOS Indonesia",
  description: "Sistem manajemen rental kendaraan untuk bisnis Indonesia."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}