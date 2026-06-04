"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { formatDate } from "@/lib/utils";

interface Appointment {
  id: string;
  status: string;
  mode: string;
  scheduledAt: string;
  prescription?: { id: string } | null;
  patient: {
    id: string;
    fullName: string;
    age: number;
    existingDiseases?: string | null;
    allergies?: string | null;
  };
}

interface DoctorProfile {
  consultationFee: number;
  fullName: string;
}

const textareaClass =
  "w-full rounded-lg border-2 border-slate-300 bg-white px-4 py-3 text-base text-slate-900 placeholder:text-slate-500 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-200 min-h-[96px]";

export default function DoctorDashboard() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [profile, setProfile] = useState<DoctorProfile | null>(null);
  const [fee, setFee] = useState("");
  const [selectedAppt, setSelectedAppt] = useState<Appointment | null>(null);
  const [rx, setRx] = useState({
    diagnosis: "",
    medicines: "",
    dosage: "",
    notes: "",
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  async function loadAppointments() {
    const updated = await fetch("/api/appointments").then((r) => r.json());
    setAppointments(updated);
  }

  useEffect(() => {
    loadAppointments();
    fetch("/api/doctors/profile")
      .then((r) => r.json())
      .then((p: DoctorProfile) => {
        setProfile(p);
        setFee(String(p.consultationFee));
      });
  }, []);

  async function updateFee() {
    await fetch("/api/doctors/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ consultationFee: Number(fee) }),
    });
    setMessage("Consultation fee updated.");
  }

  async function markCompleted(id: string) {
    const res = await fetch(`/api/appointments/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "COMPLETED" }),
    });
    if (!res.ok) {
      const err = await res.json();
      setMessage(err.error || "Could not mark appointment complete.");
      return;
    }
    await loadAppointments();
    setMessage("Appointment marked as completed.");
  }

  async function submitPrescription() {
    if (!selectedAppt) return;
    setSaving(true);
    setMessage("");
    const res = await fetch("/api/prescriptions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        appointmentId: selectedAppt.id,
        patientId: selectedAppt.patient.id,
        ...rx,
      }),
    });
    setSaving(false);
    if (!res.ok) {
      const err = await res.json();
      setMessage(err.error || "Failed to save prescription.");
      return;
    }
    setRx({ diagnosis: "", medicines: "", dosage: "", notes: "" });
    setSelectedAppt(null);
    await loadAppointments();
    setMessage("Prescription saved successfully.");
  }

  const upcoming = appointments.filter(
    (a) => a.status === "CONFIRMED" || a.status === "PENDING"
  );
  const completedWithoutRx = appointments.filter(
    (a) => a.status === "COMPLETED" && !a.prescription
  );

  return (
    <div className="space-y-8">
      <div>
        <h1>Doctor Dashboard</h1>
        <p className="text-lg text-slate-700 mt-2">
          Welcome{profile ? `, ${profile.fullName}` : ""}. Manage your schedule and consultations.
        </p>
      </div>

      {message && (
        <p className="text-lg bg-teal-50 border-2 border-teal-200 text-teal-900 p-4 rounded-lg font-semibold">
          {message}
        </p>
      )}

      <Card>
        <CardContent className="flex flex-wrap gap-4 items-end">
          <Input
            label="Consultation Fee (₹)"
            type="number"
            value={fee}
            onChange={(e) => setFee(e.target.value)}
            className="max-w-xs"
          />
          <Button onClick={updateFee}>Update Fee</Button>
          <Link href="/doctor/slots">
            <Button variant="outline">Manage Time Slots</Button>
          </Link>
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <CardTitle className="mb-4">Upcoming Schedule</CardTitle>
          {upcoming.length === 0 ? (
            <p className="text-base text-slate-700">No upcoming appointments.</p>
          ) : (
            <ul className="space-y-4">
              {upcoming.map((a) => (
                <li
                  key={a.id}
                  className="border-b-2 border-slate-100 pb-4 flex flex-wrap justify-between gap-3"
                >
                  <div>
                    <p className="text-lg font-bold">{a.patient.fullName}</p>
                    <p className="text-base text-slate-700">
                      {formatDate(a.scheduledAt)} · {a.mode}
                    </p>
                    <Badge className="mt-2">{a.status}</Badge>
                  </div>
                  <Button variant="secondary" onClick={() => markCompleted(a.id)}>
                    Mark Completed
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <CardTitle className="mb-4">Completed — Create Prescription</CardTitle>
          {completedWithoutRx.length === 0 ? (
            <p className="text-base text-slate-700">
              No completed appointments awaiting a prescription.
            </p>
          ) : (
            <ul className="space-y-4">
              {completedWithoutRx.map((a) => (
                <li
                  key={a.id}
                  className="border-b-2 border-slate-100 pb-4 flex flex-wrap justify-between gap-3"
                >
                  <div>
                    <p className="text-lg font-bold">{a.patient.fullName}</p>
                    <p className="text-base text-slate-700">
                      {formatDate(a.scheduledAt)} · {a.mode}
                    </p>
                    <Badge variant="success" className="mt-2">
                      COMPLETED
                    </Badge>
                  </div>
                  <Button onClick={() => setSelectedAppt(a)}>
                    Create Prescription
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {selectedAppt && (
        <Card>
          <CardContent className="space-y-4">
            <CardTitle>
              Create Prescription — {selectedAppt.patient.fullName}
            </CardTitle>
            <div className="bg-slate-50 p-4 rounded-lg border-2 border-slate-200 text-base space-y-2">
              <p>
                <strong>Age:</strong> {selectedAppt.patient.age}
              </p>
              <p>
                <strong>Allergies:</strong>{" "}
                {selectedAppt.patient.allergies || "None recorded"}
              </p>
              <p>
                <strong>Conditions:</strong>{" "}
                {selectedAppt.patient.existingDiseases || "None recorded"}
              </p>
            </div>
            <Input
              label="Diagnosis"
              value={rx.diagnosis}
              onChange={(e) => setRx({ ...rx, diagnosis: e.target.value })}
            />
            <div className="flex flex-col gap-2 w-full">
              <label className="text-base font-semibold text-slate-900">
                Medicines
              </label>
              <textarea
                className={textareaClass}
                value={rx.medicines}
                onChange={(e) => setRx({ ...rx, medicines: e.target.value })}
                placeholder="e.g. Paracetamol 500mg, Amoxicillin 250mg"
              />
            </div>
            <Input
              label="Dosage"
              value={rx.dosage}
              onChange={(e) => setRx({ ...rx, dosage: e.target.value })}
              placeholder="e.g. 1 tablet twice daily after meals"
            />
            <div className="flex flex-col gap-2 w-full">
              <label className="text-base font-semibold text-slate-900">
                Notes
              </label>
              <textarea
                className={textareaClass}
                value={rx.notes}
                onChange={(e) => setRx({ ...rx, notes: e.target.value })}
                placeholder="Precautions, follow-up, lifestyle advice"
              />
            </div>
            <div className="flex gap-3">
              <Button onClick={submitPrescription} disabled={saving}>
                {saving ? "Saving…" : "Save Prescription"}
              </Button>
              <Button variant="secondary" onClick={() => setSelectedAppt(null)}>
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
