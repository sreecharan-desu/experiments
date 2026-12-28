"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import ResumeTemplate from "@/components/resume/ResumeTemplate";
import {
  defaultResumeData,
  loadStoredResumeData,
  MAX_RESUME_PROJECTS,
  persistResumeData,
  resetToSampleResume,
  RESUME_PAYMENT_KEY,
  RESUME_PRINT_PENDING_KEY,
  RESUME_PRODUCT_SLUG,
} from "@/lib/resume/storage";
import { activateResumePrint, deactivateResumePrint, preparePreviewFit, preparePrintFit } from "@/lib/resume/print-fit";
import { useResumePreviewFocus } from "@/hooks/use-resume-preview-focus";
import { fireUnlockConfetti } from "@/lib/resume/celebration";
import type { ResumeData } from "@/lib/resume/types";
import {
  Plus,
  Trash2,
  PanelLeftOpen,
  ArrowLeft,
  LogOut,
  FileText,
  UserRound,
  Wrench,
  Briefcase,
  FolderGit2,
  GraduationCap,
  BadgeCheck,
  HandHeart,
  Palette,
  SquarePen,
  Calendar,
  Info,
  Eye,
  Printer,
  Sparkles,
  Lock,
} from "lucide-react";
import toast, { Toaster } from "react-hot-toast";
import { motion, AnimatePresence } from "framer-motion";
import TagInput from "@/components/resume/TagInput";
import { AccountMenu } from "@/components/ui/account-menu";
import { PRODUCTS } from "@/lib/constants";
import { APP_SHELL } from "@/lib/layout";
import {
  getCheckoutLoginPath,
  getProductCheckoutPath,
} from "@/lib/product-access";
import { cn } from "@/lib/utils";

const SECTIONS = [
  { id: "personal", label: "Identity", icon: UserRound },
  { id: "skills", label: "Skills", icon: Wrench },
  { id: "experience", label: "Experience", icon: Briefcase },
  { id: "projects", label: "Projects", icon: FolderGit2 },
  { id: "education", label: "Education", icon: GraduationCap },
  { id: "certifications", label: "Certs", icon: BadgeCheck },
  { id: "volunteering", label: "Impact", icon: HandHeart },
  { id: "interests", label: "Interests", icon: Palette },
];

function ResumeBuilderClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session, status: authStatus } = useSession();
  const [resumeData, setResumeData] = useState<ResumeData>(defaultResumeData);
  const [hydrated, setHydrated] = useState(false);
  const [isPaid, setIsPaid] = useState(false);
  // Server-verified access. `isPaid` may be optimistically true from a stored
  // localStorage id (to avoid UI flash), but the printable resume is only ever
  // unlocked once the server confirms the purchase via `verifiedPaid`.
  const [verifiedPaid, setVerifiedPaid] = useState(false);
  // const [activeTab, setActiveTab] = useState<'editor' | 'preview'>('editor');
  const [activeSectionId, setActiveSectionId] = useState("personal");
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [errors, setErrors] = useState<Record<string, boolean>>({});
  const [isVerifyingPayment, setIsVerifyingPayment] = useState(false);
  const [activeMobileTab, setActiveMobileTab] = useState<"editor" | "preview">(
    "editor",
  );
  const [previewScale, setPreviewScale] = useState(1);
  const [previewFocusEnabled, setPreviewFocusEnabled] = useState(false);
  const product = PRODUCTS[RESUME_PRODUCT_SLUG];
  const [unlockPricing, setUnlockPricing] = useState({
    displayPrice: product.displayPrice,
    compareAtPrice: null as string | null,
    isLaunch: false,
  });
  const previewContainerRef = useRef<HTMLDivElement>(null);
  const previewScaleWrapRef = useRef<HTMLDivElement>(null);
  const celebratedRef = useRef(false);
  const printTriggeredRef = useRef(false);
  const [pendingPrint, setPendingPrint] = useState(false);

  const {
    transform: previewFocusTransform,
    panelRef: previewPanelRef,
    resumeRef,
    handleEditorFocus,
    handleEditorBlur,
    resetFocus,
  } = useResumePreviewFocus({
    enabled: previewFocusEnabled,
    previewScale,
    resumeRevision: resumeData,
  });

  const applyPaidAccess = useCallback((paymentId: string) => {
    setIsPaid(true);
    setVerifiedPaid(true);
    localStorage.setItem(RESUME_PAYMENT_KEY, paymentId);
  }, []);

  const celebrateUnlock = useCallback(() => {
    if (celebratedRef.current) return;
    celebratedRef.current = true;
    fireUnlockConfetti();
    toast.success("Unlocked — unlimited edits and prints forever.");
  }, []);

  const unlockPaid = useCallback(
    (paymentId: string, celebrate = false) => {
      applyPaidAccess(paymentId);
      if (celebrate) celebrateUnlock();
    },
    [applyPaidAccess, celebrateUnlock]
  );

  const handleInputChange = (
    section: keyof ResumeData,
    field: string,
    value: string,
  ) => {
    setResumeData((prev) => ({
      ...prev,
      [section]: {
        //@ts-ignore
        ...prev[section],
        [field]: value,
      },
    }));
    // Clear error on change
    if (errors[`${section}-${field}`]) {
      setErrors((prev) => ({ ...prev, [`${section}-${field}`]: false }));
    }
  };

  // Generic updater for array items
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const updateItem = (
    section:
      | "experiences"
      | "projects"
      | "education"
      | "certifications"
      | "volunteering",
    index: number,
    field: string,
    value: any,
  ) => {
    setResumeData((prev) => {
      //@ts-ignore
      const newItems = [...prev[section]];
      //@ts-ignore
      newItems[index] = { ...newItems[index], [field]: value };
      return { ...prev, [section]: newItems };
    });
    // Clear error on change
    if (errors[`${section}-${index}-${field}`]) {
      setErrors((prev) => ({
        ...prev,
        [`${section}-${index}-${field}`]: false,
      }));
    }
  };

  const addItem = (
    section:
      | "experiences"
      | "projects"
      | "education"
      | "certifications"
      | "volunteering",
  ) => {
    setResumeData((prev) => {
      //@ts-ignore
      const newItems: any = [...prev[section]];
      let emptyItem: any = {};

      if (section === "experiences") {
        emptyItem = {
          role: "",
          company: "",
          period: "",
          location: "",
          achievements: [],
        };
      } else if (section === "projects") {
        emptyItem = {
          title: "",
          description: "",
          tech: [],
          achievements: [],
          liveUrl: "",
          githubUrl: "",
        };
      } else if (section === "education") {
        emptyItem = { title: "", subtitle: "", date: "", achievements: [] };
      } else if (section === "certifications") {
        emptyItem = { title: "", issuer: "", date: "", link: "" };
      } else if (section === "volunteering") {
        emptyItem = {
          role: "",
          organization: "",
          period: "",
          description: "",
          url: "",
        };
      }

      newItems.unshift(emptyItem);
      return { ...prev, [section]: newItems };
    });
  };

  const removeItem = (
    section:
      | "experiences"
      | "projects"
      | "education"
      | "certifications"
      | "volunteering",
    index: number,
  ) => {
    setResumeData((prev) => {
      //@ts-ignore
      const newItems = [...prev[section]];
      newItems.splice(index, 1);
      return { ...prev, [section]: newItems };
    });
  };

  const validateForm = () => {
    const newErrors: Record<string, boolean> = {};
    let isValid = true;
    let firstErrorSection = "";

    // Personal Info
    if (!resumeData.personalInfo.name.trim())
      newErrors["personalInfo-name"] = true;
    if (!resumeData.personalInfo.role.trim())
      newErrors["personalInfo-role"] = true;
    if (!resumeData.personalInfo.email.trim())
      newErrors["personalInfo-email"] = true;
    if (!resumeData.personalInfo.phone.trim())
      newErrors["personalInfo-phone"] = true;

    // Skills
    if (!resumeData.skills.languages.trim())
      newErrors["skills-languages"] = true;
    if (!resumeData.skills.frameworks.trim())
      newErrors["skills-frameworks"] = true;
    if (!resumeData.skills.tools.trim()) newErrors["skills-tools"] = true;

    // Experience
    resumeData.experiences.forEach((exp, idx) => {
      if (!exp.role.trim()) newErrors[`experiences-${idx}-role`] = true;
      if (!exp.company.trim()) newErrors[`experiences-${idx}-company`] = true;
      if (!exp.period.trim()) newErrors[`experiences-${idx}-period`] = true;
      if (!exp.location.trim()) newErrors[`experiences-${idx}-location`] = true;
    });

    // Projects
    resumeData.projects.forEach((proj, idx) => {
      if (!proj.title.trim()) newErrors[`projects-${idx}-title`] = true;
      if (proj.tech.length === 0) newErrors[`projects-${idx}-tech`] = true;
    });

    // Education
    resumeData.education.forEach((edu, idx) => {
      if (!edu.title.trim()) newErrors[`education-${idx}-title`] = true;
      if (!edu.subtitle.trim()) newErrors[`education-${idx}-subtitle`] = true;
      if (!edu.date.trim()) newErrors[`education-${idx}-date`] = true;
    });

    if (Object.keys(newErrors).length > 0) {
      isValid = false;
      setErrors(newErrors);

      // Determine section to switch to
      if (
        newErrors["personalInfo-name"] ||
        newErrors["personalInfo-role"] ||
        newErrors["personalInfo-email"]
      )
        firstErrorSection = "personal";
      else if (newErrors["skills-languages"]) firstErrorSection = "skills";
      else if (Object.keys(newErrors).some((k) => k.startsWith("experiences")))
        firstErrorSection = "experience";
      else if (Object.keys(newErrors).some((k) => k.startsWith("projects")))
        firstErrorSection = "projects";
      else if (Object.keys(newErrors).some((k) => k.startsWith("education")))
        firstErrorSection = "education";

      if (firstErrorSection) {
        setActiveSectionId(firstErrorSection);
        toast.error("Please fill in all required fields marked in red.");
      }
    }

    return isValid;
  };

  useEffect(() => {
    let cancelled = false;

    const verifyAccess = async (paymentId: string, isFreshCheckout: boolean) => {
      const res = await fetch(
        `/api/resume/access?payment_id=${encodeURIComponent(paymentId)}`
      );
      const data = await res.json();
      if (cancelled) return;

      const wasStored = localStorage.getItem(RESUME_PAYMENT_KEY) === paymentId;

      if (!data.access) {
        // Optimistic unlock failed verification — revoke and clear stale id.
        if (wasStored) {
          localStorage.removeItem(RESUME_PAYMENT_KEY);
          setIsPaid(false);
        }
        setVerifiedPaid(false);
        return;
      }

      applyPaidAccess(paymentId);
      if (isFreshCheckout && !wasStored) celebrateUnlock();

      const wantsPrint =
        searchParams.get("print") === "1" ||
        sessionStorage.getItem(RESUME_PRINT_PENDING_KEY) === "1";
      if (wantsPrint) {
        sessionStorage.removeItem(RESUME_PRINT_PENDING_KEY);
        setPendingPrint(true);
      }

      if (searchParams.get("payment_id") || searchParams.get("print")) {
        window.history.replaceState({}, "", "/resume-builder");
      }
    };

    const run = async () => {
      const urlPaymentId = searchParams.get("payment_id");
      const storedId = localStorage.getItem(RESUME_PAYMENT_KEY);
      const paymentId = urlPaymentId ?? storedId;

      if (paymentId) {
        await verifyAccess(paymentId, Boolean(urlPaymentId));
        return;
      }

      if (authStatus !== "authenticated" || !session?.user?.email) return;

      const lookupRes = await fetch("/api/purchases/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productSlug: RESUME_PRODUCT_SLUG,
        }),
      });
      const lookup = await lookupRes.json();
      if (cancelled) return;
      if (lookupRes.ok && lookup.found && lookup.paymentId) {
        applyPaidAccess(lookup.paymentId);
      }
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [searchParams, applyPaidAccess, celebrateUnlock, authStatus, session?.user?.email]);

  const startCheckout = useCallback(() => {
    if (!validateForm()) return;
    persistResumeData(resumeData);
    sessionStorage.setItem(RESUME_PRINT_PENDING_KEY, "1");

    if (authStatus === "loading") {
      toast.loading("Checking your account…");
      return;
    }

    if (authStatus !== "authenticated") {
      toast("Sign in to unlock and print your resume");
      router.push(getCheckoutLoginPath(RESUME_PRODUCT_SLUG, true));
      return;
    }

    router.push(getProductCheckoutPath(RESUME_PRODUCT_SLUG));
  }, [resumeData, router, authStatus]);

  // Security: Intercept Print Shortcuts
  useEffect(() => {
    const handlePrintKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === "p" || e.key === "P")) {
        if (!isPaid) {
          e.preventDefault();
          startCheckout();
        }
      }
    };
    window.addEventListener("keydown", handlePrintKey);
    return () => window.removeEventListener("keydown", handlePrintKey);
  }, [isPaid, startCheckout]);

  const handleDownload = () => {
    if (!isPaid) {
      startCheckout();
      return;
    }
    activateResumePrint(
      resumeRef.current,
      previewContainerRef.current,
      previewScaleWrapRef.current
    );
    resetFocus();
    requestAnimationFrame(() => {
      preparePrintFit(resumeRef.current, previewContainerRef.current);
      requestAnimationFrame(() => window.print());
    });
  };

  useEffect(() => {
    const onBeforePrint = () => {
      resetFocus();
      activateResumePrint(
        resumeRef.current,
        previewContainerRef.current,
        previewScaleWrapRef.current
      );
    };
    const onAfterPrint = () => {
      deactivateResumePrint(
        resumeRef.current,
        previewContainerRef.current,
        previewScaleWrapRef.current,
        previewScale
      );
    };

    window.addEventListener("beforeprint", onBeforePrint);
    window.addEventListener("afterprint", onAfterPrint);
    return () => {
      window.removeEventListener("beforeprint", onBeforePrint);
      window.removeEventListener("afterprint", onAfterPrint);
      document.body.classList.remove("resume-print-active");
    };
  }, [previewScale, resetFocus]);

  const handleResetSample = () => {
    setResumeData(resetToSampleResume());
    toast.success("Sample resume loaded — every section filled.");
  };

  // Keyboard shortcut for sidebar
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "b") {
        e.preventDefault();
        setIsSidebarOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    if (isPaid) return;

    fetch(`/api/pricing?product=${RESUME_PRODUCT_SLUG}`)
      .then((r) => r.json())
      .then((data) => {
        setUnlockPricing({
          displayPrice: data.displayPrice ?? product.displayPrice,
          compareAtPrice: data.compareAtPrice ?? null,
          isLaunch: Boolean(data.isLaunch),
        });
      })
      .catch(() => {});
  }, [product.displayPrice, isPaid]);

  useEffect(() => {
    if (!pendingPrint || !isPaid || !hydrated || printTriggeredRef.current) return;
    printTriggeredRef.current = true;
    setPendingPrint(false);
    const timer = window.setTimeout(() => {
      activateResumePrint(
        resumeRef.current,
        previewContainerRef.current,
        previewScaleWrapRef.current
      );
      requestAnimationFrame(() => {
        preparePrintFit(resumeRef.current, previewContainerRef.current);
        requestAnimationFrame(() => window.print());
      });
    }, 500);
    return () => clearTimeout(timer);
  }, [pendingPrint, isPaid, hydrated]);

  useEffect(() => {
    setResumeData(loadStoredResumeData());
    // Optimistically unlock if a payment is already stored — avoids the
    // watermark flashing for returning paid users while access re-verifies.
    if (localStorage.getItem(RESUME_PAYMENT_KEY)) {
      celebratedRef.current = true;
      setIsPaid(true);
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const update = () => setPreviewFocusEnabled(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!hydrated) return;

    const fitPreview = () => {
      const panel = previewPanelRef.current;
      if (!panel) return;

      const mmToPx = 96 / 25.4;
      const resumeW = 210 * mmToPx;
      const resumeH = 297 * mmToPx;
      const isMobile = window.innerWidth < 768;
      // Reserve comfortable breathing room so the page has an even gap on all
      // sides — including a clear margin below the last section.
      const padX = isMobile ? 28 : 48;
      const padY = isMobile ? 56 : 72;
      const availW = panel.clientWidth - padX;
      const availH = panel.clientHeight - padY;
      const scale = Math.min(availW / resumeW, availH / resumeH, 1);
      setPreviewScale(Number(Math.max(scale, 0.2).toFixed(3)));
    };

    fitPreview();
    window.addEventListener("resize", fitPreview);
    return () => window.removeEventListener("resize", fitPreview);
  }, [hydrated, isSidebarOpen, activeMobileTab]);

  useEffect(() => {
    if (!hydrated) return;

    const fitPreview = () => {
      if (resumeRef.current) {
        preparePreviewFit(resumeRef.current);
      }
    };

    fitPreview();
    const id = requestAnimationFrame(fitPreview);
    return () => cancelAnimationFrame(id);
  }, [resumeData, hydrated, activeMobileTab, previewScale]);

  useEffect(() => {
    if (!hydrated) return;
    persistResumeData(resumeData);
  }, [resumeData, hydrated]);

  if (!hydrated) {
    return (
      <div className="flex min-h-0 flex-1 items-center justify-center bg-zinc-50 text-zinc-500">
        Loading resume builder…
      </div>
    );
  }

  return (
    <>
      <div
        id="resume-builder-root"
        className="flex min-h-0 flex-1 flex-col overflow-hidden bg-zinc-50 font-sans text-zinc-900 selection:bg-zinc-200 print:block print:h-auto print:overflow-visible"
      >
        {/* Payment Verification Overlay */}
        <AnimatePresence>
          {isVerifyingPayment && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[100] bg-zinc-900/60 backdrop-blur-md flex items-center justify-center p-4"
            >
              <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-sm w-full text-center space-y-6">
                <div className="w-16 h-16 border-4 border-zinc-200 border-t-zinc-900 rounded-full animate-spin mx-auto"></div>
                <div className="space-y-2">
                  <h3 className="text-lg font-bold text-zinc-900">
                    Verifying Payment...
                  </h3>
                  <p className="text-sm text-zinc-500">
                    Please wait while we confirm your transaction. Do not close
                    this window.
                  </p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <h1 className="sr-only no-print">{product.name} — ATS-friendly resume template</h1>
        <div className="no-print">
          <Toaster
            position="top-center"
            reverseOrder={false}
            containerClassName="print:hidden"
          />
        </div>

        <header
          className={`resume-app-header glass-header relative z-50 flex h-12 shrink-0 items-center justify-between gap-3 ${APP_SHELL} no-print`}
        >
          <nav
            className="resume-app-brand flex min-w-0 items-center"
            aria-label="App location"
          >
            <Link href="/products" className="resume-nav-back">
              <ArrowLeft className="h-4 w-4 shrink-0" strokeWidth={2} />
              <span className="resume-nav-back-label">All kits</span>
            </Link>
            <span className="resume-nav-sep" aria-hidden>
              /
            </span>
            <span className="resume-nav-current">
              <FileText className="h-4 w-4 shrink-0 text-muted" strokeWidth={2} />
              <span className="truncate">{product.name}</span>
            </span>
          </nav>

          <div className="flex shrink-0 items-center gap-0.5 sm:gap-1 md:gap-1.5">
            <div className="flex items-center gap-0.5 sm:gap-1 md:hidden">
              {!isPaid ? (
                <button
                  type="button"
                  onClick={startCheckout}
                  className="resume-app-unlock-btn"
                >
                  <Printer size={14} strokeWidth={2} />
                  <span className="hidden sm:inline">Unlock &amp; print</span>
                  <span className="sm:hidden">Unlock</span>
                  <span className="resume-app-unlock-price">{unlockPricing.displayPrice}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleDownload}
                  className="library-ghost-btn"
                >
                  <Printer className="h-3.5 w-3.5" strokeWidth={2} />
                  <span className="sr-only">Print PDF</span>
                </button>
              )}
            </div>

            {authStatus === "authenticated" && session?.user?.email ? (
              <>
                <span className="library-header-divider" aria-hidden />
                <AccountMenu
                  email={session.user.email}
                  name={session.user.name}
                  image={session.user.image}
                />
                <button
                  type="button"
                  onClick={() => void signOut({ callbackUrl: "/" })}
                  className="header-cta cursor-pointer"
                  aria-label="Sign out"
                >
                  <LogOut className="h-4 w-4 text-muted" strokeWidth={2} />
                  <span className="hidden sm:inline">Sign out</span>
                </button>
              </>
            ) : authStatus === "loading" ? (
              <div
                className="ml-1 h-8 w-8 animate-pulse rounded-full bg-surface"
                aria-hidden
              />
            ) : null}
          </div>
        </header>

        <div className="flex min-h-0 flex-1 flex-col md:flex-row overflow-hidden relative print:overflow-visible print:h-auto print:block">
          {/* EDITOR PANEL */}
          <AnimatePresence mode="wait">
            {(isSidebarOpen || activeMobileTab === "editor") && (
              <motion.div
                initial={{ x: "-100%", opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: "-100%", opacity: 0, transition: { duration: 0.2 } }}
                transition={{ type: "spring", bounce: 0, duration: 0.4 }}
                className={`absolute md:relative inset-y-0 left-0 z-20 flex h-full w-full flex-shrink-0 flex-col border-r border-zinc-200/60 bg-white shadow-[4px_0_24px_-12px_rgba(0,0,0,0.08)] print:hidden md:w-[340px] lg:w-[380px] ${activeMobileTab === "editor" ? "flex" : "hidden"} md:${isSidebarOpen ? "flex" : "hidden"}`}
              >
                <div className="shrink-0 border-b border-zinc-100/80 bg-zinc-50/50 px-3 py-2">
                  <nav className="flex items-center gap-1 overflow-x-auto scrollbar-hide">
                    {SECTIONS.map((section) => {
                      const Icon = section.icon;
                      const isActive = activeSectionId === section.id;
                      return (
                        <button
                          key={section.id}
                          onClick={() => setActiveSectionId(section.id)}
                          className={`relative flex h-9 shrink-0 cursor-pointer items-center justify-center rounded-full outline-none transition-colors ${
                            isActive
                              ? "text-white"
                              : "text-zinc-400 hover:text-zinc-700"
                          }`}
                          style={{ minWidth: 36 }}
                          title={section.label}
                          aria-label={section.label}
                        >
                          {isActive && (
                            <motion.span
                              layoutId="sectionPill"
                              className="absolute inset-0 rounded-full bg-zinc-900"
                              transition={{
                                type: "spring",
                                stiffness: 420,
                                damping: 34,
                              }}
                            />
                          )}
                          <span className="relative z-10 flex items-center gap-1.5 px-2.5">
                            <Icon size={15} strokeWidth={2} />
                            <AnimatePresence initial={false}>
                              {isActive && (
                                <motion.span
                                  initial={{ width: 0, opacity: 0 }}
                                  animate={{ width: "auto", opacity: 1 }}
                                  exit={{ width: 0, opacity: 0 }}
                                  transition={{ duration: 0.2, ease: "easeOut" }}
                                  className="overflow-hidden whitespace-nowrap text-[12px] font-semibold tracking-tight"
                                >
                                  {section.label}
                                </motion.span>
                              )}
                            </AnimatePresence>
                          </span>
                        </button>
                      );
                    })}
                  </nav>
                </div>

                <div
                  className="flex-1 overflow-y-auto px-5 py-5 scroll-smooth"
                  onFocusCapture={handleEditorFocus}
                  onBlurCapture={handleEditorBlur}
                >
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeSectionId}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.25, ease: "easeOut" }}
                      className="space-y-8"
                    >
                      {activeSectionId === "personal" && (
                        <div className="space-y-6 animate-in">
                          <div>
                            <h2 className="section-heading">Personal Identity</h2>
                            <p className="section-sub mt-1">
                              Contact details and professional title
                            </p>
                          </div>
                          <div className="space-y-5">
                            <div className="input-group" data-preview-anchor="personal-name">
                              <div className="flex justify-between items-baseline">
                                <label className="input-label">Full Name</label>
                                <span className="text-[10px] text-zinc-400 font-mono tracking-tight">
                                  {resumeData.personalInfo.name.length}/25
                                </span>
                              </div>
                              <input
                                className={`input-field ${errors["personalInfo-name"] ? "error" : ""}`}
                                maxLength={25}
                                placeholder="e.g. Jane Doe"
                                value={resumeData.personalInfo.name}
                                onChange={(e) =>
                                  handleInputChange(
                                    "personalInfo",
                                    "name",
                                    e.target.value,
                                  )
                                }
                              />
                            </div>
                            <div className="input-group" data-preview-anchor="personal-role">
                              <div className="flex justify-between items-baseline">
                                <label className="input-label">
                                  Professional Title
                                </label>
                                <span className="text-[10px] text-zinc-400 font-mono tracking-tight">
                                  {resumeData.personalInfo.role.length}/120
                                </span>
                              </div>
                              <input
                                className={`input-field ${errors["personalInfo-role"] ? "error" : ""}`}
                                maxLength={120}
                                placeholder="One-line professional summary"
                                value={resumeData.personalInfo.role}
                                onChange={(e) =>
                                  handleInputChange(
                                    "personalInfo",
                                    "role",
                                    e.target.value,
                                  )
                                }
                              />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                              <div className="input-group" data-preview-anchor="personal-email">
                                <label className="input-label">Email</label>
                                <input
                                  className={`input-field ${errors["personalInfo-email"] ? "error" : ""}`}
                                  maxLength={35}
                                  placeholder="jane@example.com"
                                  value={resumeData.personalInfo.email}
                                  onChange={(e) =>
                                    handleInputChange(
                                      "personalInfo",
                                      "email",
                                      e.target.value,
                                    )
                                  }
                                />
                              </div>
                              <div className="input-group" data-preview-anchor="personal-phone">
                                <label className="input-label">Phone</label>
                                <input
                                  className={`input-field ${errors["personalInfo-phone"] ? "error" : ""}`}
                                  maxLength={20}
                                  placeholder="+1 234 567 8900"
                                  value={resumeData.personalInfo.phone}
                                  onChange={(e) =>
                                    handleInputChange(
                                      "personalInfo",
                                      "phone",
                                      e.target.value,
                                    )
                                  }
                                />
                              </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                              <div className="input-group" data-preview-anchor="personal-linkedin">
                                <label className="input-label">LinkedIn</label>
                                <input
                                  className="input-field"
                                  maxLength={45}
                                  placeholder="linkedin.com/in/..."
                                  value={resumeData.personalInfo.linkedin}
                                  onChange={(e) =>
                                    handleInputChange(
                                      "personalInfo",
                                      "linkedin",
                                      e.target.value,
                                    )
                                  }
                                />
                              </div>
                              <div className="input-group" data-preview-anchor="personal-website">
                                <label className="input-label">Portfolio</label>
                                <input
                                  className="input-field"
                                  maxLength={45}
                                  placeholder="yourportfolio.com"
                                  value={resumeData.personalInfo.website}
                                  onChange={(e) =>
                                    handleInputChange(
                                      "personalInfo",
                                      "website",
                                      e.target.value,
                                    )
                                  }
                                />
                              </div>
                              <div className="input-group" data-preview-anchor="personal-github">
                                <label className="input-label">GitHub</label>
                                <input
                                  className="input-field"
                                  maxLength={45}
                                  placeholder="github.com/username"
                                  value={resumeData.personalInfo.github}
                                  onChange={(e) =>
                                    handleInputChange(
                                      "personalInfo",
                                      "github",
                                      e.target.value,
                                    )
                                  }
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {activeSectionId === "skills" && (
                        <div className="space-y-8 animate-in">
                          <div className="space-y-2">
                            <h2 className="section-heading">
                              Technical Expertise
                            </h2>
                            <p className="section-sub mt-1">
                              Core competencies and technologies
                            </p>
                          </div>
                          <div className="space-y-6">
                            <div className="input-group" data-preview-anchor="skills">
                              <div className="flex justify-between items-baseline">
                                <label className="input-label">
                                  Programming Languages
                                </label>
                                <span className="text-[10px] text-zinc-400 font-mono tracking-tight">
                                  {
                                    resumeData.skills.languages.split(",")
                                      .length
                                  }{" "}
                                  Tags
                                </span>
                              </div>
                              <div
                                className={`input-field h-auto min-h-[42px] py-1 focus-within:bg-white focus-within:shadow-[0_2px_15px_-3px_rgba(0,0,0,0.05),0_10px_20px_-2px_rgba(0,0,0,0.01)] ${errors["skills-languages"] ? "error" : ""}`}
                              >
                                <TagInput
                                  value={resumeData.skills.languages}
                                  onChange={(val) =>
                                    handleInputChange(
                                      "skills",
                                      "languages",
                                      val,
                                    )
                                  }
                                  placeholder="Type & Enter (e.g. Python, Java)..."
                                />
                              </div>
                            </div>
                            <div className="input-group">
                              <div className="flex justify-between items-baseline">
                                <label className="input-label">
                                  Frameworks & Tools
                                </label>
                                <span className="text-[10px] text-zinc-400 font-mono tracking-tight">
                                  {
                                    resumeData.skills.frameworks.split(",")
                                      .length
                                  }{" "}
                                  Tags
                                </span>
                              </div>
                              <div
                                className={`input-field h-auto min-h-[42px] py-1 focus-within:bg-white focus-within:shadow-[0_2px_15px_-3px_rgba(0,0,0,0.05),0_10px_20px_-2px_rgba(0,0,0,0.01)] ${errors["skills-frameworks"] ? "error" : ""}`}
                              >
                                <TagInput
                                  value={resumeData.skills.frameworks}
                                  onChange={(val) =>
                                    handleInputChange(
                                      "skills",
                                      "frameworks",
                                      val,
                                    )
                                  }
                                  placeholder="React, Docker, AWS..."
                                />
                              </div>
                            </div>
                            <div className="input-group">
                              <div className="flex justify-between items-baseline">
                                <label className="input-label">
                                  Other Skills
                                </label>
                                <span className="text-[10px] text-zinc-400 font-mono tracking-tight">
                                  {resumeData.skills.tools.split(",").length}{" "}
                                  Tags
                                </span>
                              </div>
                              <div
                                className={`input-field h-auto min-h-[42px] py-1 focus-within:bg-white focus-within:shadow-[0_2px_15px_-3px_rgba(0,0,0,0.05),0_10px_20px_-2px_rgba(0,0,0,0.01)] ${errors["skills-tools"] ? "error" : ""}`}
                              >
                                <TagInput
                                  value={resumeData.skills.tools}
                                  onChange={(val) =>
                                    handleInputChange("skills", "tools", val)
                                  }
                                  placeholder="Leadership, Agile..."
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {activeSectionId === "experience" && (
                        <div className="space-y-8 animate-in">
                          <div className="flex items-start justify-between">
                            <div className="space-y-2">
                              <h2 className="section-heading">
                                Experience
                              </h2>
                              <p className="section-sub mt-1">
                                Relevant professional history (Max 3 Roles)
                              </p>
                            </div>
                            {resumeData.experiences.length < 3 && (
                              <button
                                onClick={() => addItem("experiences")}
                                className="btn-secondary py-2 px-4 text-xs shadow-sm group hover:shadow-md flex-shrink-0"
                              >
                                <Plus
                                  size={14}
                                  className="group-hover:rotate-90 transition-transform duration-300"
                                />
                                Add Role
                              </button>
                            )}
                          </div>

                          {resumeData.experiences.map((exp, idx) => (
                            <div
                              key={idx}
                              className="form-block group"
                              data-preview-anchor={`experience-${idx}`}
                            >
                              <button
                                onClick={() => removeItem("experiences", idx)}
                                className="absolute right-0 top-1 text-zinc-300 opacity-0 transition-all hover:text-red-500 group-hover:opacity-100"
                              >
                                <Trash2 size={14} strokeWidth={2} />
                              </button>
                              <div className="space-y-4">
                                <div className="grid grid-cols-2 gap-4">
                                  <div className="input-group">
                                    <label className="input-label">
                                      Role Title
                                    </label>
                                    <input
                                      className={`input-field font-semibold ${errors[`experiences-${idx}-role`] ? "error" : ""}`}
                                      maxLength={40}
                                      placeholder="Senior Engineer"
                                      value={exp.role}
                                      onChange={(e) =>
                                        updateItem(
                                          "experiences",
                                          idx,
                                          "role",
                                          e.target.value,
                                        )
                                      }
                                    />
                                  </div>
                                  <div className="input-group">
                                    <label className="input-label">
                                      Company Name
                                    </label>
                                    <input
                                      className={`input-field ${errors[`experiences-${idx}-company`] ? "error" : ""}`}
                                      maxLength={40}
                                      placeholder="Tech Corp"
                                      value={exp.company}
                                      onChange={(e) =>
                                        updateItem(
                                          "experiences",
                                          idx,
                                          "company",
                                          e.target.value,
                                        )
                                      }
                                    />
                                  </div>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                  <div className="input-group relative">
                                    <label className="input-label">
                                      Period
                                    </label>
                                    <div className="relative">
                                      <input
                                        className={`input-field text-xs pl-4 pr-9 ${errors[`experiences-${idx}-period`] ? "error" : ""}`}
                                        maxLength={30}
                                        placeholder="2022 - Present"
                                        value={exp.period}
                                        onChange={(e) =>
                                          updateItem(
                                            "experiences",
                                            idx,
                                            "period",
                                            e.target.value,
                                          )
                                        }
                                      />
                                      <Calendar
                                        size={13}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none"
                                      />
                                    </div>
                                  </div>
                                  <div className="input-group">
                                    <label className="input-label">
                                      Location
                                    </label>
                                    <input
                                      className={`input-field text-xs ${errors[`experiences-${idx}-location`] ? "error" : ""}`}
                                      maxLength={25}
                                      placeholder="Remote"
                                      value={exp.location}
                                      onChange={(e) =>
                                        updateItem(
                                          "experiences",
                                          idx,
                                          "location",
                                          e.target.value,
                                        )
                                      }
                                    />
                                  </div>
                                </div>
                                <div className="input-group">
                                  <label className="input-label">
                                    Key Achievements (Max 4)
                                  </label>
                                  <textarea
                                    className="input-field min-h-[140px] text-zinc-700 leading-relaxed text-[13px] resize-y font-mono"
                                    placeholder="• Built scalable microservices... (Max 140 chars per bullet)"
                                    value={exp.achievements?.join("\n")}
                                    onChange={(e) => {
                                      const lines = e.target.value.split("\n");
                                      if (
                                        lines.length <= 4 &&
                                        lines.every((l) => l.length <= 140)
                                      ) {
                                        updateItem(
                                          "experiences",
                                          idx,
                                          "achievements",
                                          lines,
                                        );
                                      }
                                    }}
                                  />
                                  <p className="text-[10px] text-zinc-400 mt-2">
                                    Max 4 bullets, 140 chars each.
                                  </p>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {activeSectionId === "projects" && (
                        <div className="space-y-10 animate-in">
                          <div className="space-y-2">
                            <h2 className="section-heading">
                              Projects
                            </h2>
                            <p className="section-sub mt-1">
                              Notable work and side projects (Max {MAX_RESUME_PROJECTS})
                            </p>
                          </div>

                          <div className="space-y-8">
                            {resumeData.projects.map((proj, idx) => (
                              <div
                                key={idx}
                                className="form-block group relative"
                                data-preview-anchor={`project-${idx}`}
                              >
                                <button
                                  onClick={() => removeItem("projects", idx)}
                                  className="absolute top-0 right-0 text-zinc-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all duration-200 p-2 hover:bg-red-50 rounded-lg"
                                >
                                  <Trash2 size={14} strokeWidth={2.5} />
                                </button>
                                <div className="space-y-5">
                                  <div className="input-group">
                                    <label className="input-label">
                                      Project Name
                                    </label>
                                    <input
                                      className="input-field font-semibold"
                                      maxLength={35}
                                      placeholder="Project Name"
                                      value={proj.title}
                                      onChange={(e) =>
                                        updateItem(
                                          "projects",
                                          idx,
                                          "title",
                                          e.target.value,
                                        )
                                      }
                                    />
                                  </div>
                                  <div className="grid grid-cols-2 gap-4">
                                    <div className="input-group">
                                      <label className="input-label">
                                        Tech Stack
                                      </label>
                                      <input
                                        className="input-field text-xs"
                                        maxLength={45}
                                        placeholder="React, Node..."
                                        value={proj.tech.join(", ")}
                                        onChange={(e) =>
                                          updateItem(
                                            "projects",
                                            idx,
                                            "tech",
                                            e.target.value
                                              .split(",")
                                              .map((s) => s.trim()),
                                          )
                                        }
                                      />
                                    </div>
                                    <div className="input-group">
                                      <label className="input-label">
                                        Live Link (Optional)
                                      </label>
                                      <input
                                        className="input-field text-xs"
                                        maxLength={60}
                                        placeholder="project.com"
                                        value={proj.liveUrl || ""}
                                        onChange={(e) =>
                                          updateItem(
                                            "projects",
                                            idx,
                                            "liveUrl",
                                            e.target.value,
                                          )
                                        }
                                      />
                                    </div>
                                    <div className="input-group">
                                      <label className="input-label">
                                        GitHub Link (Optional)
                                      </label>
                                      <input
                                        className="input-field text-xs"
                                        maxLength={60}
                                        placeholder="github.com/..."
                                        value={proj.githubUrl || ""}
                                        onChange={(e) =>
                                          updateItem(
                                            "projects",
                                            idx,
                                            "githubUrl",
                                            e.target.value,
                                          )
                                        }
                                      />
                                    </div>
                                  </div>
                                  <div className="input-group">
                                    <label className="input-label">
                                      Key Contributions (Max 3)
                                    </label>
                                    <textarea
                                      className="input-field min-h-[120px] text-zinc-700 leading-relaxed text-[13px] resize-y font-mono"
                                      placeholder="• Implemented feature X... (Max 130 chars per bullet)"
                                      value={
                                        proj.achievements?.join("\n") ||
                                        proj.description
                                      }
                                      onChange={(e) => {
                                        const lines =
                                          e.target.value.split("\n");
                                        if (
                                          lines.length <= 3 &&
                                          lines.every((l) => l.length <= 130)
                                        ) {
                                          updateItem(
                                            "projects",
                                            idx,
                                            "achievements",
                                            lines,
                                          );
                                        }
                                      }}
                                    />
                                    <p className="text-[10px] text-zinc-400 mt-2">
                                      Max 3 bullets, 130 chars each.
                                    </p>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>

                          {resumeData.projects.length < MAX_RESUME_PROJECTS && (
                            <button
                              onClick={() => addItem("projects")}
                              className="w-full btn-secondary py-3 text-xs font-semibold border-dashed border-zinc-300 hover:border-zinc-400 text-zinc-500 hover:text-zinc-800 flex justify-center items-center gap-2"
                            >
                              <Plus size={14} /> Add Another Project
                            </button>
                          )}
                        </div>
                      )}

                      {activeSectionId === "education" && (
                        <div className="space-y-10 animate-in">
                          <div className="space-y-2">
                            <h2 className="section-heading">
                              Education
                            </h2>
                            <p className="section-sub mt-1">
                              Academic background (Max 3)
                            </p>
                          </div>

                          <div className="space-y-8">
                            {resumeData.education.map((edu, idx) => (
                              <div
                                key={idx}
                                className="form-block group relative"
                                data-preview-anchor={`education-${idx}`}
                              >
                                <button
                                  onClick={() => removeItem("education", idx)}
                                  className="absolute top-0 right-0 text-zinc-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all duration-200 p-2 hover:bg-red-50 rounded-lg"
                                >
                                  <Trash2 size={14} strokeWidth={2.5} />
                                </button>
                                <div className="space-y-5">
                                  <div className="grid grid-cols-3 gap-4">
                                    <div className="col-span-2 input-group">
                                      <label className="input-label">
                                        University / School
                                      </label>
                                      <input
                                        className="input-field font-semibold"
                                        maxLength={40}
                                        placeholder="University Name"
                                        value={edu.title}
                                        onChange={(e) =>
                                          updateItem(
                                            "education",
                                            idx,
                                            "title",
                                            e.target.value,
                                          )
                                        }
                                      />
                                    </div>
                                    <div className="input-group relative">
                                      <label className="input-label">
                                        Year, CGPA
                                      </label>
                                      <div className="relative">
                                        <input
                                          className="input-field text-center pr-9"
                                          maxLength={20}
                                          placeholder="2024"
                                          value={edu.date}
                                          onChange={(e) =>
                                            updateItem(
                                              "education",
                                              idx,
                                              "date",
                                              e.target.value,
                                            )
                                          }
                                        />
                                        <Calendar
                                          size={13}
                                          className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none"
                                        />
                                      </div>
                                    </div>
                                  </div>
                                  <div className="input-group">
                                    <label className="input-label">
                                      Degree / Major
                                    </label>
                                    <input
                                      className="input-field text-sm"
                                      maxLength={50}
                                      placeholder="B.Tech in Computer Science"
                                      value={edu.subtitle}
                                      onChange={(e) =>
                                        updateItem(
                                          "education",
                                          idx,
                                          "subtitle",
                                          e.target.value,
                                        )
                                      }
                                    />
                                  </div>
                                  <div className="input-group">
                                    <label className="input-label">
                                      Achievements (Max 3)
                                    </label>
                                    <textarea
                                      className="input-field min-h-[100px] text-zinc-700 leading-relaxed text-[13px] resize-y font-mono"
                                      placeholder="• CGPA: 9.0/10.0..."
                                      value={edu.achievements?.join("\n")}
                                      onChange={(e) => {
                                        const lines =
                                          e.target.value.split("\n");
                                        if (lines.length <= 3) {
                                          updateItem(
                                            "education",
                                            idx,
                                            "achievements",
                                            lines,
                                          );
                                        }
                                      }}
                                    />
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>

                          {resumeData.education.length < 3 && (
                            <button
                              onClick={() => addItem("education")}
                              className="w-full btn-secondary py-3 text-xs font-semibold border-dashed border-zinc-300 hover:border-zinc-400 text-zinc-500 hover:text-zinc-800 flex justify-center items-center gap-2"
                            >
                              <Plus size={14} /> Add Education
                            </button>
                          )}
                        </div>
                      )}

                      {activeSectionId === "certifications" && (
                        <div className="space-y-10 animate-in">
                          <div className="space-y-2">
                            <h2 className="section-heading">
                              Certifications
                            </h2>
                            <p className="section-sub mt-1">
                              Certificates and Awards (Max 6)
                            </p>
                          </div>
                          <div className="space-y-6">
                            {resumeData.certifications.map((cert, idx) => (
                              <div
                                key={idx}
                                className="form-block group relative"
                                data-preview-anchor="certifications"
                              >
                                <button
                                  onClick={() =>
                                    removeItem("certifications", idx)
                                  }
                                  className="absolute top-0 right-0 text-zinc-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all duration-200 p-2 hover:bg-red-50 rounded-lg"
                                >
                                  <Trash2 size={14} strokeWidth={2.5} />
                                </button>
                                <div className="space-y-4">
                                  <div className="input-group">
                                    <label className="input-label">
                                      Certificate Name
                                    </label>
                                    <input
                                      className="input-field font-semibold"
                                      maxLength={50}
                                      placeholder="AWS Certified..."
                                      value={cert.title}
                                      onChange={(e) =>
                                        updateItem(
                                          "certifications",
                                          idx,
                                          "title",
                                          e.target.value,
                                        )
                                      }
                                    />
                                  </div>
                                  <div className="grid grid-cols-2 gap-4">
                                    <div className="input-group">
                                      <label className="input-label">
                                        Issuer
                                      </label>
                                      <input
                                        className="input-field"
                                        maxLength={30}
                                        placeholder="Amazon"
                                        value={cert.issuer}
                                        onChange={(e) =>
                                          updateItem(
                                            "certifications",
                                            idx,
                                            "issuer",
                                            e.target.value,
                                          )
                                        }
                                      />
                                    </div>
                                    <div className="input-group relative">
                                      <label className="input-label">
                                        Date
                                      </label>
                                      <div className="relative">
                                        <input
                                          className="input-field pr-9"
                                          maxLength={20}
                                          placeholder="2024"
                                          value={cert.date}
                                          onChange={(e) =>
                                            updateItem(
                                              "certifications",
                                              idx,
                                              "date",
                                              e.target.value,
                                            )
                                          }
                                        />
                                        <Calendar
                                          size={13}
                                          className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none"
                                        />
                                      </div>
                                    </div>
                                  </div>
                                  <div className="input-group">
                                    <label className="input-label">
                                      Link (Optional)
                                    </label>
                                    <input
                                      className="input-field text-xs"
                                      maxLength={100}
                                      placeholder="https://..."
                                      value={cert.link || ""}
                                      onChange={(e) =>
                                        updateItem(
                                          "certifications",
                                          idx,
                                          "link",
                                          e.target.value,
                                        )
                                      }
                                    />
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                          {resumeData.certifications.length < 6 && (
                            <button
                              onClick={() => addItem("certifications")}
                              className="w-full btn-secondary py-3 text-xs font-semibold border-dashed border-zinc-300 hover:border-zinc-400 text-zinc-500 hover:text-zinc-800 flex justify-center items-center gap-2"
                            >
                              <Plus size={14} /> Add Certification
                            </button>
                          )}
                        </div>
                      )}

                      {activeSectionId === "volunteering" && (
                        <div className="space-y-10 animate-in">
                          <div className="space-y-2">
                            <h2 className="section-heading">
                              Volunteering
                            </h2>
                            <p className="section-sub mt-1">
                              Leadership roles and community service (Max 3)
                            </p>
                          </div>
                          <div className="space-y-6">
                            {resumeData.volunteering.map((vol, idx) => (
                              <div
                                key={idx}
                                className="form-block group relative"
                                data-preview-anchor={`volunteering-${idx}`}
                              >
                                <button
                                  onClick={() =>
                                    removeItem("volunteering", idx)
                                  }
                                  className="absolute top-0 right-0 text-zinc-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all duration-200 p-2 hover:bg-red-50 rounded-lg"
                                >
                                  <Trash2 size={14} strokeWidth={2.5} />
                                </button>
                                <div className="space-y-4">
                                  <div className="input-group">
                                    <label className="input-label">Role</label>
                                    <input
                                      className="input-field font-semibold"
                                      maxLength={40}
                                      placeholder=" Volunteer Lead"
                                      value={vol.role}
                                      onChange={(e) =>
                                        updateItem(
                                          "volunteering",
                                          idx,
                                          "role",
                                          e.target.value,
                                        )
                                      }
                                    />
                                  </div>
                                  <div className="grid grid-cols-2 gap-4">
                                    <div className="input-group">
                                      <label className="input-label">
                                        Organization
                                      </label>
                                      <input
                                        className="input-field"
                                        maxLength={40}
                                        placeholder="NSS"
                                        value={vol.organization}
                                        onChange={(e) =>
                                          updateItem(
                                            "volunteering",
                                            idx,
                                            "organization",
                                            e.target.value,
                                          )
                                        }
                                      />
                                    </div>
                                    <div className="input-group relative">
                                      <label className="input-label">
                                        Period
                                      </label>
                                      <div className="relative">
                                        <input
                                          className="input-field pr-9"
                                          maxLength={30}
                                          placeholder="2023 - Present"
                                          value={vol.period}
                                          onChange={(e) =>
                                            updateItem(
                                              "volunteering",
                                              idx,
                                              "period",
                                              e.target.value,
                                            )
                                          }
                                        />
                                        <Calendar
                                          size={13}
                                          className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none"
                                        />
                                      </div>
                                    </div>
                                  </div>
                                  <div className="input-group">
                                    <label className="input-label">
                                      Description (Max 150 chars)
                                    </label>
                                    <textarea
                                      className="input-field min-h-[80px]"
                                      maxLength={150}
                                      placeholder="Led diverse teams..."
                                      value={vol.description}
                                      onChange={(e) =>
                                        updateItem(
                                          "volunteering",
                                          idx,
                                          "description",
                                          e.target.value,
                                        )
                                      }
                                    />
                                  </div>
                                  <div className="input-group">
                                    <label className="input-label">
                                      Link (Optional)
                                    </label>
                                    <input
                                      className="input-field text-xs"
                                      maxLength={100}
                                      placeholder="https://..."
                                      value={vol.url || ""}
                                      onChange={(e) =>
                                        updateItem(
                                          "volunteering",
                                          idx,
                                          "url",
                                          e.target.value,
                                        )
                                      }
                                    />
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                          {resumeData.volunteering.length < 3 && (
                            <button
                              onClick={() => addItem("volunteering")}
                              className="w-full btn-secondary py-3 text-xs font-semibold border-dashed border-zinc-300 hover:border-zinc-400 text-zinc-500 hover:text-zinc-800 flex justify-center items-center gap-2"
                            >
                              <Plus size={14} /> Add Role
                            </button>
                          )}
                        </div>
                      )}

                      {activeSectionId === "interests" && (
                        <div className="space-y-8 animate-in">
                          <div className="space-y-2">
                            <h2 className="section-heading">
                              Interests & Activities
                            </h2>
                            <p className="section-sub mt-1">
                              Relevant hobbies and extracurriculars
                            </p>
                          </div>
                          <div className="space-y-6" data-preview-anchor="interests">
                            <div className="input-group">
                              <label className="input-label">
                                Open Source / Tech Interests
                              </label>
                              <input
                                className="input-field"
                                maxLength={80}
                                placeholder="Active maintainer of..."
                                value={resumeData.interests.openSource || ""}
                                onChange={(e) =>
                                  handleInputChange(
                                    "interests",
                                    "openSource",
                                    e.target.value,
                                  )
                                }
                              />
                            </div>
                            <div className="input-group">
                              <label className="input-label">
                                Content Creation / Writing
                              </label>
                              <input
                                className="input-field"
                                maxLength={80}
                                placeholder="Tech blogger at..."
                                value={
                                  resumeData.interests.contentCreation || ""
                                }
                                onChange={(e) =>
                                  handleInputChange(
                                    "interests",
                                    "contentCreation",
                                    e.target.value,
                                  )
                                }
                              />
                            </div>
                            <div className="input-group">
                              <label className="input-label">
                                Other Hobbies
                              </label>
                              <input
                                className="input-field"
                                maxLength={80}
                                placeholder="Chess, Reading..."
                                value={resumeData.interests.hobbies || ""}
                                onChange={(e) =>
                                  handleInputChange(
                                    "interests",
                                    "hobbies",
                                    e.target.value,
                                  )
                                }
                              />
                            </div>
                          </div>
                        </div>
                      )}
                    </motion.div>
                  </AnimatePresence>
                </div>

                <div className="mt-auto shrink-0 border-t border-zinc-100 bg-white px-5 py-4">
                  <div className="flex flex-col gap-2.5">
                    <div>
                      {isPaid ? (
                        <div className="space-y-3">
                          <div className="flex items-center gap-2">
                            <span className="inline-flex items-center gap-1 rounded-full bg-zinc-900 px-2 py-[3px] text-[10px] font-semibold tracking-tight text-white">
                              <Sparkles size={11} strokeWidth={2.5} />
                              Premium
                            </span>
                            <span className="text-[11px] font-medium text-zinc-400">
                              Unlimited edits &amp; prints
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={handleDownload}
                            className="group flex h-12 w-full cursor-pointer items-center justify-center gap-2.5 rounded-xl bg-zinc-900 text-[13px] font-semibold text-white shadow-sm shadow-zinc-900/10 transition-all hover:bg-zinc-800 hover:shadow-md hover:shadow-zinc-900/15 active:scale-[0.99]"
                          >
                            <Printer
                              size={16}
                              strokeWidth={2}
                              className="transition-transform group-hover:-translate-y-0.5"
                            />
                            Print / Save PDF
                          </button>
                          <button
                            type="button"
                            onClick={handleResetSample}
                            className="flex w-full cursor-pointer items-center justify-center gap-1.5 text-[11px] font-medium text-zinc-400 transition-colors hover:text-zinc-700"
                          >
                            <Sparkles size={13} strokeWidth={2} />
                            Reset to sample resume
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          <button
                            type="button"
                            onClick={handleDownload}
                            className="group flex h-12 w-full cursor-pointer items-center justify-between rounded-xl bg-zinc-900 px-5 text-[13px] font-semibold text-white shadow-sm shadow-zinc-900/10 transition-all hover:bg-zinc-800 hover:shadow-md hover:shadow-zinc-900/15 active:scale-[0.99]"
                          >
                            <span className="flex items-center gap-2">
                              <Printer size={16} strokeWidth={2} />
                              Unlock & Print
                            </span>
                            <span className="flex items-center gap-1.5">
                              <span className="rounded-md bg-white/15 px-2 py-0.5 text-[12px] font-bold">
                                {unlockPricing.displayPrice}
                              </span>
                              {unlockPricing.compareAtPrice && (
                                <span className="text-[11px] font-medium text-white/50 line-through">
                                  {unlockPricing.compareAtPrice}
                                </span>
                              )}
                            </span>
                          </button>
                          <p className="text-center text-[10px] font-medium text-zinc-400">
                            One-time payment · unlimited edits &amp; prints
                          </p>
                          <button
                            type="button"
                            onClick={handleResetSample}
                            className="flex w-full cursor-pointer items-center justify-center gap-1.5 text-[11px] font-medium text-zinc-400 transition-colors hover:text-zinc-700"
                          >
                            <Sparkles size={13} strokeWidth={2} />
                            Reset to sample resume
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* PREVIEW PANEL */}
          <div
            ref={previewPanelRef}
            className={`relative flex min-h-0 flex-1 flex-col items-center justify-center overflow-auto bg-[#e8e8ec] p-4 md:p-8 h-full !print:p-0 !print:m-0 print:bg-white print:h-auto print:w-full print:block print:overflow-visible ${activeMobileTab === "preview" ? "flex" : "hidden"} md:flex`}
          >
            {!isSidebarOpen && (
              <button
                type="button"
                onClick={() => setIsSidebarOpen(true)}
                className="resume-app-icon-btn absolute left-4 top-4 z-10 border border-zinc-200/80 bg-white shadow-sm print:hidden"
                title="Open editor (⌘B)"
                aria-label="Open editor"
              >
                <PanelLeftOpen size={16} strokeWidth={2} />
              </button>
            )}

            <motion.div
              id="resume-preview-scale-wrap"
              ref={previewScaleWrapRef}
              className="resume-preview-stack relative mx-auto my-auto print:!m-0 print:!h-auto print:!w-full"
              animate={{
                x: previewFocusTransform.x,
                y: previewFocusTransform.y,
                scale: previewFocusTransform.scale,
              }}
              transition={{
                duration: 0.55,
                ease: [0.22, 1, 0.36, 1],
              }}
              style={{
                width: `${210 * (96 / 25.4) * previewScale}px`,
                height: `${297 * (96 / 25.4) * previewScale}px`,
              }}
            >
              <div
                id="resume-preview-container"
                ref={previewContainerRef}
                className="resume-a4-frame absolute left-0 top-0 origin-top-left overflow-hidden bg-white shadow-[0_8px_40px_-8px_rgba(0,0,0,0.18)] ring-1 ring-zinc-900/5 print:static print:!transform-none print:overflow-visible print:shadow-none print:ring-0 !print:m-0 !print:p-0 !print:h-auto"
                style={{
                  width: "210mm",
                  height: "297mm",
                  transform: `scale(${previewScale})`,
                }}
              >
                <div
                  className={cn(
                    "h-full w-full",
                    !verifiedPaid &&
                      "pointer-events-none select-none [filter:blur(7px)] print:!blur-0",
                  )}
                  aria-hidden={!verifiedPaid}
                >
                  <ResumeTemplate
                    data={resumeData}
                    isPaid={verifiedPaid}
                    forwardedRef={resumeRef}
                  />
                </div>

                {!verifiedPaid && (
                  <div
                    id="payment-lock-overlay"
                    className="resume-lock-overlay print:hidden"
                  >
                    <div className="resume-lock-card">
                      <span className="resume-lock-badge">
                        <Lock size={15} strokeWidth={2.4} />
                      </span>
                      <h3 className="resume-lock-title">
                        Unlock your resume
                      </h3>
                      <p className="resume-lock-sub">
                        Buy once to remove the blur and print or download a
                        clean, watermark-free PDF — unlimited edits and prints,
                        forever.
                      </p>
                      <button
                        type="button"
                        onClick={startCheckout}
                        className="resume-lock-cta"
                      >
                        <Sparkles size={16} strokeWidth={2.2} />
                        <span>Unlock &amp; download</span>
                        <span className="resume-lock-price">
                          {unlockPricing.displayPrice}
                        </span>
                        {unlockPricing.compareAtPrice && (
                          <span className="resume-lock-compare">
                            {unlockPricing.compareAtPrice}
                          </span>
                        )}
                      </button>
                      <p className="resume-lock-note">
                        Secure checkout · One-time payment
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        </div>

        {/* Mobile Edit / Preview dock — in layout flow, never overlays content */}
        <nav
          className="resume-mobile-dock md:hidden shrink-0 border-t border-zinc-200/80 bg-white px-4 py-2.5 print:hidden"
          aria-label="Edit or preview resume"
        >
          <div className="mx-auto flex w-fit items-center gap-1 rounded-2xl bg-zinc-100/80 p-1">
            {(
              [
                { id: "editor", label: "Edit", icon: SquarePen },
                { id: "preview", label: "Preview", icon: Eye },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const isActive = activeMobileTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveMobileTab(tab.id)}
                  aria-pressed={isActive}
                  className={`relative flex h-10 flex-1 cursor-pointer items-center justify-center rounded-xl px-5 outline-none transition-colors sm:px-6 ${
                    isActive ? "text-white" : "text-zinc-500 hover:text-zinc-800"
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="mobileTabPill"
                      className="absolute inset-0 rounded-xl bg-zinc-900"
                      transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-1.5 text-[13px] font-semibold tracking-tight">
                    <Icon size={16} strokeWidth={2} />
                    {tab.label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    </>
  );
}

export default ResumeBuilderClient;
