import type { Metadata } from "next";
import "./styles.css";
import "./inbox-mobile.css";
import "./brand-theme.css";

export const metadata: Metadata = {
  title: "IPTEKNESIA | Commerce Desk",
  description: "Ruang kerja operasional commerce IPTEKNESIA.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="id"><body>{children}</body></html>;
}
