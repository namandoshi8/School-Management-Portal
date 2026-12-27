import type { Metadata, Viewport } from "next";
import { Inter, Public_Sans, Sora } from "next/font/google";
import { cookies } from "next/headers";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { LOOK_COOKIE, parseLook } from "@/lib/look";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const sora = Sora({ subsets: ["latin"], variable: "--font-sora" });
const publicSans = Public_Sans({ subsets: ["latin"], variable: "--font-public" });

export const metadata: Metadata = {
  title: "Athenaeum School Portal",
  description: "The Athenaeum School portal for students, teachers, parents and admins",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const look = parseLook((await cookies()).get(LOOK_COOKIE)?.value);

  return (
    <html
      lang="en"
      data-look={look}
      className={`${inter.variable} ${sora.variable} ${publicSans.variable}`}
    >
      <body>
        {children}
        <ToastContainer
          position="bottom-right"
          theme={look === "orbit" ? "dark" : "light"}
        />
      </body>
    </html>
  );
}
