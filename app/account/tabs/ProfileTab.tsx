// app/account/tabs/ProfileTab.tsx
// This client component allows authenticated users to view and edit their profile
// information, including name, phone number, and profile picture. It also provides
// a password change feature with validation. All changes are persisted via API
// calls to the patron endpoint, and the NextAuth session is updated accordingly
// to reflect the new user data across the application.

"use client";

import type { FormEvent, ChangeEvent } from "react";
import React, { useState } from "react";
import Image from "next/image";
import { Camera, Key } from "lucide-react";
import { signOut, useSession } from "next-auth/react";
import { useFeedback } from "@/context/FeedbackContext";
import { useTranslation } from "@/context/LanguageContext";

export interface ProfileData {
  name: string;
  email: string;
  phone: string;
  joined: string;
  image: string;
  demoProtected?: boolean;
}

interface ProfileTabProps {
  profile: ProfileData;
  setProfile: React.Dispatch<React.SetStateAction<ProfileData>>;
}

export default function ProfileTab({ profile, setProfile }: ProfileTabProps) {
  const { update: updateSession } = useSession();
  const { showToast } = useFeedback();
  const { t } = useTranslation();

  // Toggle for enabling/disabling profile field edits.
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  // Indicates whether an avatar upload is in progress.
  const [isUploading, setIsUploading] = useState(false);

  // State for the password change form.
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [isSavingPassword, setIsSavingPassword] = useState(false);

  // Handles image file selection and upload to the server.
  // It creates a local preview immediately, then uploads the file, and updates
  // the profile state with the returned URL upon success.
  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Enforce a 5MB file size limit.
    if (file.size > 5 * 1024 * 1024) {
      showToast(t("account.profile.sizeLimit", "File size exceeds 5MB limit."), "error");
      return;
    }

    const previousImage = profile.image;
    const localPreviewUrl = URL.createObjectURL(file);
    setProfile((prev) => ({ ...prev, image: localPreviewUrl }));
    setIsUploading(true);

    const formData = new FormData();
    formData.append("file", file);
    formData.append("folder", "profiles");

    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      if (res.ok) {
        const result = await res.json();
        setProfile((prev) => ({ ...prev, image: result.url }));

        // Persist the new image URL to the database; a failed save must
        // revert the preview instead of showing a success the DB never got.
        const persistRes = await fetch("/api/patron", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: profile.name, phone: profile.phone, image: result.url }),
        });

        if (!persistRes.ok) {
          setProfile((prev) => ({ ...prev, image: previousImage }));
          showToast(t("account.profile.avatarPersistFailed", "Photo uploaded but could not be saved to your profile. Please try again."), "error");
          return;
        }

        // Update the NextAuth session so the new image appears everywhere.
        if (updateSession) {
          await updateSession({ image: result.url, name: profile.name });
        }

        // Dispatch a custom event to notify other components (e.g., header) about the change.
        if (typeof window !== "undefined") {
          window.dispatchEvent(new Event("user-avatar-updated"));
        }

        showToast(t("account.profile.avatarSuccess", "Profile picture updated successfully."), "success");
      } else {
        // Revert to the previous image on failure.
        setProfile((prev) => ({ ...prev, image: previousImage }));
        showToast(t("account.profile.avatarFailed", "Failed to upload avatar."), "error");
      }
    } catch (error) {
      console.error("Avatar upload failed:", error);
      setProfile((prev) => ({ ...prev, image: previousImage }));
      showToast(t("account.profile.avatarConnection", "Connection error during upload."), "error");
    } finally {
      setIsUploading(false);
      URL.revokeObjectURL(localPreviewUrl);
    }
  };

  // Saves the updated profile fields (name, phone, image) to the server.
  // The edit panel only closes on success, so a failed save never throws
  // the patron out of edit mode with half-applied state.
  const handleProfileSave = async (e: FormEvent) => {
    e.preventDefault();

    // A transient blob: preview (upload still in flight or just failed) must
    // never reach the database — omit it so the API keeps the stored image.
    const isStorableImage = Boolean(profile.image) && !profile.image.startsWith("blob:");

    try {
      const response = await fetch("/api/patron", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: profile.name,
          phone: profile.phone,
          ...(isStorableImage ? { image: profile.image } : {}),
        }),
      });

      if (response.ok) {
        setIsEditingProfile(false);
        if (updateSession) {
          await updateSession({ name: profile.name });
        }
        if (typeof window !== "undefined") {
          window.dispatchEvent(new Event("user-avatar-updated"));
        }
        showToast(t("account.profile.saveSuccess", "Profile information updated successfully."), "success");
      } else {
        showToast(t("account.profile.saveFailed", "Failed to save profile changes."), "error");
      }
    } catch (error) {
      console.error("Profile save error:", error);
      showToast(t("account.profile.saveFailedGeneric", "Failed to save changes."), "error");
    }
  };

  // Validates and submits the password change request.
  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (!currentPassword) {
      showToast(t("account.profile.currentPasswordRequired", "Please enter your current password."), "error");
      return;
    }
    if (!newPassword || !confirmNewPassword) {
      showToast(t("account.profile.passwordRequired", "Please enter and confirm your new password."), "error");
      return;
    }

    if (newPassword.length < 8) {
      showToast(t("account.profile.newPasswordMin", "New password must be at least 8 characters long."), "error");
      return;
    }

    if (newPassword !== confirmNewPassword) {
      showToast(t("account.profile.newPasswordMismatch", "New passwords do not match."), "error");
      return;
    }

    setIsSavingPassword(true);
    try {
      const res = await fetch("/api/patron", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: newPassword, currentPassword }),
      });

      if (res.ok) {
        showToast(t("account.profile.passwordSuccessSignOut", "Your password has been updated securely. You will now be signed out — please log in with your new password."), "success");
        setIsChangingPassword(false);
        setCurrentPassword("");
        setNewPassword("");
        setConfirmNewPassword("");
        // The server bumps sessionVersion on a password change, which
        // invalidates this session on its next check. Sign out proactively
        // with a clear message instead of letting the user fall off later.
        setTimeout(() => {
          signOut({ callbackUrl: "/account" });
        }, 1600);
      } else {
        showToast(t("account.profile.passwordFailed", "Failed to update password."), "error");
      }
    } catch (error) {
      console.error("Password update error:", error);
      showToast(t("account.profile.connection", "Connection error."), "error");
    } finally {
      setIsSavingPassword(false);
    }
  };

  return (
    <div className="animate-fadein text-left">
      <h3 className="font-serif text-xl text-[var(--text)] mb-6 pb-3 border-b border-[var(--border)]">
        {t("account.profile.sectionTitle", "Profile Information")}
      </h3>

      {/* Avatar display and upload controls */}
      <div className="flex items-center gap-5 mb-6 bg-[var(--bg)]/40 p-4 rounded-2xl border border-[var(--border)]/45">
        <div className="relative w-16 h-16 rounded-full border-2 border-[var(--gold)] overflow-hidden bg-[var(--bg)] flex items-center justify-center font-serif text-lg text-[var(--gold)] font-bold select-none shrink-0 shadow-inner">
          {profile.image ? (
            <Image
              src={profile.image}
              alt={profile.name || t("account.profile.avatarAlt", "Patron Avatar")}
              fill
              sizes="64px"
              className="object-cover"
              priority
            />
          ) : (
            profile.name ? profile.name.slice(0, 2).toUpperCase() : "PA"
          )}
          {isUploading && (
            <div className="absolute inset-0 bg-black/60 flex items-center justify-center backdrop-blur-sm">
              <div className="w-5 h-5 border-2 border-[var(--gold)] border-t-transparent rounded-full animate-spin" />
            </div>
          )}
        </div>

        {/* Upload button appears only when editing is enabled */}
        {isEditingProfile && (
          <div className="flex flex-col gap-1.5 items-start">
            <label className="px-4 py-2 border border-[var(--gold)]/40 hover:border-[var(--gold)] text-[9px] font-bold uppercase tracking-wider text-[var(--text)] hover:bg-[var(--gold)]/10 rounded-xl cursor-pointer transition-all active:scale-95 flex items-center gap-1.5 shadow-sm">
              <Camera size={12} className="text-[var(--gold)]" />
              {isUploading ? t("account.profile.uploading", "Uploading...") : t("account.profile.uploadPhoto", "Upload New Photo")}
              <input
                type="file"
                accept="image/*"
                disabled={isUploading}
                onChange={handleImageUpload}
                className="hidden"
              />
            </label>
            <span className="text-[8px] text-[var(--muted)] uppercase tracking-wider">
              {t("account.profile.photoHint", "Auto-converts to WebP (JPG, PNG up to 5MB)")}
            </span>
          </div>
        )}
      </div>

      {/* Profile fields form */}
      <form onSubmit={handleProfileSave} className="flex flex-col gap-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {[
            { label: t("account.profile.labelFullName", "Full Name"), key: "name", type: "text", disabled: !isEditingProfile },
            { label: t("account.profile.labelEmail", "Email Address"), key: "email", type: "email", disabled: true },
            { label: t("account.profile.labelPhone", "Phone Number"), key: "phone", type: "tel", disabled: !isEditingProfile },
            { label: t("account.profile.labelMemberSince", "Member Since"), key: "joined", type: "text", disabled: true },
          ].map(({ label, key, type, disabled }) => (
            <div key={key}>
              <label className="block text-[10px] uppercase tracking-wider text-[var(--muted)] font-bold mb-2">
                {label}
              </label>
              <input
                type={type}
                disabled={disabled}
                value={profile[key as keyof Omit<ProfileData, "demoProtected">] as string}
                onChange={(e) => setProfile({ ...profile, [key]: e.target.value })}
                className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-md px-4 py-3 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)] disabled:opacity-60 transition-colors"
              />
            </div>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mt-2 pt-4 border-t border-[var(--border)]/40">
          {/* Toggle to show/hide password change form — hidden for protected demo accounts */}
          {profile.demoProtected ? (
            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">
              <Key size={13} /> {t("account.profile.demoProtected", "Demo account — password changes are disabled")}
            </span>
          ) : (
            <button
              type="button"
              onClick={() => setIsChangingPassword(!isChangingPassword)}
              className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[var(--gold)] hover:underline cursor-pointer"
            >
              <Key size={13} /> {isChangingPassword ? t("account.profile.cancelPasswordChange", "Cancel Password Change") : t("account.profile.changePassword", "Change Password")}
            </button>
          )}

          <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
            {isEditingProfile ? (
              <>
                <button
                  type="button"
                  onClick={() => setIsEditingProfile(false)}
                  className="flex-1 sm:flex-none px-4 py-2.5 border border-[var(--border)] text-[10px] text-[var(--text)]/80 hover:text-[var(--text)] font-bold uppercase tracking-wider rounded-xl cursor-pointer"
                >
                  {t("account.profile.cancel", "Cancel")}
                </button>
                <button
                  type="submit"
                  className="flex-1 sm:flex-none px-5 py-2.5 bg-[var(--gold)] text-black text-[10px] font-bold uppercase tracking-wider rounded-xl cursor-pointer hover:bg-black hover:text-[var(--gold)] transition-all shadow-md active:scale-95"
                >
                  {t("account.profile.saveChanges", "Save Changes")}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setIsEditingProfile(true)}
                className="w-full sm:w-auto px-6 py-2.5 bg-transparent border border-[var(--gold)] text-[var(--gold)] hover:bg-[var(--gold)] hover:text-black text-[10px] font-bold uppercase tracking-wider rounded-xl transition-colors cursor-pointer"
              >
                {t("account.profile.editProfile", "Edit Profile")}
              </button>
            )}
          </div>
        </div>
      </form>

      {/* Password change form, displayed only when toggled (never for demo accounts) */}
      {isChangingPassword && !profile.demoProtected && (
        <form onSubmit={handleChangePassword} className="mt-6 p-5 bg-[var(--bg)]/40 border border-[var(--border)] rounded-2xl space-y-4 animate-fadein">
          <span className="text-[9px] uppercase tracking-widest text-[var(--gold)] font-bold block border-b border-[var(--border)]/40 pb-2">
            {t("account.profile.securityTitle", "Security & Change Password")}
          </span>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1.5">
                {t("account.profile.currentPassword", "Current Password")}
              </label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder={t("account.profile.currentPasswordPlaceholder", "Confirm your current password")}
                className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded-lg px-3.5 py-2.5 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)]"
              />
            </div>

            <div>
              <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1.5">
                {t("account.profile.newPassword", "New Password")}
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder={t("account.profile.passwordPlaceholder", "Min. 8 characters")}
                className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded-lg px-3.5 py-2.5 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)]"
              />
            </div>

            <div>
              <label className="block text-[8px] uppercase tracking-wider text-[var(--muted)] font-bold mb-1.5">
                {t("account.profile.confirmNewPassword", "Confirm New Password")}
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                placeholder={t("account.profile.confirmPlaceholder", "Repeat new password")}
                className="w-full bg-[var(--card-bg)] border border-[var(--border)] rounded-lg px-3.5 py-2.5 text-xs text-[var(--text)] focus:outline-none focus:border-[var(--gold)]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSavingPassword}
            className="px-6 py-2.5 bg-[var(--gold)] text-black hover:bg-black hover:text-[var(--gold)] text-[9px] font-bold uppercase tracking-widest rounded-xl transition-all cursor-pointer disabled:opacity-50"
          >
            {isSavingPassword ? t("account.profile.updatingPassword", "Updating Password...") : t("account.profile.updatePassword", "Update Password")}
          </button>
        </form>
      )}
    </div>
  );
}
