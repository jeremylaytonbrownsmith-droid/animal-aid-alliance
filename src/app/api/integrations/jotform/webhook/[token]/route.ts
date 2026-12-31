import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { loadJotformFieldMap } from "@/lib/integrations/jotform/field-map";
import { mapJotformSubmission } from "@/lib/integrations/jotform/map-submission";

// Jotform signs nothing — no HMAC header, no shared secret, no IP
// allowlist exists to verify a webhook actually came from them (their
// own docs don't document one). The token in the URL path is the only
// gate: keep it out of logs and don't echo it back in any response.
// No JOTFORM_WEBHOOK_TOKEN configured means this integration is
// dormant — every request 404s, same "absent env var = inert" pattern
// as the Square payment adapter.
function isAuthorized(pathToken: string): boolean {
  const expected = process.env.JOTFORM_WEBHOOK_TOKEN;
  if (!expected) return false;
  const a = Buffer.from(pathToken);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!isAuthorized(token)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const formData = await request.formData();
  const rawRequestField = formData.get("rawRequest");
  const submissionId = formData.get("submissionID");
  const formId = formData.get("formID");

  if (typeof rawRequestField !== "string" || typeof submissionId !== "string") {
    return NextResponse.json({ error: "Missing rawRequest or submissionID" }, { status: 400 });
  }

  let rawRequest: Record<string, unknown>;
  try {
    rawRequest = JSON.parse(rawRequestField);
  } catch {
    return NextResponse.json({ error: "rawRequest was not valid JSON" }, { status: 400 });
  }

  const existing = await prisma.onlineRegistrationSubmission.findUnique({
    where: { source_externalSubmissionId: { source: "JOTFORM", externalSubmissionId: submissionId } },
  });
  if (existing) {
    // Jotform may redeliver — treat a repeat of the same submission as
    // success rather than creating a duplicate reviewable row.
    return NextResponse.json({ ok: true, duplicate: true });
  }

  const { parsed, unmappedKeys } = mapJotformSubmission(rawRequest, loadJotformFieldMap());

  await prisma.onlineRegistrationSubmission.create({
    data: {
      source: "JOTFORM",
      externalSubmissionId: submissionId,
      externalFormId: typeof formId === "string" ? formId : null,
      rawPayload: rawRequest as object,
      parsedOwnerFirstName: parsed.ownerFirstName ?? null,
      parsedOwnerLastName: parsed.ownerLastName ?? null,
      parsedEmail: parsed.email ?? null,
      parsedPhone: parsed.phone ?? null,
      parsedPatientName: parsed.patientName ?? null,
      parsedSpecies: parsed.species ?? null,
      parsedMicrochipNumber: parsed.microchipNumber ?? null,
      unmappedFieldKeys: unmappedKeys,
    },
  });

  return NextResponse.json({ ok: true });
}
