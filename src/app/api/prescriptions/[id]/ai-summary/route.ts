import { prisma } from "@/lib/prisma";
import { requireAuth, jsonError, jsonSuccess } from "@/lib/api-auth";
import { generatePrescriptionSummary } from "@/lib/gemini";

export async function POST(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const { error, session } = await requireAuth(["PATIENT"]);
  if (error) return error;

  const patient = await prisma.patient.findUnique({
    where: { userId: session!.user.id },
  });
  if (!patient) return jsonError("Patient not found", 404);

  const prescription = await prisma.prescription.findUnique({
    where: { id: params.id },
  });
  if (!prescription || prescription.patientId !== patient.id) {
    return jsonError("Prescription not found", 404);
  }

  if (prescription.aiSummary) {
    return jsonSuccess(prescription);
  }

  try {
    const aiSummary = await generatePrescriptionSummary({
      diagnosis: prescription.diagnosis,
      medicines: prescription.medicines,
      dosage: prescription.dosage,
      notes: prescription.notes,
    });

    const updated = await prisma.prescription.update({
      where: { id: prescription.id },
      data: { aiSummary },
      include: {
        doctor: { select: { fullName: true, specialization: true } },
        appointment: { select: { scheduledAt: true, mode: true } },
      },
    });

    return jsonSuccess(updated);
  } catch (e) {
    const message =
      e instanceof Error ? e.message : "Failed to generate AI summary";
    return jsonError(message, 500);
  }
}
