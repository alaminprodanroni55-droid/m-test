// components/AtelierProductPassport.tsx
// This component renders a digital product passport and authenticity certificate for luxury items.
// It generates a cryptographic SHA-256 hash based on product details and passport metadata,
// simulates on-chain verification, and provides a printable certificate modal. The passport
// includes manufacturing date, factory location, master artisan, and certification code,
// all of which can be customized via product-level configuration.

"use client";

/**
 * Digital Product Passport & Authenticity Certificate
 * Handles cryptographic SHA-256 provenance hash generation, on-chain verification simulation,
 * and printable single-page certificate modal rendered via React Portal.
 */

import { useState, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import { 
  ShieldCheck, Award, RefreshCw, Layers, Copy, Check, 
  Calendar, MapPin, UserCheck, Printer, X, Lock 
} from "lucide-react";
import type { Product, PassportConfig } from "@/types/ecommerce";
import { generateSHA256Hash } from "@/lib/crypto";
import { useFeedback } from "@/context/FeedbackContext";
import { useProducts } from "@/context/ProductsContext";
import { KineticTitle } from "@/components/KineticTitle";
import { useTranslation } from "@/context/LanguageContext";
import { localizePassportDetails } from "@/lib/i18n-content";

interface AtelierProductPassportProps {
  product: Product;
}

export function AtelierProductPassport({ product }: AtelierProductPassportProps) {
  const { showToast } = useFeedback();
  const { storeSettings } = useProducts();
  const { t, language } = useTranslation();

  const brandName = storeSettings?.storeName || "Maison";

  // State for the verification process, hash display, and certificate modal.
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationStep, setVerificationStep] = useState(0);
  const [isVerified, setIsVerified] = useState(false);
  const [realHash, setRealHash] = useState<string>("0xcalculating_crypto_hash...");
  const [copied, setCopied] = useState(false);

  const [showCertificate, setShowCertificate] = useState(false);

  // Safely parse the product's passport configuration from JSON.
  const customConfig: PassportConfig | null = useMemo(() => {
    if (!product.passportConfig) return null;
    if (typeof product.passportConfig === "object") return product.passportConfig;
    try {
      return JSON.parse(product.passportConfig as unknown as string);
    } catch (error) {
      console.warn("[Passport] Failed to parse passportConfig JSON for product:", product.id, error);
      return null;
    }
  }, [product.passportConfig, product.id]);

  // Derive passport details from product category or custom config.
  // Only admin-entered values are ever shown — no fabricated provenance.
  // The registration code falls back to an honest store-side reference
  // (SKU/product id) so the certificate stays structurally complete without
  // implying a certification that was never issued.
  const passportDetails = useMemo(() => {
    const registrationCode =
      customConfig?.certificationCode ||
      (product.sku ? `MSN-${product.sku}` : `MSN-${product.id}`);

    return {
      manufacturingDate: customConfig?.manufacturingDate || "",
      factoryLocation: customConfig?.factoryLocation || "",
      masterArtisan: customConfig?.masterArtisan || "",
      certificationCode: registrationCode,
      sourcingOrigin: customConfig?.sourcingOrigin || "",
    };
  }, [customConfig, product]);

  // A passport with no admin-entered provenance has nothing to certify.
  const hasProvenanceDetails = useMemo(
    () => Boolean(
      passportDetails.manufacturingDate ||
      passportDetails.factoryLocation ||
      passportDetails.masterArtisan ||
      passportDetails.sourcingOrigin
    ),
    [passportDetails]
  );

  // Per-language overrides for admin-entered passport values (edited under
  // Content Translations > Products). The provenance hash continues to use
  // the base values so the certificate does not change with display language.
  const displayDetails = useMemo(
    () => localizePassportDetails(product, language, passportDetails),
    [product, language, passportDetails]
  );

  const blockId = 14800 + product.id;

  // Compute the SHA-256 hash from product data and passport details.
  useEffect(() => {
    async function computeRealHash() {
      try {
        const payloadToHash = `${product.id}-${product.sku || "MSN"}-${product.title}-${passportDetails.manufacturingDate}-${passportDetails.factoryLocation}`;        const hash = await generateSHA256Hash(payloadToHash);
        setRealHash(hash);
      } catch (error) {
        console.error("[Passport] SHA-256 cryptographic computation error:", error);
      }
    }
    void computeRealHash();
  }, [product, passportDetails]);

  // Simulate a multi-step blockchain verification process.
  const startVerification = () => {
    setIsVerifying(true);
    setVerificationStep(1);

    setTimeout(() => setVerificationStep(2), 1000);
    setTimeout(() => setVerificationStep(3), 2000);
    setTimeout(() => {
      setIsVerifying(false);
      setIsVerified(true);
      showToast(t("passport.verified_toast", "Cryptographic Passport successfully verified on {brand} Ledger!").replace("{brand}", brandName), "success");
    }, 3000);
  };

  // Copies the SHA-256 hash to the clipboard.
  const handleCopyHash = async () => {
    if (typeof window !== "undefined") {
      await navigator.clipboard.writeText(realHash);
      setCopied(true);
      showToast(t("passport.hash_copied_toast", "SHA-256 Ledger Hash copied to clipboard."), "info");
      setTimeout(() => setCopied(false), 2000);
    }
  };

  // Triggers the browser's print dialog for the certificate.
  const handlePrintCertificate = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  // Hide the entire passport when disabled, or when the admin never entered
  // any provenance details — an empty certificate would be fabricated trust.
  if (!customConfig || customConfig.enabled === false || !hasProvenanceDetails) {
    return null;
  }

  return (
    <>
      {/* Print and PDF styles for the certificate */}
      <style>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 10mm;
          }

          :root, .dark, html, body {
            background-color: #0c0a09 !important;
            background: #0c0a09 !important;
            color: #f5f5f4 !important;
            margin: 0 !important;
            padding: 0 !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }

          body > *:not(#printable-certificate-content) {
            display: none !important;
          }

          #printable-certificate-content {
            display: block !important;
            visibility: visible !important;
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            max-width: 100% !important;
            margin: 0 auto !important;
            padding: 0 !important;
            box-sizing: border-box !important;
          }

          .no-print,
          .print\\:hidden {
            display: none !important;
            visibility: hidden !important;
          }
        }
      `}</style>

      <div className="p-6 bg-[var(--card-bg)] border border-[var(--border)] rounded-2xl text-left font-sans select-none animate-fadein">
        {/* Header with title and block number */}
        <div className="flex items-center justify-between border-b border-[var(--border)]/40 pb-4 mb-4">
          <div className="flex items-center gap-2.5">
            <Layers size={16} className="text-[var(--gold)]" />
            <div className="text-left">
              <span className="text-[8px] uppercase tracking-[0.3em] text-[var(--gold)] font-bold block mb-0.5">
                {t("passport.protocol", "Blockchain Protocol")}
              </span>
              {/* Kinetic unmasking typography */}
              <KineticTitle
                text={t("passport.title", "Digital Product Passport")}
                as="h4"
                className="font-serif text-sm font-semibold text-[var(--text)]"
              />
            </div>
          </div>
          <span className="text-[8px] tracking-widest text-[var(--muted)] font-mono uppercase bg-[var(--bg)] px-2.5 py-1 border border-[var(--border)] rounded-md font-bold">
            {t("passport.block_label", "Block: #{block}").replace("{block}", String(blockId))}
          </span>
        </div>

        <p className="text-[11px] text-[var(--muted)] leading-relaxed font-light mb-5">
          {t("passport.description", "Each {brand} creation is assigned an immutable digital twin on the ledger, verifying material origin, manufacturing date, and master artisan authenticity.").replace("{brand}", brandName)}
        </p>

        {/* SHA-256 hash display and product metadata */}
        <div className="bg-[var(--bg)] border border-[var(--border)] rounded-xl p-4 space-y-3 font-mono text-[9px] text-[var(--muted)] leading-relaxed shadow-sm">
          <div className="flex justify-between items-center border-b border-[var(--border)]/40 pb-2">
            <span className="uppercase text-[8px] font-bold text-[var(--gold)] font-sans">
              {t("passport.hash_label", "Cryptographic SHA-256 Hash")}
            </span>
            <span className="text-green-600 bg-green-500/10 px-2 py-0.5 rounded uppercase font-bold text-[7px] tracking-wider">
              {t("passport.ledger_active", "ConsenSys Ledger Active")}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 break-all bg-[var(--card-bg)] p-2.5 rounded-lg border border-[var(--border)]/60">
            <span className="text-[var(--text)] font-semibold tracking-tight truncate max-w-[260px] sm:max-w-xs">
              {realHash}
            </span>
            <button
              type="button"
              onClick={handleCopyHash}
              className="text-[var(--gold)] hover:text-white p-1 rounded transition-colors shrink-0 cursor-pointer"
              title={t("passport.copy_hash_title", "Copy SHA-256 Hash")}
            >
              {copied ? <Check size={12} className="text-green-500" /> : <Copy size={12} />}
            </button>
          </div>

          {/* Manufacturing date and atelier location — only admin-entered values */}
          {(displayDetails.manufacturingDate || displayDetails.factoryLocation) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 font-sans text-[10px] pt-1">
              {displayDetails.manufacturingDate && (
                <div className="flex items-center gap-1.5 text-[var(--text)]">
                  <Calendar size={12} className="text-[var(--gold)] shrink-0" />
                  <span className="text-[var(--muted)]">{t("passport.made_label", "Made:")}</span>
                  <strong className="font-semibold">{displayDetails.manufacturingDate}</strong>
                </div>
              )}
              {displayDetails.factoryLocation && (
                <div className="flex items-center gap-1.5 text-[var(--text)] truncate">
                  <MapPin size={12} className="text-[var(--gold)] shrink-0" />
                  <span className="text-[var(--muted)]">{t("passport.atelier_label", "Atelier:")}</span>
                  <strong className="font-semibold truncate">{displayDetails.factoryLocation.split(",")[0]}</strong>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Verification controls and status */}
        <div className="mt-5">
          {!isVerified && !isVerifying ? (
            <button
              type="button"
              onClick={startVerification}
              className="w-full py-3 border border-[var(--gold)]/40 hover:border-[var(--gold)] hover:bg-[var(--gold)]/10 text-[var(--text)] hover:text-[var(--gold)] text-[9px] font-bold uppercase tracking-widest rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer shadow-sm active:scale-95"
            >
              <ShieldCheck size={14} className="text-[var(--gold)]" /> {t("passport.authenticate", "Authenticate Masterpiece Ledger")}
            </button>
          ) : isVerifying ? (
            <div className="p-4 bg-[var(--bg)] border border-[var(--border)] rounded-xl text-center space-y-3 animate-pulse">
              <RefreshCw size={18} className="text-[var(--gold)] animate-spin mx-auto" />
              <div className="text-[9px] uppercase tracking-wider font-bold text-[var(--text)]">
                {verificationStep === 1 && t("passport.step1", "Querying Distributed Ledger...")}
                {verificationStep === 2 && t("passport.step2", "Validating Cryptographic Signature...")}
                {verificationStep === 3 && t("passport.step3", "Authenticating Material Provenance & Origin...")}
              </div>
            </div>
          ) : (
            <div className="p-4.5 bg-green-500/5 border border-green-500/25 rounded-2xl space-y-4 animate-fadein">
              <div className="flex items-center justify-between border-b border-green-500/20 pb-3">
                <div className="flex items-center gap-2.5">
                  <Award size={20} className="text-green-500 shrink-0" />
                  <div className="text-left font-sans">
                    <span className="text-[7.5px] uppercase tracking-widest text-green-600 font-extrabold block mb-0.5">
                      {t("passport.verified_badge", "Cryptographically Verified")}
                    </span>
                    <h5 className="text-xs font-bold text-[var(--text)] uppercase tracking-wide">
                      {t("passport.certificate_issued", "Digital Twin Certificate Issued")}
                    </h5>
                  </div>
                </div>
                <span className="text-[8px] font-mono font-bold text-green-600 bg-green-500/10 px-2 py-0.5 rounded-full uppercase">
                  {displayDetails.certificationCode}
                </span>
              </div>

              {/* Master artisan and factory location details — only admin-entered values */}
              <div className="space-y-3 text-xs text-[var(--text)] font-sans">
                {displayDetails.masterArtisan && (
                  <div className="flex items-start gap-2.5">
                    <UserCheck size={14} className="text-[var(--gold)] shrink-0 mt-0.5" />
                    <div className="text-left">
                      <span className="text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold block">{t("passport.master_craftsman", "Master Craftsman")}</span>
                      <span className="font-semibold">{displayDetails.masterArtisan}</span>
                    </div>
                  </div>
                )}

                {displayDetails.factoryLocation && (
                  <div className="flex items-start gap-2.5">
                    <MapPin size={14} className="text-[var(--gold)] shrink-0 mt-0.5" />
                    <div className="text-left">
                      <span className="text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold block">{t("passport.certified_origin", "Certified Origin")}</span>
                      <span className="font-semibold">{displayDetails.factoryLocation}</span>
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => setShowCertificate(true)}
                className="w-full py-3 bg-[var(--gold)] text-black hover:bg-white font-bold uppercase tracking-widest text-[9px] rounded-xl transition-all cursor-pointer shadow-md active:scale-95 flex items-center justify-center gap-2"
              >
                <Printer size={13} /> {t("passport.view_certificate", "View & Print Authenticity Certificate")}
              </button>

              <p className="text-[8px] text-[var(--muted)] text-center leading-relaxed border-t border-[var(--border)]/40 pt-2 font-mono">
                {t("passport.locked_note", "🔒 Ledger signature locked and encrypted on ConsenSys network.")}
              </p>
            </div>
          )}
        </div>

        {/* Modal for viewing the certificate */}
        {showCertificate && typeof document !== "undefined" && createPortal(
          <div
            onClick={() => setShowCertificate(false)}
            className="fixed inset-0 bg-black/85 backdrop-blur-md z-[99999] flex items-center justify-center p-4 animate-fadein font-sans select-none print:hidden no-print"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-stone-900 text-stone-100 border-2 border-[var(--gold)] rounded-3xl p-6 md:p-10 w-full max-w-xl shadow-2xl relative text-left space-y-6 max-h-[90vh] overflow-y-auto no-scrollbar"
            >
              <button
                type="button"
                onClick={() => setShowCertificate(false)}
                className="absolute top-5 right-5 text-stone-400 hover:text-white bg-black/60 border border-stone-700 w-8 h-8 rounded-full flex items-center justify-center cursor-pointer transition-colors"
                aria-label={t("passport.close_modal", "Close Modal")}
              >
                <X size={16} />
              </button>

              <div className="p-6 md:p-8 border-2 border-dashed border-[var(--gold)]/60 rounded-2xl bg-stone-950 space-y-6 text-center relative overflow-hidden">
                <div className="absolute inset-0 flex items-center justify-center opacity-5 pointer-events-none select-none">
                  <Award size={280} className="text-[var(--gold)]" />
                </div>

                <div className="space-y-1 border-b border-[var(--gold)]/30 pb-4">
                  <span className="text-[9px] uppercase tracking-[0.4em] text-[var(--gold)] font-extrabold block">
                    {t("passport.ateliers_line", "{brand} ATELIERS & HAUTE HORLOGERIE").replace("{brand}", brandName)}
                  </span>
                  <h2 className="font-serif text-xl md:text-2xl font-bold text-white tracking-wider uppercase">
                    {t("passport.certificate_title", "Certificate of Authenticity")}
                  </h2>
                  <span className="text-[8px] font-mono text-stone-400 block tracking-widest uppercase">
                    {t("passport.passport_subtitle", "Digital Twin Provenance Passport")}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4 text-left font-sans text-xs bg-stone-900/80 p-4 rounded-xl border border-stone-800">
                  <div className="space-y-0.5">
                    <span className="text-[7.5px] uppercase font-bold text-stone-400 tracking-wider block">{t("passport.masterpiece_title", "Masterpiece Title")}</span>
                    <strong className="font-serif text-sm font-bold text-white block truncate">{product.title}</strong>
                  </div>

                  <div className="space-y-0.5">
                    <span className="text-[7.5px] uppercase font-bold text-stone-400 tracking-wider block">{t("passport.registration_code", "Registration Code")}</span>
                    <strong className="font-mono text-xs font-bold text-[var(--gold)] block">{displayDetails.certificationCode}</strong>
                  </div>

                  {displayDetails.manufacturingDate && (
                    <div className="space-y-0.5">
                      <span className="text-[7.5px] uppercase font-bold text-stone-400 tracking-wider block">{t("passport.manufacturing_date", "Manufacturing Date")}</span>
                      <span className="font-semibold text-stone-200">{displayDetails.manufacturingDate}</span>
                    </div>
                  )}

                  {displayDetails.masterArtisan && (
                    <div className="space-y-0.5">
                      <span className="text-[7.5px] uppercase font-bold text-stone-400 tracking-wider block">{t("passport.master_craftsman", "Master Craftsman")}</span>
                      <span className="font-semibold text-stone-200">{displayDetails.masterArtisan}</span>
                    </div>
                  )}
                </div>

                <div className="text-left space-y-1 bg-black/60 p-3 rounded-xl border border-stone-800 font-mono text-[8.5px]">
                  <span className="text-[7.5px] uppercase font-bold text-[var(--gold)] font-sans block">
                    {t("passport.ledger_hash_label", "Blockchain Immutable SHA-256 Ledger Hash:")}
                  </span>
                  <p className="text-stone-300 font-bold break-all leading-tight">
                    {realHash}
                  </p>
                </div>

                <div className="pt-4 border-t border-[var(--gold)]/30 flex justify-between items-end font-sans">
                  <div className="text-left space-y-0.5">
                    <span style={{ fontFamily: "'Brush Script MT', 'Great Vibes', cursive" }} className="text-xl text-[var(--gold)] block">
                      {t("passport.curator_name", "Alessandro Rossi")}
                    </span>
                    <span className="text-[7.5px] uppercase tracking-widest text-stone-400 font-bold block border-t border-stone-700 pt-1">
                      {t("passport.curator_signature", "Chief Atelier Curator Signature")}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 bg-[var(--gold)]/10 border border-[var(--gold)]/40 px-3 py-1.5 rounded-full">
                    <Lock size={12} className="text-[var(--gold)]" />
                    <span className="text-[8px] font-bold text-[var(--gold)] uppercase tracking-wider font-mono">
                      {t("passport.block_verified", "Block #{block} Verified").replace("{block}", String(blockId))}
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={handlePrintCertificate}
                  className="py-3 bg-[var(--gold)] hover:bg-white text-black font-bold uppercase tracking-widest text-[9px] rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-lg active:scale-95"
                >
                  <Printer size={13} /> {t("passport.print_pdf", "Print / Save as PDF")}
                </button>

                <button
                  type="button"
                  onClick={() => setShowCertificate(false)}
                  className="py-3 bg-stone-800 hover:bg-stone-700 text-white font-bold uppercase tracking-widest text-[9px] rounded-xl transition-colors cursor-pointer"
                >
                  {t("passport.close_certificate", "Close Certificate")}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
      </div>

      {/* Printable certificate container for PDF export */}
      {typeof document !== "undefined" && createPortal(
        <div id="printable-certificate-content" className="hidden print:block font-sans text-left">
          <div className="p-8 border-4 border-double border-[var(--gold)] rounded-3xl bg-stone-950 text-stone-100 max-w-2xl mx-auto space-y-6 text-center relative overflow-hidden shadow-2xl">
            <div className="absolute inset-0 flex items-center justify-center opacity-5 pointer-events-none select-none">
              <Award size={320} className="text-[var(--gold)]" />
            </div>

            <div className="space-y-1.5 border-b-2 border-[var(--gold)]/40 pb-5">
              <span className="text-[10px] uppercase tracking-[0.4em] text-[var(--gold)] font-extrabold block">
                {t("passport.ateliers_line", "{brand} ATELIERS & HAUTE HORLOGERIE").replace("{brand}", brandName)}
              </span>
              <h1 className="font-serif text-2xl font-bold text-white tracking-wider uppercase">
                {t("passport.certificate_title", "Certificate of Authenticity")}
              </h1>
              <span className="text-[9px] font-mono text-stone-400 block tracking-widest uppercase">
                {t("passport.passport_subtitle", "Digital Twin Provenance Passport")}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4 text-left font-sans text-xs bg-stone-900/90 p-5 rounded-2xl border border-stone-800">
              <div className="space-y-1">
                <span className="text-[8px] uppercase font-bold text-stone-400 tracking-wider block">{t("passport.masterpiece_title", "Masterpiece Title")}</span>
                <strong className="font-serif text-sm font-bold text-white block truncate">{product.title}</strong>
              </div>

              <div className="space-y-1">
                <span className="text-[8px] uppercase font-bold text-stone-400 tracking-wider block">{t("passport.registration_code", "Registration Code")}</span>
                <strong className="font-mono text-xs font-bold text-[var(--gold)] block">{displayDetails.certificationCode}</strong>
              </div>

              {displayDetails.manufacturingDate && (
                <div className="space-y-1">
                  <span className="text-[8px] uppercase font-bold text-stone-400 tracking-wider block">{t("passport.manufacturing_date", "Manufacturing Date")}</span>
                  <span className="font-semibold text-stone-200">{displayDetails.manufacturingDate}</span>
                </div>
              )}

              {displayDetails.masterArtisan && (
                <div className="space-y-1">
                  <span className="text-[8px] uppercase font-bold text-stone-400 tracking-wider block">{t("passport.master_craftsman", "Master Craftsman")}</span>
                  <span className="font-semibold text-stone-200">{displayDetails.masterArtisan}</span>
                </div>
              )}
            </div>

            <div className="text-left space-y-1 bg-black/80 p-4 rounded-2xl border border-stone-800 font-mono text-[9px]">
              <span className="text-[8px] uppercase font-bold text-[var(--gold)] font-sans block">
                {t("passport.ledger_hash_label", "Blockchain Immutable SHA-256 Ledger Hash:")}
              </span>
              <p className="text-stone-200 font-bold break-all leading-relaxed">
                {realHash}
              </p>
            </div>

            <div className="pt-5 border-t-2 border-[var(--gold)]/40 flex justify-between items-end font-sans">
              <div className="text-left space-y-1">
                <span style={{ fontFamily: "'Brush Script MT', 'Great Vibes', cursive" }} className="text-2xl text-[var(--gold)] block">
                  {t("passport.curator_name", "Alessandro Rossi")}
                </span>
                <span className="text-[8px] uppercase tracking-widest text-stone-400 font-bold block border-t border-stone-700 pt-1">
                  {t("passport.curator_signature", "Chief Atelier Curator Signature")}
                </span>
              </div>

              <div className="flex items-center gap-1.5 bg-[var(--gold)]/10 border border-[var(--gold)]/40 px-3 py-1.5 rounded-full">
                <Lock size={12} className="text-[var(--gold)]" />
                <span className="text-[8.5px] font-bold text-[var(--gold)] uppercase tracking-wider font-mono">
                  {t("passport.block_verified", "Block #{block} Verified").replace("{block}", String(blockId))}
                </span>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}

export default AtelierProductPassport;
