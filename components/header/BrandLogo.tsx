// components/header/BrandLogo.tsx
// Center column brand logo with light/dark mode variants and
// transparent-hero fallback text.

"use client";

import Link from "next/link";
import Image from "next/image";
import { useTranslation } from "@/context/LanguageContext";
import { useProducts } from "@/context/ProductsContext";

interface BrandLogoProps {
  isTransparentHero: boolean;
}

export default function BrandLogo({ isTransparentHero }: BrandLogoProps) {
  const { t } = useTranslation();
  const { storeSettings } = useProducts();
  const lightLogo = storeSettings?.storeLogoUrl;
  const darkLogo = storeSettings?.storeLogoDarkUrl || lightLogo;

  return (
        <div className="shrink-0 flex items-center justify-center px-2 z-30">
          <Link
            href="/"
            aria-label={t("header.home_page_aria", "{brand} Home Page").replace("{brand}", storeSettings?.storeName || "Maison")}
            className="select-none flex items-center justify-center focus:outline-none"
          >
            {lightLogo || darkLogo ? (
              <div className="relative h-9 sm:h-10 md:h-11 w-28 sm:w-36 md:w-44">
                {isTransparentHero ? (
                  <Image
                    src={darkLogo || lightLogo!}
                    alt={storeSettings?.storeName || "Maison"}
                    fill
                    sizes="(max-width: 640px) 96px, (max-width: 1024px) 128px, 160px"
                    className="object-contain object-center block"
                    priority
                  />
                ) : (
                  <>
                    {lightLogo && (
                      <Image
                        src={lightLogo}
                        alt={storeSettings?.storeName || "Maison"}
                        fill
                        sizes="(max-width: 640px) 96px, (max-width: 1024px) 128px, 160px"
                        className={`object-contain object-center ${
                          darkLogo && darkLogo !== lightLogo ? "block dark:hidden" : "block"
                        }`}
                        priority
                      />
                    )}

                    {darkLogo && darkLogo !== lightLogo && (
                      <Image
                        src={darkLogo}
                        alt={storeSettings?.storeName || "Maison"}
                        fill
                        sizes="(max-width: 640px) 96px, (max-width: 1024px) 128px, 160px"
                        className="object-contain object-center hidden dark:block"
                        priority
                      />
                    )}
                  </>
                )}
              </div>
            ) : (
              <span className={`font-serif text-sm sm:text-base md:text-lg lg:text-xl tracking-[0.18em] uppercase font-bold truncate transition-colors ${
                isTransparentHero ? "text-white" : "text-[var(--text)]"
              }`}>
                {storeSettings?.storeName || "MAISON"}
              </span>
            )}
          </Link>
        </div>
  );
}
