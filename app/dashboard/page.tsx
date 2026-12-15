import { redirect } from "next/navigation";
import { api } from "@/convex/_generated/api";
import { authServer } from "@/app/lib/auth/server";
import { DashboardClient } from "./DashboardClient";


export default async function DashboardPage() {
    if (!authServer) redirect("/auth");
    const preloadedUser = await authServer.preloadAuthQuery(api.handlers.auth.getCurrentUser);
    return <DashboardClient preloadedUser={preloadedUser} />;
}
