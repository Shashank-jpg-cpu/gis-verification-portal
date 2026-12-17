"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Plus,
  RefreshCw,
  Download,
  Search,
  Cloud,
  HardDrive,
  FileSpreadsheet,
  Pencil,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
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
import type { VerificationIssue } from "@/lib/storage";
import VerificationModal from "@/components/VerificationModal";

export default function HomePage() {
  const [issues, setIssues] = useState<VerificationIssue[]>([]);
  const [storageMode, setStorageMode] = useState<string>("local");
  const [loading, setLoading] = useState<boolean>(true);
  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [editingIssue, setEditingIssue] = useState<VerificationIssue | null>(null);

  const [searchQuery, setSearchQuery] = useState<string>("");
  const [circleFilter, setCircleFilter] = useState<string>("");
  const [divisionFilter, setDivisionFilter] = useState<string>("");
  const [rfRlFilter, setRfRlFilter] = useState<string>("");
  const [geoFilter, setGeoFilter] = useState<string>("");
  const [areaFilter, setAreaFilter] = useState<string>("");
  const [overlapFilter, setOverlapFilter] = useState<string>("");
  const [surveyNotAvailFilter, setSurveyNotAvailFilter] = useState<string>("");
  const [surveyNoXxFilter, setSurveyNoXxFilter] = useState<string>("");
  const [otherIssuesFilter, setOtherIssuesFilter] = useState<string>("");
  const [verifiedByFilter, setVerifiedByFilter] = useState<string>("");

  const availableDivisions = circleFilter
    ? CIRCLE_DIVISIONS[circleFilter] ?? []
    : [];

  const handleCircleFilterChange = (nextCircle: string) => {
    setCircleFilter(nextCircle);
    setDivisionFilter("");
  };

  const hasActiveFilters = Boolean(
    searchQuery ||
      circleFilter ||
      divisionFilter ||
      rfRlFilter ||
      geoFilter ||
      areaFilter ||
      overlapFilter ||
      surveyNotAvailFilter ||
      surveyNoXxFilter ||
      otherIssuesFilter ||
      verifiedByFilter
  );

  const clearFilters = () => {
    setSearchQuery("");
    setCircleFilter("");
    setDivisionFilter("");
    setRfRlFilter("");
    setGeoFilter("");
    setAreaFilter("");
    setOverlapFilter("");
    setSurveyNotAvailFilter("");
    setSurveyNoXxFilter("");
    setOtherIssuesFilter("");
    setVerifiedByFilter("");
  };

  const fetchIssues = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/issues", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setIssues(data.issues ?? []);
        setStorageMode(data.mode ?? "local");
      }
    } catch (err) {
      console.error("Failed to load issues:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchIssues();
  }, [fetchIssues]);

  const uniqueOtherIssues = useMemo(() => {
    const set = new Set<string>();
    for (const item of issues) {
      const val = item.otherIssues.trim();
      if (val) set.add(val);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [issues]);

  const filteredIssues = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return issues.filter((item) => {
      if (circleFilter && item.circle !== circleFilter) return false;
      if (divisionFilter && item.division !== divisionFilter) return false;
      if (rfRlFilter && item.rfRl !== rfRlFilter) return false;
      if (geoFilter && item.geospatialMismatch !== geoFilter) return false;
      if (areaFilter === "over5") {
        if (item.areaDiffPct === null || Math.abs(item.areaDiffPct) <= 5) {
          return false;
        }
      } else if (areaFilter === "within5") {
        if (item.areaDiffPct === null || Math.abs(item.areaDiffPct) > 5) {
          return false;
        }
      }
      if (overlapFilter && item.overlapSurvey !== overlapFilter) return false;
      if (
        surveyNotAvailFilter &&
        item.surveyNotAvailable !== surveyNotAvailFilter
      ) {
        return false;
      }
      if (surveyNoXxFilter && (item.surveyNoXx ?? "NULL") !== surveyNoXxFilter) {
        return false;
      }
      if (otherIssuesFilter === "__has__" && !item.otherIssues.trim()) {
        return false;
      }
      if (otherIssuesFilter === "__none__" && item.otherIssues.trim()) {
        return false;
      }
      if (
        otherIssuesFilter &&
        otherIssuesFilter !== "__has__" &&
        otherIssuesFilter !== "__none__" &&
        item.otherIssues.trim() !== otherIssuesFilter
      ) {
        return false;
      }
      if (verifiedByFilter && item.verifiedBy !== verifiedByFilter) return false;
      if (!q) return true;
      return (
        item.circle.toLowerCase().includes(q) ||
        item.division.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        item.verifiedBy.toLowerCase().includes(q) ||
        item.otherIssues.toLowerCase().includes(q)
      );
    });
  }, [
    issues,
    searchQuery,
    circleFilter,
    divisionFilter,
    rfRlFilter,
    geoFilter,
    areaFilter,
    overlapFilter,
    surveyNotAvailFilter,
    surveyNoXxFilter,
    otherIssuesFilter,
    verifiedByFilter,
  ]);

  const handleOpenNew = () => {
    setEditingIssue(null);
    setModalOpen(true);
  };

  const handleEditIssue = (row: VerificationIssue) => {
    setEditingIssue(row);
    setModalOpen(true);
  };

  const handleExportCsv = () => {
    const headers = [
      "Sl.No",
      "Circle",
      "Division",
      "Name",
      "RF/RL",
      "Geospatial Mismatch",
      "Area Mismatch",
      "Overlap with Other Survey Numbers",
      "Survey Number Not Available",
      "Survey No XX In TNGIS Portal",
      "Other Issues",
      "Verified By",
    ];
    const escape = (v: string | number) => {
      const s = String(v ?? "");
      return `"${s.replace(/"/g, '""')}"`;
    };
    const rows = filteredIssues.map((i) =>
      [
        i.slNo,
        i.circle,
        i.division,
        i.name,
        i.rfRl,
        i.geospatialMismatch,
        i.areaMismatch,
        i.overlapSurvey,
        i.surveyNotAvailable,
        i.surveyNoXx ?? "NULL",
        i.otherIssues,
        i.verifiedBy,
      ]
        .map(escape)
        .join(",")
    );
    const csv = [headers.map(escape).join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `gis_verification_issues_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const isCloud = storageMode === "postgres" || storageMode === "redis";

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white shadow-xs">
        <div className="mx-auto max-w-[1600px] px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-700 text-white">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900 leading-tight">
                GIS Verification Portal
              </h1>
              <p className="text-xs text-slate-500">
                RF/RL Kml &amp; TNGIS Generic viewer
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium border ${
                isCloud
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-amber-200 bg-amber-50 text-amber-700"
              }`}
              title={`Storage mode: ${storageMode}`}
            >
              {isCloud ? (
                <Cloud className="h-3.5 w-3.5" />
              ) : (
                <HardDrive className="h-3.5 w-3.5" />
              )}
              {isCloud ? `Cloud Synced (${storageMode})` : "Local Dev Storage"}
            </span>

            <button
              type="button"
              onClick={fetchIssues}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              disabled={filteredIssues.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition"
            >
              <Download className="h-4 w-4" />
              Export CSV
            </button>

            <button
              type="button"
              onClick={handleOpenNew}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-emerald-800 transition"
            >
              <Plus className="h-4 w-4" />
              Add Verification Issue
            </button>
          </div>
        </div>
      </header>

      {/* Main Content: Line-by-Line Verification Sheet */}
      <main className="mx-auto max-w-[1600px] px-6 py-6 space-y-4">
        {/* Filter Bar */}
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 flex-1">
              <div className="relative w-64">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search name, remarks, officer..."
                  className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-1.5 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <select
                value={circleFilter}
                onChange={(e) => handleCircleFilterChange(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-700 focus:border-emerald-600 focus:outline-none"
              >
                <option value="">All Circles (13)</option>
                {CIRCLES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              <select
                value={divisionFilter}
                disabled={!circleFilter}
                onChange={(e) => setDivisionFilter(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-700 disabled:bg-slate-100 disabled:text-slate-400 focus:border-emerald-600 focus:outline-none"
              >
                <option value="">
                  {circleFilter ? "All Divisions" : "Division (Select Circle)"}
                </option>
                {availableDivisions.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>

              <select
                value={rfRlFilter}
                onChange={(e) => setRfRlFilter(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-700 focus:border-emerald-600 focus:outline-none"
              >
                <option value="">RF/RL: All</option>
                {RF_RL_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>

              <select
                value={geoFilter}
                onChange={(e) => setGeoFilter(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-700 focus:border-emerald-600 focus:outline-none"
              >
                <option value="">Geospatial: All</option>
                {GEOSPATIAL_MISMATCH_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>

              <select
                value={areaFilter}
                onChange={(e) => setAreaFilter(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-700 focus:border-emerald-600 focus:outline-none"
              >
                <option value="">Area Mismatch: All</option>
                <option value="over5">&gt; ±5% Only</option>
                <option value="within5">Within ±5%</option>
              </select>

              <select
                value={overlapFilter}
                onChange={(e) => setOverlapFilter(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-700 focus:border-emerald-600 focus:outline-none"
              >
                <option value="">Overlap: All</option>
                {YES_NO_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>

              <select
                value={surveyNotAvailFilter}
                onChange={(e) => setSurveyNotAvailFilter(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-700 focus:border-emerald-600 focus:outline-none"
              >
                <option value="">Survey N/A: All</option>
                {SURVEY_NOT_AVAILABLE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>

              <select
                value={surveyNoXxFilter}
                onChange={(e) => setSurveyNoXxFilter(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-700 focus:border-emerald-600 focus:outline-none"
              >
                <option value="">Survey No XX: All</option>
                {SURVEY_NO_XX_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>

              <select
                value={otherIssuesFilter}
                onChange={(e) => setOtherIssuesFilter(e.target.value)}
                className="max-w-xs rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-700 focus:border-emerald-600 focus:outline-none"
              >
                <option value="">Other Issues: All</option>
                <option value="__has__">Any Other Issue</option>
                <option value="__none__">No Other Issues (—)</option>
                {uniqueOtherIssues.map((issueText) => (
                  <option key={issueText} value={issueText}>
                    {issueText}
                  </option>
                ))}
              </select>

              <select
                value={verifiedByFilter}
                onChange={(e) => setVerifiedByFilter(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-700 focus:border-emerald-600 focus:outline-none"
              >
                <option value="">Verified By: All</option>
                {VERIFIED_BY_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 transition"
                >
                  Clear Filters
                </button>
              )}
            </div>

            <div className="text-sm text-slate-600 shrink-0">
              Showing{" "}
              <span className="font-semibold text-slate-900">
                {filteredIssues.length}
              </span>{" "}
              of{" "}
              <span className="font-semibold text-slate-900">
                {issues.length}
              </span>{" "}
              records
            </div>
          </div>
        </div>

        {/* 11-Column Data Table */}
        <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-600">
                  <th className="px-3 py-3 w-16 text-center">Sl.No</th>
                  <th className="px-3 py-3">Circle</th>
                  <th className="px-3 py-3">Division</th>
                  <th className="px-3 py-3">Name</th>
                  <th className="px-3 py-3 text-center">RF/RL</th>
                  <th className="px-3 py-3">Geospatial Mismatch</th>
                  <th className="px-3 py-3 text-center">Area Mismatch</th>
                  <th className="px-3 py-3 text-center">Overlap Survey Nos</th>
                  <th className="px-3 py-3">Survey No. Not Available</th>
                  <th className="px-3 py-3 text-center">Survey No XX In TNGIS Portal</th>
                  <th className="px-3 py-3">Other Issues</th>
                  <th className="px-3 py-3">Verified By</th>
                  <th className="px-3 py-3 w-12 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {loading && issues.length === 0 ? (
                  <tr>
                    <td colSpan={13} className="px-6 py-12 text-center text-slate-500">
                      Loading verification records...
                    </td>
                  </tr>
                ) : filteredIssues.length === 0 ? (
                  <tr>
                    <td colSpan={13} className="px-6 py-14 text-center">
                      <p className="text-slate-600 font-medium">
                        No verification issues recorded yet.
                      </p>
                      <p className="text-xs text-slate-400 mt-1">
                        Click &ldquo;Add Verification Issue&rdquo; at the top right to submit the first entry.
                      </p>
                    </td>
                  </tr>
                ) : (
                  filteredIssues.map((row) => {
                    const isOverFive =
                      row.areaDiffPct !== null && Math.abs(row.areaDiffPct) > 5;
                    return (
                      <tr
                        key={row.id}
                        className="hover:bg-slate-50/80 transition-colors"
                      >
                        <td className="px-3 py-3 text-center font-semibold text-slate-700">
                          {row.slNo}
                        </td>
                        <td className="px-3 py-3 font-medium text-slate-900">
                          {row.circle}
                        </td>
                        <td className="px-3 py-3 text-slate-700">{row.division}</td>
                        <td className="px-3 py-3 font-medium text-slate-900">
                          {row.name}
                        </td>
                        <td className="px-3 py-3 text-center">
                          <span
                            className={`inline-block rounded-md px-2 py-0.5 text-xs font-semibold ${
                              row.rfRl === "RF"
                                ? "bg-blue-50 text-blue-700 border border-blue-200"
                                : "bg-purple-50 text-purple-700 border border-purple-200"
                            }`}
                          >
                            {row.rfRl}
                          </span>
                        </td>
                        <td className="px-3 py-3">
                          <span
                            className={`inline-block rounded-md px-2 py-0.5 text-xs font-semibold ${
                              row.geospatialMismatch === "Heavy"
                                ? "bg-red-50 text-red-700 border border-red-200"
                                : row.geospatialMismatch === "Slight"
                                ? "bg-sky-50 text-sky-700 border border-sky-200"
                                : row.geospatialMismatch === "NULL"
                                ? "bg-slate-100 text-slate-600 border border-slate-200"
                                : "bg-amber-50 text-amber-700 border border-amber-200"
                            }`}
                          >
                            {row.geospatialMismatch}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-center">
                          <span
                            className={`inline-block rounded-md px-2.5 py-0.5 text-xs font-bold ${
                              isOverFive
                                ? "bg-red-100 text-red-800 border border-red-300"
                                : "bg-slate-100 text-slate-700 border border-slate-200"
                            }`}
                          >
                            {row.areaMismatch}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-center">
                          <span
                            className={`inline-block rounded-md px-2 py-0.5 text-xs font-medium ${
                              row.overlapSurvey === "Yes"
                                ? "bg-orange-50 text-orange-700 border border-orange-200"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {row.overlapSurvey}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-slate-700">
                          {row.surveyNotAvailable}
                        </td>
                        <td className="px-3 py-3 text-center">
                          <span
                            className={`inline-block rounded-md px-2 py-0.5 text-xs font-medium ${
                              row.surveyNoXx === "Full"
                                ? "bg-red-50 text-red-700 border border-red-200"
                                : row.surveyNoXx === "Partially"
                                ? "bg-amber-50 text-amber-700 border border-amber-200"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {row.surveyNoXx ?? "NULL"}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-slate-600 max-w-xs truncate" title={row.otherIssues}>
                          {row.otherIssues || "—"}
                        </td>
                        <td className="px-3 py-3 font-medium text-slate-800">
                          {row.verifiedBy}
                        </td>
                        <td className="px-3 py-3 text-center">
                          <button
                            type="button"
                            onClick={() => handleEditIssue(row)}
                            title={`Edit #${row.slNo} (${row.name})`}
                            className="rounded-md p-1.5 text-slate-500 hover:bg-emerald-50 hover:text-emerald-700 transition"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {/* Floating Scroll Top / Bottom Buttons */}
      <div className="fixed bottom-6 right-6 z-40 flex flex-col gap-2">
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          title="Go to Top"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-700 shadow-lg hover:bg-emerald-700 hover:text-white hover:border-emerald-700 transition"
        >
          <ArrowUp className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={() =>
            window.scrollTo({
              top: document.documentElement.scrollHeight,
              behavior: "smooth",
            })
          }
          title="Go to Bottom"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-700 shadow-lg hover:bg-emerald-700 hover:text-white hover:border-emerald-700 transition"
        >
          <ArrowDown className="h-5 w-5" />
        </button>
      </div>

      {/* Modal Form */}
      <VerificationModal
        isOpen={modalOpen}
        nextSlNo={issues.length + 1}
        editingIssue={editingIssue}
        onClose={() => {
          setModalOpen(false);
          setEditingIssue(null);
        }}
        onSaved={() => {
          fetchIssues();
        }}
      />
    </div>
  );
}
