import "./globals.css";
import { Press_Start_2P, VT323 } from "next/font/google";
import type { Metadata } from "next";
import { Provider } from "@/lib/store";
import Nav from "@/components/Nav";
import { StickerStrip } from "@/components/Stickers";

// Pixel look: Press Start 2P for titles and buttons, VT323 for readable body text.
const body = VT323({ subsets: ["latin"], variable: "--font-body", weight: "400" });
const display = Press_Start_2P({ subsets: ["latin"], variable: "--font-display", weight: "400" });
export const metadata: Metadata = { title: "Pippo", description: "Fitness that adapts to how you feel today." };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${body.variable} ${display.variable}`}>
      <body className="font-sans">
        <Provider>
          <main className="page">
            <StickerStrip />
            {children}
          </main>
          <Nav />
        </Provider>
      </body>
    </html>
  );
}
