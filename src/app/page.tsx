import { ContentProvider } from "@/cms/useContent";
import { CafePage } from "@/components/CafePage";

export default function Home() {
  return (
    <ContentProvider>
      <CafePage />
    </ContentProvider>
  );
}
