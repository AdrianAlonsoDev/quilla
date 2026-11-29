import type { Metadata } from "next";
import { cookies } from "next/headers";
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "./globals.css";
import { productPromise } from "../content/product";
export const metadata: Metadata = {
  title: {
    default: "Quilla — Gestión de seguros marítimos, de código abierto",
    template: "%s · Quilla",
  },
  description: productPromise,
};
const initializeTheme = `try{var t=document.documentElement.dataset.theme;if(!t){t=localStorage.getItem('quilla-theme');if(t!=='light'&&t!=='dark')t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';document.documentElement.dataset.theme=t;}document.documentElement.style.colorScheme=t;}catch{document.documentElement.dataset.theme='light';}`;
export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const saved = (await cookies()).get("quilla-theme")?.value;
  const theme = saved === "dark" || saved === "light" ? saved : undefined;
  return (
    <html lang="es" data-theme={theme} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: initializeTheme }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
