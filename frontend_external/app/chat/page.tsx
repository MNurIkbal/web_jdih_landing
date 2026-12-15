import AsistenAIContent from "@/components/asisten-ai-content";
import { Navbar } from "@/components/navbar";
import { SiteFooter } from "@/components/site-footer";

export default function AsistenAIPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar />
      <main className="h-[calc(100vh-80px)] min-h-[540px] overflow-hidden">
        <AsistenAIContent />
      </main>
      <SiteFooter />
    </div>
  );
}
