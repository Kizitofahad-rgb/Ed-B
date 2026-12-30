import { createFileRoute } from "@tanstack/react-router";
import { getPawaPayDepositStatus } from "@/lib/server/pawapay.server";

export const Route = createFileRoute("/api/pawapay/deposits/$depositId")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const result = await getPawaPayDepositStatus(params.depositId);
        return new Response(
          JSON.stringify({
            ok: result.ok,
            environment: result.environment,
            simulated: result.environment === "sandbox",
            callbacksEnabled: false,
            data: result.data ?? null,
            errorCode: result.errorCode ?? null,
            errorMessage: result.errorMessage ?? null,
          }),
          {
            status: result.ok ? 200 : result.status,
            headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
          },
        );
      },
    },
  },
});
