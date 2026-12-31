import type { JSX, ReactNode } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { requestLocale } from "@/shared/locale-server";
import { project } from "@/shared/project";
import "./globals.css";
import { LOADING_HANDOFF_SCRIPT } from "./handoff";
import { Providers } from "./providers";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await requestLocale();
  return {
    description: project.description[locale],
    metadataBase: new URL(project.url),
    title: {
      default: project.name,
      template: "%s",
    },
  };
}

export default async function RootLayout({
  children,
}: {
  children: ReactNode;
}): Promise<JSX.Element> {
  await connection();
  const locale = await requestLocale();

  return (
    <html className="ui-dark" lang={locale} suppressHydrationWarning>
      <body className="text-content antialiased" suppressHydrationWarning>
        <script
          dangerouslySetInnerHTML={{ __html: LOADING_HANDOFF_SCRIPT }}
          suppressHydrationWarning
        />
        <Providers locale={locale}>{children}</Providers>
      </body>
    </html>
  );
}
