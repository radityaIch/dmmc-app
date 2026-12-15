import { redirect } from "next/navigation";
import { authServer } from "@/app/lib/auth/server";
import { api } from "@/convex/_generated/api";

export default async function AdminLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    if (!authServer || !(await authServer.isAuthenticated())) redirect("/auth");

    // Fetch the current user to check their role
    const user = await authServer.fetchAuthQuery(api.handlers.auth.getCurrentUser);
    if (!user || user.role !== "admin") {
        redirect("/dashboard");
    }

    return <>{children}</>;
}
