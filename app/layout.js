import "./globals.css";

export const metadata = {
  title: "VCF Cleaner — Nettoyage de contacts",
  description: "Nettoyez, comparez et fusionnez vos fichiers de contacts VCF directement dans votre navigateur."
};

export default function RootLayout({ children }) {
  return <html lang="fr"><body>{children}</body></html>;
}
