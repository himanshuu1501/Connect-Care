"use client";

import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import { Card, CardContent, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { formatDate } from "@/lib/utils";

interface Prescription {
  id: string;
  diagnosis: string;
  medicines: string;
  dosage: string;
  notes: string | null;
  aiSummary: string | null;
  createdAt: string;
  doctor: { fullName: string; specialization: string };
  appointment?: { scheduledAt: string; mode: string } | null;
}

export default function PatientPrescriptionsPage() {
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [loading, setLoading] = useState(true);
  const [generatingId, setGeneratingId] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/prescriptions")
      .then((r) => {
        if (!r.ok) throw new Error("Failed to load prescriptions");
        return r.json();
      })
      .then(setPrescriptions)
      .catch(() => setError("Could not load your prescriptions."))
      .finally(() => setLoading(false));
  }, []);

  async function generateSummary(id: string) {
    setGeneratingId(id);
    setError("");
    const res = await fetch(`/api/prescriptions/${id}/ai-summary`, {
      method: "POST",
    });
    setGeneratingId(null);
    if (!res.ok) {
      const err = await res.json();
      setError(err.error || "Failed to generate AI summary.");
      return;
    }
    const updated = await res.json();
    setPrescriptions((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...updated } : p))
    );
  }

  if (loading) {
    return <p className="text-lg">Loading prescriptions…</p>;
  }

  return (
    <div className="space-y-8">
      <div>
        <h1>My Prescriptions</h1>
        <p className="text-lg text-slate-700 mt-2">
          View prescriptions from your doctors and get a simple AI explanation of your treatment.
        </p>
      </div>

      {error && (
        <p className="text-lg bg-red-50 border-2 border-red-200 text-red-900 p-4 rounded-lg font-semibold">
          {error}
        </p>
      )}

      {prescriptions.length === 0 ? (
        <Card>
          <CardContent>
            <p className="text-lg text-slate-700">
              No prescriptions yet. They will appear here after your doctor completes a
              consultation and issues a prescription.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {prescriptions.map((rx) => (
            <Card key={rx.id}>
              <CardContent className="space-y-4">
                <div className="flex flex-wrap justify-between gap-3">
                  <div>
                    <CardTitle className="text-xl">Dr. {rx.doctor.fullName}</CardTitle>
                    <p className="text-base text-slate-700 mt-1">
                      {formatDate(rx.appointment?.scheduledAt ?? rx.createdAt)}
                    </p>
                  </div>
                </div>

                <div className="grid gap-3 text-base">
                  <p>
                    <strong className="text-slate-900">Diagnosis:</strong> {rx.diagnosis}
                  </p>
                  <p>
                    <strong className="text-slate-900">Medicines:</strong> {rx.medicines}
                  </p>
                  <p>
                    <strong className="text-slate-900">Dosage:</strong> {rx.dosage}
                  </p>
                  {rx.notes && (
                    <p>
                      <strong className="text-slate-900">Notes:</strong> {rx.notes}
                    </p>
                  )}
                </div>

                {rx.aiSummary ? (
                  <div className="bg-teal-50 border-2 border-teal-200 rounded-lg p-4 space-y-2">
                    <p className="text-base font-bold text-teal-900 flex items-center gap-2">
                      <Sparkles className="h-5 w-5" aria-hidden />
                      AI Summary (patient-friendly)
                    </p>
                    <p className="text-base text-slate-800 whitespace-pre-wrap">
                      {rx.aiSummary}
                    </p>
                  </div>
                ) : (
                  <Button
                    variant="secondary"
                    onClick={() => generateSummary(rx.id)}
                    disabled={generatingId === rx.id}
                  >
                    <Sparkles className="h-5 w-5" aria-hidden />
                    {generatingId === rx.id ? "Generating…" : "AI Summary"}
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
