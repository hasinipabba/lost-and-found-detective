import type { Metadata } from "next";
import { Big_Shoulders, IBM_Plex_Mono, Space_Grotesk } from "next/font/google";
import { ChromeShell } from "@/components/ChromeShell";
import "./globals.css";

const bigShoulders = Big_Shoulders({
  subsets: ["latin"],
  weight: ["800"],
  variable: "--font-display",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: "DETECTIVE · Campus Lost & Found",
  description:
    "AI-powered lost & found investigation board for campuses, public spaces, and large events.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${bigShoulders.variable} ${spaceGrotesk.variable} ${ibmPlexMono.variable}`}
    >
      <body className="antialiased min-h-screen">
        <ChromeShell>{children}</ChromeShell>
      </body>
    </html>
  );
}
