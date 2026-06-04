import { prisma } from "@/lib/prisma";
import { requireAuth, jsonError, jsonSuccess } from "@/lib/api-auth";
import { prescriptionSchema } from "@/lib/validations";

export async function POST(request: Request) {
  const { error, session } = await requireAuth(["DOCTOR"]);
  if (error) return error;

  const body = await request.json();
  const parsed = prescriptionSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message || "Invalid prescription");
  }

  const doctor = await prisma.doctor.findUnique({
    where: { userId: session!.user.id },
  });
  if (!doctor) return jsonError("Doctor not found", 404);

  const appointment = await prisma.appointment.findFirst({
    where: {
      id: parsed.data.appointmentId,
      doctorId: doctor.id,
      patientId: parsed.data.patientId,
      status: "COMPLETED",
    },
    include: { prescription: true },
  });
  if (!appointment) {
    return jsonError("Completed appointment not found or access denied", 404);
  }
  if (appointment.prescription) {
    return jsonError("A prescription already exists for this appointment", 409);
  }

  const prescription = await prisma.prescription.create({
    data: {
      appointmentId: parsed.data.appointmentId,
      patientId: parsed.data.patientId,
      doctorId: doctor.id,
      diagnosis: parsed.data.diagnosis,
      medicines: parsed.data.medicines,
      dosage: parsed.data.dosage,
      notes: parsed.data.notes,
    },
    include: {
      doctor: { select: { fullName: true } },
      appointment: true,
    },
  });

  return jsonSuccess(prescription, 201);
}

export async function GET(request: Request) {
  const { error, session } = await requireAuth(["DOCTOR", "PATIENT"]);
  if (error) return error;

  const { searchParams } = new URL(request.url);
  const patientId = searchParams.get("patientId");

  if (session!.user.role === "PATIENT") {
    const patient = await prisma.patient.findUnique({
      where: { userId: session!.user.id },
    });
    if (!patient) return jsonError("Patient not found", 404);

    const list = await prisma.prescription.findMany({
      where: { patientId: patient.id },
      include: {
        doctor: { select: { fullName: true, specialization: true } },
        appointment: { select: { scheduledAt: true, mode: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    return jsonSuccess(list);
  }

  const doctor = await prisma.doctor.findUnique({
    where: { userId: session!.user.id },
  });
  if (!doctor) return jsonError("Doctor not found", 404);

  const list = await prisma.prescription.findMany({
    where: {
      doctorId: doctor.id,
      ...(patientId ? { patientId } : {}),
    },
    include: {
      patient: { select: { fullName: true, age: true } },
      appointment: { select: { scheduledAt: true, mode: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  return jsonSuccess(list);
}
