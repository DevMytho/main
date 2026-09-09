import "./globals.css";
import { JetBrains_Mono } from "next/font/google";
import { ThemeProvider } from "./components/ThemeProvider";
import siteConfig from "@/site.config";

// Full-monospace terminal aesthetic. Variable font keeps the payload small.
const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata = {
  title: `${siteConfig.identity.user}@${siteConfig.identity.host}:~`,
  description: siteConfig.identity.tagline,
  icons: {
    icon: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    // Dark terminal theme by default; ThemeToggle flips to the light palette.
    <html lang="en" suppressHydrationWarning>
      <body className={jetbrainsMono.variable}>
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
