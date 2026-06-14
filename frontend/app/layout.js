import "./globals.css";

export const metadata = {
  title: "Vows & Vines — Find Your Perfect Wedding Vendors",
  description:
    "Sri Lanka's most beautiful wedding planning platform. Discover photographers, caterers, decorators, and more.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
