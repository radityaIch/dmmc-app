import { authServer } from "@/app/lib/auth/server";

async function handle(request: Request) {
    if (!authServer) return Response.json({ message: "Sign-in is unavailable." }, { status: 503 });
    return request.method === "GET" ? authServer.handler.GET(request) : authServer.handler.POST(request);
}

export { handle as GET, handle as POST };
