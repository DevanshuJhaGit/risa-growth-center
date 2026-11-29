import "./globals.css";
export const metadata = { title: "CampusFest Growth Center", description: "Attendee funnel analytics, campaign and task management, and an AI growth analyst for CampusFest Mumbai" };
export const viewport = { themeColor: "#0a0a0a" };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (<html lang="en-IN"><body>{children}</body></html>);
}
