import { prisma } from "@/lib/prisma";
import { requireAuth, jsonError, jsonSuccess } from "@/lib/api-auth";

export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const { error, session } = await requireAuth(["DOCTOR", "PATIENT"]);
  if (error) return error;

  const prescription = await prisma.prescription.findUnique({
    where: { id: params.id },
    include: {
      doctor: { select: { fullName: true, specialization: true } },
      patient: { select: { fullName: true } },
      appointment: { select: { scheduledAt: true, mode: true } },
    },
  });
  if (!prescription) return jsonError("Prescription not found", 404);

  if (session!.user.role === "PATIENT") {
    const patient = await prisma.patient.findUnique({
      where: { userId: session!.user.id },
    });
    if (!patient || prescription.patientId !== patient.id) {
      return jsonError("Forbidden", 403);
    }
  } else {
    const doctor = await prisma.doctor.findUnique({
      where: { userId: session!.user.id },
    });
    if (!doctor || prescription.doctorId !== doctor.id) {
      return jsonError("Forbidden", 403);
    }
  }

  return jsonSuccess(prescription);
}
