import React, { useState, useRef, useEffect } from "react";
import {
  X,
  UploadCloud,
  FileSpreadsheet,
  Download,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  ArrowRight,
  Layers,
  BookOpen,
  Building2,
} from "lucide-react";
import api from "../../api/axios";
import {
  coursesApi,
  BulkCourseValidationResponse,
  BulkCourseImportResponse,
} from "../../api/courses.api";

interface BulkCourseUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  collegeId?: string;
  collegeName?: string;
}

type Step = "UPLOAD" | "PREVIEW" | "RESULT";

export default function BulkCourseUploadModal({
  isOpen,
  onClose,
  onSuccess,
  collegeId,
  collegeName,
}: BulkCourseUploadModalProps) {
  const [step, setStep] = useState<Step>("UPLOAD");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isValidating, setIsValidating] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [validationResult, setValidationResult] = useState<BulkCourseValidationResponse | null>(null);
  const [importResult, setImportResult] = useState<BulkCourseImportResponse | null>(null);
  const [updateStrategy, setUpdateStrategy] = useState<"UPDATE_EXISTING" | "SKIP_EXISTING">("UPDATE_EXISTING");
  const [importProgress, setImportProgress] = useState<{ processed: number; total: number } | null>(null);
  const [isDownloadingTemplate, setIsDownloadingTemplate] = useState<string | null>(null);
  const [selectedCollegeId, setSelectedCollegeId] = useState<string>("");
  const [collegeOptions, setCollegeOptions] = useState<Array<{ id: string; name: string; city?: string; state?: string }>>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen || collegeId) return;
    api
      .get<{ data?: any[] }>("/colleges/options")
      .then((res) => {
        const list = res.data?.data ?? [];
        setCollegeOptions(list);
      })
      .catch(() => {
        api
          .get<{ data?: any[] }>("/colleges", { params: { page: 1, limit: 500 } })
          .then((res) => setCollegeOptions(res.data?.data ?? []))
          .catch(() => {});
      });
  }, [isOpen, collegeId]);

  if (!isOpen) return null;

  const effectiveCollegeId = collegeId || selectedCollegeId || undefined;
  const effectiveCollegeName =
    collegeName ||
    collegeOptions.find((c) => c.id === selectedCollegeId)?.name ||
    undefined;

  const handleReset = () => {
    setStep("UPLOAD");
    setSelectedFile(null);
    setValidationResult(null);
    setImportResult(null);
    setIsValidating(false);
    setIsImporting(false);
    setImportProgress(null);
    if (!collegeId) {
      setSelectedCollegeId("");
    }
  };

  const handleClose = () => {
    handleReset();
    onClose();
  };

  const handleDownloadTemplate = async (format: "xlsx" | "csv") => {
    try {
      setIsDownloadingTemplate(format);
      await coursesApi.downloadBulkTemplate(format, effectiveCollegeId);
    } catch (err: any) {
      alert("Failed to download template: " + (err?.apiError?.userMessage || err?.message || "Unknown error"));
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
      const res = await coursesApi.validateBulkUpload(selectedFile, effectiveCollegeId);
      if (res.data?.data) {
        setValidationResult(res.data.data);
        setStep("PREVIEW");
      }
    } catch (err: any) {
      alert(
        "Validation error: " +
          (err?.apiError?.userMessage || err?.response?.data?.message || err?.message || "Could not validate file"),
      );
    } finally {
      setIsValidating(false);
    }
  };

  const handleConfirmImport = async () => {
    if (!validationResult || !validationResult.previewRows.length) return;
    try {
      setIsImporting(true);
      const validRowsToImport = validationResult.previewRows
        .filter((r) => r.action !== "INVALID" && r.action !== "DUPLICATE" && r.sanitizedData)
        .map((r) => r.sanitizedData);

      if (!validRowsToImport.length) {
        alert("No valid rows available to import. Please review errors.");
        setIsImporting(false);
        return;
      }

      const BATCH_SIZE = 25;
      const total = validRowsToImport.length;
      setImportProgress({ processed: 0, total });

      const aggregated: BulkCourseImportResponse = {
        totalProcessed: 0,
        successfullyCreated: 0,
        successfullyUpdated: 0,
        skipped: 0,
        failed: 0,
        uniqueMastersLinked: 0,
        items: [],
        reportCsv: "",
      };
      const csvRows: string[] = [];
      const masterSet = new Set<string>();

      for (let i = 0; i < total; i += BATCH_SIZE) {
        const chunk = validRowsToImport.slice(i, i + BATCH_SIZE);
        const res = await coursesApi.executeBulkImport(chunk, updateStrategy, effectiveCollegeId);
        const batch = res.data?.data;
        if (batch) {
          aggregated.totalProcessed += batch.totalProcessed ?? chunk.length;
          aggregated.successfullyCreated += batch.successfullyCreated ?? 0;
          aggregated.successfullyUpdated += batch.successfullyUpdated ?? 0;
          aggregated.skipped += batch.skipped ?? 0;
          aggregated.failed += batch.failed ?? 0;
          if (Array.isArray(batch.items)) {
            aggregated.items.push(...batch.items);
            for (const it of batch.items) {
              if (it.courseMasterId || it.canonicalCourseName) {
                masterSet.add(it.courseMasterId || it.canonicalCourseName);
              }
            }
          }
          if (batch.reportCsv) {
            const lines = batch.reportCsv.split(/\r?\n/).filter(Boolean);
            if (csvRows.length === 0) csvRows.push(...lines);
            else csvRows.push(...lines.slice(1));
          }
        }
        setImportProgress({ processed: Math.min(i + chunk.length, total), total });
      }

      aggregated.uniqueMastersLinked = masterSet.size;
      aggregated.reportCsv = csvRows.join("\n");
      setImportResult(aggregated);
      setStep("RESULT");
      onSuccess();
    } catch (err: any) {
      const rawMsg = err?.response?.data?.message;
      const msg = Array.isArray(rawMsg)
        ? rawMsg.map((m: any) => String(m ?? "")).filter(Boolean).join("; ")
        : typeof rawMsg === "string"
          ? rawMsg
          : err?.apiError?.userMessage || err?.message || "Server error during import";
      alert("Import failed: " + msg);
    } finally {
      setIsImporting(false);
      setImportProgress(null);
    }
  };

  const handleDownloadReport = () => {
    if (!importResult?.reportCsv) return;
    const blob = new Blob([importResult.reportCsv], { type: "text/csv;charset=utf-8;" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `swayam_courses_import_report_${Date.now()}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/60 backdrop-blur-xs">
      <div className="relative w-full max-w-4xl bg-white rounded-3xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden border border-[#E2E8F0]">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-[#F1F5F9] bg-[#F8FAFC] shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#E8F3EC] flex items-center justify-center text-[#4A7B5B] shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#4A7B5B]">
                {effectiveCollegeName ? `Bulk Upload Courses — ${effectiveCollegeName}` : "Bulk Upload Courses (.xlsx / .csv)"}
              </h2>
              <p className="text-xs text-gray-500">
                {effectiveCollegeId
                  ? "Upload LPU-detailed courses directly into this college (no College Name/ID column needed; zero duplicates)"
                  : "Upload multiple college courses at once with full details & automatic canonical deduplication"}
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="w-8 h-8 rounded-full hover:bg-gray-200 text-gray-400 hover:text-gray-600 flex items-center justify-center transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Stepper */}
        <div className="px-6 py-3 bg-white border-b border-gray-100 flex items-center justify-between text-xs font-semibold shrink-0 overflow-x-auto">
          <div className="flex items-center gap-2">
            <span
              className={`w-6 h-6 rounded-full flex items-center justify-center ${
                step === "UPLOAD" ? "bg-[#4A7B5B] text-white" : "bg-[#E8F3EC] text-[#4A7B5B]"
              }`}
            >
              1
            </span>
            <span className={step === "UPLOAD" ? "text-[#4A7B5B] font-bold" : "text-gray-500"}>
              Upload & Template
            </span>
          </div>
          <div className="w-12 h-0.5 bg-gray-200" />
          <div className="flex items-center gap-2">
            <span
              className={`w-6 h-6 rounded-full flex items-center justify-center ${
                step === "PREVIEW" ? "bg-[#4A7B5B] text-white" : "bg-gray-100 text-gray-400"
              }`}
            >
              2
            </span>
            <span className={step === "PREVIEW" ? "text-[#4A7B5B] font-bold" : "text-gray-500"}>
              Validation & Canonical Match
            </span>
          </div>
          <div className="w-12 h-0.5 bg-gray-200" />
          <div className="flex items-center gap-2">
            <span
              className={`w-6 h-6 rounded-full flex items-center justify-center ${
                step === "RESULT" ? "bg-[#4A7B5B] text-white" : "bg-gray-100 text-gray-400"
              }`}
            >
              3
            </span>
            <span className={step === "RESULT" ? "text-[#4A7B5B] font-bold" : "text-gray-500"}>
              Import Summary
            </span>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-6 space-y-6 bg-[#F8FAFC]">
          {step === "UPLOAD" && (
            <div className="space-y-5">
              {/* Optional Target College Selector when opened from global Courses/Colleges page */}
              {!collegeId && (
                <div className="bg-white p-4 rounded-2xl border border-[#E2E8F0] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-[#E8F3EC] text-[#4A7B5B] flex items-center justify-center shrink-0">
                      <Building2 className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-gray-800">
                        Target College (Optional)
                      </div>
                      <div className="text-[11px] text-gray-500">
                        Select a college to upload all courses directly into it without needing College Name/ID in the sheet.
                      </div>
                    </div>
                  </div>
                  <select
                    value={selectedCollegeId}
                    onChange={(e) => setSelectedCollegeId(e.target.value)}
                    className="h-9 px-3 rounded-xl border border-[#E2E8F0] bg-white text-xs font-medium text-gray-700 focus:border-[#4A7B5B] outline-none sm:min-w-[260px]"
                  >
                    <option value="">All Colleges (Use College column from file)</option>
                    {collegeOptions.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}{c.city ? ` (${c.city})` : ""}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Template Download Card */}
              <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="text-sm font-bold text-gray-800 flex items-center gap-2">
                    <FileSpreadsheet className="w-4 h-4 text-[#4A7B5B]" />
                    Official Bulk Course Import Template (66 Fields · LPU &amp; Verified Intelligence Ready)
                  </h3>
                  <p className="text-xs text-gray-500 mt-1">
                    {effectiveCollegeId
                      ? `Tailored for ${effectiveCollegeName || "this college"} — College Name/ID column is omitted so you can fill courses directly and upload. Includes all 66 LPU fields, Student Credit Card & valid references in Sheet 2.`
                      : "Includes all core offering fields PLUS Programme Type, Brochure/Video URLs, Accreditations, Highlights, Electives, Study Abroad, PEO/PO/PSO, 3-Tier Career Prospects, Recruiters & Packages, Scholarship Slabs, Hostel/Exam Fees, Important Dates, Admission Stages & FAQs — plus valid college/course references in Sheet 2."}
                  </p>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <button
                    onClick={() => handleDownloadTemplate("xlsx")}
                    disabled={isDownloadingTemplate !== null}
                    className="px-3.5 py-2 bg-[#E8F3EC] hover:bg-[#d5ebd9] text-[#4A7B5B] rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors border border-[#4A7B5B]/20"
                  >
                    <Download className="w-3.5 h-3.5" />
                    {isDownloadingTemplate === "xlsx" ? "Downloading..." : "Download Excel (.xlsx)"}
                  </button>
                  <button
                    onClick={() => handleDownloadTemplate("csv")}
                    disabled={isDownloadingTemplate !== null}
                    className="px-3.5 py-2 bg-white hover:bg-gray-50 text-gray-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors border border-gray-200"
                  >
                    <Download className="w-3.5 h-3.5 text-gray-500" />
                    {isDownloadingTemplate === "csv" ? "Downloading..." : "Download CSV"}
                  </button>
                </div>
              </div>

              {/* Dropzone */}
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className="bg-white border-2 border-dashed border-[#4A7B5B]/40 hover:border-[#4A7B5B] rounded-3xl p-8 sm:p-10 text-center cursor-pointer transition-all hover:bg-[#E8F3EC]/10 group"
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileSelect}
                  accept=".xlsx,.xls,.csv"
                  className="hidden"
                />
                <div className="w-16 h-16 rounded-3xl bg-[#E8F3EC] group-hover:scale-105 transition-transform flex items-center justify-center text-[#4A7B5B] mx-auto mb-4">
                  <UploadCloud className="w-8 h-8" />
                </div>
                {selectedFile ? (
                  <div>
                    <span className="px-3 py-1 bg-[#E8F3EC] text-[#4A7B5B] rounded-full text-xs font-bold inline-block mb-2">
                      File Selected
                    </span>
                    <h4 className="text-base font-bold text-gray-800">{selectedFile.name}</h4>
                    <p className="text-xs text-gray-400 mt-1">
                      {(selectedFile.size / 1024).toFixed(1)} KB · Click to replace file
                    </p>
                  </div>
                ) : (
                  <div>
                    <h4 className="text-base font-bold text-gray-800 mb-1">
                      Choose an Excel (.xlsx) or CSV file to upload
                    </h4>
                    <p className="text-xs text-gray-500 max-w-md mx-auto">
                      {effectiveCollegeId
                        ? `Drag & drop your filled courses sheet here or click to browse. All rows will upload directly into ${effectiveCollegeName || "this college"}.`
                        : "Drag & drop your filled courses sheet here or click to browse. You can include multiple courses across multiple colleges in one sheet."}
                    </p>
                    <span className="inline-block mt-4 px-4 py-2 bg-gray-100 group-hover:bg-[#4A7B5B] group-hover:text-white rounded-xl text-xs font-semibold text-gray-700 transition-colors">
                      Browse Files
                    </span>
                  </div>
                )}
              </div>

              <div className="bg-[#EFF6FF] border border-[#BFDBFE] rounded-2xl p-4 flex items-start gap-3 text-xs text-[#1E40AF]">
                <Layers className="w-5 h-5 shrink-0 text-[#2563EB] mt-0.5" />
                <div>
                  <span className="font-bold block mb-0.5">
                    {effectiveCollegeId
                      ? `College-Specific LPU Details + Zero Duplicate Protection (${effectiveCollegeName || "Selected College"}):`
                      : "Automatic Canonical Course Deduplication:"}
                  </span>
                  {effectiveCollegeId ? (
                    <>
                      All 66 LPU-style details (fees, highlights, PEO/PO/PSO, placements, scholarships, dates &amp; FAQs) are saved specifically on <strong>{effectiveCollegeName || "this college"}</strong>&apos;s courses — no College Name or ID column required. Duplicate rows in the file or existing courses in this college are automatically deduplicated so each course appears only once, while common page-level CourseMasters stay clean.
                    </>
                  ) : (
                    <>
                      If multiple colleges in your Excel file offer the same course (for example 10 colleges offering MBBS or B.Tech CSE), the system creates ONE canonical course on the website and automatically adds all 10 colleges under its <strong>Find Colleges</strong> page.
                    </>
                  )}
                </div>
              </div>
            </div>
          )}

          {step === "PREVIEW" && validationResult && (
            <div className="space-y-5">
              {/* Summary cards */}
              <div className="grid grid-cols-2 sm:grid-cols-7 gap-3">
                {[
                  { label: "Total Rows", val: validationResult.totalRows, cls: "text-gray-800" },
                  { label: "Valid", val: validationResult.validRows, cls: "text-[#4A7B5B]" },
                  { label: "To Create", val: validationResult.rowsToCreate, cls: "text-emerald-600" },
                  { label: "To Update", val: validationResult.rowsToUpdate, cls: "text-blue-600" },
                  { label: "Unique Courses", val: validationResult.uniqueMastersCount, cls: "text-purple-600" },
                  { label: "Duplicates", val: validationResult.duplicateRows ?? 0, cls: "text-amber-600" },
                  { label: "Invalid", val: validationResult.invalidRows, cls: "text-rose-500" },
                ].map((c) => (
                  <div key={c.label} className="bg-white p-3.5 rounded-2xl border border-gray-100 shadow-xs text-center">
                    <div className={`text-xl font-black ${c.cls}`}>{c.val}</div>
                    <div className="text-[11px] text-gray-500 font-semibold uppercase mt-0.5">{c.label}</div>
                  </div>
                ))}
              </div>

              {/* Strategy */}
              <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-bold text-gray-800 block">Existing College Offering Strategy:</span>
                  <p className="text-xs text-gray-500">
                    When a college already offers the same course, choose whether to update fees/seats/details or skip.
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => setUpdateStrategy("UPDATE_EXISTING")}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                      updateStrategy === "UPDATE_EXISTING"
                        ? "bg-[#4A7B5B] text-white"
                        : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                    }`}
                  >
                    Update Existing
                  </button>
                  <button
                    onClick={() => setUpdateStrategy("SKIP_EXISTING")}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                      updateStrategy === "SKIP_EXISTING"
                        ? "bg-[#4A7B5B] text-white"
                        : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                    }`}
                  >
                    Skip Existing
                  </button>
                </div>
              </div>

              {/* Preview Table */}
              <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
                <div className="overflow-x-auto max-h-80">
                  <table className="w-full text-xs">
                    <thead className="bg-[#F8FAFC] sticky top-0 border-b border-gray-200">
                      <tr>
                        {["Row", "Action", "College", "Course Name", "Canonical Master", "Level", "Fee", "Seats", "Issues"].map((h) => (
                          <th key={h} className="px-3 py-2.5 text-left font-semibold text-gray-600 whitespace-nowrap">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {validationResult.previewRows.map((r) => (
                        <tr
                          key={r.rowIndex}
                          className={
                            r.action === "INVALID"
                              ? "bg-rose-50/40"
                              : r.action === "DUPLICATE"
                                ? "bg-amber-50/50"
                                : ""
                          }
                        >
                          <td className="px-3 py-2 font-mono text-gray-500">{r.rowIndex}</td>
                          <td className="px-3 py-2">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                r.action === "CREATE"
                                  ? "bg-emerald-100 text-emerald-700"
                                  : r.action === "UPDATE"
                                    ? "bg-blue-100 text-blue-700"
                                    : r.action === "DUPLICATE"
                                      ? "bg-amber-100 text-amber-700"
                                      : "bg-rose-100 text-rose-700"
                              }`}
                            >
                              {r.action === "DUPLICATE" ? "DUPLICATE (SKIP)" : r.action}
                            </span>
                          </td>
                          <td className="px-3 py-2 font-medium text-gray-800 max-w-[180px] truncate">
                            {r.collegeName || r.collegeInput || "—"}
                          </td>
                          <td className="px-3 py-2 font-semibold text-[#4A7B5B] max-w-[180px] truncate">
                            {r.courseName || "—"}
                          </td>
                          <td className="px-3 py-2">
                            <span className="font-medium text-gray-700">{r.canonicalMasterName}</span>
                            {!r.isNewMaster && (
                              <span className="ml-1.5 px-1.5 py-0.5 rounded bg-[#E8F3EC] text-[#2D5A3D] text-[10px] font-bold">
                                Matched
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-2 text-gray-600">
                            <div>{r.level}</div>
                            {(r.sanitizedData?.studentCreditCardAvailable || (r.sanitizedData?.studentCreditCardStates || []).length > 0) && (
                              <span className="inline-block mt-0.5 px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-semibold">
                                💳 {(r.sanitizedData?.studentCreditCardStates || []).slice(0, 2).join(", ") || "Credit Card"}
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-2 text-gray-700">
                            {typeof r.totalFees === "number" ? `₹${r.totalFees.toLocaleString("en-IN")}` : "—"}
                          </td>
                          <td className="px-3 py-2 text-gray-600">{r.seats ?? "—"}</td>
                          <td className="px-3 py-2 text-rose-600">
                            {r.errors.length > 0 ? r.errors.join("; ") : <span className="text-emerald-600">OK</span>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {step === "RESULT" && importResult && (
            <div className="space-y-5">
              <div className="bg-white p-6 rounded-2xl border border-[#E2E8F0] text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-[#E8F3EC] text-[#4A7B5B] flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-[#4A7B5B]">Bulk Course Import Completed</h3>
                <p className="text-xs text-gray-500">
                  All imported courses have been linked to canonical courses so students see each course once and find every offering college under Find Colleges.
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2">
                  <div className="p-3 rounded-xl bg-emerald-50">
                    <div className="text-lg font-black text-emerald-700">{importResult.successfullyCreated}</div>
                    <div className="text-[11px] font-semibold text-emerald-800">Created</div>
                  </div>
                  <div className="p-3 rounded-xl bg-blue-50">
                    <div className="text-lg font-black text-blue-700">{importResult.successfullyUpdated}</div>
                    <div className="text-[11px] font-semibold text-blue-800">Updated</div>
                  </div>
                  <div className="p-3 rounded-xl bg-purple-50">
                    <div className="text-lg font-black text-purple-700">{importResult.uniqueMastersLinked}</div>
                    <div className="text-[11px] font-semibold text-purple-800">Unique Masters</div>
                  </div>
                  <div className="p-3 rounded-xl bg-amber-50">
                    <div className="text-lg font-black text-amber-700">{importResult.skipped}</div>
                    <div className="text-[11px] font-semibold text-amber-800">Skipped</div>
                  </div>
                  <div className="p-3 rounded-xl bg-rose-50">
                    <div className="text-lg font-black text-rose-700">{importResult.failed}</div>
                    <div className="text-[11px] font-semibold text-rose-800">Failed</div>
                  </div>
                </div>
                {importResult.reportCsv && (
                  <div className="pt-2">
                    <button
                      onClick={handleDownloadReport}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#4A7B5B]/30 bg-[#E8F3EC] text-[#4A7B5B] text-xs font-bold hover:bg-[#d5ebd9]"
                    >
                      <Download className="w-3.5 h-3.5" /> Download Import Report CSV
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-[#E2E8F0] bg-white flex items-center justify-between gap-3 shrink-0">
          {step === "UPLOAD" && (
            <>
              <button
                onClick={handleClose}
                className="px-4 py-2 rounded-xl border border-gray-200 text-xs font-semibold text-gray-600 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                disabled={!selectedFile || isValidating}
                onClick={handleValidate}
                className="px-5 py-2.5 rounded-xl bg-[#4A7B5B] hover:bg-[#3a6349] disabled:opacity-50 text-white text-xs font-bold flex items-center gap-2"
              >
                {isValidating ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Validating...
                  </>
                ) : (
                  <>
                    Validate & Preview <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </>
          )}

          {step === "PREVIEW" && (
            <>
              <button
                onClick={() => setStep("UPLOAD")}
                className="px-4 py-2 rounded-xl border border-gray-200 text-xs font-semibold text-gray-600 hover:bg-gray-50"
              >
                Back to Upload
              </button>
              <button
                disabled={isImporting || !validationResult?.validRows}
                onClick={handleConfirmImport}
                className="px-5 py-2.5 rounded-xl bg-[#4A7B5B] hover:bg-[#3a6349] disabled:opacity-50 text-white text-xs font-bold flex items-center gap-2"
              >
                {isImporting ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />{" "}
                    {importProgress
                      ? `Importing ${importProgress.processed} / ${importProgress.total} Courses...`
                      : "Importing Courses..."}
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" /> Confirm Import ({validationResult?.validRows || 0} Valid Rows)
                  </>
                )}
              </button>
            </>
          )}

          {step === "RESULT" && (
            <>
              <button
                onClick={handleReset}
                className="px-4 py-2 rounded-xl border border-gray-200 text-xs font-semibold text-gray-600 hover:bg-gray-50"
              >
                Upload Another File
              </button>
              <button
                onClick={handleClose}
                className="px-5 py-2.5 rounded-xl bg-[#4A7B5B] hover:bg-[#3a6349] text-white text-xs font-bold"
              >
                Done
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
