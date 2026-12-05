// Die Layout-CSS liegt weiter unter `design/` — dieselben Dateien, die auch die
// Entwürfe benutzen. Eine Kopie im Anwendungsordner würde unweigerlich
// auseinanderlaufen, und die Entwürfe sind das Vergleichsmaterial.

import "../../design/schriften.css";
import "../../design/base.css";
import "../../design/cv.css";
import "../../design/mappe.css";
import "./werkbank.css";

export const metadata = {
  title: "Bewerbungserstellungsprogramm",
  description: "Bewerbungsmappen aus gepflegten Profildaten",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de">
      <body>{children}</body>
    </html>
  );
}
