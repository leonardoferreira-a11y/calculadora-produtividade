import { Poppins } from "next/font/google";
import "./globals.css";

// Fonte padrão de TODAS as telas. Poppins não é fonte variável: os pesos usados
// pelas classes do Tailwind (font-light … font-black) precisam ser listados.
const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800", "900"],
  display: "swap",
});

export const metadata = {
  title: 'CalculArco',
  description: 'Sistema de Planejamento de Produção',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={poppins.variable}>
      <head>
        {/* GALERIA DE ÍCONES (FontAwesome) */}
        <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css" />
      </head>
      <body className={poppins.className}>{children}</body>
    </html>
  );
}
