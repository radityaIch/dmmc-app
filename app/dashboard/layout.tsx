import { redirect } from "next/navigation";
import { authServer } from "@/app/lib/auth/server";

export default async function DashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    if (!authServer || !(await authServer.isAuthenticated())) redirect("/auth");

    return <>{children}</>;
}
