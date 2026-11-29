import "./globals.css";
export const metadata = { title: "CampusFest Growth Center", description: "Growth analytics, execution and AI analyst for CampusFest" };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (<html lang="en"><body>{children}</body></html>);
}
