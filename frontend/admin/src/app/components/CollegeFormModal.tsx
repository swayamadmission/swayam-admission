import React, { useState, useEffect } from "react";
import {
  X,
  Save,
  Building2,
  BookOpen,
  Home,
  Award,
  FileText,
  ImageIcon,
  Globe,
  Plus,
  Trash2,
  CheckCircle2,
  Eye,
  EyeOff,
  Sparkles,
  Upload,
  Download,
  ExternalLink,
  HelpCircle,
  Calendar,
  TrendingUp,
  Video,
  Search,
  FileSpreadsheet,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ADMIN_COURSE_CATEGORIES, ADMIN_CATEGORY_LABELS } from "../../api/courses.api";
import { StudentCreditCardFields } from "./StudentCreditCardFields";
import { collegesApi, College } from "../../api/colleges.api";
import { materialsApi, StudyMaterial } from "../../api/materials.api";
import { organizationApi, StateItem, DistrictItem } from "../../api/organization.api";
import { AdminDrawerSkeleton } from "./common/AdminSkeletons";
import BulkCourseUploadModal from "./BulkCourseUploadModal";

interface CollegeFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  college?: College | null;
}

type TabKey = "overview" | "courses" | "hostel" | "placement" | "materials" | "gallery" | "seo";

export default function CollegeFormModal({ isOpen, onClose, college }: CollegeFormModalProps) {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<TabKey>("overview");
  const [formData, setFormData] = useState<Partial<College>>({});
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);
  const [statesList, setStatesList] = useState<StateItem[]>([]);
  const [districtsList, setDistrictsList] = useState<DistrictItem[]>([]);
  const [loadingDistricts, setLoadingDistricts] = useState(false);

  // Gallery item draft for adding new image
  const [newGalleryImg, setNewGalleryImg] = useState({
    imageUrl: "",
    caption: "",
    category: "Campus",
    isCover: false,
    sortOrder: 0,
  });

  // Course item draft for adding / editing course
  const emptyCourseDraft = {
    name: "",
    category: "OTHER",
    level: "UG",
    featured: false,
    studentCreditCardAvailable: false,
    studentCreditCardStates: [] as string[],
    studentCreditCardNote: "",
    duration: "4 Years",
    totalFees: 0,
    semesterFees: 0,
    applicationFee: 0,
    seats: 60,
    eligibility: "",
    specialization: "",
    scholarshipInfo: "",
    entranceExam: "",
    careerScope: "",
    averageSalary: 0,
    mode: "FULL_TIME",
    campus: "",
    academicSession: "",
    programCode: "",
    cutoffInfo: "",
    programmeType: "",
    brochureUrl: "",
    introVideoUrl: "",
    accreditationsText: "",
    highlightsText: "",
    electivesText: "",
    studyAbroadOptions: "",
    peosText: "",
    programOutcomesText: "",
    programSpecificOutcomesText: "",
    technicalSkillsText: "",
    professionalSkillsText: "",
    certificationsText: "",
    industriesText: "",
    governmentOpportunitiesText: "",
    privateOpportunitiesText: "",
    entrepreneurshipOptionsText: "",
    higherEducationPathsText: "",
    primaryCareerProspects: "",
    secondaryCareerProspects: "",
    tertiaryCareerProspects: "",
    highestPackage: "",
    averageTop10Package: "",
    totalRecruiters: "",
    researchPublications: "",
    scholarshipSlabsText: "",
    registrationFeeNote: "",
    examFeeNote: "",
    hostelCostNote: "",
    educationLoanInfo: "",
    importantDatesText: "",
    admissionStagesText: "",
    faqsText: "",
  };
  const [newCourse, setNewCourse] = useState(emptyCourseDraft);
  const [editingCourseIndex, setEditingCourseIndex] = useState<number | null>(null);
  const [showAdvancedCourseLpu, setShowAdvancedCourseLpu] = useState(false);
  const [isBulkCoursesOpen, setIsBulkCoursesOpen] = useState(false);

  // Study material search & link draft
  const [materialLinkInput, setMaterialLinkInput] = useState("");
  const [materialSearchQuery, setMaterialSearchQuery] = useState("");
  const [materialSearchResults, setMaterialSearchResults] = useState<StudyMaterial[]>([]);
  const [isSearchingMaterials, setIsSearchingMaterials] = useState(false);
  const [uploadingField, setUploadingField] = useState<string | null>(null);

  // Structured sub-entity drafts (Overview, Hostel, Placement, Materials, Gallery)
  const [newRanking, setNewRanking] = useState({ agency: "", rank: "", year: "2026", category: "" });
  const [newDate, setNewDate] = useState({ event: "", date: "", status: "Upcoming" });
  const [newScholarship, setNewScholarship] = useState({ title: "", criteria: "", benefit: "" });
  const [newFaq, setNewFaq] = useState({ question: "", answer: "" });
  const [newRoomType, setNewRoomType] = useState({ roomType: "", acType: "Non-AC", annualFee: "", notes: "" });
  const [newPlacementStat, setNewPlacementStat] = useState({ year: "", placementRate: "", highestPackage: "", averagePackage: "", companiesVisited: "" });
  const [newAcademicResource, setNewAcademicResource] = useState({ title: "", type: "Syllabus", fileUrl: "", description: "" });
  const [newCampusVideo, setNewCampusVideo] = useState({ title: "", videoUrl: "", category: "Campus Tour" });

  // Load complete college record if editing
  useEffect(() => {
    if (!isOpen) return;

    if (college?.id) {
      setIsLoadingDetails(true);
      collegesApi
        .findById(college.id)
        .then((res) => {
          if (res.data) {
            const d: any = res.data;
            setFormData({
              ...d,
              approvals: d.approvals || [],
              placementCompanies: d.placementCompanies || [],
              hostelFacilities: d.hostelFacilities || [],
              otherFacilities: Array.isArray(d.otherFacilities) ? d.otherFacilities : [],
              acceptedExams: d.acceptedExams || [],
              relatedTags: d.relatedTags || [],
              placementSectors: d.placementSectors || [],
              rankingHighlights: Array.isArray(d.rankingHighlights) ? d.rankingHighlights : [],
              importantDates: Array.isArray(d.importantDates) ? d.importantDates : [],
              scholarshipDetails: Array.isArray(d.scholarshipDetails) ? d.scholarshipDetails : [],
              hostelRoomTypes: Array.isArray(d.hostelRoomTypes) ? d.hostelRoomTypes : [],
              placementStats: Array.isArray(d.placementStats) ? d.placementStats : [],
              academicResources: Array.isArray(d.academicResources) ? d.academicResources : [],
              campusVideos: Array.isArray(d.campusVideos) ? d.campusVideos : [],
              CollegeFAQ: Array.isArray(d.CollegeFAQ) ? d.CollegeFAQ : (Array.isArray(d.faqs) ? d.faqs : []),
              reviewBreakdown: d.reviewBreakdown || {},
              seoKeywords: d.seoKeywords || [],
              gallery: d.gallery || [],
              courses: d.courses || [],
              StudyMaterial: d.StudyMaterial || [],
            });
          }
        })
        .catch(() => {
          setFormData({
            ...college,
            approvals: college.approvals || [],
            placementCompanies: college.placementCompanies || [],
            hostelFacilities: college.hostelFacilities || [],
            otherFacilities: Array.isArray(college.otherFacilities) ? college.otherFacilities : [],
            acceptedExams: college.acceptedExams || [],
            relatedTags: college.relatedTags || [],
            placementSectors: college.placementSectors || [],
            rankingHighlights: college.rankingHighlights || [],
            importantDates: college.importantDates || [],
            scholarshipDetails: college.scholarshipDetails || [],
            hostelRoomTypes: college.hostelRoomTypes || [],
            placementStats: college.placementStats || [],
            academicResources: college.academicResources || [],
            campusVideos: college.campusVideos || [],
            CollegeFAQ: college.CollegeFAQ || college.faqs || [],
            reviewBreakdown: college.reviewBreakdown || {},
            seoKeywords: college.seoKeywords || [],
            gallery: college.gallery || [],
            courses: college.courses || [],
            StudyMaterial: college.StudyMaterial || [],
          });
        })
        .finally(() => {
          setIsLoadingDetails(false);
        });
    } else {
      setFormData({
        status: "PUBLISHED",
        type: "PRIVATE",
        ownership: "PRIVATE",
        approvals: ["UGC", "AICTE"],
        rating: 4.5,
        featured: false,
        verified: true,
        hostelAvailable: true,
        boysHostelAvailable: true,
        girlsHostelAvailable: true,
        scholarshipAvailable: true,
        drccAccepted: false,
        hostelFacilities: ["Wi-Fi", "24/7 Security", "Gym", "Cafeteria"],
        otherFacilities: ["Wi-Fi Campus", "Central Library", "Computer Centre", "Sports Complex", "Medical Facility", "Auditorium"],
        placementCompanies: ["TCS", "Infosys", "Wipro", "Capgemini"],
        placementSectors: ["IT & Software", "Core Engineering", "Banking & Finance"],
        acceptedExams: [],
        relatedTags: [],
        rankingHighlights: [],
        importantDates: [],
        scholarshipDetails: [],
        hostelRoomTypes: [],
        placementStats: [],
        academicResources: [],
        campusVideos: [],
        CollegeFAQ: [],
        reviewBreakdown: {},
        gallery: [],
        courses: [],
        StudyMaterial: [],
      });
    }
    setEditingCourseIndex(null);
    setNewCourse(emptyCourseDraft);
  }, [college, isOpen]);

  // Load states when modal opens
  useEffect(() => {
    if (!isOpen) return;
    organizationApi
      .getStates()
      .then((res: any) => {
        const list = Array.isArray(res) ? res : res?.data || [];
        setStatesList(list);
      })
      .catch((err) => {
        console.error("Failed to load states:", err);
      });
  }, [isOpen]);

  // Load districts whenever stateId changes
  useEffect(() => {
    if (!formData.stateId) {
      setDistrictsList([]);
      return;
    }
    setLoadingDistricts(true);
    organizationApi
      .getDistricts(formData.stateId)
      .then((res: any) => {
        const list = Array.isArray(res) ? res : res?.data || [];
        setDistrictsList(list);
      })
      .catch((err) => {
        console.error("Failed to load districts:", err);
        setDistrictsList([]);
      })
      .finally(() => {
        setLoadingDistricts(false);
      });
  }, [formData.stateId]);

  // If college has state name but no stateId, try to resolve stateId once statesList is loaded
  useEffect(() => {
    if (statesList.length > 0 && formData.state && !formData.stateId) {
      const matched = statesList.find(
        (s) =>
          s.name.toLowerCase() === formData.state?.toLowerCase() ||
          s.code.toLowerCase() === formData.state?.toLowerCase()
      );
      if (matched) {
        setFormData((prev) => ({ ...prev, stateId: matched.id, state: matched.name }));
      }
    }
  }, [statesList, formData.state, formData.stateId]);

  // If college has city name but no districtId, try to resolve districtId once districtsList is loaded
  useEffect(() => {
    if (districtsList.length > 0 && formData.city && !formData.districtId) {
      const matched = districtsList.find(
        (d) => d.name.toLowerCase() === formData.city?.toLowerCase()
      );
      if (matched) {
        setFormData((prev) => ({ ...prev, districtId: matched.id, city: matched.name }));
      }
    }
  }, [districtsList, formData.city, formData.districtId]);

  const mutation = useMutation({
    mutationFn: (data: Partial<College>) => {
      if (college?.id) {
        return collegesApi.update(college.id, data);
      }
      return collegesApi.create(data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin_colleges"] });
      queryClient.invalidateQueries({ queryKey: ["admin_dashboard_metrics"] });
      queryClient.invalidateQueries({ queryKey: ["admin_state_colleges"] });
      queryClient.invalidateQueries({ queryKey: ["admin_states_list"] });
      queryClient.invalidateQueries({ queryKey: ["admin_state_detail"] });
      queryClient.invalidateQueries({ queryKey: ["admin_state_districts"] });
      queryClient.invalidateQueries({ queryKey: ["public_states"] });
      queryClient.invalidateQueries({ queryKey: ["public_state_detail"] });
      onClose();
    },
  });

  if (!isOpen) return null;

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value, type } = e.target;
    if (type === "checkbox") {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData((prev) => ({ ...prev, [name]: checked }));
    } else if (type === "number") {
      setFormData((prev) => ({
        ...prev,
        [name]: value === "" ? undefined : Number(value),
      }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleTogglePublish = () => {
    const nextStatus = formData.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
    setFormData((prev) => ({ ...prev, status: nextStatus }));
  };

  const appendArrayItem = (field: keyof College, item: any) => {
    setFormData((prev) => ({
      ...prev,
      [field]: [...(((prev as any)[field] as any[]) || []), item],
    }));
  };

  const removeArrayItem = (field: keyof College, index: number) => {
    setFormData((prev) => ({
      ...prev,
      [field]: (((prev as any)[field] as any[]) || []).filter((_, i) => i !== index),
    }));
  };

  const toggleTagInList = (field: "hostelFacilities" | "otherFacilities" | "acceptedExams" | "placementSectors", tag: string) => {
    setFormData((prev) => {
      const current = Array.isArray(prev[field]) ? (prev[field] as string[]) : [];
      const exists = current.includes(tag);
      return {
        ...prev,
        [field]: exists ? current.filter((t) => t !== tag) : [...current, tag],
      };
    });
  };

  const handleAddGalleryImage = () => {
    if (!newGalleryImg.imageUrl.trim()) {
      alert("Please provide an image URL");
      return;
    }
    const updatedGallery = [
      ...(formData.gallery || []),
      {
        imageUrl: newGalleryImg.imageUrl.trim(),
        caption: newGalleryImg.caption.trim(),
        category: newGalleryImg.category || "Campus",
        isCover: newGalleryImg.isCover,
        sortOrder: (formData.gallery?.length || 0),
      },
    ];
    setFormData((prev) => ({ ...prev, gallery: updatedGallery }));
    setNewGalleryImg({ imageUrl: "", caption: "", category: "Campus", isCover: false, sortOrder: 0 });
  };

  const handleRemoveGalleryImage = (index: number) => {
    const updated = (formData.gallery || []).filter((_, i) => i !== index);
    setFormData((prev) => ({ ...prev, gallery: updated }));
  };

  const handleSetCoverImage = (index: number) => {
    const updated = (formData.gallery || []).map((img, i) => ({
      ...img,
      isCover: i === index,
    }));
    setFormData((prev) => ({ ...prev, gallery: updated }));
  };

  const handleMediaUpload = async (
    file: File,
    type: "logo" | "banner" | "brochure" | "gallery",
  ) => {
    if (!college?.id) {
      alert("Please save the college record first before uploading files directly.");
      return;
    }
    try {
      setUploadingField(type);
      const res = await collegesApi.uploadMedia(college.id, file, type);
      if (res.data?.url) {
        if (type === "logo") setFormData((prev) => ({ ...prev, logo: res.data.url }));
        if (type === "banner") setFormData((prev) => ({ ...prev, banner: res.data.url }));
        if (type === "brochure") setFormData((prev) => ({ ...prev, brochureUrl: res.data.url }));
        if (type === "gallery") {
          setFormData((prev) => ({
            ...prev,
            gallery: [
              ...(prev.gallery || []),
              {
                imageUrl: res.data.url,
                caption: file.name.replace(/\.[^/.]+$/, ""),
                category: newGalleryImg.category || "Campus",
                isCover: false,
                sortOrder: prev.gallery?.length || 0,
              },
            ],
          }));
        }
      }
    } catch (err: any) {
      alert("Failed to upload media: " + (err.response?.data?.message || err.message || "Unknown error"));
    } finally {
      setUploadingField(null);
    }
  };

  const normalizeCourseKeyForUi = (name: string, campus?: string) => {
    const norm = String(name || "")
      .toLowerCase()
      .replace(/&/g, "and")
      .replace(/\bcomputer science\b/g, "cse")
      .replace(/\bcse\b/g, "cse")
      .replace(/[^a-z0-9]+/g, "");
    return `${norm}::${String(campus || "").trim().toLowerCase()}`;
  };

  const splitCsvText = (v: string) =>
    String(v || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

  const parsePipeTitleDesc = (raw: string, mode: "titleDesc" | "peo" | "labelDate" | "faq") => {
    const entries = String(raw || "")
      .split(/\s*\|\s*|\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (mode === "faq") {
      return entries.map((e) => {
        const [q, ...rest] = e.split("::");
        return { question: (q || "").trim(), answer: rest.join("::").trim() };
      });
    }
    if (mode === "peo") {
      return entries.map((e, i) => ({ code: `PEO-${i + 1}`, description: e }));
    }
    if (mode === "labelDate") {
      return entries.map((e) => {
        const idx = e.indexOf(":");
        return idx > 0
          ? { label: e.slice(0, idx).trim(), date: e.slice(idx + 1).trim() }
          : { label: e, date: "TBA" };
      });
    }
    return entries.map((e) => {
      const idx = e.indexOf(":");
      return idx > 0 && idx < 60
        ? { title: e.slice(0, idx).trim(), description: e.slice(idx + 1).trim() }
        : { title: e, description: "" };
    });
  };

  const parseSlabText = (raw: string) =>
    String(raw || "")
      .split(/\s*;\s*|\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean)
      .map((item) => {
        const parts = item.split("|").map((p) => p.trim());
        return {
          category: parts[0] || "Merit Slab",
          cutoffOrCriteria: parts[1] || "",
          waiverText: parts[2] || "",
        };
      });

  const handleAddCourse = () => {
    if (!newCourse.name.trim()) {
      alert("Please provide course name");
      return;
    }

    const incomingKey = normalizeCourseKeyForUi(newCourse.name, newCourse.campus);
    const duplicateIdx = (formData.courses || []).findIndex(
      (c: any, idx: number) =>
        idx !== editingCourseIndex &&
        normalizeCourseKeyForUi(c.name, c.campus) === incomingKey,
    );
    if (duplicateIdx !== -1) {
      alert(
        `"${newCourse.name.trim()}" is already listed in this college (each course is listed only once). Opening it for editing instead.`,
      );
      handleEditCourse(duplicateIdx);
      return;
    }

    const existingCourse =
      editingCourseIndex !== null && formData.courses?.[editingCourseIndex]
        ? formData.courses[editingCourseIndex]
        : null;
    const courseObj: any = {
      ...(existingCourse || {}),
      id: existingCourse?.id || `temp-${Date.now()}`,
      name: newCourse.name.trim(),
      category: newCourse.category || "OTHER",
      level: newCourse.level,
      featured: Boolean(newCourse.featured),
      studentCreditCardAvailable:
        Boolean(newCourse.studentCreditCardAvailable) ||
        (Array.isArray(newCourse.studentCreditCardStates) && newCourse.studentCreditCardStates.length > 0),
      studentCreditCardStates: Array.isArray(newCourse.studentCreditCardStates)
        ? newCourse.studentCreditCardStates
        : [],
      studentCreditCardNote: newCourse.studentCreditCardNote.trim() || undefined,
      duration: newCourse.duration,
      totalFees: Number(newCourse.totalFees) || 0,
      semesterFees: Number(newCourse.semesterFees) || 0,
      applicationFee: Number(newCourse.applicationFee) || 0,
      seats: Number(newCourse.seats) || 60,
      eligibility: newCourse.eligibility.trim(),
      specialization: newCourse.specialization.trim(),
      scholarshipInfo: newCourse.scholarshipInfo.trim(),
      entranceExam: newCourse.entranceExam.trim(),
      careerScope: newCourse.careerScope.trim(),
      averageSalary: Number(newCourse.averageSalary) || 0,
      mode: newCourse.mode || "FULL_TIME",
      status: existingCourse?.status || "PUBLISHED",
      campus: newCourse.campus.trim() || undefined,
      academicSession: newCourse.academicSession.trim() || undefined,
      programCode: newCourse.programCode.trim() || undefined,
      cutoffInfo: newCourse.cutoffInfo.trim() || undefined,
      programmeType: newCourse.programmeType.trim() || undefined,
      brochureUrl: newCourse.brochureUrl.trim() || undefined,
      introVideoUrl: newCourse.introVideoUrl.trim() || undefined,
      accreditations: splitCsvText(newCourse.accreditationsText),
      highlights: parsePipeTitleDesc(newCourse.highlightsText, "titleDesc"),
      electivesOffered: splitCsvText(newCourse.electivesText),
      studyAbroadOptions: newCourse.studyAbroadOptions.trim() || undefined,
      peos: parsePipeTitleDesc(newCourse.peosText, "peo"),
      programOutcomes: parsePipeTitleDesc(newCourse.programOutcomesText, "titleDesc"),
      programSpecificOutcomes: parsePipeTitleDesc(newCourse.programSpecificOutcomesText, "titleDesc"),
      technicalSkills: splitCsvText(newCourse.technicalSkillsText),
      professionalSkills: splitCsvText(newCourse.professionalSkillsText),
      certifications: splitCsvText(newCourse.certificationsText),
      industries: splitCsvText(newCourse.industriesText),
      governmentOpportunities: splitCsvText(newCourse.governmentOpportunitiesText),
      privateOpportunities: splitCsvText(newCourse.privateOpportunitiesText),
      entrepreneurshipOptions: splitCsvText(newCourse.entrepreneurshipOptionsText),
      higherEducationPaths: splitCsvText(newCourse.higherEducationPathsText),
      careerProspects:
        newCourse.primaryCareerProspects ||
        newCourse.secondaryCareerProspects ||
        newCourse.tertiaryCareerProspects
          ? {
              primary: newCourse.primaryCareerProspects.trim() || undefined,
              secondary: newCourse.secondaryCareerProspects.trim() || undefined,
              tertiary: newCourse.tertiaryCareerProspects.trim() || undefined,
            }
          : existingCourse?.careerProspects,
      placementHighlights:
        newCourse.highestPackage || newCourse.averageTop10Package || newCourse.totalRecruiters
          ? {
              highestPackage: newCourse.highestPackage.trim() || undefined,
              averageTop10Package: newCourse.averageTop10Package.trim() || undefined,
              totalRecruiters: newCourse.totalRecruiters.trim() || undefined,
            }
          : existingCourse?.placementHighlights,
      researchHighlights: newCourse.researchPublications.trim()
        ? { publications: newCourse.researchPublications.trim() }
        : existingCourse?.researchHighlights,
      scholarshipSlabs: parseSlabText(newCourse.scholarshipSlabsText),
      registrationFeeNote: newCourse.registrationFeeNote.trim() || undefined,
      examFeeNote: newCourse.examFeeNote.trim() || undefined,
      hostelCostNote: newCourse.hostelCostNote.trim() || undefined,
      educationLoanInfo: newCourse.educationLoanInfo.trim() || undefined,
      importantDates: parsePipeTitleDesc(newCourse.importantDatesText, "labelDate"),
      admissionStages: parsePipeTitleDesc(newCourse.admissionStagesText, "titleDesc"),
      faqs: parsePipeTitleDesc(newCourse.faqsText, "faq"),
    };

    if (editingCourseIndex !== null) {
      setFormData((prev) => ({
        ...prev,
        courses: (prev.courses || []).map((c, idx) => (idx === editingCourseIndex ? courseObj : c)),
      }));
      setEditingCourseIndex(null);
    } else {
      setFormData((prev) => ({
        ...prev,
        courses: [...(prev.courses || []), courseObj],
      }));
    }
    setNewCourse(emptyCourseDraft);
  };

  const handleEditCourse = (idx: number) => {
    const c: any = formData.courses?.[idx];
    if (!c) return;
    setEditingCourseIndex(idx);
    const fmtTitleDesc = (arr: any[]) =>
      Array.isArray(arr)
        ? arr.map((x) => (x?.description ? `${x.title}: ${x.description}` : x?.title || "")).filter(Boolean).join(" | ")
        : "";
    setNewCourse({
      name: c.name || "",
      category: c.category || "OTHER",
      level: c.level || "UG",
      featured: Boolean(c.featured),
      studentCreditCardAvailable: Boolean(c.studentCreditCardAvailable),
      studentCreditCardStates: Array.isArray(c.studentCreditCardStates) ? c.studentCreditCardStates : [],
      studentCreditCardNote: c.studentCreditCardNote || "",
      duration: c.duration || "4 Years",
      totalFees: Number(c.totalFees || c.fees || 0),
      semesterFees: Number(c.semesterFees || 0),
      applicationFee: Number(c.applicationFee || 0),
      seats: Number(c.seats || 60),
      eligibility: c.eligibility || "",
      specialization: c.specialization || "",
      scholarshipInfo: c.scholarshipInfo || "",
      entranceExam: c.entranceExam || "",
      careerScope: c.careerScope || "",
      averageSalary: Number(c.averageSalary || 0),
      mode: c.mode || "FULL_TIME",
      campus: c.campus || "",
      academicSession: c.academicSession || "",
      programCode: c.programCode || "",
      cutoffInfo: c.cutoffInfo || "",
      programmeType: c.programmeType || "",
      brochureUrl: c.brochureUrl || "",
      introVideoUrl: c.introVideoUrl || "",
      accreditationsText: Array.isArray(c.accreditations) ? c.accreditations.join(", ") : "",
      highlightsText: fmtTitleDesc(c.highlights),
      electivesText: Array.isArray(c.electivesOffered) ? c.electivesOffered.join(", ") : "",
      studyAbroadOptions: c.studyAbroadOptions || "",
      peosText: Array.isArray(c.peos)
        ? c.peos.map((x: any) => x?.description || x?.title || "").filter(Boolean).join(" | ")
        : "",
      programOutcomesText: fmtTitleDesc(c.programOutcomes),
      programSpecificOutcomesText: fmtTitleDesc(c.programSpecificOutcomes),
      technicalSkillsText: Array.isArray(c.technicalSkills) ? c.technicalSkills.join(", ") : "",
      professionalSkillsText: Array.isArray(c.professionalSkills) ? c.professionalSkills.join(", ") : "",
      certificationsText: Array.isArray(c.certifications) ? c.certifications.join(", ") : "",
      industriesText: Array.isArray(c.industries) ? c.industries.join(", ") : "",
      governmentOpportunitiesText: Array.isArray(c.governmentOpportunities) ? c.governmentOpportunities.join(", ") : "",
      privateOpportunitiesText: Array.isArray(c.privateOpportunities) ? c.privateOpportunities.join(", ") : "",
      entrepreneurshipOptionsText: Array.isArray(c.entrepreneurshipOptions) ? c.entrepreneurshipOptions.join(", ") : "",
      higherEducationPathsText: Array.isArray(c.higherEducationPaths) ? c.higherEducationPaths.join(", ") : "",
      primaryCareerProspects: c.careerProspects?.primary || "",
      secondaryCareerProspects: c.careerProspects?.secondary || "",
      tertiaryCareerProspects: c.careerProspects?.tertiary || "",
      highestPackage: c.placementHighlights?.highestPackage || "",
      averageTop10Package: c.placementHighlights?.averageTop10Package || "",
      totalRecruiters: c.placementHighlights?.totalRecruiters || "",
      researchPublications: c.researchHighlights?.publications || "",
      scholarshipSlabsText: Array.isArray(c.scholarshipSlabs)
        ? c.scholarshipSlabs
            .map((s: any) => [s.category, s.cutoffOrCriteria, s.waiverText].filter(Boolean).join(" | "))
            .join(" ; ")
        : "",
      registrationFeeNote: c.registrationFeeNote || "",
      examFeeNote: c.examFeeNote || "",
      hostelCostNote: c.hostelCostNote || "",
      educationLoanInfo: c.educationLoanInfo || "",
      importantDatesText: Array.isArray(c.importantDates)
        ? c.importantDates.map((d: any) => `${d.label}: ${d.date}`).join(" | ")
        : "",
      admissionStagesText: fmtTitleDesc(c.admissionStages),
      faqsText: Array.isArray(c.faqs)
        ? c.faqs.map((f: any) => `${f.question} :: ${f.answer}`).join(" | ")
        : "",
    });
  };

  const handleRemoveCourse = (courseIndex: number) => {
    const updated = (formData.courses || []).filter((_, i) => i !== courseIndex);
    setFormData((prev) => ({ ...prev, courses: updated }));
    if (editingCourseIndex === courseIndex) {
      setEditingCourseIndex(null);
      setNewCourse(emptyCourseDraft);
    }
  };

  const handleSearchMaterials = async () => {
    setIsSearchingMaterials(true);
    try {
      const res = await materialsApi.findAll({
        search: materialSearchQuery.trim() || undefined,
        limit: 10,
      } as any);
      const list = Array.isArray((res.data as any)?.data)
        ? (res.data as any).data
        : Array.isArray(res.data)
        ? res.data
        : [];
      setMaterialSearchResults(list);
    } catch {
      setMaterialSearchResults([]);
    } finally {
      setIsSearchingMaterials(false);
    }
  };

  const handleLinkMaterial = async (materialIdOverride?: string) => {
    const targetId = (materialIdOverride || materialLinkInput).trim();
    if (!targetId || !formData.id) return;
    try {
      await collegesApi.linkStudyMaterial(formData.id, targetId);
      // Refresh study materials
      const res = await collegesApi.getStudyMaterials(formData.id);
      if (res.data) {
        setFormData((prev) => ({ ...prev, StudyMaterial: res.data }));
      }
      if (!materialIdOverride) setMaterialLinkInput("");
    } catch (err: any) {
      alert("Failed to link study material: " + (err.response?.data?.message || err.message));
    }
  };

  const handleUnlinkMaterial = async (matId: string) => {
    if (!formData.id) return;
    try {
      await collegesApi.unlinkStudyMaterial(formData.id, matId);
      setFormData((prev) => ({
        ...prev,
        StudyMaterial: (prev.StudyMaterial || []).filter((m) => m.id !== matId),
      }));
    } catch (err: any) {
      alert("Failed to unlink study material");
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    mutation.mutate(formData);
  };

  const tabs: Array<{ key: TabKey; label: string; icon: any }> = [
    { key: "overview", label: "1. Overview", icon: Building2 },
    { key: "courses", label: "2. Courses & Fees", icon: BookOpen },
    { key: "hostel", label: "3. Hostel", icon: Home },
    { key: "placement", label: "4. Placement", icon: Award },
    { key: "materials", label: "5. Study Materials", icon: FileText },
    { key: "gallery", label: "6. Gallery", icon: ImageIcon },
    { key: "seo", label: "7. SEO & Settings", icon: Globe },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/60 backdrop-blur-xs">
      <div className="relative w-full max-w-5xl bg-white rounded-3xl shadow-2xl flex flex-col max-h-[94vh] overflow-hidden border border-[#E2E8F0]">
        
        {/* Header with Title and Publish/Draft Toggle */}
        <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-[#F1F5F9] bg-[#F8FAFC] shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#E8F3EC] flex items-center justify-center text-[#4A7B5B]">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-[#4A7B5B]">
                  {college ? "Edit College Profile" : "Create New College"}
                </h2>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                    formData.status === "PUBLISHED"
                      ? "bg-[#E8F3EC] text-[#4A7B5B]"
                      : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {formData.status === "PUBLISHED" ? "● Published" : "○ Draft Mode"}
                </span>
              </div>
              <p className="text-xs text-gray-500">
                Manage all 6 college profile sections matching the public student page
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleTogglePublish}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors border ${
                formData.status === "PUBLISHED"
                  ? "bg-white text-gray-700 hover:bg-gray-100 border-gray-200"
                  : "bg-[#4A7B5B] text-white hover:bg-[#3d6b4d] border-transparent"
              }`}
            >
              {formData.status === "PUBLISHED" ? (
                <>
                  <EyeOff className="w-3.5 h-3.5 text-gray-500" /> Switch to Draft
                </>
              ) : (
                <>
                  <Eye className="w-3.5 h-3.5 text-white" /> Publish College
                </>
              )}
            </button>

            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full hover:bg-gray-200 text-gray-400 hover:text-gray-600 flex items-center justify-center transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Section Navigation Tabs */}
        <div className="px-6 bg-white border-b border-gray-100 flex items-center gap-1 overflow-x-auto overflow-y-hidden shrink-0 no-scrollbar">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`py-3 px-3.5 text-xs font-semibold flex items-center gap-2 border-b-2 whitespace-nowrap shrink-0 transition-colors ${
                  isActive
                    ? "border-[#4A7B5B] text-[#4A7B5B] font-bold"
                    : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-200"
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? "text-[#4A7B5B]" : "text-gray-400"}`} />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Form Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-6 bg-[#F8FAFC]">
          {isLoadingDetails && <AdminDrawerSkeleton />}

          {!isLoadingDetails && (
            <form id="collegeForm" onSubmit={handleSubmit} className="space-y-6">

              {/* 1. OVERVIEW TAB */}
              {activeTab === "overview" && (
                <div className="space-y-6">
                  {/* Basic Identity */}
                  <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-sm space-y-4">
                    <h3 className="text-xs font-bold text-[#4A7B5B] uppercase tracking-wider flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-[#4A7B5B]" /> Basic Identity
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                      <div className="sm:col-span-2">
                        <label className="block font-semibold text-gray-700 mb-1">College Name *</label>
                        <input
                          required
                          name="name"
                          value={formData.name || ""}
                          onChange={handleChange}
                          className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none text-sm font-medium"
                          placeholder="e.g. Indian Institute of Technology Bombay"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-gray-700 mb-1">Established Year</label>
                        <input
                          type="number"
                          name="establishedYear"
                          value={formData.establishedYear || ""}
                          onChange={handleChange}
                          className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none text-sm"
                          placeholder="e.g. 1958"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-gray-700 mb-1">Ownership</label>
                        <select
                          name="ownership"
                          value={formData.ownership || "PRIVATE"}
                          onChange={handleChange}
                          className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] bg-white focus:border-[#4A7B5B] outline-none text-sm"
                        >
                          <option value="PRIVATE">Private</option>
                          <option value="GOVERNMENT">Government</option>
                          <option value="TRUST">Trust</option>
                          <option value="PUBLIC_PRIVATE">Public-Private Partnership</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-semibold text-gray-700 mb-1">College Type</label>
                        <select
                          name="type"
                          value={formData.type || "PRIVATE"}
                          onChange={handleChange}
                          className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] bg-white focus:border-[#4A7B5B] outline-none text-sm"
                        >
                          <option value="PRIVATE">Private</option>
                          <option value="GOVERNMENT">Government</option>
                          <option value="DEEMED">Deemed to be University</option>
                          <option value="AUTONOMOUS">Autonomous Institute</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-semibold text-gray-700 mb-1">Rating (0 – 5 ★)</label>
                        <input
                          type="number"
                          step="0.1"
                          name="rating"
                          value={formData.rating !== undefined ? formData.rating : 4.5}
                          onChange={handleChange}
                          className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none text-sm"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-gray-700 mb-1">Campus Area / Size</label>
                        <input
                          name="campusArea"
                          value={formData.campusArea || ""}
                          onChange={handleChange}
                          className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none text-sm"
                          placeholder="e.g. 50 Acres Campus"
                        />
                      </div>
                    </div>

                    {/* Featured College on Homepage Toggle */}
                    <div className="flex items-center justify-between p-3.5 bg-[#E8F3EC]/70 border border-[#A7D7B5]/70 rounded-2xl">
                      <div>
                        <div className="text-xs font-bold text-[#4A7B5B] flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5 text-[#F0AE1A]" />
                          Featured College on Homepage
                        </div>
                        <div className="text-[11px] text-gray-500 mt-0.5">
                          Enable to spotlight this institution in the "Popular Colleges" section on the Swayam Admission Home Page.
                        </div>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer shrink-0">
                        <input
                          type="checkbox"
                          name="featured"
                          checked={Boolean(formData.featured)}
                          onChange={handleChange}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#4A7B5B]"></div>
                      </label>
                    </div>

                    <div>
                      <label className="block font-semibold text-gray-700 mb-1 text-xs">Short Description</label>
                      <textarea
                        name="shortDescription"
                        value={formData.shortDescription || ""}
                        onChange={handleChange}
                        rows={2}
                        className="w-full p-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none text-xs leading-relaxed"
                        placeholder="Concise overview of the institution for cards and snippets"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-gray-700 mb-1 text-xs">Full Detailed Description</label>
                      <textarea
                        name="fullDescription"
                        value={formData.fullDescription || ""}
                        onChange={handleChange}
                        rows={4}
                        className="w-full p-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none text-xs leading-relaxed"
                        placeholder="Comprehensive history, accreditation, campus life, and academic ethos"
                      />
                    </div>
                  </div>

                  {/* Location & Contact */}
                  <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-sm space-y-4">
                    <h3 className="text-xs font-bold text-[#4A7B5B] uppercase tracking-wider flex items-center gap-2">
                      <Globe className="w-4 h-4 text-[#4A7B5B]" /> Location & Official Contact
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                      <div>
                        <label className="block font-semibold text-gray-700 mb-1">State *</label>
                        <select
                          required
                          name="stateId"
                          value={formData.stateId || ""}
                          onChange={(e) => {
                            const selectedId = e.target.value;
                            const st = statesList.find((s) => s.id === selectedId);
                            setFormData((prev) => ({
                              ...prev,
                              stateId: selectedId,
                              state: st ? st.name : "",
                              districtId: "",
                              city: "",
                            }));
                          }}
                          className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] bg-white focus:border-[#4A7B5B] outline-none text-sm font-medium"
                        >
                          <option value="">Select State</option>
                          {statesList.map((st) => (
                            <option key={st.id} value={st.id}>
                              {st.name} ({st.code})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block font-semibold text-gray-700 mb-1">City / District *</label>
                        <select
                          required
                          name="districtId"
                          value={formData.districtId || ""}
                          disabled={!formData.stateId || loadingDistricts}
                          onChange={(e) => {
                            const selectedId = e.target.value;
                            const dist = districtsList.find((d) => d.id === selectedId);
                            setFormData((prev) => ({
                              ...prev,
                              districtId: selectedId,
                              city: dist ? dist.name : "",
                            }));
                          }}
                          className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] bg-white focus:border-[#4A7B5B] outline-none text-sm font-medium disabled:bg-gray-100 disabled:cursor-not-allowed"
                        >
                          <option value="">
                            {loadingDistricts
                              ? "Loading districts..."
                              : !formData.stateId
                              ? "Select State first"
                              : "Select District / City"}
                          </option>
                          {districtsList.map((dist) => (
                            <option key={dist.id} value={dist.id}>
                              {dist.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block font-semibold text-gray-700 mb-1">Pincode</label>
                        <input
                          name="pincode"
                          value={formData.pincode || ""}
                          onChange={handleChange}
                          className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none text-sm"
                        />
                      </div>
                      <div className="sm:col-span-2 lg:col-span-3">
                        <label className="block font-semibold text-gray-700 mb-1">Full Campus Address</label>
                        <input
                          name="address"
                          value={formData.address || ""}
                          onChange={handleChange}
                          className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none text-sm"
                          placeholder="Street, locality, landmarks"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-gray-700 mb-1">Official Website</label>
                        <input
                          name="website"
                          value={formData.website || ""}
                          onChange={handleChange}
                          className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none text-sm"
                          placeholder="https://"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-gray-700 mb-1">Admissions Email</label>
                        <input
                          type="email"
                          name="email"
                          value={formData.email || ""}
                          onChange={handleChange}
                          className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none text-sm"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-gray-700 mb-1">Helpline Phone</label>
                        <input
                          name="phone"
                          value={formData.phone || ""}
                          onChange={handleChange}
                          className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none text-sm"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-gray-700 mb-1">WhatsApp Support</label>
                        <input
                          name="whatsapp"
                          value={formData.whatsapp || ""}
                          onChange={handleChange}
                          className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none text-sm"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-gray-700 mb-1">Contact Person / Dean</label>
                        <input
                          name="contactPerson"
                          value={formData.contactPerson || ""}
                          onChange={handleChange}
                          className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none text-sm"
                          placeholder="e.g. Dr. A. Sharma (Registrar)"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-gray-700 mb-1">Application / Admission Fee (₹)</label>
                        <input
                          type="number"
                          name="applicationFee"
                          value={formData.applicationFee || ""}
                          onChange={handleChange}
                          className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none text-sm"
                          placeholder="1000"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Accreditations & Media */}
                  <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-sm space-y-4">
                    <h3 className="text-xs font-bold text-[#4A7B5B] uppercase tracking-wider flex items-center gap-2">
                      <Award className="w-4 h-4 text-[#4A7B5B]" /> Accreditation & Media
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                      <div>
                        <label className="block font-semibold text-gray-700 mb-1">NAAC Grade</label>
                        <input
                          name="naacGrade"
                          value={formData.naacGrade || ""}
                          onChange={handleChange}
                          className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none text-sm"
                          placeholder="A++"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-gray-700 mb-1">NIRF Ranking</label>
                        <input
                          type="number"
                          name="nirfRanking"
                          value={formData.nirfRanking || ""}
                          onChange={handleChange}
                          className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none text-sm"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-gray-700 mb-1">Affiliated University</label>
                        <input
                          name="university"
                          value={formData.university || ""}
                          onChange={handleChange}
                          className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none text-sm"
                        />
                      </div>
                      <div className="sm:col-span-2 lg:col-span-3">
                        <label className="block font-semibold text-gray-700 mb-1">Accreditations (Comma Separated)</label>
                        <input
                          name="accreditation"
                          value={formData.accreditation || ""}
                          onChange={handleChange}
                          className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none text-sm"
                          placeholder="NAAC A++, NIRF Ranked, NBA"
                        />
                      </div>
                      <div className="sm:col-span-2 lg:col-span-3">
                        <label className="block font-semibold text-gray-700 mb-1">Approvals (Comma Separated)</label>
                        <input
                          value={formData.approvals?.join(", ") || ""}
                          onChange={(e) =>
                            setFormData((prev) => ({
                              ...prev,
                              approvals: e.target.value
                                .split(",")
                                .map((s) => s.trim())
                                .filter(Boolean),
                            }))
                          }
                          className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none text-sm"
                          placeholder="UGC, AICTE, NBA, PCI"
                        />
                      </div>
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="block font-semibold text-gray-700">Logo URL</label>
                          <label className="cursor-pointer text-[11px] font-bold text-[#4A7B5B] hover:underline flex items-center gap-1">
                            <Upload className="w-3 h-3" />
                            {uploadingField === "logo" ? "Uploading..." : "Upload / Replace"}
                            <input
                              type="file"
                              accept="image/*"
                              disabled={uploadingField === "logo"}
                              className="hidden"
                              onChange={(e) => {
                                if (e.target.files?.[0]) handleMediaUpload(e.target.files[0], "logo");
                              }}
                            />
                          </label>
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            name="logo"
                            value={formData.logo || ""}
                            onChange={handleChange}
                            className="flex-1 min-w-0 h-10 px-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none text-sm"
                            placeholder="https://"
                          />
                          {formData.logo && (
                            <div className="w-10 h-10 rounded-xl bg-slate-50 border border-gray-200 p-1 shrink-0 overflow-hidden flex items-center justify-center">
                              <img src={formData.logo} alt="Logo" className="w-full h-full object-contain" />
                            </div>
                          )}
                        </div>
                      </div>
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="block font-semibold text-gray-700">Brochure URL</label>
                          <label className="cursor-pointer text-[11px] font-bold text-[#4A7B5B] hover:underline flex items-center gap-1">
                            <Upload className="w-3 h-3" />
                            {uploadingField === "brochure" ? "Uploading..." : "Upload / Replace"}
                            <input
                              type="file"
                              accept=".pdf,image/*"
                              disabled={uploadingField === "brochure"}
                              className="hidden"
                              onChange={(e) => {
                                if (e.target.files?.[0]) handleMediaUpload(e.target.files[0], "brochure");
                              }}
                            />
                          </label>
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            name="brochureUrl"
                            value={formData.brochureUrl || ""}
                            onChange={handleChange}
                            className="flex-1 min-w-0 h-10 px-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none text-sm"
                            placeholder="https://.../brochure.pdf"
                          />
                          {formData.brochureUrl && (
                            <a
                              href={formData.brochureUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="h-10 px-2.5 rounded-xl border border-[#A7D7B5] bg-[#E8F3EC] text-[#4A7B5B] flex items-center gap-1 text-xs font-bold hover:bg-[#d5ebd9] shrink-0"
                              title="Preview Stored Brochure"
                            >
                              <ExternalLink className="w-3.5 h-3.5" /> View
                            </a>
                          )}
                        </div>
                      </div>
                      <div className="sm:col-span-2">
                        <div className="flex items-center justify-between mb-1">
                          <label className="block font-semibold text-gray-700">Cover / Banner Image URL</label>
                          <label className="cursor-pointer text-[11px] font-bold text-[#4A7B5B] hover:underline flex items-center gap-1">
                            <Upload className="w-3 h-3" />
                            {uploadingField === "banner" ? "Uploading..." : "Upload / Replace Banner"}
                            <input
                              type="file"
                              accept="image/*"
                              disabled={uploadingField === "banner"}
                              className="hidden"
                              onChange={(e) => {
                                if (e.target.files?.[0]) handleMediaUpload(e.target.files[0], "banner");
                              }}
                            />
                          </label>
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            name="banner"
                            value={formData.banner || ""}
                            onChange={handleChange}
                            className="flex-1 min-w-0 h-10 px-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none text-sm"
                            placeholder="https://"
                          />
                          {formData.banner && (
                            <div className="w-16 h-10 rounded-xl bg-slate-50 border border-gray-200 overflow-hidden shrink-0">
                              <img src={formData.banner} alt="Banner" className="w-full h-full object-cover" />
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-6 pt-3 border-t border-gray-100 text-xs font-semibold text-gray-700">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          name="featured"
                          checked={!!formData.featured}
                          onChange={handleChange}
                          className="rounded text-[#4A7B5B] focus:ring-[#4A7B5B]"
                        />
                        Featured College on Homepage
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          name="verified"
                          checked={!!formData.verified}
                          onChange={handleChange}
                          className="rounded text-[#4A7B5B] focus:ring-[#4A7B5B]"
                        />
                        Verified Partner Institution
                      </label>
                    </div>

                    <div className="pt-3 border-t border-gray-100 space-y-3 text-xs">
                      <div>
                        <label className="block font-semibold text-gray-700 mb-1">Statutory Recognition / Accreditation Summary</label>
                        <input
                          name="recognitionSummary"
                          value={formData.recognitionSummary || ""}
                          onChange={handleChange}
                          className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none text-sm"
                          placeholder="e.g. Recognized under UGC Act Sec 2(f) & 12(B), NAAC A+ Accredited"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-gray-700 mb-1.5">Ranking Highlights (NIRF / QS / India Today)</label>
                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 mb-2">
                          <input
                            value={newRanking.agency}
                            onChange={(e) => setNewRanking((p) => ({ ...p, agency: e.target.value }))}
                            placeholder="Agency (e.g. NIRF Engineering)"
                            className="h-9 px-3 rounded-xl border border-[#E2E8F0]"
                          />
                          <input
                            value={newRanking.rank}
                            onChange={(e) => setNewRanking((p) => ({ ...p, rank: e.target.value }))}
                            placeholder="Rank (e.g. #42 or Top 50)"
                            className="h-9 px-3 rounded-xl border border-[#E2E8F0]"
                          />
                          <input
                            value={newRanking.year}
                            onChange={(e) => setNewRanking((p) => ({ ...p, year: e.target.value }))}
                            placeholder="Year (2026)"
                            className="h-9 px-3 rounded-xl border border-[#E2E8F0]"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              if (!newRanking.agency.trim() || !newRanking.rank.trim()) return;
                              appendArrayItem("rankingHighlights", { ...newRanking });
                              setNewRanking({ agency: "", rank: "", year: "2026", category: "" });
                            }}
                            className="h-9 px-3 bg-[#E8F3EC] text-[#4A7B5B] font-bold rounded-xl border border-[#4A7B5B]/30 hover:bg-[#d5ebd9]"
                          >
                            + Add Ranking
                          </button>
                        </div>
                        {(formData.rankingHighlights || []).length > 0 && (
                          <div className="flex flex-wrap gap-2">
                            {(formData.rankingHighlights || []).map((rk, i) => (
                              <span key={i} className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl flex items-center gap-2">
                                <span className="font-bold text-[#4A7B5B]">{rk.agency}: {rk.rank}</span>
                                {rk.year && <span className="text-gray-400">({rk.year})</span>}
                                <button type="button" onClick={() => removeArrayItem("rankingHighlights", i)} className="text-rose-500 font-bold">✕</button>
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Admissions, Eligibility, Accepted Exams, Cutoffs & Important Dates */}
                  <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-sm space-y-4 text-xs">
                    <h3 className="text-xs font-bold text-[#4A7B5B] uppercase tracking-wider flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-[#4A7B5B]" /> Admissions, Eligibility, Cutoffs & Dates (Overview Tab)
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block font-semibold text-gray-700 mb-1">Admission Process Steps</label>
                        <textarea
                          name="admissionProcess"
                          value={formData.admissionProcess || ""}
                          onChange={handleChange}
                          rows={3}
                          className="w-full p-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none"
                          placeholder="Step 1: Register online -> Step 2: Entrance score / Merit screening -> Step 3: Counseling & Document verification"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-gray-700 mb-1">General Eligibility Criteria Summary</label>
                        <textarea
                          name="eligibilitySummary"
                          value={formData.eligibilitySummary || ""}
                          onChange={handleChange}
                          rows={3}
                          className="w-full p-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none"
                          placeholder="e.g. UG: 10+2 with 50% aggregate; PG: Bachelor's degree with 50% + entrance score."
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block font-semibold text-gray-700 mb-1">Accepted Entrance Exams (Comma Separated)</label>
                      <input
                        value={formData.acceptedExams?.join(", ") || ""}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            acceptedExams: e.target.value.split(",").map((s) => s.trim()).filter(Boolean),
                          }))
                        }
                        className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none text-sm mb-2"
                        placeholder="JEE Main, NEET UG, CUET UG, CAT, GATE, CLAT"
                      />
                      <div className="flex flex-wrap gap-1.5">
                        {["JEE Main", "NEET UG", "CUET UG", "CAT", "MAT", "GATE", "CLAT", "Merit Based"].map((ex) => {
                          const active = formData.acceptedExams?.includes(ex);
                          return (
                            <button
                              key={ex}
                              type="button"
                              onClick={() => toggleTagInList("acceptedExams", ex)}
                              className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors ${active ? "bg-[#4A7B5B] text-white border-[#4A7B5B]" : "bg-slate-50 text-gray-600 border-gray-200"}`}
                            >
                              {active ? "✓ " : "+ "} {ex}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <div>
                      <label className="block font-semibold text-gray-700 mb-1">Cutoff Highlights / Expected Percentile</label>
                      <textarea
                        name="cutoffHighlights"
                        value={formData.cutoffHighlights || ""}
                        onChange={handleChange}
                        rows={2}
                        className="w-full p-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none"
                        placeholder="e.g. B.Tech CSE cutoff: 85+ Percentile in JEE Main; MBA: 70+ Percentile in CAT/MAT"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-gray-700 mb-1.5">Important Admission Dates</label>
                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 mb-2">
                        <input
                          value={newDate.event}
                          onChange={(e) => setNewDate((p) => ({ ...p, event: e.target.value }))}
                          placeholder="Event (e.g. Application Last Date)"
                          className="h-9 px-3 rounded-xl border border-[#E2E8F0] sm:col-span-2"
                        />
                        <input
                          value={newDate.date}
                          onChange={(e) => setNewDate((p) => ({ ...p, date: e.target.value }))}
                          placeholder="Date (e.g. 30 Jun 2026)"
                          className="h-9 px-3 rounded-xl border border-[#E2E8F0]"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (!newDate.event.trim() || !newDate.date.trim()) return;
                            appendArrayItem("importantDates", { ...newDate });
                            setNewDate({ event: "", date: "", status: "Upcoming" });
                          }}
                          className="h-9 px-3 bg-[#E8F3EC] text-[#4A7B5B] font-bold rounded-xl border border-[#4A7B5B]/30 hover:bg-[#d5ebd9]"
                        >
                          + Add Date
                        </button>
                      </div>
                      {(formData.importantDates || []).length > 0 && (
                        <div className="space-y-1.5">
                          {(formData.importantDates || []).map((dt, i) => (
                            <div key={i} className="flex items-center justify-between px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl">
                              <span><strong className="text-[#4A7B5B]">{dt.event}:</strong> {dt.date}</span>
                              <button type="button" onClick={() => removeArrayItem("importantDates", i)} className="text-rose-500 font-bold">✕</button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Scholarships, Campus Facilities, Rating Breakdown, Related Tags & FAQs */}
                  <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-sm space-y-4 text-xs">
                    <h3 className="text-xs font-bold text-[#4A7B5B] uppercase tracking-wider flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-[#F0AE1A]" /> Scholarships, Campus Facilities & Reviews Breakdown
                    </h3>

                    <div className="flex flex-wrap items-center gap-6">
                      <label className="flex items-center gap-2 cursor-pointer font-semibold text-gray-800">
                        <input
                          type="checkbox"
                          name="scholarshipAvailable"
                          checked={!!formData.scholarshipAvailable}
                          onChange={handleChange}
                          className="rounded text-[#4A7B5B] focus:ring-[#4A7B5B]"
                        />
                        Scholarships & Financial Aid Available
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer font-semibold text-emerald-800">
                        <input
                          type="checkbox"
                          name="drccAccepted"
                          checked={!!formData.drccAccepted}
                          onChange={handleChange}
                          className="rounded text-[#4A7B5B] focus:ring-[#4A7B5B]"
                        />
                        DRCC Accepted (Bihar Student Credit Card)
                      </label>
                    </div>

                    <div>
                      <label className="block font-semibold text-gray-700 mb-1.5">Scholarship Schemes</label>
                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 mb-2">
                        <input
                          value={newScholarship.title}
                          onChange={(e) => setNewScholarship((p) => ({ ...p, title: e.target.value }))}
                          placeholder="Scholarship Name"
                          className="h-9 px-3 rounded-xl border border-[#E2E8F0]"
                        />
                        <input
                          value={newScholarship.criteria}
                          onChange={(e) => setNewScholarship((p) => ({ ...p, criteria: e.target.value }))}
                          placeholder="Eligibility (e.g. 90%+ in 12th)"
                          className="h-9 px-3 rounded-xl border border-[#E2E8F0]"
                        />
                        <input
                          value={newScholarship.benefit}
                          onChange={(e) => setNewScholarship((p) => ({ ...p, benefit: e.target.value }))}
                          placeholder="Benefit (e.g. 50% Tuition Waiver)"
                          className="h-9 px-3 rounded-xl border border-[#E2E8F0]"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (!newScholarship.title.trim()) return;
                            appendArrayItem("scholarshipDetails", { ...newScholarship });
                            setNewScholarship({ title: "", criteria: "", benefit: "" });
                          }}
                          className="h-9 px-3 bg-[#E8F3EC] text-[#4A7B5B] font-bold rounded-xl border border-[#4A7B5B]/30 hover:bg-[#d5ebd9]"
                        >
                          + Add Scheme
                        </button>
                      </div>
                      {(formData.scholarshipDetails || []).length > 0 && (
                        <div className="space-y-1.5">
                          {(formData.scholarshipDetails || []).map((sc, i) => (
                            <div key={i} className="flex items-center justify-between px-3 py-2 bg-[#E8F3EC]/50 border border-[#4A7B5B]/20 rounded-xl">
                              <span>
                                <strong className="text-[#4A7B5B]">{sc.title}</strong> — {sc.benefit} <span className="text-gray-500">({sc.criteria})</span>
                              </span>
                              <button type="button" onClick={() => removeArrayItem("scholarshipDetails", i)} className="text-rose-500 font-bold">✕</button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="block font-semibold text-gray-700 mb-1.5">Campus Facilities & Infrastructure</label>
                      <div className="flex flex-wrap gap-1.5 mb-2">
                        {["Wi-Fi Campus", "Central Library", "Computer Centre", "Laboratories", "Gymnasium", "Sports Complex", "Swimming Pool", "Medical Facilities", "Cafeteria", "Auditorium", "AC Classrooms", "ATM / Bank", "Transportation", "24x7 Security"].map((fac) => {
                          const list = Array.isArray(formData.otherFacilities) ? formData.otherFacilities : [];
                          const active = list.includes(fac);
                          return (
                            <button
                              key={fac}
                              type="button"
                              onClick={() => toggleTagInList("otherFacilities", fac)}
                              className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors ${active ? "bg-[#4A7B5B] text-white border-[#4A7B5B]" : "bg-slate-50 text-gray-600 border-gray-200"}`}
                            >
                              {active ? "✓ " : "+ "} {fac}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <label className="block font-semibold text-gray-700 mb-1.5">Student Category Ratings (Out of 5.0)</label>
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                        {(["academics", "faculty", "infrastructure", "placements", "hostel"] as const).map((k) => (
                          <div key={k}>
                            <label className="block text-[11px] text-gray-500 capitalize mb-0.5">{k}</label>
                            <input
                              type="number"
                              step="0.1"
                              min="0"
                              max="5"
                              value={formData.reviewBreakdown?.[k] ?? ""}
                              onChange={(e) =>
                                setFormData((prev) => ({
                                  ...prev,
                                  reviewBreakdown: {
                                    ...(prev.reviewBreakdown || {}),
                                    [k]: e.target.value === "" ? undefined : Number(e.target.value),
                                  },
                                }))
                              }
                              placeholder="4.5"
                              className="w-full h-9 px-2.5 rounded-xl border border-[#E2E8F0]"
                            />
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block font-semibold text-gray-700 mb-1">Discovery / Related Tags (Comma Separated)</label>
                      <input
                        value={formData.relatedTags?.join(", ") || ""}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            relatedTags: e.target.value.split(",").map((s) => s.trim()).filter(Boolean),
                          }))
                        }
                        className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none text-sm"
                        placeholder="Best Engineering College in Punjab, NAAC A+, Scholarship Partner"
                      />
                    </div>
                  </div>

                  {/* College-Specific FAQs */}
                  <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-sm space-y-4 text-xs">
                    <h3 className="text-xs font-bold text-[#4A7B5B] uppercase tracking-wider flex items-center gap-2">
                      <HelpCircle className="w-4 h-4 text-[#4A7B5B]" /> College Frequently Asked Questions (Overview Tab)
                    </h3>
                    <div className="space-y-2">
                      <input
                        value={newFaq.question}
                        onChange={(e) => setNewFaq((p) => ({ ...p, question: e.target.value }))}
                        placeholder="FAQ Question (e.g. What is the admission eligibility for B.Tech?)"
                        className="w-full h-9 px-3 rounded-xl border border-[#E2E8F0]"
                      />
                      <textarea
                        value={newFaq.answer}
                        onChange={(e) => setNewFaq((p) => ({ ...p, answer: e.target.value }))}
                        rows={2}
                        placeholder="Detailed answer..."
                        className="w-full p-3 rounded-xl border border-[#E2E8F0]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!newFaq.question.trim() || !newFaq.answer.trim()) return;
                          appendArrayItem("CollegeFAQ", {
                            question: newFaq.question.trim(),
                            answer: newFaq.answer.trim(),
                            sortOrder: (formData.CollegeFAQ || []).length,
                          });
                          setNewFaq({ question: "", answer: "" });
                        }}
                        className="px-4 py-2 bg-[#E8F3EC] text-[#4A7B5B] font-bold rounded-xl border border-[#4A7B5B]/30 hover:bg-[#d5ebd9]"
                      >
                        + Add College FAQ
                      </button>
                    </div>
                    {(formData.CollegeFAQ || []).length > 0 && (
                      <div className="space-y-2 pt-2">
                        {(formData.CollegeFAQ || []).map((f: any, idx: number) => (
                          <div key={idx} className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-start justify-between gap-3">
                            <div>
                              <div className="font-bold text-[#4A7B5B]">Q: {f.question}</div>
                              <div className="text-gray-600 mt-0.5">{f.answer}</div>
                            </div>
                            <button type="button" onClick={() => removeArrayItem("CollegeFAQ", idx)} className="text-rose-500 font-bold shrink-0">✕</button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* 2. COURSES & FEES TAB */}
              {activeTab === "courses" && (
                <div className="space-y-6">
                  {/* College-Scoped Bulk Course Upload Banner */}
                  <div className="bg-gradient-to-r from-[#E8F3EC] to-[#F0FDF4] p-4 rounded-2xl border border-[#4A7B5B]/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h3 className="text-xs font-bold text-[#2D553D] uppercase tracking-wider flex items-center gap-2">
                        <FileSpreadsheet className="w-4 h-4 text-[#4A7B5B]" />
                        Bulk Upload Courses with LPU-Level Details (.xlsx / .csv)
                      </h3>
                      <p className="text-[11px] text-[#3f644d] mt-0.5">
                        Import multiple courses specifically for <strong>{formData.name || college?.name || "this college"}</strong> with all 66 LPU fields (college-specific fees, highlights, PEO/PO/PSO, placements, scholarships &amp; FAQs). Duplicate courses are automatically prevented.
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={!college?.id}
                      onClick={() => setIsBulkCoursesOpen(true)}
                      className="px-4 py-2.5 rounded-xl bg-[#4A7B5B] hover:bg-[#3a6349] disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 shrink-0 shadow-xs transition-colors"
                      title={!college?.id ? "Save college profile first to enable bulk upload" : "Upload Excel/CSV courses for this college"}
                    >
                      <Upload className="w-3.5 h-3.5" />
                      {college?.id ? "Bulk Upload Courses" : "Save College First"}
                    </button>
                  </div>

                  {/* Fee Policy Note & One-time Fees */}
                  <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-sm space-y-3 text-xs">
                    <h3 className="text-xs font-bold text-[#4A7B5B] uppercase tracking-wider flex items-center gap-2">
                      <BookOpen className="w-4 h-4 text-[#4A7B5B]" /> Institutional Fee Structure Notice & Charges
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block font-semibold text-gray-700 mb-1">Fee Structure Note / Academic Session Disclaimer</label>
                        <input
                          name="feeStructureNote"
                          value={formData.feeStructureNote || ""}
                          onChange={handleChange}
                          className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none text-sm"
                          placeholder="e.g. Approved 2026-27 tuition fees; excludes refundable caution deposit."
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-gray-700 mb-1">One-Time Fees / Caution Deposit Summary</label>
                        <input
                          name="oneTimeFees"
                          value={formData.oneTimeFees || ""}
                          onChange={handleChange}
                          className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none text-sm"
                          placeholder="e.g. Admission Fee: ₹10,000 | Refundable Security: ₹5,000"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Add / Edit Course Section */}
                  <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-sm space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold text-[#4A7B5B] uppercase tracking-wider flex items-center gap-2">
                        <Plus className="w-4 h-4 text-[#4A7B5B]" /> {editingCourseIndex !== null ? "Edit Course Details" : "Add Program / Course"}
                      </h3>
                      {editingCourseIndex !== null && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCourseIndex(null);
                            setNewCourse(emptyCourseDraft);
                          }}
                          className="text-xs text-gray-500 hover:text-gray-800 underline"
                        >
                          Cancel Edit
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                      <div className="sm:col-span-2">
                        <label className="block font-semibold text-gray-700 mb-1">Course Name *</label>
                        <input
                          value={newCourse.name}
                          onChange={(e) => setNewCourse((prev) => ({ ...prev, name: e.target.value }))}
                          className="w-full h-9 px-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none"
                          placeholder="e.g. B.Tech Computer Science & Engineering"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-gray-700 mb-1">Stream / Category</label>
                        <select
                          value={newCourse.category}
                          onChange={(e) => setNewCourse((prev) => ({ ...prev, category: e.target.value }))}
                          className="w-full h-9 px-3 rounded-xl border border-[#E2E8F0] bg-white focus:border-[#4A7B5B] outline-none"
                        >
                          {ADMIN_COURSE_CATEGORIES.map((c) => (
                            <option key={c} value={c}>{ADMIN_CATEGORY_LABELS[c] || c}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block font-semibold text-gray-700 mb-1">Level</label>
                        <select
                          value={newCourse.level}
                          onChange={(e) => setNewCourse((prev) => ({ ...prev, level: e.target.value }))}
                          className="w-full h-9 px-3 rounded-xl border border-[#E2E8F0] bg-white focus:border-[#4A7B5B] outline-none"
                        >
                          <option value="UG">UG (Undergraduate)</option>
                          <option value="PG">PG (Postgraduate)</option>
                          <option value="DIPLOMA">Diploma</option>
                          <option value="DOCTORATE">Doctorate / Ph.D</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-semibold text-gray-700 mb-1">Duration</label>
                        <input
                          value={newCourse.duration}
                          onChange={(e) => setNewCourse((prev) => ({ ...prev, duration: e.target.value }))}
                          className="w-full h-9 px-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none"
                          placeholder="4 Years"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-gray-700 mb-1">Total Course Fee (₹)</label>
                        <input
                          type="number"
                          value={newCourse.totalFees || ""}
                          onChange={(e) => setNewCourse((prev) => ({ ...prev, totalFees: Number(e.target.value) }))}
                          className="w-full h-9 px-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none"
                          placeholder="e.g. 750000"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-gray-700 mb-1">Semester Fee (₹)</label>
                        <input
                          type="number"
                          value={newCourse.semesterFees || ""}
                          onChange={(e) => setNewCourse((prev) => ({ ...prev, semesterFees: Number(e.target.value) }))}
                          className="w-full h-9 px-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-gray-700 mb-1">Intake / Seats</label>
                        <input
                          type="number"
                          value={newCourse.seats || ""}
                          onChange={(e) => setNewCourse((prev) => ({ ...prev, seats: Number(e.target.value) }))}
                          className="w-full h-9 px-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-gray-700 mb-1">Study Mode</label>
                        <select
                          value={newCourse.mode}
                          onChange={(e) => setNewCourse((prev) => ({ ...prev, mode: e.target.value }))}
                          className="w-full h-9 px-3 rounded-xl border border-[#E2E8F0] bg-white focus:border-[#4A7B5B] outline-none"
                        >
                          <option value="FULL_TIME">Full Time</option>
                          <option value="PART_TIME">Part Time</option>
                          <option value="ONLINE">Online</option>
                          <option value="DISTANCE">Distance</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-semibold text-gray-700 mb-1">Specialization</label>
                        <input
                          value={newCourse.specialization}
                          onChange={(e) => setNewCourse((prev) => ({ ...prev, specialization: e.target.value }))}
                          className="w-full h-9 px-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none"
                          placeholder="AI & Data Science"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-gray-700 mb-1">Accepted Entrance Exam</label>
                        <input
                          value={newCourse.entranceExam}
                          onChange={(e) => setNewCourse((prev) => ({ ...prev, entranceExam: e.target.value }))}
                          className="w-full h-9 px-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none"
                          placeholder="e.g. JEE Main / CUET"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-gray-700 mb-1">Avg Grad CTC (LPA)</label>
                        <input
                          type="number"
                          step="0.1"
                          value={newCourse.averageSalary || ""}
                          onChange={(e) => setNewCourse((prev) => ({ ...prev, averageSalary: Number(e.target.value) }))}
                          className="w-full h-9 px-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none"
                          placeholder="e.g. 7.5"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-gray-700 mb-1">Application Fee (₹)</label>
                        <input
                          type="number"
                          value={newCourse.applicationFee || ""}
                          onChange={(e) => setNewCourse((prev) => ({ ...prev, applicationFee: Number(e.target.value) }))}
                          className="w-full h-9 px-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block font-semibold text-gray-700 mb-1">Eligibility Criteria</label>
                        <input
                          value={newCourse.eligibility}
                          onChange={(e) => setNewCourse((prev) => ({ ...prev, eligibility: e.target.value }))}
                          className="w-full h-9 px-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none"
                          placeholder="10+2 with 60% in PCM and valid score"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block font-semibold text-gray-700 mb-1">Scholarship Info & Career Scope</label>
                        <input
                          value={newCourse.scholarshipInfo}
                          onChange={(e) => setNewCourse((prev) => ({ ...prev, scholarshipInfo: e.target.value }))}
                          className="w-full h-9 px-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none"
                          placeholder="Up to 100% merit scholarship | Software & R&D Roles"
                        />
                      </div>
                      <div className="flex items-end pb-1">
                        <label className="inline-flex items-center gap-2 font-semibold text-gray-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(newCourse.featured)}
                            onChange={(e) => setNewCourse((prev) => ({ ...prev, featured: e.target.checked }))}
                            className="rounded border-gray-300 text-[#4A7B5B]"
                          />
                          Popular Course (Featured)
                        </label>
                      </div>
                    </div>

                    <StudentCreditCardFields
                      available={Boolean(newCourse.studentCreditCardAvailable)}
                      states={Array.isArray(newCourse.studentCreditCardStates) ? newCourse.studentCreditCardStates : []}
                      note={newCourse.studentCreditCardNote || ""}
                      onChange={(patch) => setNewCourse((prev) => ({ ...prev, ...patch }))}
                      compact
                    />

                    {/* Collapsible LPU-Style College Program Details */}
                    <div className="border border-gray-200 rounded-xl overflow-hidden">
                      <button
                        type="button"
                        onClick={() => setShowAdvancedCourseLpu((v) => !v)}
                        className="w-full px-4 py-2.5 bg-[#F8FAFC] hover:bg-gray-100 flex items-center justify-between text-xs font-bold text-[#4A7B5B]"
                      >
                        <span className="flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5" />
                          College-Specific LPU Program Details (Brochure, Highlights, Outcomes, Placements, Scholarships, Dates, FAQs)
                        </span>
                        {showAdvancedCourseLpu ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </button>

                      {showAdvancedCourseLpu && (
                        <div className="p-4 bg-white grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs border-t border-gray-100">
                          <div>
                            <label className="block font-semibold text-gray-700 mb-1">Programme Type</label>
                            <input
                              value={newCourse.programmeType}
                              onChange={(e) => setNewCourse((p) => ({ ...p, programmeType: e.target.value }))}
                              className="w-full h-9 px-3 rounded-xl border border-[#E2E8F0] outline-none"
                              placeholder="Regular / Hons. / Integrated"
                            />
                          </div>
                          <div>
                            <label className="block font-semibold text-gray-700 mb-1">Campus</label>
                            <input
                              value={newCourse.campus}
                              onChange={(e) => setNewCourse((p) => ({ ...p, campus: e.target.value }))}
                              className="w-full h-9 px-3 rounded-xl border border-[#E2E8F0] outline-none"
                              placeholder="Main Campus"
                            />
                          </div>
                          <div>
                            <label className="block font-semibold text-gray-700 mb-1">Academic Session / Program Code</label>
                            <input
                              value={newCourse.academicSession}
                              onChange={(e) => setNewCourse((p) => ({ ...p, academicSession: e.target.value }))}
                              className="w-full h-9 px-3 rounded-xl border border-[#E2E8F0] outline-none"
                              placeholder="2026-27"
                            />
                          </div>
                          <div>
                            <label className="block font-semibold text-gray-700 mb-1">Brochure PDF URL</label>
                            <input
                              value={newCourse.brochureUrl}
                              onChange={(e) => setNewCourse((p) => ({ ...p, brochureUrl: e.target.value }))}
                              className="w-full h-9 px-3 rounded-xl border border-[#E2E8F0] outline-none"
                              placeholder="https://.../brochure.pdf"
                            />
                          </div>
                          <div>
                            <label className="block font-semibold text-gray-700 mb-1">Intro Video URL</label>
                            <input
                              value={newCourse.introVideoUrl}
                              onChange={(e) => setNewCourse((p) => ({ ...p, introVideoUrl: e.target.value }))}
                              className="w-full h-9 px-3 rounded-xl border border-[#E2E8F0] outline-none"
                              placeholder="https://youtube.com/..."
                            />
                          </div>
                          <div>
                            <label className="block font-semibold text-gray-700 mb-1">Cutoff Info</label>
                            <input
                              value={newCourse.cutoffInfo}
                              onChange={(e) => setNewCourse((p) => ({ ...p, cutoffInfo: e.target.value }))}
                              className="w-full h-9 px-3 rounded-xl border border-[#E2E8F0] outline-none"
                              placeholder="e.g. 92+ Percentile JEE Main"
                            />
                          </div>
                          <div>
                            <label className="block font-semibold text-gray-700 mb-1">Highest Package (LPA)</label>
                            <input
                              value={newCourse.highestPackage}
                              onChange={(e) => setNewCourse((p) => ({ ...p, highestPackage: e.target.value }))}
                              className="w-full h-9 px-3 rounded-xl border border-[#E2E8F0] outline-none"
                              placeholder="e.g. 64 LPA"
                            />
                          </div>
                          <div>
                            <label className="block font-semibold text-gray-700 mb-1">Top 10% Avg Package</label>
                            <input
                              value={newCourse.averageTop10Package}
                              onChange={(e) => setNewCourse((p) => ({ ...p, averageTop10Package: e.target.value }))}
                              className="w-full h-9 px-3 rounded-xl border border-[#E2E8F0] outline-none"
                              placeholder="e.g. 14.9 LPA"
                            />
                          </div>
                          <div>
                            <label className="block font-semibold text-gray-700 mb-1">Total Recruiters</label>
                            <input
                              value={newCourse.totalRecruiters}
                              onChange={(e) => setNewCourse((p) => ({ ...p, totalRecruiters: e.target.value }))}
                              className="w-full h-9 px-3 rounded-xl border border-[#E2E8F0] outline-none"
                              placeholder="e.g. 2225+"
                            />
                          </div>
                          <div className="sm:col-span-2 lg:col-span-3">
                            <label className="block font-semibold text-gray-700 mb-1">Accreditations (Comma Separated)</label>
                            <input
                              value={newCourse.accreditationsText}
                              onChange={(e) => setNewCourse((p) => ({ ...p, accreditationsText: e.target.value }))}
                              className="w-full h-9 px-3 rounded-xl border border-[#E2E8F0] outline-none"
                              placeholder="NAAC A++, NBA, AICTE, UGC"
                            />
                          </div>
                          <div className="sm:col-span-2 lg:col-span-3">
                            <label className="block font-semibold text-gray-700 mb-1">Salient Highlights (Title: Description | ...)</label>
                            <input
                              value={newCourse.highlightsText}
                              onChange={(e) => setNewCourse((p) => ({ ...p, highlightsText: e.target.value }))}
                              className="w-full h-9 px-3 rounded-xl border border-[#E2E8F0] outline-none"
                              placeholder="AI Labs: Dedicated GPU cluster | Industry Immersion: Live Fortune 500 projects"
                            />
                          </div>
                          <div className="sm:col-span-2 lg:col-span-3">
                            <label className="block font-semibold text-gray-700 mb-1">Electives / Open Minors (Comma Separated)</label>
                            <input
                              value={newCourse.electivesText}
                              onChange={(e) => setNewCourse((p) => ({ ...p, electivesText: e.target.value }))}
                              className="w-full h-9 px-3 rounded-xl border border-[#E2E8F0] outline-none"
                              placeholder="Generative AI, Cloud Security, FinTech, Robotics"
                            />
                          </div>
                          <div className="sm:col-span-2 lg:col-span-3">
                            <label className="block font-semibold text-gray-700 mb-1">Scholarship Slabs (Category | Cutoff | Waiver ; ...)</label>
                            <input
                              value={newCourse.scholarshipSlabsText}
                              onChange={(e) => setNewCourse((p) => ({ ...p, scholarshipSlabsText: e.target.value }))}
                              className="w-full h-9 px-3 rounded-xl border border-[#E2E8F0] outline-none"
                              placeholder="Merit I | >= 95% 12th | 40% Tuition Waiver ; Merit II | >= 85% | 25% Tuition Waiver"
                            />
                          </div>
                          <div className="sm:col-span-2 lg:col-span-3">
                            <label className="block font-semibold text-gray-700 mb-1">Study Abroad / Global Transfer Options</label>
                            <input
                              value={newCourse.studyAbroadOptions}
                              onChange={(e) => setNewCourse((p) => ({ ...p, studyAbroadOptions: e.target.value }))}
                              className="w-full h-9 px-3 rounded-xl border border-[#E2E8F0] outline-none"
                              placeholder="2+2 Credit Transfer & Semester Exchange"
                            />
                          </div>
                          <div>
                            <label className="block font-semibold text-gray-700 mb-1">Registration / Exam / Hostel Notes</label>
                            <input
                              value={newCourse.hostelCostNote}
                              onChange={(e) => setNewCourse((p) => ({ ...p, hostelCostNote: e.target.value }))}
                              className="w-full h-9 px-3 rounded-xl border border-[#E2E8F0] outline-none"
                              placeholder="Hostel + Mess ₹1,10,000/yr"
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <label className="block font-semibold text-gray-700 mb-1">Important Dates (Label: Date | ...)</label>
                            <input
                              value={newCourse.importantDatesText}
                              onChange={(e) => setNewCourse((p) => ({ ...p, importantDatesText: e.target.value }))}
                              className="w-full h-9 px-3 rounded-xl border border-[#E2E8F0] outline-none"
                              placeholder="Apply Before: 30 April 2026 | Classes Start: August 2026"
                            />
                          </div>
                          <div className="sm:col-span-2 lg:col-span-3">
                            <label className="block font-semibold text-gray-700 mb-1">Program FAQs (Question :: Answer | ...)</label>
                            <input
                              value={newCourse.faqsText}
                              onChange={(e) => setNewCourse((p) => ({ ...p, faqsText: e.target.value }))}
                              className="w-full h-9 px-3 rounded-xl border border-[#E2E8F0] outline-none"
                              placeholder="Are internships mandatory? :: Yes, 6-month industry internship in final semester."
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={handleAddCourse}
                      className="px-4 py-2 bg-[#E8F3EC] hover:bg-[#d5ebd9] text-[#4A7B5B] rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors border border-[#4A7B5B]/30"
                    >
                      <Plus className="w-3.5 h-3.5" /> {editingCourseIndex !== null ? "Update Course" : "Add Course to College"}
                    </button>
                  </div>

                  {/* Existing Courses List */}
                  <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-sm overflow-hidden">
                    <div className="px-5 py-3 border-b border-gray-100 flex items-center justify-between">
                      <span className="text-xs font-bold text-gray-700">
                        Configured Courses ({formData.courses?.length || 0})
                      </span>
                    </div>

                    {!formData.courses || formData.courses.length === 0 ? (
                      <div className="py-8 text-center text-xs text-gray-400">
                        No courses added yet. Add a course above.
                      </div>
                    ) : (
                      <div className="divide-y divide-gray-100 text-xs">
                        {formData.courses.map((c: any, idx: number) => (
                          <div key={idx} className="p-4 flex items-center justify-between hover:bg-gray-50 gap-3">
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-bold text-sm text-[#4A7B5B]">{c.name}</span>
                                {c.programmeType && (
                                  <span className="px-2 py-0.5 bg-purple-50 text-purple-700 rounded text-[10px] font-bold">
                                    {c.programmeType}
                                  </span>
                                )}
                                {c.level && (
                                  <span className="px-2 py-0.5 bg-gray-100 text-gray-600 rounded text-[10px] font-bold">
                                    {c.level}
                                  </span>
                                )}
                                {c.entranceExam && (
                                  <span className="px-2 py-0.5 bg-[#E8F3EC] text-[#4A7B5B] rounded text-[10px] font-semibold">
                                    {c.entranceExam}
                                  </span>
                                )}
                                {(c.highlights?.length > 0 || c.scholarshipSlabs?.length > 0 || c.placementHighlights) && (
                                  <span className="px-2 py-0.5 bg-amber-50 text-amber-700 rounded text-[10px] font-semibold">
                                    LPU Details Ready
                                  </span>
                                )}
                                {c.studentCreditCardAvailable && (
                                  <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded text-[10px] font-semibold">
                                    Credit Card{Array.isArray(c.studentCreditCardStates) && c.studentCreditCardStates.length > 0 ? `: ${c.studentCreditCardStates.join(", ")}` : ""}
                                  </span>
                                )}
                              </div>
                              <div className="text-gray-500 mt-1 flex items-center gap-3 flex-wrap">
                                <span>Duration: {c.duration || "4 Years"}</span>
                                <span>· Seats: {c.seats || 60}</span>
                                <span>· Total Fee: ₹{(c.totalFees || c.fees || 0).toLocaleString()}</span>
                                {c.semesterFees ? <span>· Sem Fee: ₹{c.semesterFees.toLocaleString()}</span> : null}
                              </div>
                              {c.eligibility && (
                                <div className="text-gray-600 text-[11px] mt-1 italic">
                                  Eligibility: {c.eligibility}
                                </div>
                              )}
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleEditCourse(idx)}
                                className="px-2.5 py-1.5 rounded-lg bg-[#E8F3EC] text-[#4A7B5B] text-[11px] font-bold hover:bg-[#d5ebd9]"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemoveCourse(idx)}
                                className="w-8 h-8 rounded-lg hover:bg-rose-50 text-rose-500 flex items-center justify-center transition-colors"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* 3. HOSTEL TAB */}
              {activeTab === "hostel" && (
                <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-sm space-y-5 text-xs">
                  <h3 className="text-xs font-bold text-[#4A7B5B] uppercase tracking-wider flex items-center gap-2">
                    <Home className="w-4 h-4 text-[#4A7B5B]" /> Hostel & Residential Infrastructure
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <label className="flex items-center gap-2 p-4 rounded-xl border border-gray-200 cursor-pointer bg-gray-50 hover:bg-white transition-colors">
                      <input
                        type="checkbox"
                        name="hostelAvailable"
                        checked={!!formData.hostelAvailable}
                        onChange={handleChange}
                        className="rounded text-[#4A7B5B] focus:ring-[#4A7B5B]"
                      />
                      <span className="font-bold text-gray-800">Campus Hostel Available</span>
                    </label>

                    <label className="flex items-center gap-2 p-4 rounded-xl border border-gray-200 cursor-pointer bg-gray-50 hover:bg-white transition-colors">
                      <input
                        type="checkbox"
                        name="boysHostelAvailable"
                        checked={!!formData.boysHostelAvailable}
                        onChange={handleChange}
                        className="rounded text-[#4A7B5B] focus:ring-[#4A7B5B]"
                      />
                      <span className="font-bold text-gray-800">Boys Hostel Available</span>
                    </label>

                    <label className="flex items-center gap-2 p-4 rounded-xl border border-gray-200 cursor-pointer bg-gray-50 hover:bg-white transition-colors">
                      <input
                        type="checkbox"
                        name="girlsHostelAvailable"
                        checked={!!formData.girlsHostelAvailable}
                        onChange={handleChange}
                        className="rounded text-[#4A7B5B] focus:ring-[#4A7B5B]"
                      />
                      <span className="font-bold text-gray-800">Girls Hostel Available</span>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div>
                      <label className="block font-semibold text-gray-700 mb-1">Hostel Fee / Range</label>
                      <input
                        name="hostelFee"
                        value={formData.hostelFee || ""}
                        onChange={handleChange}
                        className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none text-sm"
                        placeholder="e.g. ₹60,000–₹95,000/yr"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-gray-700 mb-1">Security / Caution Deposit</label>
                      <input
                        name="hostelSecurityDeposit"
                        value={formData.hostelSecurityDeposit || ""}
                        onChange={handleChange}
                        className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none text-sm"
                        placeholder="e.g. ₹10,000 (Refundable)"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-gray-700 mb-1">Boys Hostel Capacity</label>
                      <input
                        type="number"
                        name="boysHostelCapacity"
                        value={formData.boysHostelCapacity ?? ""}
                        onChange={handleChange}
                        className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none text-sm"
                        placeholder="e.g. 1200"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-gray-700 mb-1">Girls Hostel Capacity</label>
                      <input
                        type="number"
                        name="girlsHostelCapacity"
                        value={formData.girlsHostelCapacity ?? ""}
                        onChange={handleChange}
                        className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none text-sm"
                        placeholder="e.g. 900"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold text-gray-700 mb-1.5">Hostel Room Tiers & Fee Breakdown</label>
                    <div className="grid grid-cols-1 sm:grid-cols-5 gap-2 mb-2">
                      <input
                        value={newRoomType.roomType}
                        onChange={(e) => setNewRoomType((p) => ({ ...p, roomType: e.target.value }))}
                        placeholder="Sharing (e.g. 2-Seater Room)"
                        className="h-9 px-3 rounded-xl border border-[#E2E8F0]"
                      />
                      <select
                        value={newRoomType.acType}
                        onChange={(e) => setNewRoomType((p) => ({ ...p, acType: e.target.value }))}
                        className="h-9 px-3 rounded-xl border border-[#E2E8F0] bg-white"
                      >
                        <option value="Non-AC">Non-AC</option>
                        <option value="AC">AC</option>
                        <option value="Air Cooled">Air Cooled</option>
                      </select>
                      <input
                        value={newRoomType.annualFee}
                        onChange={(e) => setNewRoomType((p) => ({ ...p, annualFee: e.target.value }))}
                        placeholder="Fee (e.g. ₹1,15,000/yr)"
                        className="h-9 px-3 rounded-xl border border-[#E2E8F0]"
                      />
                      <input
                        value={newRoomType.notes}
                        onChange={(e) => setNewRoomType((p) => ({ ...p, notes: e.target.value }))}
                        placeholder="Includes Mess / Laundry"
                        className="h-9 px-3 rounded-xl border border-[#E2E8F0]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!newRoomType.roomType.trim() || !newRoomType.annualFee.trim()) return;
                          appendArrayItem("hostelRoomTypes", { ...newRoomType });
                          setNewRoomType({ roomType: "", acType: "Non-AC", annualFee: "", notes: "" });
                        }}
                        className="h-9 px-3 bg-[#E8F3EC] text-[#4A7B5B] font-bold rounded-xl border border-[#4A7B5B]/30 hover:bg-[#d5ebd9]"
                      >
                        + Add Room Tier
                      </button>
                    </div>
                    {(formData.hostelRoomTypes || []).length > 0 && (
                      <div className="space-y-1.5">
                        {(formData.hostelRoomTypes || []).map((rm, i) => (
                          <div key={i} className="flex items-center justify-between px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl">
                            <span>
                              <strong className="text-[#4A7B5B]">{rm.roomType} ({rm.acType || "Standard"})</strong> — {rm.annualFee} {rm.notes ? `· ${rm.notes}` : ""}
                            </span>
                            <button type="button" onClick={() => removeArrayItem("hostelRoomTypes", i)} className="text-rose-500 font-bold">✕</button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block font-semibold text-gray-700 mb-1.5">Hostel Amenities (Select or Type Comma Separated)</label>
                    <div className="flex flex-wrap gap-1.5 mb-2">
                      {["Wi-Fi", "24/7 Security", "Laundry", "Gym", "Hot Water", "Power Backup", "Reading Room", "CCTV", "Medical Room", "Indoor Games"].map((item) => {
                        const active = formData.hostelFacilities?.includes(item);
                        return (
                          <button
                            key={item}
                            type="button"
                            onClick={() => toggleTagInList("hostelFacilities", item)}
                            className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors ${active ? "bg-[#4A7B5B] text-white border-[#4A7B5B]" : "bg-slate-50 text-gray-600 border-gray-200"}`}
                          >
                            {active ? "✓ " : "+ "} {item}
                          </button>
                        );
                      })}
                    </div>
                    <input
                      value={formData.hostelFacilities?.join(", ") || ""}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          hostelFacilities: e.target.value
                            .split(",")
                            .map((s) => s.trim())
                            .filter(Boolean),
                        }))
                      }
                      className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none text-sm"
                      placeholder="Wi-Fi, AC Rooms, 24/7 Power, Mess, Sports, Gym"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-semibold text-gray-700 mb-1">Hostel Overview & Rules</label>
                      <textarea
                        name="hostelOverview"
                        value={formData.hostelOverview || ""}
                        onChange={handleChange}
                        rows={2}
                        className="w-full p-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none text-xs"
                        placeholder="Warden supervision, gate curfew timings, visitor policies, and quiet study hours"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-gray-700 mb-1">Mess & Food Details</label>
                      <textarea
                        name="messInfo"
                        value={formData.messInfo || ""}
                        onChange={handleChange}
                        rows={2}
                        className="w-full p-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none text-xs"
                        placeholder="e.g. Clean hygienic mess with multi-cuisine vegetarian and non-vegetarian selections"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-gray-100">
                    <div className="space-y-2">
                      <label className="flex items-center gap-2 font-semibold text-gray-800 cursor-pointer">
                        <input
                          type="checkbox"
                          name="transportAvailable"
                          checked={!!formData.transportAvailable}
                          onChange={handleChange}
                          className="rounded text-[#4A7B5B] focus:ring-[#4A7B5B]"
                        />
                        Campus Bus & Transport Facility Available
                      </label>
                      <input
                        name="transportDetails"
                        value={formData.transportDetails || ""}
                        onChange={handleChange}
                        className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none text-sm"
                        placeholder="e.g. AC buses across 18 city routes (₹18,000–₹28,000/yr)"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-gray-700 mb-1">Other Campus Amenities (Comma Separated)</label>
                      <input
                        value={Array.isArray(formData.otherFacilities) ? formData.otherFacilities.join(", ") : (formData.otherFacilities || "")}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            otherFacilities: e.target.value
                              .split(",")
                              .map((s) => s.trim())
                              .filter(Boolean),
                          }))
                        }
                        className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none text-sm mt-5"
                        placeholder="Central Library, Sports Arena, Innovation Center, Auditorium"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* 4. PLACEMENT TAB */}
              {activeTab === "placement" && (
                <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-sm space-y-5 text-xs">
                  <h3 className="text-xs font-bold text-[#4A7B5B] uppercase tracking-wider flex items-center gap-2">
                    <Award className="w-4 h-4 text-[#4A7B5B]" /> Placement Statistics & Top Recruiters
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div>
                      <label className="block font-semibold text-gray-700 mb-1">Placement Percentage (%)</label>
                      <input
                        type="number"
                        step="0.1"
                        name="placementPercentage"
                        value={formData.placementPercentage !== undefined ? formData.placementPercentage : ""}
                        onChange={handleChange}
                        className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none text-sm"
                        placeholder="e.g. 88.5"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-gray-700 mb-1">Highest Package (LPA)</label>
                      <input
                        type="number"
                        step="0.1"
                        name="highestPackage"
                        value={formData.highestPackage !== undefined ? formData.highestPackage : ""}
                        onChange={handleChange}
                        className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none text-sm"
                        placeholder="e.g. 48.0"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-gray-700 mb-1">Average Package (LPA)</label>
                      <input
                        type="number"
                        step="0.1"
                        name="averagePackage"
                        value={formData.averagePackage !== undefined ? formData.averagePackage : ""}
                        onChange={handleChange}
                        className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none text-sm"
                        placeholder="e.g. 8.5"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-gray-700 mb-1">Median Package (LPA)</label>
                      <input
                        type="number"
                        step="0.1"
                        name="medianPackage"
                        value={formData.medianPackage !== undefined ? formData.medianPackage : ""}
                        onChange={handleChange}
                        className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none text-sm"
                        placeholder="e.g. 7.5"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div>
                      <label className="block font-semibold text-gray-700 mb-1">Placement Year / Session</label>
                      <input
                        name="placementYear"
                        value={formData.placementYear || ""}
                        onChange={handleChange}
                        className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none text-sm"
                        placeholder="e.g. 2025-2026"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-gray-700 mb-1">Total Recruiters Visited</label>
                      <input
                        type="number"
                        name="totalRecruiters"
                        value={formData.totalRecruiters ?? ""}
                        onChange={handleChange}
                        className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none text-sm"
                        placeholder="e.g. 250"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-gray-700 mb-1">Total Offers Made</label>
                      <input
                        type="number"
                        name="totalOffers"
                        value={formData.totalOffers ?? ""}
                        onChange={handleChange}
                        className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none text-sm"
                        placeholder="e.g. 1450"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-gray-700 mb-1">Intl. Highest Package (LPA)</label>
                      <input
                        type="number"
                        step="0.1"
                        name="internationalHighestPackage"
                        value={formData.internationalHighestPackage ?? ""}
                        onChange={handleChange}
                        className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none text-sm"
                        placeholder="e.g. 95.0"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">Top Recruiting Partners (Comma Separated)</label>
                    <input
                      value={formData.placementCompanies?.join(", ") || ""}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          placementCompanies: e.target.value
                            .split(",")
                            .map((s) => s.trim())
                            .filter(Boolean),
                        }))
                      }
                      className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none text-sm"
                      placeholder="Google, Microsoft, Amazon, Infosys, Wipro, TCS, Deloitte"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">Placement Sectors (Comma Separated)</label>
                    <input
                      value={formData.placementSectors?.join(", ") || ""}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          placementSectors: e.target.value.split(",").map((s) => s.trim()).filter(Boolean),
                        }))
                      }
                      className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none text-sm"
                      placeholder="IT & Software, Core Engineering, BFSI, Consulting, Healthcare"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-gray-700 mb-1.5">Year-Wise Placement Trend</label>
                    <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 mb-2">
                      <input
                        value={newPlacementStat.year}
                        onChange={(e) => setNewPlacementStat((p) => ({ ...p, year: e.target.value }))}
                        placeholder="Year (2025)"
                        className="h-9 px-3 rounded-xl border border-[#E2E8F0]"
                      />
                      <input
                        value={newPlacementStat.placementRate}
                        onChange={(e) => setNewPlacementStat((p) => ({ ...p, placementRate: e.target.value }))}
                        placeholder="Rate (91%)"
                        className="h-9 px-3 rounded-xl border border-[#E2E8F0]"
                      />
                      <input
                        value={newPlacementStat.highestPackage}
                        onChange={(e) => setNewPlacementStat((p) => ({ ...p, highestPackage: e.target.value }))}
                        placeholder="Highest (48 LPA)"
                        className="h-9 px-3 rounded-xl border border-[#E2E8F0]"
                      />
                      <input
                        value={newPlacementStat.averagePackage}
                        onChange={(e) => setNewPlacementStat((p) => ({ ...p, averagePackage: e.target.value }))}
                        placeholder="Avg (8.5 LPA)"
                        className="h-9 px-3 rounded-xl border border-[#E2E8F0]"
                      />
                      <input
                        value={newPlacementStat.companiesVisited}
                        onChange={(e) => setNewPlacementStat((p) => ({ ...p, companiesVisited: e.target.value }))}
                        placeholder="Recruiters (240+)"
                        className="h-9 px-3 rounded-xl border border-[#E2E8F0]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!newPlacementStat.year.trim()) return;
                          appendArrayItem("placementStats", { ...newPlacementStat });
                          setNewPlacementStat({ year: "", placementRate: "", highestPackage: "", averagePackage: "", companiesVisited: "" });
                        }}
                        className="h-9 px-3 bg-[#E8F3EC] text-[#4A7B5B] font-bold rounded-xl border border-[#4A7B5B]/30 hover:bg-[#d5ebd9]"
                      >
                        + Add Row
                      </button>
                    </div>
                    {(formData.placementStats || []).length > 0 && (
                      <div className="space-y-1.5">
                        {(formData.placementStats || []).map((st, i) => (
                          <div key={i} className="flex items-center justify-between px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl">
                            <span>
                              <strong className="text-[#4A7B5B]">{st.year}</strong> · Rate: {st.placementRate || "-"} · Avg: {st.averagePackage || "-"} · Highest: {st.highestPackage || "-"} · Companies: {st.companiesVisited || "-"}
                            </span>
                            <button type="button" onClick={() => removeArrayItem("placementStats", i)} className="text-rose-500 font-bold">✕</button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-semibold text-gray-700 mb-1">Placement Highlights & Notes</label>
                      <textarea
                        name="placementInfo"
                        value={formData.placementInfo || ""}
                        onChange={handleChange}
                        rows={3}
                        className="w-full p-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none text-xs"
                        placeholder="Detailed insights into career fairs, recruitment drives, and alumni outcomes"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-gray-700 mb-1">Internship, Career Support & Mentoring</label>
                      <textarea
                        name="internshipSupport"
                        value={formData.internshipSupport || ""}
                        onChange={handleChange}
                        rows={3}
                        className="w-full p-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none text-xs"
                        placeholder="Mandatory summer internships, PPO conversions, aptitude & mock interview cell"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* 5. STUDY MATERIALS TAB */}
              {activeTab === "materials" && (
                <div className="space-y-5">
                  <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-sm space-y-4 text-xs">
                    <h3 className="text-xs font-bold text-[#4A7B5B] uppercase tracking-wider flex items-center gap-2">
                      <FileText className="w-4 h-4 text-[#4A7B5B]" /> Study Materials Linked to this College
                    </h3>
                    <p className="text-gray-500">
                      Students can access and download these verified syllabus notes, papers, and guides directly from the college profile.
                    </p>

                    {formData.id && (
                      <div className="space-y-3">
                        <div className="flex items-center gap-3">
                          <input
                            value={materialSearchQuery}
                            onChange={(e) => setMaterialSearchQuery(e.target.value)}
                            placeholder="Search Study Materials library by title or subject..."
                            className="flex-1 h-9 px-3 rounded-xl border border-[#E2E8F0] text-xs focus:border-[#4A7B5B] outline-none"
                          />
                          <button
                            type="button"
                            onClick={handleSearchMaterials}
                            disabled={isSearchingMaterials}
                            className="px-4 py-2 bg-[#4A7B5B] text-white font-bold rounded-xl text-xs hover:bg-[#3d6b4d] flex items-center gap-1.5"
                          >
                            <Search className="w-3.5 h-3.5" /> {isSearchingMaterials ? "Searching..." : "Search Library"}
                          </button>
                        </div>

                        {materialSearchResults.length > 0 && (
                          <div className="border border-[#E2E8F0] rounded-xl divide-y divide-gray-100 max-h-44 overflow-y-auto bg-slate-50/70">
                            {materialSearchResults.map((mat) => {
                              const alreadyLinked = (formData.StudyMaterial || []).some((m) => m.id === mat.id);
                              return (
                                <div key={mat.id} className="px-3 py-2 flex items-center justify-between gap-2">
                                  <div className="min-w-0">
                                    <div className="font-semibold text-gray-800 truncate">{mat.title}</div>
                                    <div className="text-[10px] text-gray-500">{mat.materialType} · {mat.category}</div>
                                  </div>
                                  <button
                                    type="button"
                                    disabled={alreadyLinked}
                                    onClick={() => handleLinkMaterial(mat.id)}
                                    className="px-2.5 py-1 rounded-lg bg-[#E8F3EC] text-[#4A7B5B] font-bold text-[11px] disabled:opacity-50 shrink-0"
                                  >
                                    {alreadyLinked ? "Linked" : "+ Link"}
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        <div className="flex items-center gap-3">
                          <input
                            value={materialLinkInput}
                            onChange={(e) => setMaterialLinkInput(e.target.value)}
                            placeholder="Or paste Study Material ID to link directly"
                            className="flex-1 h-9 px-3 rounded-xl border border-[#E2E8F0] text-xs focus:border-[#4A7B5B] outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => handleLinkMaterial()}
                            className="px-4 py-2 bg-[#E8F3EC] text-[#4A7B5B] font-bold rounded-xl text-xs hover:bg-[#d5ebd9] transition-colors"
                          >
                            Link by ID
                          </button>
                        </div>
                      </div>
                    )}

                    {!formData.StudyMaterial || formData.StudyMaterial.length === 0 ? (
                      <div className="py-8 text-center text-xs text-gray-400">
                        No study materials linked to this college yet.
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {formData.StudyMaterial.map((mat: any) => (
                          <div key={mat.id} className="flex items-center justify-between p-3 rounded-xl bg-gray-50 border border-gray-100">
                            <div>
                              <div className="font-bold text-gray-800 text-xs">{mat.title}</div>
                              <div className="text-[11px] text-gray-500">{mat.materialType || "Notes"} · {mat.category || "General"}</div>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleUnlinkMaterial(mat.id)}
                              className="text-xs text-rose-500 hover:underline font-semibold"
                            >
                              Unlink
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Direct Academic Downloads / Prospectus / Syllabus */}
                  <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-sm space-y-4 text-xs">
                    <h3 className="text-xs font-bold text-[#4A7B5B] uppercase tracking-wider flex items-center gap-2">
                      <Download className="w-4 h-4 text-[#4A7B5B]" /> Syllabus, Prospectus & Placement Report Links
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                      <input
                        value={newAcademicResource.title}
                        onChange={(e) => setNewAcademicResource((p) => ({ ...p, title: e.target.value }))}
                        placeholder="Title (e.g. B.Tech Syllabus 2026)"
                        className="h-9 px-3 rounded-xl border border-[#E2E8F0]"
                      />
                      <select
                        value={newAcademicResource.type}
                        onChange={(e) => setNewAcademicResource((p) => ({ ...p, type: e.target.value }))}
                        className="h-9 px-3 rounded-xl border border-[#E2E8F0] bg-white"
                      >
                        <option value="Syllabus">Syllabus</option>
                        <option value="Prospectus">Prospectus / Brochure</option>
                        <option value="Placement Report">Placement Report</option>
                        <option value="Academic Calendar">Academic Calendar</option>
                        <option value="Previous Papers">Sample / PYQ Papers</option>
                      </select>
                      <input
                        value={newAcademicResource.fileUrl}
                        onChange={(e) => setNewAcademicResource((p) => ({ ...p, fileUrl: e.target.value }))}
                        placeholder="Document URL (https://...)"
                        className="h-9 px-3 rounded-xl border border-[#E2E8F0]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!newAcademicResource.title.trim() || !newAcademicResource.fileUrl.trim()) return;
                          appendArrayItem("academicResources", { ...newAcademicResource });
                          setNewAcademicResource({ title: "", type: "Syllabus", fileUrl: "", description: "" });
                        }}
                        className="h-9 px-3 bg-[#E8F3EC] text-[#4A7B5B] font-bold rounded-xl border border-[#4A7B5B]/30 hover:bg-[#d5ebd9]"
                      >
                        + Add Resource
                      </button>
                    </div>
                    {(formData.academicResources || []).length > 0 && (
                      <div className="space-y-1.5">
                        {(formData.academicResources || []).map((ar, i) => (
                          <div key={i} className="flex items-center justify-between px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl">
                            <span className="truncate pr-2">
                              <span className="px-2 py-0.5 bg-[#E8F3EC] text-[#4A7B5B] rounded text-[10px] font-bold mr-2">{ar.type || "Resource"}</span>
                              <strong className="text-gray-800">{ar.title}</strong> — <span className="text-gray-400">{ar.fileUrl}</span>
                            </span>
                            <button type="button" onClick={() => removeArrayItem("academicResources", i)} className="text-rose-500 font-bold shrink-0">✕</button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* 6. GALLERY & CAMPUS VIDEOS TAB */}
              {activeTab === "gallery" && (
                <div className="space-y-5">
                  {/* Campus Video Tour */}
                  <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-sm space-y-4 text-xs">
                    <h3 className="text-xs font-bold text-[#4A7B5B] uppercase tracking-wider flex items-center gap-2">
                      <Video className="w-4 h-4 text-[#4A7B5B]" /> Campus Tour & Virtual Videos (Gallery Tab)
                    </h3>
                    <div>
                      <label className="block font-semibold text-gray-700 mb-1">Primary Campus Video Tour URL (YouTube)</label>
                      <input
                        name="campusVideoUrl"
                        value={formData.campusVideoUrl || ""}
                        onChange={handleChange}
                        className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none text-sm"
                        placeholder="https://www.youtube.com/watch?v=..."
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                      <input
                        value={newCampusVideo.title}
                        onChange={(e) => setNewCampusVideo((p) => ({ ...p, title: e.target.value }))}
                        placeholder="Video Title (e.g. Hostel Tour)"
                        className="h-9 px-3 rounded-xl border border-[#E2E8F0]"
                      />
                      <select
                        value={newCampusVideo.category}
                        onChange={(e) => setNewCampusVideo((p) => ({ ...p, category: e.target.value }))}
                        className="h-9 px-3 rounded-xl border border-[#E2E8F0] bg-white"
                      >
                        <option value="Campus Tour">Campus Tour</option>
                        <option value="Hostel & Labs">Hostel & Labs</option>
                        <option value="Placements">Placements</option>
                        <option value="Convocation / Events">Convocation / Events</option>
                      </select>
                      <input
                        value={newCampusVideo.videoUrl}
                        onChange={(e) => setNewCampusVideo((p) => ({ ...p, videoUrl: e.target.value }))}
                        placeholder="YouTube URL"
                        className="h-9 px-3 rounded-xl border border-[#E2E8F0]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!newCampusVideo.title.trim() || !newCampusVideo.videoUrl.trim()) return;
                          appendArrayItem("campusVideos", { ...newCampusVideo });
                          setNewCampusVideo({ title: "", videoUrl: "", category: "Campus Tour" });
                        }}
                        className="h-9 px-3 bg-[#E8F3EC] text-[#4A7B5B] font-bold rounded-xl border border-[#4A7B5B]/30 hover:bg-[#d5ebd9]"
                      >
                        + Add Video
                      </button>
                    </div>
                    {(formData.campusVideos || []).length > 0 && (
                      <div className="space-y-1.5">
                        {(formData.campusVideos || []).map((v, i) => (
                          <div key={i} className="flex items-center justify-between px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl">
                            <span className="truncate pr-2">
                              <strong className="text-[#4A7B5B]">{v.title}</strong> ({v.category}) — <span className="text-gray-400">{v.videoUrl}</span>
                            </span>
                            <button type="button" onClick={() => removeArrayItem("campusVideos", i)} className="text-rose-500 font-bold shrink-0">✕</button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Add Image Card */}
                  <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-sm space-y-4 text-xs">
                    <h3 className="text-xs font-bold text-[#4A7B5B] uppercase tracking-wider flex items-center gap-2">
                      <ImageIcon className="w-4 h-4 text-[#4A7B5B]" /> Add Campus Photo to Gallery
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <div className="sm:col-span-2">
                        <label className="block font-semibold text-gray-700 mb-1">Image URL *</label>
                        <input
                          value={newGalleryImg.imageUrl}
                          onChange={(e) => setNewGalleryImg((prev) => ({ ...prev, imageUrl: e.target.value }))}
                          className="w-full h-9 px-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none"
                          placeholder="https://images.unsplash.com/..."
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-gray-700 mb-1">Category</label>
                        <select
                          value={newGalleryImg.category}
                          onChange={(e) => setNewGalleryImg((prev) => ({ ...prev, category: e.target.value }))}
                          className="w-full h-9 px-3 rounded-xl border border-[#E2E8F0] bg-white focus:border-[#4A7B5B] outline-none"
                        >
                          <option value="Campus">Campus</option>
                          <option value="Hostel">Hostel</option>
                          <option value="Labs">Labs & Classrooms</option>
                          <option value="Library">Library</option>
                          <option value="Sports">Sports & Gym</option>
                          <option value="Events">Events & Fests</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-semibold text-gray-700 mb-1">Caption / Title</label>
                        <input
                          value={newGalleryImg.caption}
                          onChange={(e) => setNewGalleryImg((prev) => ({ ...prev, caption: e.target.value }))}
                          className="w-full h-9 px-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none"
                          placeholder="e.g. Central Library Building"
                        />
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <label className="flex items-center gap-2 font-semibold text-gray-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={newGalleryImg.isCover}
                          onChange={(e) => setNewGalleryImg((prev) => ({ ...prev, isCover: e.target.checked }))}
                          className="rounded text-[#4A7B5B] focus:ring-[#4A7B5B]"
                        />
                        Set as Featured Cover Photo
                      </label>
                      <div className="flex items-center gap-2">
                        <label className="px-3 py-2 bg-white hover:bg-gray-50 text-gray-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors border border-gray-200 cursor-pointer">
                          <Upload className="w-3.5 h-3.5" />
                          {uploadingField === "gallery" ? "Uploading..." : "Upload from File"}
                          <input
                            type="file"
                            accept="image/*"
                            disabled={uploadingField === "gallery"}
                            className="hidden"
                            onChange={(e) => {
                              if (e.target.files?.[0]) handleMediaUpload(e.target.files[0], "gallery");
                            }}
                          />
                        </label>
                        <button
                          type="button"
                          onClick={handleAddGalleryImage}
                          className="px-4 py-2 bg-[#E8F3EC] hover:bg-[#d5ebd9] text-[#4A7B5B] rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors border border-[#4A7B5B]/30"
                        >
                          <Plus className="w-3.5 h-3.5" /> Add Image URL
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Gallery Grid */}
                  <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-sm">
                    <div className="text-xs font-bold text-gray-700 mb-3 flex items-center justify-between">
                      <span>College Gallery ({formData.gallery?.length || 0} Images)</span>
                      <span className="text-[11px] text-gray-400 font-normal">Click star to set cover image</span>
                    </div>

                    {!formData.gallery || formData.gallery.length === 0 ? (
                      <div className="py-8 text-center text-xs text-gray-400">
                        No gallery images added yet. Add image URLs above.
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                        {formData.gallery.map((img: any, idx: number) => (
                          <div
                            key={idx}
                            className="relative group aspect-video rounded-xl overflow-hidden bg-gray-100 border border-gray-200"
                          >
                            <img
                              src={img.imageUrl}
                              alt={img.caption || "Gallery"}
                              className="w-full h-full object-cover"
                            />
                            {img.isCover && (
                              <span className="absolute top-2 left-2 px-2 py-0.5 bg-[#4A7B5B] text-white text-[10px] font-bold rounded-md shadow">
                                Cover
                              </span>
                            )}
                            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 p-2">
                              {!img.isCover && (
                                <button
                                  type="button"
                                  onClick={() => handleSetCoverImage(idx)}
                                  className="px-2 py-1 bg-white text-gray-800 text-[10px] font-bold rounded hover:bg-gray-100"
                                >
                                  Make Cover
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleRemoveGalleryImage(idx)}
                                className="w-6 h-6 rounded bg-rose-500 text-white flex items-center justify-center hover:bg-rose-600"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            {img.caption && (
                              <div className="absolute inset-x-0 bottom-0 p-1.5 bg-black/60 text-white text-[10px] truncate">
                                {img.caption}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* 7. SEO TAB */}
              {activeTab === "seo" && (
                <div className="bg-white p-5 rounded-2xl border border-[#E2E8F0] shadow-sm space-y-4 text-xs">
                  <h3 className="text-xs font-bold text-[#4A7B5B] uppercase tracking-wider flex items-center gap-2">
                    <Globe className="w-4 h-4 text-[#4A7B5B]" /> Search Engine Optimization (SEO) & Metadata
                  </h3>
                  <p className="text-gray-500">
                    Synchronize custom title tags, meta descriptions, and keywords to rank on Google and provide rich public previews.
                  </p>

                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">SEO Title Tag</label>
                    <input
                      name="seoTitle"
                      value={formData.seoTitle || ""}
                      onChange={handleChange}
                      className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none text-sm"
                      placeholder="e.g. IIT Bombay Admissions 2026, Cutoff, Fees, Placements & Ranking"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">SEO Meta Description</label>
                    <textarea
                      name="seoDescription"
                      value={formData.seoDescription || ""}
                      onChange={handleChange}
                      rows={3}
                      className="w-full p-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none text-xs"
                      placeholder="e.g. Find complete details about IIT Bombay admissions, course eligibility, highest salary packages, hostel fees, and scholarships."
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">SEO Keywords (Comma Separated)</label>
                    <input
                      value={formData.seoKeywords?.join(", ") || ""}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          seoKeywords: e.target.value
                            .split(",")
                            .map((s) => s.trim())
                            .filter(Boolean),
                        }))
                      }
                      className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] focus:border-[#4A7B5B] outline-none text-sm"
                      placeholder="IIT Bombay, Engineering Colleges, JEE Advanced Cutoff, Top Colleges in India"
                    />
                  </div>
                </div>
              )}

            </form>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 px-6 border-t border-[#F1F5F9] bg-white flex items-center justify-between shrink-0">
          <div className="text-xs text-gray-500 font-medium">
            Status: <span className="font-bold text-[#4A7B5B]">{formData.status}</span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-xs font-semibold text-gray-500 hover:bg-gray-100 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="collegeForm"
              disabled={mutation.isPending}
              className="px-6 py-2.5 rounded-xl text-xs font-bold text-white flex items-center gap-2 disabled:opacity-50 transition-colors shadow-sm"
              style={{ background: "#4A7B5B" }}
            >
              <Save className="w-4 h-4" />
              {mutation.isPending ? "Saving Profile..." : "Save College Profile"}
            </button>
          </div>
        </div>

      </div>

      {college?.id && (
        <BulkCourseUploadModal
          isOpen={isBulkCoursesOpen}
          onClose={() => setIsBulkCoursesOpen(false)}
          collegeId={college.id}
          collegeName={formData.name || college.name}
          onSuccess={() => {
            queryClient.invalidateQueries({ queryKey: ["admin_colleges"] });
            queryClient.invalidateQueries({ queryKey: ["college_detail", college.id] });
            queryClient.invalidateQueries({ queryKey: ["admin_courses"] });
            queryClient.invalidateQueries({ queryKey: ["admin_course_masters"] });
            collegesApi
              .findById(college.id)
              .then((res) => {
                if (res.data?.courses) {
                  setFormData((prev) => ({ ...prev, courses: res.data.courses }));
                }
              })
              .catch(() => {});
          }}
        />
      )}
    </div>
  );
}
