import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { getPawaPayConfigSummary, initiatePawaPayDeposit } from "@/lib/server/pawapay.server";

const DepositRequestSchema = z.object({
  depositId: z.string().uuid().optional(),
  amountUGX: z.number().int().min(500).max(50_000_000),
  phoneNumber: z.string().min(9).max(20),
  provider: z.enum(["MTN_MOMO_UGA", "AIRTEL_OAPI_UGA"]).optional(),
  customerMessage: z.string().max(40).optional(),
  clientReferenceId: z.string().max(64).optional(),
  requestId: z.string().max(64).optional(),
  payerLabel: z.string().max(60).optional(),
});

export const Route = createFileRoute("/api/pawapay/deposits")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const config = getPawaPayConfigSummary();
        if (!config.configured) {
          return new Response(
            JSON.stringify({
              ok: false,
              environment: config.environment,
              errorCode: "MISSING_PAWAPAY_TOKEN",
              errorMessage: "PawaPay_API secret is not available on the server.",
            }),
            {
              status: 503,
              headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
            },
          );
        }

        let body: unknown;
        try {
          body = await request.json();
        } catch {
          return new Response(
            JSON.stringify({
              ok: false,
              errorCode: "INVALID_JSON",
              errorMessage: "Request body must be valid JSON.",
            }),
            { status: 400, headers: { "Content-Type": "application/json" } },
          );
        }

        const parsed = DepositRequestSchema.safeParse(body);
        if (!parsed.success) {
          return new Response(
            JSON.stringify({
              ok: false,
              errorCode: "VALIDATION_ERROR",
              errorMessage: parsed.error.issues[0]?.message ?? "Invalid deposit payload.",
            }),
            { status: 400, headers: { "Content-Type": "application/json" } },
          );
        }

        try {
          const result = await initiatePawaPayDeposit(parsed.data);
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
        } catch (err) {
          return new Response(
            JSON.stringify({
              ok: false,
              errorCode: "DEPOSIT_INPUT_ERROR",
              errorMessage:
                err instanceof Error ? err.message : "Could not build PawaPay deposit request.",
            }),
            { status: 400, headers: { "Content-Type": "application/json" } },
          );
        }
      },
    },
  },
});
