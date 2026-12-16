import "./globals.css";
export const metadata = {
  title: "Contest Notifier",
  description: "Codeforces and AtCoder alerts for Discord",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{if(localStorage.getItem('cn-theme')==='light')document.documentElement.dataset.theme='light'}catch{}",
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
