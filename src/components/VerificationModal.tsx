"use client";

import React, { useEffect, useState } from "react";
import { X, Loader2, AlertTriangle, CheckCircle2, Info } from "lucide-react";
import {
  CIRCLE_DIVISIONS,
  CIRCLES,
  GEOSPATIAL_MISMATCH_OPTIONS,
  RF_RL_OPTIONS,
  SURVEY_NO_XX_OPTIONS,
  SURVEY_NOT_AVAILABLE_OPTIONS,
  VERIFIED_BY_OPTIONS,
  YES_NO_OPTIONS,
} from "@/data/circles";
import type { AreaLookupResult } from "@/lib/sheet";
import type { VerificationIssue } from "@/lib/storage";

interface VerificationModalProps {
  isOpen: boolean;
  nextSlNo: number;
  editingIssue?: VerificationIssue | null;
  onClose: () => void;
  onSaved: (issue: VerificationIssue, mode: string) => void;
}

export default function VerificationModal({
  isOpen,
  nextSlNo,
  editingIssue,
  onClose,
  onSaved,
}: VerificationModalProps) {
  const [circle, setCircle] = useState<string>("");
  const [division, setDivision] = useState<string>("");
  const [name, setName] = useState<string>("");
  const [rfRl, setRfRl] = useState<"RF" | "RL">("RF");
  const [geospatialMismatch, setGeospatialMismatch] = useState<"Moderate" | "Slight" | "Heavy" | "NULL">("Moderate");
  const [overlapSurvey, setOverlapSurvey] = useState<"Yes" | "No">("No");
  const [surveyNotAvailable, setSurveyNotAvailable] = useState<"Notification" | "Portal" | "Both" | "NULL">("Notification");
  const [surveyNoXx, setSurveyNoXx] = useState<"Full" | "Partially" | "NULL">("NULL");
  const [otherIssues, setOtherIssues] = useState<string>("");
  const [verifiedBy, setVerifiedBy] = useState<string>(VERIFIED_BY_OPTIONS[0]);

  const [lookup, setLookup] = useState<AreaLookupResult | null>(null);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const divisions = circle ? CIRCLE_DIVISIONS[circle] ?? [] : [];

  // Populate or reset form when modal opens or editingIssue changes
  useEffect(() => {
    if (!isOpen) return;
    setSubmitError(null);
    if (editingIssue) {
      setCircle(editingIssue.circle);
      setDivision(editingIssue.division);
      setName(editingIssue.name);
      setRfRl(editingIssue.rfRl);
      setGeospatialMismatch(editingIssue.geospatialMismatch);
      setOverlapSurvey(editingIssue.overlapSurvey);
      setSurveyNotAvailable(editingIssue.surveyNotAvailable);
      setSurveyNoXx(editingIssue.surveyNoXx ?? "NULL");
      setOtherIssues(editingIssue.otherIssues ?? "");
      setVerifiedBy(editingIssue.verifiedBy);
    } else {
      setCircle("");
      setDivision("");
      setName("");
      setRfRl("RF");
      setGeospatialMismatch("Moderate");
      setOverlapSurvey("No");
      setSurveyNotAvailable("Notification");
      setSurveyNoXx("NULL");
      setOtherIssues("");
      setVerifiedBy(VERIFIED_BY_OPTIONS[0]);
      setLookup(null);
    }
  }, [isOpen, editingIssue]);

  // Reset division when circle changes
  const handleCircleChange = (nextCircle: string) => {
    setCircle(nextCircle);
    setDivision("");
  };

  // Live lookup whenever Circle, Division, Name, or RF/RL changes
  useEffect(() => {
    if (!isOpen) return;
    if (!circle && !division && !name) {
      setLookup(null);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLookupLoading(true);
      try {
        const qs = new URLSearchParams({
          circle,
          division,
          name,
          rfRl,
        });
        const res = await fetch(`/api/sheet-lookup?${qs.toString()}`, {
          signal: controller.signal,
        });
        if (res.ok) {
          const data = (await res.json()) as AreaLookupResult;
          setLookup(data);
        }
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          console.error(err);
        }
      } finally {
        setLookupLoading(false);
      }
    }, 250);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [isOpen, circle, division, name, rfRl]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!circle || !division || !name.trim() || !verifiedBy) {
      setSubmitError("Please fill Circle, Division, Name, and Verified By.");
      return;
    }

    const areaMismatchValue = lookup?.found
      ? lookup.formattedDiff ?? "N/A"
      : "Not Found";
    const areaDiffPct =
      lookup?.found && typeof lookup.diffPct === "number" ? lookup.diffPct : null;

    setSubmitting(true);
    try {
      const isEditing = Boolean(editingIssue);
      const res = await fetch("/api/issues", {
        method: isEditing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(isEditing ? { id: editingIssue!.id } : {}),
          circle,
          division,
          name: name.trim(),
          rfRl,
          geospatialMismatch,
          areaMismatch: areaMismatchValue,
          areaDiffPct,
          overlapSurvey,
          surveyNotAvailable,
          surveyNoXx,
          otherIssues: otherIssues.trim(),
          verifiedBy,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setSubmitError(data.error ?? "Failed to save issue.");
        return;
      }

      onSaved(data.issue, data.mode);
      onClose();
    } catch {
      setSubmitError("Network error while saving to cloud.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-6">
      <div className="w-full max-w-4xl rounded-xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              {editingIssue
                ? `Edit Verification Entry #${editingIssue.slNo}`
                : "New Field Verification Entry"}
            </h2>
              <p className="text-xs text-slate-500 mt-0.5">
              Fill all 12 columns. Area Mismatch is calculated live from the Google Sheet (Col F vs Col K).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700 transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {submitError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
              {submitError}
            </div>
          )}

          {/* Row 1: Sl.No, Circle, Division, RF/RL */}
          <div className="grid grid-cols-12 gap-4">
            <div className="col-span-2">
              <label className="block text-xs font-medium text-slate-600 mb-1">
                1. Sl.No (Auto)
              </label>
              <input
                type="text"
                readOnly
                value={`#${editingIssue ? editingIssue.slNo : nextSlNo}`}
                className="w-full rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-700"
              />
            </div>

            <div className="col-span-4">
              <label className="block text-xs font-medium text-slate-600 mb-1">
                2. Circle <span className="text-red-500">*</span>
              </label>
              <select
                required
                value={circle}
                onChange={(e) => handleCircleChange(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              >
                <option value="">-- Select Circle --</option>
                {CIRCLES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-span-4">
              <label className="block text-xs font-medium text-slate-600 mb-1">
                3. Division <span className="text-red-500">*</span>
              </label>
              <select
                required
                disabled={!circle}
                value={division}
                onChange={(e) => setDivision(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 disabled:bg-slate-100 disabled:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              >
                <option value="">
                  {circle ? "-- Select Division --" : "Select Circle first"}
                </option>
                {divisions.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-span-2">
              <label className="block text-xs font-medium text-slate-600 mb-1">
                5. RF / RL <span className="text-red-500">*</span>
              </label>
              <select
                value={rfRl}
                onChange={(e) => setRfRl(e.target.value as "RF" | "RL")}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              >
                {RF_RL_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Row 2: Name (with live sheet autocomplete) & Area Mismatch Live Box */}
          <div className="grid grid-cols-12 gap-4 items-start">
            <div className="col-span-6 relative">
              <label className="block text-xs font-medium text-slate-600 mb-1">
                4. Name ({rfRl} Name) <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={name}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 180)}
                onChange={(e) => {
                  setName(e.target.value);
                  setShowSuggestions(true);
                }}
                placeholder={`Type ${rfRl} name (e.g. Melagudalur)...`}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              />
              {showSuggestions && lookup && lookup.suggestions.length > 0 && (
                <div className="absolute z-20 mt-1 max-h-48 w-full overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-lg">
                  {lookup.suggestions.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onMouseDown={() => {
                        setName(s);
                        setShowSuggestions(false);
                      }}
                      className="block w-full px-3 py-1.5 text-left text-sm text-slate-700 hover:bg-emerald-50 hover:text-emerald-800"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="col-span-6">
              <label className="block text-xs font-medium text-slate-600 mb-1">
                7. Area Mismatch (Live: Col F vs Col K)
              </label>
              <div
                className={`rounded-lg border px-3.5 py-2 text-sm flex items-center justify-between min-h-[38px] ${
                  lookupLoading
                    ? "border-slate-200 bg-slate-50 text-slate-500"
                    : lookup?.found && lookup.exceedsFivePercent
                    ? "border-red-300 bg-red-50 text-red-800"
                    : lookup?.found && lookup.diffPct !== null
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border-slate-200 bg-slate-50 text-slate-500"
                }`}
              >
                {lookupLoading ? (
                  <span className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Checking {rfRl} sheet...
                  </span>
                ) : lookup?.found ? (
                  <div className="flex items-center justify-between w-full gap-2">
                    <span className="flex items-center gap-1.5 font-semibold">
                      {lookup.exceedsFivePercent ? (
                        <AlertTriangle className="h-4 w-4 text-red-600 shrink-0" />
                      ) : (
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                      )}
                      {lookup.formattedDiff}
                      {lookup.exceedsFivePercent ? " (> ±5%)" : " (Within ±5%)"}
                    </span>
                    <span className="text-xs opacity-80">
                      F: {lookup.colF ?? "-"} Ha | K: {lookup.colK ?? "-"} Ha
                    </span>
                  </div>
                ) : (
                  <span className="flex items-center gap-1.5 text-xs">
                    <Info className="h-3.5 w-3.5 shrink-0" />
                    {lookup?.message ?? "Fill Circle, Division & Name to compute %"}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Row 3: Geospatial Mismatch, Overlap, Survey Not Available, Verified By */}
          <div className="grid grid-cols-12 gap-4">
            <div className="col-span-3">
              <label className="block text-xs font-medium text-slate-600 mb-1">
                6. Geospatial Mismatch <span className="text-red-500">*</span>
              </label>
              <select
                value={geospatialMismatch}
                onChange={(e) =>
                  setGeospatialMismatch(e.target.value as "Moderate" | "Slight" | "Heavy" | "NULL")
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              >
                {GEOSPATIAL_MISMATCH_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-span-3">
              <label className="block text-xs font-medium text-slate-600 mb-1">
                8. Overlap w/ Other Survey Nos <span className="text-red-500">*</span>
              </label>
              <select
                value={overlapSurvey}
                onChange={(e) => setOverlapSurvey(e.target.value as "Yes" | "No")}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              >
                {YES_NO_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-span-3">
              <label className="block text-xs font-medium text-slate-600 mb-1">
                9. Survey No. Not Available <span className="text-red-500">*</span>
              </label>
              <select
                value={surveyNotAvailable}
                onChange={(e) =>
                  setSurveyNotAvailable(e.target.value as "Notification" | "Portal" | "Both" | "NULL")
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              >
                {SURVEY_NOT_AVAILABLE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-span-3">
              <label className="block text-xs font-medium text-slate-600 mb-1">
                12. Verified By <span className="text-red-500">*</span>
              </label>
              <select
                required
                value={verifiedBy}
                onChange={(e) => setVerifiedBy(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              >
                {VERIFIED_BY_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Row 4: Survey No XX In TNGIS Portal & Other Issues */}
          <div className="grid grid-cols-12 gap-4">
            <div className="col-span-4">
              <label className="block text-xs font-medium text-slate-600 mb-1">
                10. Survey No XX In TNGIS Portal <span className="text-red-500">*</span>
              </label>
              <select
                value={surveyNoXx}
                onChange={(e) =>
                  setSurveyNoXx(e.target.value as "Full" | "Partially" | "NULL")
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              >
                {SURVEY_NO_XX_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-span-8">
              <label className="block text-xs font-medium text-slate-600 mb-1">
                11. Other Issues
              </label>
              <input
                type="text"
                value={otherIssues}
                onChange={(e) => setOtherIssues(e.target.value)}
                placeholder="Enter any other remarks or issues..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              />
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60 transition"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {submitting
                ? "Saving to Cloud..."
                : editingIssue
                ? "Save Changes"
                : "Submit Verification"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
