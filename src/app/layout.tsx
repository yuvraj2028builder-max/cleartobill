import "@fontsource-variable/dm-sans";
import "@fontsource-variable/source-serif-4";
import "./globals.css";
export const metadata = {
  title: "ClearToBill — Invoice readiness",
  description: "Find invoice blockers before sending and track the next step.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
