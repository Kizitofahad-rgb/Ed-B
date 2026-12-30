import { createFileRoute } from "@tanstack/react-router";
import { fetchPawaPayActiveConf, getPawaPayConfigSummary } from "@/lib/server/pawapay.server";

export const Route = createFileRoute("/api/pawapay/active-conf")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const country = url.searchParams.get("country") ?? "UGA";
        const rawOp = (url.searchParams.get("operationType") ?? "DEPOSIT").toUpperCase();
        const operationType =
          rawOp === "PAYOUT" || rawOp === "REFUND" || rawOp === "DEPOSIT" ? rawOp : "DEPOSIT";

        const config = getPawaPayConfigSummary();
        if (!config.configured) {
          return new Response(
            JSON.stringify({
              ok: false,
              config,
              errorCode: "MISSING_PAWAPAY_TOKEN",
              message:
                "PawaPay_API is not yet available in server environment. Confirm the secret name and restart the dev server.",
            }),
            {
              status: 503,
              headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
            },
          );
        }

        const result = await fetchPawaPayActiveConf({ country, operationType });
        return new Response(
          JSON.stringify({
            ok: result.ok,
            config,
            country,
            operationType,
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
