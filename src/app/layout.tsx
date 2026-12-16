import "./globals.css";
export const metadata = {
  title: "Contest Notifier",
  description: "Codeforces and AtCoder alerts for Discord",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
