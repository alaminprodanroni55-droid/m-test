// components/header/useVoiceSearch.ts
// Voice Search States & Real-Time Speech Recognition Engine: detects Web
// Speech API support, manages microphone listening state, and streams the
// recognized transcript back to the caller.

"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import type { SpeechRecognitionLike, SpeechRecognitionEventLike, SpeechRecognitionErrorEventLike } from "@/types/global";
import { useFeedback } from "@/context/FeedbackContext";
import { useTranslation } from "@/context/LanguageContext";
import { triggerHaptic } from "./haptics";

interface UseVoiceSearchOptions {
  onSpeechResult: (transcript: string) => void;
}

export function useVoiceSearch({ onSpeechResult }: UseVoiceSearchOptions) {
  const { showToast } = useFeedback();
  const { t, language } = useTranslation();

  const [isListening, setIsListening] = useState<boolean>(false);
  const [hasSpeechSupport, setHasSpeechSupport] = useState<boolean>(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  // Detect Web Speech API availability on client mount
  useEffect(() => {
    if (typeof window !== "undefined") {
      const SpeechRecognition =
        window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SpeechRecognition) {
        setHasSpeechSupport(true);
      }
    }
  }, []);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    setIsListening(false);
  }, []);

  // Initialize and toggle microphone recording
  const handleToggleVoiceSearch = useCallback(() => {
    if (typeof window === "undefined") return;

    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      showToast(t("header.voice_not_supported", "Voice recognition is not supported in this browser."), "info");
      return;
    }

    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    triggerHaptic();

    try {
      const recognition = new SpeechRecognition();
      recognitionRef.current = recognition;

      // Dynamically resolve speech recognition language from active store locale
      const langLocaleMap: Record<string, string> = {
        en: "en-US",
        bn: "bn-BD",
        ar: "ar-SA",
      };
      recognition.lang = langLocaleMap[language] || "en-US";
      recognition.continuous = false;
      recognition.interimResults = false;

      recognition.onstart = () => {
        setIsListening(true);
        showToast(t("header.voice_listening_toast", "Listening... Speak product name or SKU."), "info");
      };

      recognition.onresult = (event: SpeechRecognitionEventLike) => {
        const transcript = event.results[0][0].transcript;
        if (transcript && transcript.trim()) {
          const cleanSpeech = transcript.trim();
          onSpeechResult(cleanSpeech);
          showToast(t("header.voice_recognized", 'Recognized: "{speech}"').replace("{speech}", cleanSpeech), "success");
        }
        setIsListening(false);
      };

      recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
        setIsListening(false);
        if (event.error !== "no-speech") {
          showToast(t("header.voice_mic_error", "Microphone error or no speech detected."), "error");
        }
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognition.start();
    } catch (_err) {
      setIsListening(false);
      showToast(t("header.voice_mic_init_error", "Microphone initialization error."), "error");
    }
  }, [isListening, language, showToast, t, onSpeechResult]);

  return { isListening, hasSpeechSupport, recognitionRef, stopListening, handleToggleVoiceSearch };
}
