import { PartnerDetail } from "@/components/customer/partner-detail";

// Partner data is read from the browser store after the client session is ready.
export const instant = false;

export default async function PartnerDetailPage({
  params,
}: {
  params: Promise<{ partnerId: string }>;
}) {
  const { partnerId } = await params;
  return <PartnerDetail partnerId={partnerId} />;
}
