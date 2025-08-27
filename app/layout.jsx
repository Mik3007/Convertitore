export const metadata = {
  title: "Convertitore CSV → XLSX",
  description: "Tool per convertire i CSV in XLSX"
};

export default function RootLayout({ children }) {
  return (
    <html lang="it">
      <body style={{ margin: 0, background: "#f8fafc" }}>
        {children}
      </body>
    </html>
  );
}