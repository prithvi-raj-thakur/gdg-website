"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  awardCoreTeamBadge,
  deleteCoreTeamBadge,
  fetchCoreTeamBadges,
  fetchCoreTeamBadgeStudents,
  uploadCoreTeamBadge,
  type CoreTeamBadgeItem,
  type CoreTeamStudentOption,
} from "@/lib/auth";
import { Icon } from "../components/SvgSymbols";

interface BadgesSectionProps {
  active: boolean;
  domainName: string;
  onToast: (msg: string) => void;
}

const BADGE_COLORS: Array<{ value: string; label: string }> = [
  { value: "blue", label: "Blue" },
  { value: "purple", label: "Purple" },
  { value: "green", label: "Green" },
  { value: "yellow", label: "Gold" },
  { value: "red", label: "Red" },
];

const BADGE_CATEGORIES: Array<{ value: string; label: string }> = [
  { value: "special", label: "Special" },
  { value: "event", label: "Event" },
  { value: "skill", label: "Skill" },
];

export function BadgesSection({ active, domainName, onToast }: BadgesSectionProps) {
  const [badges, setBadges] = useState<CoreTeamBadgeItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Create / Upload Badge form state
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [xpReward, setXpReward] = useState("25");
  const [category, setCategory] = useState("special");
  const [color, setColor] = useState("blue");
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Select Student modal state
  const [activeBadge, setActiveBadge] = useState<CoreTeamBadgeItem | null>(null);
  const [students, setStudents] = useState<CoreTeamStudentOption[]>([]);
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStudentIds, setSelectedStudentIds] = useState<Set<string>>(new Set());
  const [awarding, setAwarding] = useState(false);

  const loadBadges = async (isCancelled?: () => boolean) => {
    setLoading(true);
    setLoadError(null);
    try {
      const list = await fetchCoreTeamBadges();
      if (!isCancelled?.()) {
        setBadges(list);
      }
    } catch (err) {
      if (!isCancelled?.()) {
        const msg = err instanceof Error ? err.message : "Failed to load badges.";
        setLoadError(msg);
        onToast(msg);
      }
    } finally {
      if (!isCancelled?.()) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    void loadBadges(() => cancelled);
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  const handleImageFile = (file?: File | null) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      onToast("Please select a valid image file (PNG, JPG, WebP, GIF).");
      return;
    }
    setFormError(null);
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === "string" ? reader.result : null;
      if (!dataUrl) return;
      const img = new Image();
      img.onload = () => {
        const maxSide = 512;
        const scale = Math.min(1, maxSide / Math.max(img.width || 1, img.height || 1));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          setImageUrl(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const outType = file.type === "image/png" || file.type === "image/webp" ? "image/png" : "image/jpeg";
        setImageUrl(canvas.toDataURL(outType, 0.88));
      };
      img.onerror = () => setImageUrl(dataUrl);
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleUploadBadge = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const trimmedName = name.trim();
    if (!trimmedName) {
      setFormError("Please enter a badge name.");
      onToast("Please enter a badge name.");
      return;
    }
    setUploading(true);
    try {
      const created = await uploadCoreTeamBadge({
        name: trimmedName,
        description: description.trim() || undefined,
        icon: "star",
        color,
        category,
        xpReward: Math.max(0, Number.parseInt(xpReward, 10) || 0),
        imageUrl,
      });
      setBadges((prev) => [created, ...prev]);
      setName("");
      setDescription("");
      setXpReward("25");
      setImageUrl(null);
      onToast(`Badge "${created.name}" uploaded to gallery.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not upload badge.";
      setFormError(msg);
      onToast(msg);
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteBadge = async (badge: CoreTeamBadgeItem) => {
    try {
      await deleteCoreTeamBadge(badge.id);
      setBadges((prev) => prev.filter((b) => b.id !== badge.id));
      onToast(`Badge "${badge.name}" removed.`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Could not delete badge.");
    }
  };

  const openStudentPicker = async (badge: CoreTeamBadgeItem) => {
    setActiveBadge(badge);
    setSearchQuery("");
    setSelectedStudentIds(new Set());
    if (students.length === 0) {
      setStudentsLoading(true);
      try {
        const list = await fetchCoreTeamBadgeStudents();
        setStudents(list);
      } catch (err) {
        onToast(err instanceof Error ? err.message : "Failed to load registered students.");
      } finally {
        setStudentsLoading(false);
      }
    }
  };

  const alreadyAwardedSet = useMemo(
    () => new Set(activeBadge?.awardedUserIds ?? []),
    [activeBadge]
  );

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return students;
    return students.filter((s) => {
      const hay = `${s.fullName} ${s.email} ${s.department ?? ""} ${s.year ?? ""}`.toLowerCase();
      return hay.includes(q);
    });
  }, [students, searchQuery]);

  const selectableFilteredStudents = useMemo(
    () => filteredStudents.filter((s) => !alreadyAwardedSet.has(s.id)),
    [filteredStudents, alreadyAwardedSet]
  );

  const allFilteredSelected =
    selectableFilteredStudents.length > 0 &&
    selectableFilteredStudents.every((s) => selectedStudentIds.has(s.id));

  const toggleSelectAll = () => {
    if (allFilteredSelected) {
      setSelectedStudentIds((prev) => {
        const next = new Set(prev);
        selectableFilteredStudents.forEach((s) => next.delete(s.id));
        return next;
      });
    } else {
      setSelectedStudentIds((prev) => {
        const next = new Set(prev);
        selectableFilteredStudents.forEach((s) => next.add(s.id));
        return next;
      });
    }
  };

  const toggleStudent = (id: string) => {
    if (alreadyAwardedSet.has(id)) return;
    setSelectedStudentIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleAwardSelected = async () => {
    if (!activeBadge || selectedStudentIds.size === 0) return;
    setAwarding(true);
    try {
      const res = await awardCoreTeamBadge(activeBadge.id, Array.from(selectedStudentIds));
      setBadges((prev) =>
        prev.map((b) =>
          b.id === activeBadge.id
            ? {
                ...b,
                awardedCount: res.totalAwardedCount,
                awardedUserIds: res.awardedUserIds,
              }
            : b
        )
      );
      onToast(
        `Awarded "${activeBadge.name}" to ${res.newlyAwardedCount} ${
          res.newlyAwardedCount === 1 ? "student" : "students"
        }.`
      );
      setActiveBadge(null);
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Failed to award badge.");
    } finally {
      setAwarding(false);
    }
  };

  return (
    <section className={`view${active ? " on" : ""}`} data-view="badges">
      <div className="page-head sm">
        <div>
          <h1>Badges</h1>
          <p>
            Create and upload badges for {domainName}, then select students from your gallery to
            award them.
          </p>
        </div>
      </div>

      <div className="grid">
        <div className="card c4" data-k="generic">
          <div className="head">
            <h3>Create &amp; Upload Badge</h3>
          </div>
          <form onSubmit={handleUploadBadge} style={{ display: "grid", gap: 12 }}>
            <div>
              <label className="lbl" style={{ display: "block", marginBottom: 6 }}>
                Badge Image (PNG, JPG, WebP)
              </label>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                style={{ display: "none" }}
                onChange={(e) => {
                  handleImageFile(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
              <div
                className={`badge-dropzone${dragOver ? " over" : ""}`}
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOver(false);
                  handleImageFile(e.dataTransfer.files?.[0]);
                }}
              >
                {imageUrl ? (
                  <div style={{ display: "grid", gap: 8, placeItems: "center" }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={imageUrl}
                      alt="Badge preview"
                      style={{
                        width: 88,
                        height: 88,
                        borderRadius: 14,
                        objectFit: "cover",
                        border: "1px solid var(--line-2)",
                      }}
                    />
                    <span style={{ fontSize: 12, color: "var(--muted)" }}>
                      Click or drop to replace image
                    </span>
                  </div>
                ) : (
                  <div style={{ display: "grid", gap: 6, placeItems: "center" }}>
                    <span className="tile t-blue">
                      <Icon name="upload" />
                    </span>
                    <b style={{ fontSize: 13 }}>Drop badge artwork or click to browse</b>
                    <span style={{ fontSize: 12, color: "var(--muted)" }}>
                      Saved to gallery without sending to anyone
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div>
              <label className="lbl" style={{ display: "block", marginBottom: 6 }}>
                Badge Name *
              </label>
              <input
                type="text"
                className="inp"
                placeholder="e.g. Web Dev Pioneer"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="lbl" style={{ display: "block", marginBottom: 6 }}>
                Description
              </label>
              <input
                type="text"
                className="inp"
                placeholder="Short criteria or recognition note"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <div>
                <label className="lbl" style={{ display: "block", marginBottom: 6 }}>
                  XP Reward
                </label>
                <input
                  type="number"
                  min={0}
                  max={5000}
                  className="inp"
                  value={xpReward}
                  onChange={(e) => setXpReward(e.target.value)}
                />
              </div>
              <div>
                <label className="lbl" style={{ display: "block", marginBottom: 6 }}>
                  Category
                </label>
                <select
                  className="inp"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  {BADGE_CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="lbl" style={{ display: "block", marginBottom: 6 }}>
                Accent Color (Fallback)
              </label>
              <select
                className="inp"
                value={color}
                onChange={(e) => setColor(e.target.value)}
              >
                {BADGE_COLORS.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            {formError ? (
              <div
                style={{
                  padding: "8px 12px",
                  borderRadius: 10,
                  background: "var(--red-bg)",
                  color: "var(--red)",
                  fontSize: 12.5,
                }}
              >
                {formError}
              </div>
            ) : null}

            <button type="submit" className="btn" disabled={uploading}>
              <Icon name="upload" />
              {uploading ? "Uploading…" : "Upload"}
            </button>
          </form>
        </div>

        <div className="card c8" data-k="generic">
          <div className="head">
            <h3>Uploaded Badges Gallery</h3>
            <span className="pill p-blue">{badges.length}</span>
          </div>
          {loading ? (
            <div style={{ padding: "36px 20px", textAlign: "center", color: "var(--muted)" }}>
              Loading badges…
            </div>
          ) : loadError ? (
            <div
              style={{
                padding: "36px 20px",
                textAlign: "center",
                color: "var(--muted)",
                display: "grid",
                gap: 12,
                placeItems: "center",
              }}
            >
              <span>{loadError}</span>
              <button
                type="button"
                className="btn ghost sm"
                onClick={() => void loadBadges()}
              >
                Retry
              </button>
            </div>
          ) : badges.length > 0 ? (
            <div className="badge-gallery-grid">
              {badges.map((badge) => (
                <div key={badge.id} className="badge-gallery-card">
                  <div className="badge-gallery-media">
                    {badge.imageUrl ? (
                      <>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={badge.imageUrl} alt={badge.name} />
                      </>
                    ) : (
                      <span className={`tile t-${badge.color || "blue"}`} style={{ transform: "scale(1.35)" }}>
                        <Icon name={badge.icon || "star"} />
                      </span>
                    )}
                    <div className="badge-hover-overlay">
                      <button
                        type="button"
                        className="btn sm"
                        onClick={() => void openStudentPicker(badge)}
                      >
                        <Icon name="users" />
                        Select Student
                      </button>
                      <button
                        type="button"
                        className="btn sm bad"
                        onClick={() => void handleDeleteBadge(badge)}
                      >
                        <Icon name="trash" />
                        Delete
                      </button>
                    </div>
                  </div>
                  <div className="badge-gallery-body">
                    <h4>{badge.name}</h4>
                    <div className="badge-gallery-meta">
                      <span>+{badge.xpReward} XP</span>
                      <span>
                        {badge.awardedCount} {badge.awardedCount === 1 ? "student" : "students"}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div
              style={{
                padding: "44px 20px",
                textAlign: "center",
                color: "var(--muted)",
                fontSize: 13.5,
              }}
            >
              No badges uploaded yet. Use the Upload form on the left to create and save badges to
              your gallery.
            </div>
          )}
        </div>
      </div>

      {activeBadge ? (
        <div
          className="student-picker-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setActiveBadge(null)}
        >
          <div className="student-picker-modal" onClick={(e) => e.stopPropagation()}>
            <div
              style={{
                padding: "18px 20px",
                borderBottom: "1px solid var(--line)",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
              }}
            >
              <div>
                <h3 style={{ fontSize: 16, fontWeight: 600 }}>
                  Select Students — {activeBadge.name}
                </h3>
                <p style={{ fontSize: 12.5, color: "var(--muted)", marginTop: 2 }}>
                  Choose registered students to award this badge (+{activeBadge.xpReward} XP).
                </p>
              </div>
              <button
                type="button"
                className="ibtn"
                aria-label="Close"
                onClick={() => setActiveBadge(null)}
              >
                <Icon name="x" />
              </button>
            </div>

            <div style={{ padding: "14px 20px", display: "grid", gap: 12 }}>
              <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                <div style={{ position: "relative", flex: 1 }}>
                  <input
                    type="search"
                    className="inp"
                    placeholder="Search students by name, email, department…"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                <button
                  type="button"
                  className="btn ghost sm"
                  onClick={toggleSelectAll}
                  disabled={selectableFilteredStudents.length === 0}
                >
                  {allFilteredSelected ? "Deselect All" : "Select All"}
                </button>
              </div>

              <div className="student-picker-list">
                {studentsLoading ? (
                  <div style={{ padding: 24, textAlign: "center", color: "var(--muted)" }}>
                    Loading registered students…
                  </div>
                ) : filteredStudents.length > 0 ? (
                  filteredStudents.map((student) => {
                    const isAwarded = alreadyAwardedSet.has(student.id);
                    const isSelected = selectedStudentIds.has(student.id);
                    return (
                      <label
                        key={student.id}
                        className={`student-picker-row${isSelected ? " selected" : ""}`}
                        style={isAwarded ? { opacity: 0.65, cursor: "default" } : undefined}
                      >
                        <input
                          type="checkbox"
                          checked={isAwarded || isSelected}
                          disabled={isAwarded}
                          onChange={() => toggleStudent(student.id)}
                        />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontWeight: 600, fontSize: 13.5 }}>
                            {student.fullName}
                          </div>
                          <div style={{ fontSize: 12, color: "var(--muted)" }}>
                            {student.email}
                            {student.department ? ` · ${student.department}` : ""}
                            {student.year ? ` (${student.year})` : ""}
                          </div>
                        </div>
                        {isAwarded ? (
                          <span className="pill p-green" style={{ fontSize: 11 }}>
                            Awarded
                          </span>
                        ) : (
                          <span className="mono" style={{ fontSize: 11.5, color: "var(--muted)" }}>
                            {student.totalXp} XP
                          </span>
                        )}
                      </label>
                    );
                  })
                ) : (
                  <div style={{ padding: 24, textAlign: "center", color: "var(--muted)" }}>
                    No registered students match your search.
                  </div>
                )}
              </div>
            </div>

            <div
              style={{
                padding: "14px 20px",
                borderTop: "1px solid var(--line)",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
              }}
            >
              <span style={{ fontSize: 12.5, color: "var(--muted)" }}>
                {selectedStudentIds.size} selected
              </span>
              <div style={{ display: "flex", gap: 8 }}>
                <button
                  type="button"
                  className="btn ghost sm"
                  onClick={() => setActiveBadge(null)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn sm"
                  disabled={selectedStudentIds.size === 0 || awarding}
                  onClick={() => void handleAwardSelected()}
                >
                  {awarding
                    ? "Awarding…"
                    : `Award Badge (${selectedStudentIds.size})`}
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
