import CaseDetailClient from "@/components/staff/CaseDetailClient";

export const metadata = { title: "Case · Nexura staff console" };

export default async function CaseDetailPage({ params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params;
  return <CaseDetailClient refCode={ref.toUpperCase()} />;
}
