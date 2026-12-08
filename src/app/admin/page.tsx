import type { Metadata } from "next";
import { Editor } from "@/cms/Editor";

export const metadata: Metadata = {
  title: "Editor · Click-to-edit CMS demo",
  robots: { index: false },
};

export default function AdminPage() {
  return <Editor />;
}
