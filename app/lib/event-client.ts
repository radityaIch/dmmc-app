import { useMutation as useLiveMutation, useQuery as useLiveQuery } from "convex/react";

// The UI can render its empty states without mounting a Convex provider.
export const useQuery: typeof useLiveQuery = process.env.NEXT_PUBLIC_CONVEX_URL
    ? useLiveQuery
    : () => undefined;

export const useMutation = process.env.NEXT_PUBLIC_CONVEX_URL
    ? useLiveMutation
    : () => async () => { throw new Error("Event storage offline"); };
