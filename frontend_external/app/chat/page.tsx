import AsistenAIContent from "@/components/asisten-ai-content";
import { Navbar } from "@/components/navbar";

export default function AsistenAIPage() {
  return (
    <div className="fixed inset-0 flex flex-col overflow-hidden bg-background">
      <div className="shrink-0">
        <Navbar />
      </div>
      <main className="min-h-0 flex-1 overflow-hidden">
        <AsistenAIContent />
      </main>
    </div>
  );
}
