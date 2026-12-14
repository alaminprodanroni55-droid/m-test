// components/admin/PagesTab.tsx
// This client component is the Page Manager: a single admin surface for
// editing static page content (About, Contact, FAQ, Privacy, Terms, and Refund).
// About page copy is stored in the StoreSetting.aboutPageConfig JSON column,
// the FAQ page header in StoreSetting.faqPageConfig, Contact display copy in
// StoreSetting.contactPageConfig, the Privacy policy in
// StoreSetting.privacyPageConfig, and the Terms policy in
// StoreSetting.termsPageConfig (both with header plus flexible sections);
// fields
// left empty fall back to the locale dictionary defaults on the storefront,
// and bn/ar overrides are handled centrally via the Translations tab ("Store
// Sections"). FAQ questions/answers are the same admin-managed `Faq` records
// shown on the storefront /faq page and homepage FAQ section.

"use client";

import React, { useEffect, useState, useMemo } from "react";
import {
  FileText,
  Save,
  Trash2,
  ArrowUp,
  ArrowDown,
  Plus,
  Upload,
  Loader2,
  Info,
  HelpCircle,
  Anchor,
  ShieldCheck,
  Compass,
  Gem,
  Leaf,
  Globe,
  Star,
  Heart,
  Award,
  Feather,
  Layers,
  Crown,
  Recycle,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { useFeedback } from "@/context/FeedbackContext";
import { confirmAction } from "@/lib/confirm";
import { useAdminFaq } from "@/hooks/admin/useAdminFaq";
import type { AboutPillar } from "@/lib/about-page";
import { parseFaqPageConfig } from "@/lib/faq-page";
import { parseContactPageConfig } from "@/lib/contact-page";
import { parsePrivacyPageConfig, type PrivacySection } from "@/lib/privacy-page";
import { parseTermsPageConfig, type TermsSection } from "@/lib/terms-page";
import { parseRefundPageConfig, type RefundSection } from "@/lib/refund-page";
import PageTranslationsPanel, { type PageTranslationModel } from "@/components/admin/PageTranslationsPanel";

const PILLAR_ICONS: Record<string, LucideIcon> = {
  Anchor,
  ShieldCheck,
  Compass,
  Gem,
  Leaf,
  Globe,
  Star,
  Heart,
  Award,
  Feather,
  Layers,
  Crown,
  Recycle,
  Sparkles,
};

const PILLAR_ICON_NAMES = Object.keys(PILLAR_ICONS);

interface ManagedPage {
  id: string;
  label: string;
  enabled: boolean;
}

const MANAGED_PAGES: ManagedPage[] = [
  { id: "about", label: "About Us", enabled: true },
  { id: "contact", label: "Contact", enabled: true },
  { id: "faq", label: "FAQ", enabled: true },
  { id: "privacy", label: "Privacy Policy", enabled: true },
  { id: "terms", label: "Terms of Service", enabled: true },
  { id: "refund", label: "Refund Policy", enabled: true },
];

interface AboutFormState {
  established: string;
  storyTitle: string;
  heroImageUrl: string;
  heroImageAlt: string;
  rootsKicker: string;
  rootsTitle: string;
  rootsP1: string;
  rootsP2: string;
  pillars: AboutPillar[];
}

const EMPTY_ABOUT: AboutFormState = {
  established: "",
  storyTitle: "",
  heroImageUrl: "",
  heroImageAlt: "",
  rootsKicker: "",
  rootsTitle: "",
  rootsP1: "",
  rootsP2: "",
  pillars: [],
};

interface FaqFormState {
  kicker: string;
  title: string;
}

const EMPTY_FAQ: FaqFormState = {
  kicker: "",
  title: "",
};

interface ContactFormState {
  kicker: string;
  title: string;
  atelierHeading: string;
  hoursValue: string;
  formTitle: string;
}

const EMPTY_CONTACT: ContactFormState = {
  kicker: "",
  title: "",
  atelierHeading: "",
  hoursValue: "",
  formTitle: "",
};

interface PrivacyFormState {
  kicker: string;
  title: string;
  sections: PrivacySection[];
}

const EMPTY_PRIVACY: PrivacyFormState = {
  kicker: "",
  title: "",
  sections: [],
};

interface TermsFormState {
  kicker: string;
  title: string;
  sections: TermsSection[];
}

const EMPTY_TERMS: TermsFormState = {
  kicker: "",
  title: "",
  sections: [],
};

interface RefundFormState {
  kicker: string;
  title: string;
  sections: RefundSection[];
}

const EMPTY_REFUND: RefundFormState = {
  kicker: "",
  title: "",
  sections: [],
};

export default function PagesTab() {
  const { showToast, showConfirm } = useFeedback();
  const [activePage, setActivePage] = useState("about");
  const [about, setAbout] = useState<AboutFormState>(EMPTY_ABOUT);
  const [faq, setFaq] = useState<FaqFormState>(EMPTY_FAQ);
  const [contact, setContact] = useState<ContactFormState>(EMPTY_CONTACT);
  const [privacy, setPrivacy] = useState<PrivacyFormState>(EMPTY_PRIVACY);
  const [terms, setTerms] = useState<TermsFormState>(EMPTY_TERMS);
  const [refund, setRefund] = useState<RefundFormState>(EMPTY_REFUND);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingHero, setIsUploadingHero] = useState(false);
  const [translationsOpen, setTranslationsOpen] = useState(false);

  // FAQ Q&A management shares the exact same admin-managed `Faq` records as
  // the dedicated FAQ dashboard tab (and therefore the storefront /faq page
  // and homepage FAQ section).
  const {
    faqList,
    setFaqList,
    isLoadingFaq,
    newFaqQuestion,
    setNewFaqQuestion,
    newFaqAnswer,
    setNewFaqAnswer,
    handleCreateFaq,
    handleDeleteFaq,
  } = useAdminFaq({ active: activePage === "faq" });

  useEffect(() => {
    const loadConfig = async () => {
      try {
        const res = await fetch("/api/admin/settings");
        if (res.ok) {
          const data = await res.json();
          const raw = data.aboutPageConfig;
          let parsed: Record<string, unknown> = {};
          if (typeof raw === "string" && raw.trim()) {
            try {
              parsed = JSON.parse(raw);
            } catch {}
          } else if (raw && typeof raw === "object") {
            parsed = raw as Record<string, unknown>;
          }
          const str = (key: string) => (typeof parsed[key] === "string" ? (parsed[key] as string) : "");
          const pillars = Array.isArray(parsed.pillars)
            ? (parsed.pillars as Record<string, unknown>[]).map((p) => ({
                icon: typeof p.icon === "string" ? p.icon : undefined,
                title: typeof p.title === "string" ? p.title : "",
                body: typeof p.body === "string" ? p.body : "",
              }))
            : [];
          setAbout({
            established: str("established"),
            storyTitle: str("storyTitle"),
            heroImageUrl: str("heroImageUrl"),
            heroImageAlt: str("heroImageAlt"),
            rootsKicker: str("rootsKicker"),
            rootsTitle: str("rootsTitle"),
            rootsP1: str("rootsP1"),
            rootsP2: str("rootsP2"),
            pillars,
          });
          const faqCfg = parseFaqPageConfig(data.faqPageConfig);
          setFaq({ kicker: faqCfg.kicker || "", title: faqCfg.title || "" });
          const contactCfg = parseContactPageConfig(data.contactPageConfig);
          setContact({
            kicker: contactCfg.kicker || "",
            title: contactCfg.title || "",
            atelierHeading: contactCfg.atelierHeading || "",
            hoursValue: contactCfg.hoursValue || "",
            formTitle: contactCfg.formTitle || "",
          });
          const privacyCfg = parsePrivacyPageConfig(data.privacyPageConfig);
          setPrivacy({
            kicker: privacyCfg.kicker || "",
            title: privacyCfg.title || "",
            sections: (privacyCfg.sections || []).map((s) => ({
              title: s.title || "",
              body: s.body || "",
            })),
          });
          const termsCfg = parseTermsPageConfig(data.termsPageConfig);
          setTerms({
            kicker: termsCfg.kicker || "",
            title: termsCfg.title || "",
            sections: (termsCfg.sections || []).map((s) => ({
              title: s.title || "",
              body: s.body || "",
            })),
          });
          const refundCfg = parseRefundPageConfig(data.refundPageConfig);
          setRefund({
            kicker: refundCfg.kicker || "",
            title: refundCfg.title || "",
            sections: (refundCfg.sections || []).map((s) => ({
              title: s.title || "",
              body: s.body || "",
            })),
          });
        }
      } catch {
        showToast("Could not load page content.", "error");
      } finally {
        setIsLoading(false);
      }
    };
    loadConfig();
  }, [showToast]);

  const handleHeroUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingHero(true);
    const formData = new FormData();
    formData.append("file", file);
    formData.append("folder", "about");
    try {
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      if (res.ok) {
        const result = await res.json();
        setAbout((prev) => ({ ...prev, heroImageUrl: result.url }));
        showToast("Hero image uploaded.", "success");
      } else {
        showToast("Image upload failed.", "error");
      }
    } catch {
      showToast("Connection error during image upload.", "error");
    } finally {
      setIsUploadingHero(false);
    }
  };

  const handleAddPillar = () => {
    setAbout((prev) => ({
      ...prev,
      pillars: [...prev.pillars, { icon: "Anchor", title: "New Pillar", body: "" }],
    }));
  };

  const handleDeletePillar = (idx: number) => {
    const label = about.pillars[idx]?.title || `Pillar #${idx + 1}`;
    const remove = () => {
      setAbout((prev) => ({ ...prev, pillars: prev.pillars.filter((_, i) => i !== idx) }));
      showToast(`Pillar "${label}" deleted.`, "info");
    };
    if (showConfirm) {
      showConfirm({
        title: `Delete Pillar: ${label}?`,
        message: "This removes the pillar from the About page. Save to persist the change.",
        onConfirm: remove,
      });
    } else if (confirmAction(`Delete pillar "${label}"?`)) {
      remove();
    }
  };

  const handleMovePillar = (idx: number, direction: "up" | "down") => {
    const targetIdx = direction === "up" ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= about.pillars.length) return;
    setAbout((prev) => {
      const pillars = [...prev.pillars];
      [pillars[idx], pillars[targetIdx]] = [pillars[targetIdx], pillars[idx]];
      return { ...prev, pillars };
    });
  };

  const handleUpdatePillar = (idx: number, field: keyof AboutPillar, value: string) => {
    setAbout((prev) => {
      const pillars = [...prev.pillars];
      pillars[idx] = { ...pillars[idx], [field]: value };
      return { ...prev, pillars };
    });
  };

  const updateFaqField = (field: keyof FaqFormState, value: string) =>
    setFaq((prev) => ({ ...prev, [field]: value }));

  const updateContactField = (field: keyof ContactFormState, value: string) =>
    setContact((prev) => ({ ...prev, [field]: value }));

  const updatePrivacyField = (field: "kicker" | "title", value: string) =>
    setPrivacy((prev) => ({ ...prev, [field]: value }));

  const handleAddPrivacySection = () => {
    setPrivacy((prev) => ({
      ...prev,
      sections: [...prev.sections, { title: "New Section", body: "" }],
    }));
  };

  const handleDeletePrivacySection = (idx: number) => {
    const label = privacy.sections[idx]?.title || `Section #${idx + 1}`;
    const remove = () => {
      setPrivacy((prev) => ({ ...prev, sections: prev.sections.filter((_, i) => i !== idx) }));
      showToast(`Policy section "${label}" deleted.`, "info");
    };
    if (showConfirm) {
      showConfirm({
        title: `Delete Section: ${label}?`,
        message: "This removes the section from the Privacy Policy page. Save to persist the change.",
        onConfirm: remove,
      });
    } else if (confirmAction(`Delete policy section "${label}"?`)) {
      remove();
    }
  };

  const handleMovePrivacySection = (idx: number, direction: "up" | "down") => {
    const targetIdx = direction === "up" ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= privacy.sections.length) return;
    setPrivacy((prev) => {
      const sections = [...prev.sections];
      [sections[idx], sections[targetIdx]] = [sections[targetIdx], sections[idx]];
      return { ...prev, sections };
    });
  };

  const handleUpdatePrivacySection = (idx: number, field: keyof PrivacySection, value: string) => {
    setPrivacy((prev) => {
      const sections = [...prev.sections];
      sections[idx] = { ...sections[idx], [field]: value };
      return { ...prev, sections };
    });
  };

  const updateTermsField = (field: "kicker" | "title", value: string) =>
    setTerms((prev) => ({ ...prev, [field]: value }));

  const handleAddTermsSection = () => {
    setTerms((prev) => ({
      ...prev,
      sections: [...prev.sections, { title: "New Section", body: "" }],
    }));
  };

  const handleDeleteTermsSection = (idx: number) => {
    const label = terms.sections[idx]?.title || `Section #${idx + 1}`;
    const remove = () => {
      setTerms((prev) => ({ ...prev, sections: prev.sections.filter((_, i) => i !== idx) }));
      showToast(`Policy section "${label}" deleted.`, "info");
    };
    if (showConfirm) {
      showConfirm({
        title: `Delete Section: ${label}?`,
        message: "This removes the section from the Terms of Service page. Save to persist the change.",
        onConfirm: remove,
      });
    } else if (confirmAction(`Delete policy section "${label}"?`)) {
      remove();
    }
  };

  const handleMoveTermsSection = (idx: number, direction: "up" | "down") => {
    const targetIdx = direction === "up" ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= terms.sections.length) return;
    setTerms((prev) => {
      const sections = [...prev.sections];
      [sections[idx], sections[targetIdx]] = [sections[targetIdx], sections[idx]];
      return { ...prev, sections };
    });
  };

  const handleUpdateTermsSection = (idx: number, field: keyof TermsSection, value: string) => {
    setTerms((prev) => {
      const sections = [...prev.sections];
      sections[idx] = { ...sections[idx], [field]: value };
      return { ...prev, sections };
    });
  };

  const updateRefundField = (field: "kicker" | "title", value: string) =>
    setRefund((prev) => ({ ...prev, [field]: value }));

  const handleAddRefundSection = () => {
    setRefund((prev) => ({
      ...prev,
      sections: [...prev.sections, { title: "New Section", body: "" }],
    }));
  };

  const handleDeleteRefundSection = (idx: number) => {
    const label = refund.sections[idx]?.title || `Section #${idx + 1}`;
    const remove = () => {
      setRefund((prev) => ({ ...prev, sections: prev.sections.filter((_, i) => i !== idx) }));
      showToast(`Policy section "${label}" deleted.`, "info");
    };
    if (showConfirm) {
      showConfirm({
        title: `Delete Section: ${label}?`,
        message: "This removes the section from the Refund & Return Policy page. Save to persist the change.",
        onConfirm: remove,
      });
    } else if (confirmAction(`Delete policy section "${label}"?`)) {
      remove();
    }
  };

  const handleMoveRefundSection = (idx: number, direction: "up" | "down") => {
    const targetIdx = direction === "up" ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= refund.sections.length) return;
    setRefund((prev) => {
      const sections = [...prev.sections];
      [sections[idx], sections[targetIdx]] = [sections[targetIdx], sections[idx]];
      return { ...prev, sections };
    });
  };

  const handleUpdateRefundSection = (idx: number, field: keyof RefundSection, value: string) => {
    setRefund((prev) => {
      const sections = [...prev.sections];
      sections[idx] = { ...sections[idx], [field]: value };
      return { ...prev, sections };
    });
  };

  // Reorders FAQ Q&A entries optimistically, then persists the full desired
  // ordering via PATCH /api/faq (one transaction server-side).
  const handleMoveFaqItem = async (idx: number, direction: "up" | "down") => {
    const targetIdx = direction === "up" ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= faqList.length) return;
    const next = [...faqList];
    [next[idx], next[targetIdx]] = [next[targetIdx], next[idx]];
    setFaqList(next);
    try {
      const res = await fetch("/api/faq", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: next.map((item, i) => ({ id: item.id, order: i })) }),
      });
      if (!res.ok) showToast("Could not save the new question order.", "error");
    } catch {
      showToast("Connection error while reordering questions.", "error");
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const payload: Record<string, string> = {};
      if (activePage === "about") {
        payload.aboutPageConfig = JSON.stringify({
          established: about.established.trim(),
          storyTitle: about.storyTitle.trim(),
          heroImageUrl: about.heroImageUrl.trim(),
          heroImageAlt: about.heroImageAlt.trim(),
          rootsKicker: about.rootsKicker.trim(),
          rootsTitle: about.rootsTitle.trim(),
          rootsP1: about.rootsP1.trim(),
          rootsP2: about.rootsP2.trim(),
          pillars: about.pillars.map((p) => ({
            icon: p.icon,
            title: (p.title || "").trim(),
            body: (p.body || "").trim(),
          })),
        });
      } else if (activePage === "faq") {
        payload.faqPageConfig = JSON.stringify({
          kicker: faq.kicker.trim(),
          title: faq.title.trim(),
        });
      } else if (activePage === "contact") {
        payload.contactPageConfig = JSON.stringify({
          kicker: contact.kicker.trim(),
          title: contact.title.trim(),
          atelierHeading: contact.atelierHeading.trim(),
          hoursValue: contact.hoursValue.trim(),
          formTitle: contact.formTitle.trim(),
        });
      } else if (activePage === "privacy") {
        payload.privacyPageConfig = JSON.stringify({
          kicker: privacy.kicker.trim(),
          title: privacy.title.trim(),
          sections: privacy.sections.map((s) => ({
            title: (s.title || "").trim(),
            body: (s.body || "").trim(),
          })),
        });
      } else if (activePage === "terms") {
        payload.termsPageConfig = JSON.stringify({
          kicker: terms.kicker.trim(),
          title: terms.title.trim(),
          sections: terms.sections.map((s) => ({
            title: (s.title || "").trim(),
            body: (s.body || "").trim(),
          })),
        });
      } else if (activePage === "refund") {
        payload.refundPageConfig = JSON.stringify({
          kicker: refund.kicker.trim(),
          title: refund.title.trim(),
          sections: refund.sections.map((s) => ({
            title: (s.title || "").trim(),
            body: (s.body || "").trim(),
          })),
        });
      }

      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        showToast("Page content saved. The storefront updates on next load.", "success");
      } else {
        showToast("Failed to save page content.", "error");
      }
    } catch {
      showToast("Connection error while saving page content.", "error");
    } finally {
      setIsSaving(false);
    }
  };

  const updateField = (field: keyof AboutFormState, value: string) =>
    setAbout((prev) => ({ ...prev, [field]: value }));

  // Per-language translation target for the active page. The English base
  // values double as placeholders inside the translations panel, and section
  // arrays (pillars, policy sections) are offered to the panel row by row so
  // overrides stay aligned by index with what the storefront resolvers merge.
  const translationModel: PageTranslationModel | null = (
    {
      about: "aboutPage",
      faq: "faqPage",
      contact: "contactPage",
      privacy: "privacyPage",
      terms: "termsPage",
      refund: "refundPage",
    } as Record<string, PageTranslationModel>
  )[activePage] ?? null;

  const translationBase = useMemo<
    { baseTexts: Record<string, string>; baseSections: { title: string; body: string }[] }
  >(() => {
    const result: { baseTexts: Record<string, string>; baseSections: { title: string; body: string }[] } = {
      baseTexts: {},
      baseSections: [],
    };
    switch (activePage) {
      case "about":
        result.baseTexts = {
          aboutEstablished: about.established,
          aboutStoryTitle: about.storyTitle,
          aboutHeroImageAlt: about.heroImageAlt,
          aboutRootsKicker: about.rootsKicker,
          aboutRootsTitle: about.rootsTitle,
          aboutRootsP1: about.rootsP1,
          aboutRootsP2: about.rootsP2,
        };
        result.baseSections = about.pillars.map((p) => ({ title: p.title || "", body: p.body || "" }));
        break;
      case "faq":
        result.baseTexts = { faqKicker: faq.kicker, faqTitle: faq.title };
        break;
      case "contact":
        result.baseTexts = {
          contactKicker: contact.kicker,
          contactTitle: contact.title,
          contactAtelierHeading: contact.atelierHeading,
          contactHoursValue: contact.hoursValue,
          contactFormTitle: contact.formTitle,
        };
        break;
      case "privacy":
        result.baseTexts = { privacyKicker: privacy.kicker, privacyTitle: privacy.title };
        result.baseSections = privacy.sections.map((s) => ({ title: s.title || "", body: s.body || "" }));
        break;
      case "terms":
        result.baseTexts = { termsKicker: terms.kicker, termsTitle: terms.title };
        result.baseSections = terms.sections.map((s) => ({ title: s.title || "", body: s.body || "" }));
        break;
      case "refund":
        result.baseTexts = { refundKicker: refund.kicker, refundTitle: refund.title };
        result.baseSections = refund.sections.map((s) => ({ title: s.title || "", body: s.body || "" }));
        break;
    }
    return result;
  }, [activePage, about, faq, contact, privacy, terms, refund]);

  const labelClass = "block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1.5";
  const inputClass =
    "w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl p-3.5 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)] font-light leading-relaxed";

  return (
    <div className="bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl p-6 md:p-8 shadow-sm text-left animate-fadein font-sans space-y-6 select-none">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border)]/40 pb-5">
        <div>
          <span className="text-[8px] uppercase tracking-[0.25em] text-[var(--gold)] font-bold block mb-0.5 flex items-center gap-1">
            <FileText size={11} className="text-[var(--gold)] animate-pulse" />
            Static Page Content Studio
          </span>
          <h3 className="font-serif text-lg text-[var(--text)] font-semibold flex items-center gap-2">
            <FileText size={18} className="text-[var(--gold)]" />
            Page Manager
          </h3>
          <p className="text-xs text-[var(--muted)] font-light mt-1">
            Edit storefront page copy, imagery, and structured sections without touching code.
            Leave any field empty to keep the built-in default copy.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setTranslationsOpen((prev) => !prev)}
            disabled={isLoading}
            className="px-5 py-2.5 border border-[var(--gold)] text-[var(--gold)] hover:bg-[var(--gold)]/10 text-[10px] font-bold uppercase tracking-widest rounded-xl transition-all cursor-pointer disabled:opacity-50 flex items-center gap-2"
          >
            <Globe size={13} /> Content Translations
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving || isLoading}
            className="px-6 py-2.5 bg-[var(--gold)] text-black hover:bg-white text-[10px] font-bold uppercase tracking-widest rounded-xl transition-all cursor-pointer disabled:opacity-50 shadow-md active:scale-95 border border-transparent hover:border-[var(--gold)] flex items-center gap-2"
          >
            {isSaving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
            {isSaving ? "Saving..." : "Save Page Content"}
          </button>
        </div>
      </div>

      {translationModel && translationsOpen && (
        <PageTranslationsPanel
          open={translationsOpen}
          onClose={() => setTranslationsOpen(false)}
          model={translationModel}
          baseTexts={translationBase.baseTexts}
          baseSections={translationBase.baseSections}
        />
      )}

      <div className="flex flex-wrap gap-2">
        {MANAGED_PAGES.map((page) => (
          <button
            key={page.id}
            type="button"
            disabled={!page.enabled}
            onClick={() => setActivePage(page.id)}
            className={`px-4 py-2 text-[9px] font-bold uppercase tracking-wider rounded-xl border transition-all ${
              activePage === page.id
                ? "bg-[var(--gold)]/15 text-[var(--gold)] border-[var(--gold)]/40"
                : "bg-[var(--bg)] text-[var(--text)]/70 border-[var(--border)] hover:text-[var(--gold)] hover:border-[var(--gold)]/30"
            } ${!page.enabled ? "opacity-40 cursor-not-allowed" : "cursor-pointer"}`}
          >
            {page.label}
            {!page.enabled && " (Soon)"}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="flex items-center gap-2 text-xs text-[var(--muted)] py-8 justify-center">
          <Loader2 size={14} className="animate-spin" /> Loading page content...
        </div>
      ) : (
        activePage === "about" ? (
          <div className="space-y-6">
            <div className="flex items-start gap-2 bg-[var(--gold)]/5 border border-[var(--gold)]/20 rounded-xl p-3.5">
              <Info size={14} className="text-[var(--gold)] shrink-0 mt-0.5" />
              <p className="text-[11px] text-[var(--muted)] font-light leading-relaxed">
                English copy is edited here. Bengali and Arabic overrides for every field
                (including pillar titles and bodies) are managed in the
                <span className="text-[var(--gold)] font-semibold"> Translations &rarr; Store Sections </span>
                editor. The hero image falls back to the designed default artwork when cleared.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className={labelClass}>Established Kicker (top badge)</label>
                <input
                  type="text"
                  value={about.established}
                  onChange={(e) => updateField("established", e.target.value)}
                  placeholder="Established 1994"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Story Headline {"({brand} = store name)"}</label>
                <input
                  type="text"
                  value={about.storyTitle}
                  onChange={(e) => updateField("storyTitle", e.target.value)}
                  placeholder="The {brand} Story"
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
              <div>
                <label className={labelClass}>Hero Image</label>
                <div className="flex items-center gap-3">
                  {about.heroImageUrl ? (
                    <img
                      src={about.heroImageUrl}
                      alt="About hero preview"
                      className="h-16 w-16 rounded-xl object-cover border border-[var(--border)]"
                    />
                  ) : (
                    <div className="h-16 w-16 rounded-xl border border-dashed border-[var(--border)] flex items-center justify-center text-[var(--muted)]">
                      <FileText size={16} />
                    </div>
                  )}
                  <label
                    className={`px-4 py-2.5 bg-[var(--bg)] hover:bg-[var(--gold)] text-[var(--gold)] hover:text-black border border-[var(--gold)]/40 text-[9px] font-bold uppercase tracking-wider rounded-xl transition-all cursor-pointer active:scale-95 shadow-sm flex items-center gap-1.5 ${
                      isUploadingHero ? "opacity-60 pointer-events-none" : ""
                    }`}
                  >
                    {isUploadingHero ? <Loader2 size={13} className="animate-spin" /> : <Upload size={13} />}
                    {isUploadingHero ? "Uploading..." : "Upload Image"}
                    <input type="file" accept="image/*" onChange={handleHeroUpload} className="hidden" />
                  </label>
                  {about.heroImageUrl && (
                    <button
                      type="button"
                      onClick={() => updateField("heroImageUrl", "")}
                      className="text-[9px] uppercase tracking-wider text-[var(--muted)] hover:text-red-500 font-bold cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
              <div>
                <label className={labelClass}>Hero Image Alt Text</label>
                <input
                  type="text"
                  value={about.heroImageAlt}
                  onChange={(e) => updateField("heroImageAlt", e.target.value)}
                  placeholder="Artisanal Workshop"
                  className={inputClass}
                />
              </div>
            </div>

            <div className="border-t border-[var(--border)]/40 pt-5 space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className={labelClass}>Roots Kicker</label>
                  <input
                    type="text"
                    value={about.rootsKicker}
                    onChange={(e) => updateField("rootsKicker", e.target.value)}
                    placeholder="Artisanal Roots"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Roots Section Title</label>
                  <input
                    type="text"
                    value={about.rootsTitle}
                    onChange={(e) => updateField("rootsTitle", e.target.value)}
                    placeholder="Crafting Timeless Heritage In Every Single Stitch"
                    className={inputClass}
                  />
                </div>
              </div>
              <div>
                <label className={labelClass}>Roots Paragraph 1</label>
                <textarea
                  rows={4}
                  value={about.rootsP1}
                  onChange={(e) => updateField("rootsP1", e.target.value)}
                  placeholder="{brand} was founded on the philosophy that true luxury lies in patience..."
                  className={`${inputClass} resize-none`}
                />
              </div>
              <div>
                <label className={labelClass}>Roots Paragraph 2</label>
                <textarea
                  rows={3}
                  value={about.rootsP2}
                  onChange={(e) => updateField("rootsP2", e.target.value)}
                  placeholder="We do not believe in seasons or temporary fashion trends..."
                  className={`${inputClass} resize-none`}
                />
              </div>
            </div>

            <div className="border-t border-[var(--border)]/40 pt-5">
              <div className="flex items-center justify-between mb-3 gap-3">
                <div>
                  <label className={labelClass + " mb-0"}>Brand Pillars</label>
                  <p className="text-[10px] text-[var(--muted)] font-light">
                    Add, remove, reorder, or retitle the value pillars band. An empty list keeps the three default pillars.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAddPillar}
                  className="px-4 py-2.5 bg-[var(--bg)] hover:bg-[var(--gold)] text-[var(--gold)] hover:text-black border border-[var(--gold)]/40 text-[9px] font-bold uppercase tracking-wider rounded-xl transition-all cursor-pointer active:scale-95 shadow-sm flex items-center gap-1.5 shrink-0"
                >
                  <Plus size={13} /> Add Pillar
                </button>
              </div>

              {about.pillars.length === 0 ? (
                <p className="text-[11px] text-[var(--muted)] font-light italic py-3">
                  No custom pillars configured — the storefront shows the three designed defaults.
                </p>
              ) : (
                <div className="space-y-4">
                  {about.pillars.map((pillar, idx) => {
                    const IconComponent = PILLAR_ICONS[pillar.icon || "Anchor"] || Anchor;
                    return (
                      <div
                        key={idx}
                        className="bg-[var(--bg)] border border-[var(--border)] rounded-2xl p-4 space-y-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-2 text-[10px] uppercase tracking-wider text-[var(--muted)] font-bold">
                            <IconComponent size={13} className="text-[var(--gold)]" />
                            Pillar {idx + 1}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleMovePillar(idx, "up")}
                              disabled={idx === 0}
                              className="p-1.5 rounded-lg border border-[var(--border)] text-[var(--muted)] hover:text-[var(--gold)] hover:border-[var(--gold)]/40 disabled:opacity-30 cursor-pointer transition-all"
                              aria-label="Move pillar up"
                            >
                              <ArrowUp size={12} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMovePillar(idx, "down")}
                              disabled={idx === about.pillars.length - 1}
                              className="p-1.5 rounded-lg border border-[var(--border)] text-[var(--muted)] hover:text-[var(--gold)] hover:border-[var(--gold)]/40 disabled:opacity-30 cursor-pointer transition-all"
                              aria-label="Move pillar down"
                            >
                              <ArrowDown size={12} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeletePillar(idx)}
                              className="p-1.5 rounded-lg border border-[var(--border)] text-[var(--muted)] hover:text-red-500 hover:border-red-500/40 cursor-pointer transition-all"
                              aria-label="Delete pillar"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                          <div>
                            <label className={labelClass}>Icon</label>
                            <select
                              value={pillar.icon || "Anchor"}
                              onChange={(e) => handleUpdatePillar(idx, "icon", e.target.value)}
                              className={inputClass + " cursor-pointer"}
                            >
                              {PILLAR_ICON_NAMES.map((name) => (
                                <option key={name} value={name}>
                                  {name}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className={labelClass}>Title</label>
                            <input
                              type="text"
                              value={pillar.title || ""}
                              onChange={(e) => handleUpdatePillar(idx, "title", e.target.value)}
                              placeholder="Sustainable Heritage"
                              className={inputClass}
                            />
                          </div>
                          <div className="md:col-span-1">
                            <label className={labelClass}>Body</label>
                            <textarea
                              rows={2}
                              value={pillar.body || ""}
                              onChange={(e) => handleUpdatePillar(idx, "body", e.target.value)}
                              placeholder="We preserve age-old artisanal crafting techniques..."
                              className={`${inputClass} resize-none`}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        ) : activePage === "contact" ? (
          <div className="space-y-6">
            <div className="flex items-start gap-2 bg-[var(--gold)]/5 border border-[var(--gold)]/20 rounded-xl p-3.5">
              <Info size={14} className="text-[var(--gold)] shrink-0 mt-0.5" />
              <p className="text-[11px] text-[var(--muted)] font-light leading-relaxed">
                The concierge email, phone, and address come from the store settings (edit them in the
                <span className="text-[var(--gold)] font-semibold"> Settings </span>
                tab). Bengali and Arabic overrides for every field below are managed in the
                <span className="text-[var(--gold)] font-semibold"> Translations &rarr; Contact Page </span>
                editor. Leave any field empty to keep the built-in default copy.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className={labelClass}>Contact Kicker (top badge)</label>
                <input
                  type="text"
                  value={contact.kicker}
                  onChange={(e) => updateContactField("kicker", e.target.value)}
                  placeholder="Client Services & Support"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Contact Page Title</label>
                <input
                  type="text"
                  value={contact.title}
                  onChange={(e) => updateContactField("title", e.target.value)}
                  placeholder="Boutique Correspondence"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Info Card Heading {"({store} = store name)"}</label>
                <input
                  type="text"
                  value={contact.atelierHeading}
                  onChange={(e) => updateContactField("atelierHeading", e.target.value)}
                  placeholder="{store} Atelier"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Concierge Hours</label>
                <input
                  type="text"
                  value={contact.hoursValue}
                  onChange={(e) => updateContactField("hoursValue", e.target.value)}
                  placeholder="Mon – Fri: 9:00 AM – 6:00 PM EST"
                  className={inputClass}
                />
              </div>
              <div className="md:col-span-2">
                <label className={labelClass}>Form Heading</label>
                <input
                  type="text"
                  value={contact.formTitle}
                  onChange={(e) => updateContactField("formTitle", e.target.value)}
                  placeholder="Send Private Correspondence"
                  className={inputClass}
                />
              </div>
            </div>
          </div>
        ) : activePage === "privacy" ? (
          <div className="space-y-6">
            <div className="flex items-start gap-2 bg-[var(--gold)]/5 border border-[var(--gold)]/20 rounded-xl p-3.5">
              <Info size={14} className="text-[var(--gold)] shrink-0 mt-0.5" />
              <p className="text-[11px] text-[var(--muted)] font-light leading-relaxed">
                Edit the policy header and its sections here. Section bodies support the
                <span className="text-[var(--gold)] font-semibold"> {"{brand}"} </span>
                and
                <span className="text-[var(--gold)] font-semibold"> {"{email}"} </span>
                placeholders ({'{email}'} renders as a mailto link using the store support email). Bengali and Arabic
                overrides for every field are managed in the
                <span className="text-[var(--gold)] font-semibold"> Translations &rarr; Privacy Page </span>
                editor. Leave everything empty to keep the built-in default policy.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className={labelClass}>Privacy Kicker (top badge)</label>
                <input
                  type="text"
                  value={privacy.kicker}
                  onChange={(e) => updatePrivacyField("kicker", e.target.value)}
                  placeholder="Privacy & Compliance Directory"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Privacy Page Title</label>
                <input
                  type="text"
                  value={privacy.title}
                  onChange={(e) => updatePrivacyField("title", e.target.value)}
                  placeholder="Privacy Policy"
                  className={inputClass}
                />
              </div>
            </div>

            <div className="border-t border-[var(--border)]/40 pt-5">
              <div className="flex items-center justify-between mb-3 gap-3">
                <div>
                  <label className={labelClass + " mb-0"}>Policy Sections</label>
                  <p className="text-[10px] text-[var(--muted)] font-light">
                    Add, remove, reorder, or rewrite the numbered policy sections. An empty list keeps the four designed default sections.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAddPrivacySection}
                  className="px-4 py-2.5 bg-[var(--bg)] hover:bg-[var(--gold)] text-[var(--gold)] hover:text-black border border-[var(--gold)]/40 text-[9px] font-bold uppercase tracking-wider rounded-xl transition-all cursor-pointer active:scale-95 shadow-sm flex items-center gap-1.5 shrink-0"
                >
                  <Plus size={13} /> Add Section
                </button>
              </div>

              {privacy.sections.length === 0 ? (
                <p className="text-[11px] text-[var(--muted)] font-light italic py-3">
                  No custom sections configured — the storefront shows the four designed default policy sections.
                </p>
              ) : (
                <div className="space-y-4">
                  {privacy.sections.map((section, idx) => (
                    <div
                      key={idx}
                      className="bg-[var(--bg)] border border-[var(--border)] rounded-2xl p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] uppercase tracking-wider text-[var(--muted)] font-bold">
                          Section {idx + 1}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleMovePrivacySection(idx, "up")}
                            disabled={idx === 0}
                            className="p-1.5 rounded-lg border border-[var(--border)] text-[var(--muted)] hover:text-[var(--gold)] hover:border-[var(--gold)]/40 disabled:opacity-30 cursor-pointer transition-all"
                            aria-label="Move section up"
                          >
                            <ArrowUp size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMovePrivacySection(idx, "down")}
                            disabled={idx === privacy.sections.length - 1}
                            className="p-1.5 rounded-lg border border-[var(--border)] text-[var(--muted)] hover:text-[var(--gold)] hover:border-[var(--gold)]/40 disabled:opacity-30 cursor-pointer transition-all"
                            aria-label="Move section down"
                          >
                            <ArrowDown size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeletePrivacySection(idx)}
                            className="p-1.5 rounded-lg border border-[var(--border)] text-[var(--muted)] hover:text-red-500 hover:border-red-500/40 cursor-pointer transition-all"
                            aria-label="Delete section"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className={labelClass}>Title</label>
                        <input
                          type="text"
                          value={section.title || ""}
                          onChange={(e) => handleUpdatePrivacySection(idx, "title", e.target.value)}
                          placeholder="1. Information Collection"
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>Body</label>
                        <textarea
                          rows={4}
                          value={section.body || ""}
                          onChange={(e) => handleUpdatePrivacySection(idx, "body", e.target.value)}
                          placeholder="We collect personal details such as your name, email address..."
                          className={`${inputClass} resize-none`}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : activePage === "terms" ? (
          <div className="space-y-6">
            <div className="flex items-start gap-2 bg-[var(--gold)]/5 border border-[var(--gold)]/20 rounded-xl p-3.5">
              <Info size={14} className="text-[var(--gold)] shrink-0 mt-0.5" />
              <p className="text-[11px] text-[var(--muted)] font-light leading-relaxed">
                Edit the policy header and its sections here. Section bodies support the
                <span className="text-[var(--gold)] font-semibold"> {"{brand}"} </span>
                and
                <span className="text-[var(--gold)] font-semibold"> {"{currency}"} </span>
                placeholders. Bengali and Arabic overrides for every field are managed in the
                <span className="text-[var(--gold)] font-semibold"> Translations &rarr; Terms Page </span>
                editor. Leave everything empty to keep the built-in default policy.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className={labelClass}>Terms Kicker (top badge)</label>
                <input
                  type="text"
                  value={terms.kicker}
                  onChange={(e) => updateTermsField("kicker", e.target.value)}
                  placeholder="Legal Directory"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Terms Page Title</label>
                <input
                  type="text"
                  value={terms.title}
                  onChange={(e) => updateTermsField("title", e.target.value)}
                  placeholder="Terms of Service"
                  className={inputClass}
                />
              </div>
            </div>

            <div className="border-t border-[var(--border)]/40 pt-5">
              <div className="flex items-center justify-between mb-3 gap-3">
                <div>
                  <label className={labelClass + " mb-0"}>Policy Sections</label>
                  <p className="text-[10px] text-[var(--muted)] font-light">
                    Add, remove, reorder, or rewrite the numbered policy sections. An empty list keeps the five designed default sections.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAddTermsSection}
                  className="px-4 py-2.5 bg-[var(--bg)] hover:bg-[var(--gold)] text-[var(--gold)] hover:text-black border border-[var(--gold)]/40 text-[9px] font-bold uppercase tracking-wider rounded-xl transition-all cursor-pointer active:scale-95 shadow-sm flex items-center gap-1.5 shrink-0"
                >
                  <Plus size={13} /> Add Section
                </button>
              </div>

              {terms.sections.length === 0 ? (
                <p className="text-[11px] text-[var(--muted)] font-light italic py-3">
                  No custom sections configured — the storefront shows the five designed default policy sections.
                </p>
              ) : (
                <div className="space-y-4">
                  {terms.sections.map((section, idx) => (
                    <div
                      key={idx}
                      className="bg-[var(--bg)] border border-[var(--border)] rounded-2xl p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] uppercase tracking-wider text-[var(--muted)] font-bold">
                          Section {idx + 1}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleMoveTermsSection(idx, "up")}
                            disabled={idx === 0}
                            className="p-1.5 rounded-lg border border-[var(--border)] text-[var(--muted)] hover:text-[var(--gold)] hover:border-[var(--gold)]/40 disabled:opacity-30 cursor-pointer transition-all"
                            aria-label="Move section up"
                          >
                            <ArrowUp size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveTermsSection(idx, "down")}
                            disabled={idx === terms.sections.length - 1}
                            className="p-1.5 rounded-lg border border-[var(--border)] text-[var(--muted)] hover:text-[var(--gold)] hover:border-[var(--gold)]/40 disabled:opacity-30 cursor-pointer transition-all"
                            aria-label="Move section down"
                          >
                            <ArrowDown size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteTermsSection(idx)}
                            className="p-1.5 rounded-lg border border-[var(--border)] text-[var(--muted)] hover:text-red-500 hover:border-red-500/40 cursor-pointer transition-all"
                            aria-label="Delete section"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className={labelClass}>Title</label>
                        <input
                          type="text"
                          value={section.title || ""}
                          onChange={(e) => handleUpdateTermsSection(idx, "title", e.target.value)}
                          placeholder="1. General Overview"
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>Body</label>
                        <textarea
                          rows={4}
                          value={section.body || ""}
                          onChange={(e) => handleUpdateTermsSection(idx, "body", e.target.value)}
                          placeholder="Welcome to {brand}. By accessing or purchasing from our private directory..."
                          className={`${inputClass} resize-none`}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : activePage === "refund" ? (
          <div className="space-y-6">
            <div className="flex items-start gap-2 bg-[var(--gold)]/5 border border-[var(--gold)]/20 rounded-xl p-3.5">
              <Info size={14} className="text-[var(--gold)] shrink-0 mt-0.5" />
              <p className="text-[11px] text-[var(--muted)] font-light leading-relaxed">
                Edit the refund policy header and its sections here. Section bodies support the
                <span className="text-[var(--gold)] font-semibold"> {"{brand}"} </span>,
                <span className="text-[var(--gold)] font-semibold"> {"{currency}"} </span>
                and
                <span className="text-[var(--gold)] font-semibold"> {"{email}"} </span>
                placeholders ({'{email}'} renders as a mailto link using the store support email). Bengali and Arabic
                overrides for every field are managed in the
                <span className="text-[var(--gold)] font-semibold"> Translations &rarr; Refund Page </span>
                editor. Leave everything empty to keep the built-in default policy.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className={labelClass}>Refund Kicker (top badge)</label>
                <input
                  type="text"
                  value={refund.kicker}
                  onChange={(e) => updateRefundField("kicker", e.target.value)}
                  placeholder="Concierge Care"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Refund Page Title</label>
                <input
                  type="text"
                  value={refund.title}
                  onChange={(e) => updateRefundField("title", e.target.value)}
                  placeholder="Refund & Return Policy"
                  className={inputClass}
                />
              </div>
            </div>

            <div className="border-t border-[var(--border)]/40 pt-5">
              <div className="flex items-center justify-between mb-3 gap-3">
                <div>
                  <label className={labelClass + " mb-0"}>Policy Sections</label>
                  <p className="text-[10px] text-[var(--muted)] font-light">
                    Add, remove, reorder, or rewrite the numbered policy sections. An empty list keeps the four designed default sections.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAddRefundSection}
                  className="px-4 py-2.5 bg-[var(--bg)] hover:bg-[var(--gold)] text-[var(--gold)] hover:text-black border border-[var(--gold)]/40 text-[9px] font-bold uppercase tracking-wider rounded-xl transition-all cursor-pointer active:scale-95 shadow-sm flex items-center gap-1.5 shrink-0"
                >
                  <Plus size={13} /> Add Section
                </button>
              </div>

              {refund.sections.length === 0 ? (
                <p className="text-[11px] text-[var(--muted)] font-light italic py-3">
                  No custom sections configured — the storefront shows the four designed default policy sections.
                </p>
              ) : (
                <div className="space-y-4">
                  {refund.sections.map((section, idx) => (
                    <div
                      key={idx}
                      className="bg-[var(--bg)] border border-[var(--border)] rounded-2xl p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] uppercase tracking-wider text-[var(--muted)] font-bold">
                          Section {idx + 1}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleMoveRefundSection(idx, "up")}
                            disabled={idx === 0}
                            className="p-1.5 rounded-lg border border-[var(--border)] text-[var(--muted)] hover:text-[var(--gold)] hover:border-[var(--gold)]/40 disabled:opacity-30 cursor-pointer transition-all"
                            aria-label="Move section up"
                          >
                            <ArrowUp size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveRefundSection(idx, "down")}
                            disabled={idx === refund.sections.length - 1}
                            className="p-1.5 rounded-lg border border-[var(--border)] text-[var(--muted)] hover:text-[var(--gold)] hover:border-[var(--gold)]/40 disabled:opacity-30 cursor-pointer transition-all"
                            aria-label="Move section down"
                          >
                            <ArrowDown size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteRefundSection(idx)}
                            className="p-1.5 rounded-lg border border-[var(--border)] text-[var(--muted)] hover:text-red-500 hover:border-red-500/40 cursor-pointer transition-all"
                            aria-label="Delete section"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className={labelClass}>Title</label>
                        <input
                          type="text"
                          value={section.title || ""}
                          onChange={(e) => handleUpdateRefundSection(idx, "title", e.target.value)}
                          placeholder="1. 14-Day Complimentary Returns"
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>Body</label>
                        <textarea
                          rows={4}
                          value={section.body || ""}
                          onChange={(e) => handleUpdateRefundSection(idx, "body", e.target.value)}
                          placeholder="{brand} offers complimentary return shipping within 14 days..."
                          className={`${inputClass} resize-none`}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : activePage === "faq" ? (
          <div className="space-y-6">
            <div className="flex items-start gap-2 bg-[var(--gold)]/5 border border-[var(--gold)]/20 rounded-xl p-3.5">
              <Info size={14} className="text-[var(--gold)] shrink-0 mt-0.5" />
              <p className="text-[11px] text-[var(--muted)] font-light leading-relaxed">
                The questions and answers below are the same admin-managed entries shown on the storefront
                <span className="text-[var(--gold)] font-semibold"> /faq page </span>
                and the homepage FAQ section. Bengali and Arabic overrides for the header are managed in the
                <span className="text-[var(--gold)] font-semibold"> Translations &rarr; FAQ Page </span>
                editor, and per-question translations in
                <span className="text-[var(--gold)] font-semibold"> Translations &rarr; FAQ</span>.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className={labelClass}>FAQ Kicker (top badge)</label>
                <input
                  type="text"
                  value={faq.kicker}
                  onChange={(e) => updateFaqField("kicker", e.target.value)}
                  placeholder="Frequently Asked Questions"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>FAQ Page Title</label>
                <input
                  type="text"
                  value={faq.title}
                  onChange={(e) => updateFaqField("title", e.target.value)}
                  placeholder="Care & Support Directory"
                  className={inputClass}
                />
              </div>
            </div>

            <div className="border-t border-[var(--border)]/40 pt-5">
              <div className="mb-3">
                <label className={labelClass + " mb-0"}>Questions & Answers</label>
                <p className="text-[10px] text-[var(--muted)] font-light">
                  Published live to the /faq page and the homepage FAQ section. Reorder with the arrows.
                </p>
              </div>

              <form onSubmit={handleCreateFaq} className="bg-[var(--bg)] border border-[var(--border)] rounded-2xl p-4 space-y-3 mb-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className={labelClass}>Question</label>
                    <input
                      type="text"
                      required
                      value={newFaqQuestion}
                      onChange={(e) => setNewFaqQuestion(e.target.value)}
                      placeholder="e.g., What are your shipping options?"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Answer</label>
                    <textarea
                      rows={2}
                      required
                      value={newFaqAnswer}
                      onChange={(e) => setNewFaqAnswer(e.target.value)}
                      placeholder="Provide the full answer..."
                      className={`${inputClass} resize-none`}
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="px-4 py-2.5 bg-[var(--bg)] hover:bg-[var(--gold)] text-[var(--gold)] hover:text-black border border-[var(--gold)]/40 text-[9px] font-bold uppercase tracking-wider rounded-xl transition-all cursor-pointer active:scale-95 shadow-sm flex items-center gap-1.5"
                >
                  <Plus size={13} /> Add Question
                </button>
              </form>

              {isLoadingFaq ? (
                <div className="flex items-center gap-2 text-xs text-[var(--muted)] py-6 justify-center">
                  <Loader2 size={14} className="animate-spin" /> Loading questions...
                </div>
              ) : faqList.length === 0 ? (
                <p className="text-[11px] text-[var(--muted)] font-light italic py-3">
                  No questions configured yet — the storefront /faq page shows its empty state until one is added.
                </p>
              ) : (
                <div className="space-y-3">
                  {faqList.map((item, idx) => (
                    <div
                      key={item.id}
                      className="bg-[var(--bg)] border border-[var(--border)] rounded-2xl p-4 flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <span className="flex items-center gap-2 text-[10px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1">
                          <HelpCircle size={13} className="text-[var(--gold)]" />
                          Question {idx + 1}
                        </span>
                        <p className="text-xs text-[var(--text)] font-semibold leading-snug break-words">{item.question}</p>
                        <p className="text-[11px] text-[var(--muted)] font-light leading-relaxed mt-1 break-words">{item.answer}</p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => void handleMoveFaqItem(idx, "up")}
                          disabled={idx === 0}
                          className="p-1.5 rounded-lg border border-[var(--border)] text-[var(--muted)] hover:text-[var(--gold)] hover:border-[var(--gold)]/40 disabled:opacity-30 cursor-pointer transition-all"
                          aria-label="Move question up"
                        >
                          <ArrowUp size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleMoveFaqItem(idx, "down")}
                          disabled={idx === faqList.length - 1}
                          className="p-1.5 rounded-lg border border-[var(--border)] text-[var(--muted)] hover:text-[var(--gold)] hover:border-[var(--gold)]/40 disabled:opacity-30 cursor-pointer transition-all"
                          aria-label="Move question down"
                        >
                          <ArrowDown size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteFaq(item.id)}
                          className="p-1.5 rounded-lg border border-[var(--border)] text-[var(--muted)] hover:text-red-500 hover:border-red-500/40 cursor-pointer transition-all"
                          aria-label="Delete question"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : null
      )}
    </div>
  );
}
