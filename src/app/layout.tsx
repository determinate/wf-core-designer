import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Workflow Core Designer",
  description: "Visual designer and monitor for .NET WorkflowCore definitions",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body style={{ margin: 0, padding: 0, height: '100vh', overflow: 'hidden' }}>
        <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', overflow: 'hidden' }}>
          <main style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}
