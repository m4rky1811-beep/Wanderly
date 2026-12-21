
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Manrope, Bricolage_Grotesque } from "next/font/google";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import TravelAgentChat from "@/components/TravelAgentChat";
import "./globals.css";

const body = Manrope({
  subsets: ["latin"],
  variable: "--font-body",
});

const heading = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-heading",
});

export const metadata: Metadata = {
  title: "Wanderly | Discover Your Next Adventure",
  description:
    "Explore destinations, discover tour packages and book your next travel adventure.",
};

export default function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <html lang="en" className={`${body.variable} ${heading.variable}`}>
      <body className="flex min-h-screen flex-col font-sans antialiased">
        <Navbar />
        {children}
        <Footer />
        <TravelAgentChat />
      </body>
    </html>
  );
}
