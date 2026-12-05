import { PdfImportProvider } from "@/components/import/pdf-import-provider";
import { SiteHeader } from "@/components/layout/site-header";

export default function MainLayout({ children }: LayoutProps<"/">) {
  return (
    <PdfImportProvider>
      <SiteHeader />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-12 sm:px-8">
        {children}
      </main>
    </PdfImportProvider>
  );
}
