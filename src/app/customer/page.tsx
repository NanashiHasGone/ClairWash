import { redirect } from "next/navigation";

// RoleGuard withholds this segment until the client session is resolved.
export const instant = false;

export default function CustomerHomePage() {
  redirect("/customer/dashboard");
}
