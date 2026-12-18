import "./globals.css";
import Shell from "./shell";

export const metadata = { title: "LifeOS" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (<html lang="en" suppressHydrationWarning><body><Shell>{children}</Shell></body></html>);
}
