import React, { useState, useRef } from "react";
import {
  X,
  UploadCloud,
  FileSpreadsheet,
  Download,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  ArrowRight,
  Sparkles,
  Globe,
  ShieldCheck,
  MapPin,
} from "lucide-react";
import {
  examsApi,
  BulkExamValidationResponse,
  BulkExamImportResponse,
} from "../../api/exams.api";

interface BulkExamUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

type Step = "UPLOAD" | "PREVIEW" | "RESULT";

export default function BulkExamUploadModal({
  isOpen,
  onClose,
  onSuccess,
}: BulkExamUploadModalProps) {
  const [step, setStep] = useState<Step>("UPLOAD");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isValidating, setIsValidating] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [autoEnrichSeo, setAutoEnrichSeo] = useState(true);
  const [updateStrategy, setUpdateStrategy] = useState<
    "SKIP_EXISTING" | "UPDATE_EXISTING"
  >("SKIP_EXISTING");
  const [validationResult, setValidationResult] =
    useState<BulkExamValidationResponse | null>(null);
  const [importResult, setImportResult] =
    useState<BulkExamImportResponse | null>(null);
  const [isDownloadingTemplate, setIsDownloadingTemplate] = useState<
    string | null
  >(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleReset = () => {
    setStep("UPLOAD");
    setSelectedFile(null);
    setValidationResult(null);
    setImportResult(null);
    setIsValidating(false);
    setIsImporting(false);
  };

  const handleClose = () => {
    handleReset();
    onClose();
  };

  const handleDownloadTemplate = async (format: "xlsx" | "csv") => {
    try {
      setIsDownloadingTemplate(format);
      await examsApi.downloadBulkTemplate(format);
    } catch (err: any) {
      alert(
        "Failed to download template: " +
          (err?.apiError?.userMessage || err?.response?.data?.message || err?.message || "Unknown error"),
      );
    } finally {
      setIsDownloadingTemplate(null);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setSelectedFile(e.dataTransfer.files[0]);
    }
  };

  const handleValidate = async () => {
    if (!selectedFile) return;
    try {
      setIsValidating(true);
      const res = await examsApi.validateBulkUpload(selectedFile, autoEnrichSeo);
      if (res.data?.data) {
        setValidationResult(res.data.data);
        setStep("PREVIEW");
      }
    } catch (err: any) {
      alert(
        "Validation error: " +
          (err?.apiError?.userMessage ||
            err?.response?.data?.message ||
            err?.message ||
            "Could not validate file"),
      );
    } finally {
      setIsValidating(false);
    }
  };

  const handleConfirmImport = async () => {
    if (!validationResult || !validationResult.previewRows.length) return;
    try {
      setIsImporting(true);
      const rowsToImport = validationResult.previewRows
        .filter((r) => {
          if (r.action === "INVALID" || !r.sanitizedData) return false;
          if (r.action === "DUPLICATE" && !r.isExistingDuplicate) return false;
          if (
            r.action === "DUPLICATE" &&
            r.isExistingDuplicate &&
            updateStrategy === "SKIP_EXISTING"
          ) {
            return true; // Send so backend logs it cleanly as SKIPPED in report
          }
          return true;
        })
        .map((r) => r.sanitizedData);

      if (!rowsToImport.length) {
        alert("No valid exam rows available to import.");
        setIsImporting(false);
        return;
      }

      const res = await examsApi.executeBulkImport(
        rowsToImport,
        updateStrategy,
        autoEnrichSeo,
      );
      if (res.data?.data) {
        setImportResult(res.data.data);
        setStep("RESULT");
        onSuccess();
      }
    } catch (err: any) {
      alert(
        "Import error: " +
          (err?.apiError?.userMessage || err?.response?.data?.message || err?.message || "Bulk import failed"),
      );
    } finally {
      setIsImporting(false);
    }
  };

  const handleDownloadReport = () => {
    if (!importResult?.reportCsv) return;
    const blob = new Blob(["\ufeff" + importResult.reportCsv], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `exam_bulk_import_report_${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const scorePill = (label: string, val: number) => {
    const color =
      val >= 85
        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
        : val >= 65
          ? "bg-amber-50 text-amber-700 border-amber-200"
          : "bg-red-50 text-red-700 border-red-200";
    return (
      <span
        className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border ${color}`}
      >
        {label} {val}
      </span>
    );
  };

  return (
    <>
      <div
        className="fixed inset-0 bg-black/45 backdrop-blur-xs z-40"
        onClick={handleClose}
      />
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div
          className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl flex flex-col overflow-hidden"
          style={{ maxHeight: "92vh" }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div
            className="flex items-center justify-between px-6 py-4 text-white shrink-0"
            style={{
              background: "linear-gradient(135deg, #4A7B5B 0%, #355C43 100%)",
            }}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
                <FileSpreadsheet className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold">
                  Bulk Entrance Exam Upload (.xlsx / .csv)
                </h2>
                <p className="text-xs text-white/80">
                  Central & State Level Sync • Strict Zero-Duplicate Check • High-Level SEO, AEO & GEO
                </p>
              </div>
            </div>
            <button
              onClick={handleClose}
              className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Stepper */}
          <div className="flex items-center gap-2 px-6 py-3 bg-[#F8FAFC] border-b border-[#E2E8F0] text-xs font-medium shrink-0">
            {[
              { id: "UPLOAD", label: "1. Download Template & Upload" },
              { id: "PREVIEW", label: "2. Deduplication & SEO/AEO/GEO Preview" },
              { id: "RESULT", label: "3. Import Summary" },
            ].map((s, idx) => (
              <React.Fragment key={s.id}>
                <span
                  className={`px-3 py-1 rounded-full ${
                    step === s.id
                      ? "bg-[#4A7B5B] text-white font-semibold"
                      : "bg-white text-[#64748B] border border-[#E2E8F0]"
                  }`}
                >
                  {s.label}
                </span>
                {idx < 2 && <ArrowRight className="w-3.5 h-3.5 text-[#94A3B8]" />}
              </React.Fragment>
            ))}
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-6 space-y-5">
            {/* ── STEP 1: UPLOAD ─────────────────────────────────────────── */}
            {step === "UPLOAD" && (
              <>
                <div className="grid sm:grid-cols-3 gap-3">
                  <div className="p-4 rounded-xl bg-[#E8F3EC]/60 border border-[#4A7B5B]/20">
                    <div className="flex items-center gap-2 text-[#4A7B5B] font-bold text-xs mb-1">
                      <MapPin className="w-4 h-4" /> Central & State Level
                    </div>
                    <p className="text-[11px] text-[#475569] leading-relaxed">
                      Add Central/National exams (blank/All India) and State-level exams (e.g. Bihar, Maharashtra) in the same Excel sheet.
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-200">
                    <div className="flex items-center gap-2 text-blue-700 font-bold text-xs mb-1">
                      <ShieldCheck className="w-4 h-4" /> Zero Duplicate Guarantee
                    </div>
                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      Exams already in the database or repeated inside the Excel sheet are automatically blocked from duplicating on the website.
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200">
                    <div className="flex items-center gap-2 text-amber-800 font-bold text-xs mb-1">
                      <Sparkles className="w-4 h-4" /> High-Level SEO, AEO & GEO
                    </div>
                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      Includes Meta Tags, AI Direct Answers, Key Takeaways, Voice Queries, GEO Entity Tags & Schema.org JSON-LD.
                    </p>
                  </div>
                </div>

                {/* Template Download Box */}
                <div className="p-4 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h3 className="text-sm font-bold text-[#1E293B]">
                      Download Official Entrance Exam Bulk Template
                    </h3>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      Includes 3 sample rows (Central JEE Main, National NEET UG, State BCECE) + States & Level Guide sheet.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleDownloadTemplate("xlsx")}
                      disabled={!!isDownloadingTemplate}
                      className="h-9 px-4 rounded-xl text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs disabled:opacity-60"
                      style={{ background: "#4A7B5B" }}
                    >
                      {isDownloadingTemplate === "xlsx" ? (
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Download className="w-3.5 h-3.5" />
                      )}
                      Download .xlsx Template
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadTemplate("csv")}
                      disabled={!!isDownloadingTemplate}
                      className="h-9 px-3 rounded-xl border border-[#CBD5E1] bg-white text-[#475569] text-xs font-medium flex items-center gap-1.5 hover:bg-slate-50 disabled:opacity-60"
                    >
                      <Download className="w-3.5 h-3.5" />
                      CSV
                    </button>
                  </div>
                </div>

                {/* Auto-Enrich SEO/AEO/GEO toggle */}
                <label className="flex items-start gap-3 p-4 rounded-xl border border-[#E2E8F0] bg-white cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoEnrichSeo}
                    onChange={(e) => setAutoEnrichSeo(e.target.checked)}
                    className="mt-0.5 accent-[#4A7B5B] w-4 h-4"
                  />
                  <div>
                    <div className="text-xs font-bold text-[#1E293B] flex items-center gap-1.5">
                      <Globe className="w-3.5 h-3.5 text-[#4A7B5B]" />
                      Auto-Enrich Blank SEO, AEO & GEO Fields (Recommended)
                    </div>
                    <p className="text-[11px] text-[#64748B] mt-0.5">
                      If any SEO, AEO (AI Summary, TL;DR, Key Takeaways, FAQs), or GEO (Entity Tags, Citations, Schema.org) columns are left empty in Excel, high-level structured data is generated automatically.
                    </p>
                  </div>
                </label>

                {/* Dropzone */}
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-[#CBD5E1] hover:border-[#4A7B5B] rounded-2xl p-10 text-center cursor-pointer transition-colors bg-[#F8FAFC]"
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                  <UploadCloud className="w-10 h-10 text-[#4A7B5B] mx-auto mb-3" />
                  {selectedFile ? (
                    <div>
                      <p className="text-sm font-bold text-[#4A7B5B]">
                        {selectedFile.name}
                      </p>
                      <p className="text-xs text-[#64748B] mt-1">
                        {(selectedFile.size / 1024).toFixed(1)} KB • Click to change file
                      </p>
                    </div>
                  ) : (
                    <div>
                      <p className="text-sm font-semibold text-[#1E293B]">
                        Drag & drop your filled .xlsx or .csv file here
                      </p>
                      <p className="text-xs text-[#94A3B8] mt-1">
                        or click to browse from your computer
                      </p>
                    </div>
                  )}
                </div>
              </>
            )}

            {/* ── STEP 2: PREVIEW ────────────────────────────────────────── */}
            {step === "PREVIEW" && validationResult && (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
                  {[
                    { label: "Total Rows", val: validationResult.totalRows, cls: "text-slate-700" },
                    { label: "New to Add", val: validationResult.rowsToCreate, cls: "text-emerald-600" },
                    { label: "Central / Nat.", val: validationResult.centralCount, cls: "text-blue-600" },
                    { label: "State Level", val: validationResult.stateCount, cls: "text-purple-600" },
                    { label: "Duplicates", val: validationResult.duplicateRows, cls: "text-amber-600" },
                    { label: "Invalid Rows", val: validationResult.invalidRows, cls: "text-red-600" },
                  ].map((s) => (
                    <div
                      key={s.label}
                      className="p-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-center"
                    >
                      <div className={`text-xl font-extrabold ${s.cls}`}>
                        {s.val}
                      </div>
                      <div className="text-[11px] text-[#64748B] mt-0.5">
                        {s.label}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Avg SEO / AEO / GEO Scores */}
                <div className="p-3.5 rounded-xl bg-gradient-to-r from-[#E8F3EC] to-emerald-50 border border-[#4A7B5B]/20 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#4A7B5B]">
                    <Sparkles className="w-4 h-4" />
                    Average Optimization Readiness
                  </div>
                  <div className="flex items-center gap-2">
                    {scorePill("SEO", validationResult.avgSeoScore)}
                    {scorePill("AEO", validationResult.avgAeoScore)}
                    {scorePill("GEO", validationResult.avgGeoScore)}
                  </div>
                </div>

                {/* Duplicate Strategy */}
                {validationResult.duplicateRows > 0 && (
                  <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-2">
                    <div className="text-xs font-bold text-amber-900">
                      Duplicate Protection ({validationResult.duplicateRows} duplicate row
                      {validationResult.duplicateRows > 1 ? "s" : ""} detected)
                    </div>
                    <div className="flex flex-col sm:flex-row gap-3 text-xs">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="radio"
                          name="dupStrategy"
                          checked={updateStrategy === "SKIP_EXISTING"}
                          onChange={() => setUpdateStrategy("SKIP_EXISTING")}
                          className="accent-[#4A7B5B]"
                        />
                        <span className="font-medium text-amber-950">
                          Skip existing exams (Add each exam only once — Recommended)
                        </span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="radio"
                          name="dupStrategy"
                          checked={updateStrategy === "UPDATE_EXISTING"}
                          onChange={() => setUpdateStrategy("UPDATE_EXISTING")}
                          className="accent-[#4A7B5B]"
                        />
                        <span className="font-medium text-amber-950">
                          Update existing single record (Never creates duplicates)
                        </span>
                      </label>
                    </div>
                  </div>
                )}

                {/* Errors Alert */}
                {validationResult.errors.length > 0 && (
                  <div className="p-4 rounded-xl bg-red-50 border border-red-200 space-y-1.5 max-h-36 overflow-y-auto">
                    <div className="text-xs font-bold text-red-800 flex items-center gap-1.5">
                      <AlertCircle className="w-4 h-4" />
                      Row Errors ({validationResult.errors.length})
                    </div>
                    {validationResult.errors.slice(0, 15).map((e, i) => (
                      <div key={i} className="text-[11px] text-red-700">
                        Row {e.row} ({e.examName || e.field}): {e.message}
                      </div>
                    ))}
                  </div>
                )}

                {/* Preview Table */}
                <div className="border border-[#E2E8F0] rounded-xl overflow-hidden">
                  <div className="overflow-x-auto max-h-80">
                    <table className="w-full text-xs">
                      <thead className="bg-[#F8FAFC] sticky top-0 border-b border-[#E2E8F0]">
                        <tr>
                          {[
                            "Row",
                            "Action",
                            "Exam Name",
                            "Level & State",
                            "Category",
                            "Mode",
                            "SEO / AEO / GEO",
                            "Notes",
                          ].map((h) => (
                            <th
                              key={h}
                              className="px-3 py-2.5 text-left font-semibold text-[#64748B]"
                            >
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F1F5F9]">
                        {validationResult.previewRows.map((row) => (
                          <tr key={row.rowIndex} className="hover:bg-[#F8FAFC]">
                            <td className="px-3 py-2 font-mono text-[#64748B]">
                              #{row.rowIndex}
                            </td>
                            <td className="px-3 py-2">
                              {row.action === "CREATE" && (
                                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-bold text-[10px]">
                                  NEW
                                </span>
                              )}
                              {row.action === "DUPLICATE" && (
                                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold text-[10px]">
                                  {row.isExistingDuplicate
                                    ? "EXISTS IN DB"
                                    : `DUP OF #${row.duplicateOfRow}`}
                                </span>
                              )}
                              {row.action === "INVALID" && (
                                <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-700 font-bold text-[10px]">
                                  INVALID
                                </span>
                              )}
                            </td>
                            <td className="px-3 py-2 font-semibold text-[#1E293B]">
                              {row.examName}
                            </td>
                            <td className="px-3 py-2">
                              <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium text-[10px]">
                                {row.level}
                                {row.stateName ? ` • ${row.stateName}` : " • All India"}
                              </span>
                            </td>
                            <td className="px-3 py-2 text-[#475569]">
                              {row.category}
                            </td>
                            <td className="px-3 py-2 text-[#475569]">
                              {row.examMode}
                            </td>
                            <td className="px-3 py-2">
                              <div className="flex items-center gap-1 flex-wrap">
                                {scorePill("S", row.seoScore)}
                                {scorePill("A", row.aeoScore)}
                                {scorePill("G", row.geoScore)}
                              </div>
                            </td>
                            <td className="px-3 py-2 text-[11px] text-[#64748B] max-w-[220px] truncate">
                              {row.errors.length > 0
                                ? row.errors.join("; ")
                                : row.action === "DUPLICATE"
                                  ? row.isExistingDuplicate
                                    ? `Matches "${row.existingExamName}"`
                                    : `Duplicate of row #${row.duplicateOfRow}`
                                  : row.conductedBy || "Ready"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}

            {/* ── STEP 3: RESULT ─────────────────────────────────────────── */}
            {step === "RESULT" && importResult && (
              <>
                <div className="p-5 rounded-2xl bg-[#E8F3EC] border border-[#4A7B5B]/20 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="w-8 h-8 text-[#4A7B5B]" />
                    <div>
                      <h3 className="text-base font-bold text-[#4A7B5B]">
                        Bulk Entrance Exam Import Complete
                      </h3>
                      <p className="text-xs text-[#355C43]">
                        Created {importResult.successfullyCreated} • Updated{" "}
                        {importResult.successfullyUpdated} • Skipped (Duplicates){" "}
                        {importResult.skipped} • Failed {importResult.failed}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleDownloadReport}
                    className="h-9 px-4 rounded-xl bg-white border border-[#4A7B5B]/30 text-[#4A7B5B] text-xs font-semibold flex items-center gap-1.5 hover:bg-emerald-50"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download Report CSV
                  </button>
                </div>

                <div className="border border-[#E2E8F0] rounded-xl overflow-hidden max-h-80 overflow-y-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-[#F8FAFC] sticky top-0 border-b border-[#E2E8F0]">
                      <tr>
                        {[
                          "Row",
                          "Exam Name",
                          "Level / State",
                          "Status",
                          "SEO/AEO/GEO",
                          "Message",
                        ].map((h) => (
                          <th
                            key={h}
                            className="px-3 py-2 text-left font-semibold text-[#64748B]"
                          >
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F1F5F9]">
                      {importResult.items.map((item, idx) => (
                        <tr key={idx}>
                          <td className="px-3 py-2 font-mono text-[#64748B]">
                            #{item.row}
                          </td>
                          <td className="px-3 py-2 font-semibold text-[#1E293B]">
                            {item.examName}
                          </td>
                          <td className="px-3 py-2 text-[#475569]">
                            {item.level}
                            {item.stateName ? ` (${item.stateName})` : " (All India)"}
                          </td>
                          <td className="px-3 py-2">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                item.status === "CREATED"
                                  ? "bg-emerald-100 text-emerald-700"
                                  : item.status === "UPDATED"
                                    ? "bg-blue-100 text-blue-700"
                                    : item.status === "SKIPPED"
                                      ? "bg-amber-100 text-amber-800"
                                      : "bg-red-100 text-red-700"
                              }`}
                            >
                              {item.status}
                            </span>
                          </td>
                          <td className="px-3 py-2">
                            {item.seoScore !== undefined ? (
                              <div className="flex gap-1">
                                {scorePill("S", item.seoScore)}
                                {scorePill("A", item.aeoScore ?? 0)}
                                {scorePill("G", item.geoScore ?? 0)}
                              </div>
                            ) : (
                              "-"
                            )}
                          </td>
                          <td className="px-3 py-2 text-[#64748B]">
                            {item.message}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>

          {/* Footer */}
          <div className="px-6 py-4 bg-[#F8FAFC] border-t border-[#E2E8F0] flex items-center justify-between shrink-0">
            <button
              type="button"
              onClick={step === "PREVIEW" ? () => setStep("UPLOAD") : handleClose}
              className="h-9 px-4 rounded-xl border border-[#CBD5E1] bg-white text-xs font-medium text-[#475569] hover:bg-slate-50"
            >
              {step === "PREVIEW" ? "Back" : "Close"}
            </button>

            <div className="flex items-center gap-2">
              {step === "UPLOAD" && (
                <button
                  type="button"
                  onClick={handleValidate}
                  disabled={!selectedFile || isValidating}
                  className="h-9 px-5 rounded-xl text-white text-xs font-semibold flex items-center gap-2 disabled:opacity-50"
                  style={{ background: "#4A7B5B" }}
                >
                  {isValidating ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <ArrowRight className="w-3.5 h-3.5" />
                  )}
                  Validate & Preview
                </button>
              )}

              {step === "PREVIEW" && (
                <button
                  type="button"
                  onClick={handleConfirmImport}
                  disabled={isImporting}
                  className="h-9 px-5 rounded-xl text-white text-xs font-semibold flex items-center gap-2 disabled:opacity-50"
                  style={{ background: "#4A7B5B" }}
                >
                  {isImporting ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  )}
                  Confirm & Import Exams
                </button>
              )}

              {step === "RESULT" && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="h-9 px-4 rounded-xl text-white text-xs font-semibold"
                  style={{ background: "#4A7B5B" }}
                >
                  Upload Another File
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
