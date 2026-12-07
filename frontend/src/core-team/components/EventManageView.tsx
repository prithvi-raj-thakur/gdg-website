"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  createEventAnnouncement,
  deleteEventAnnouncement,
  fetchEventCertificates,
  fetchEventParticipants,
  issueEventCertificates,
  saveEventAttendance,
  updateCommunityEvent,
  type CertificateItem,
  type EventParticipantItem,
  type QrPositionOption,
} from "@/lib/auth";
import type { CertificateRenderInput } from "@/lib/certificateRenderer";
import { CertificatePreviewCanvas } from "@/components/CertificatePreviewCanvas";
import type { CoreEvent, EventMode, SpeakerEntry } from "../types";
import {
  apiEventToCoreEvent,
  eventStatus,
  exportParticipantsToExcelCsv,
  fmtDate,
  fmtTime,
  formatRegistrationDate,
  formatRegistrationTime,
  nf,
} from "../utils";
import { Icon } from "./SvgSymbols";
import BorderGlow from "@/components/BorderGlow";
import { LiquidDatePicker } from "@/components/LiquidDatePicker";
import { LiquidTimePicker } from "@/components/LiquidTimePicker";
import { LiquidSelect } from "@/components/LiquidSelect";
import { GdgLoader } from "@/components/GdgLoader";

const MANAGE_FIELD_GLOW = {
  backgroundColor: "var(--surface-2)",
  borderColor: "var(--line-2)",
  borderRadius: 12,
  glowRadius: 20,
  glowIntensity: 0.78,
  fillOpacity: 0.28,
  edgeSensitivity: 8,
  coneSpread: 34,
  boxShadow: "none",
} as const;

interface EventManageViewProps {
  event: CoreEvent;
  onBack: () => void;
  onEventUpdated: (updated: CoreEvent) => void;
  onDeleteEvent: (ev: CoreEvent) => void;
  onToast: (msg: string) => void;
}

export function EventManageView({
  event,
  onBack,
  onEventUpdated,
  onDeleteEvent,
  onToast,
}: EventManageViewProps) {
  const [participants, setParticipants] = useState<EventParticipantItem[]>([]);
  const [loadingParticipants, setLoadingParticipants] = useState(true);

  const [date, setDate] = useState(event.date);
  const [time, setTime] = useState(event.time);
  const [mode, setMode] = useState<EventMode>(event.mode);
  const [location, setLocation] = useState(event.venue);
  const [regDeadline, setRegDeadline] = useState(event.registrationDeadline || "");
  const [participantLimit, setParticipantLimit] = useState(
    event.participantLimit ? String(event.participantLimit) : ""
  );
  const [speakers, setSpeakers] = useState<SpeakerEntry[]>(() =>
    event.speakers && event.speakers.length
      ? event.speakers.map((s) => ({ name: s.name, role: s.role }))
      : [{ name: "", role: "" }]
  );
  const [savingEdit, setSavingEdit] = useState(false);

  const [announcementText, setAnnouncementText] = useState("");
  const [postingAnnouncement, setPostingAnnouncement] = useState(false);
  const [togglingReg, setTogglingReg] = useState(false);

  const [markingAttendance, setMarkingAttendance] = useState(false);
  const [attendanceSelection, setAttendanceSelection] = useState<
    Record<string, boolean>
  >({});
  const [savingAttendance, setSavingAttendance] = useState(false);

  const [eventCertificates, setEventCertificates] = useState<CertificateItem[]>([]);
  const [certMode, setCertMode] = useState<"auto" | "custom">("auto");
  const [templateImage, setTemplateImage] = useState<string | null>(null);
  const [nameX, setNameX] = useState(50);
  const [nameY, setNameY] = useState(52);
  const [nameColor, setNameColor] = useState("#0f172a");
  const [fontScale, setFontScale] = useState(100);
  const [qrPosition, setQrPosition] = useState<QrPositionOption>("bottom-right");
  const [issuingCertificates, setIssuingCertificates] = useState(false);
  const templateFileRef = useRef<HTMLInputElement | null>(null);

  const isUuid =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      event.id
    );

  useEffect(() => {
    let cancelled = false;
    if (!isUuid) {
      queueMicrotask(() => {
        if (!cancelled) {
          setParticipants([]);
          setLoadingParticipants(false);
        }
      });
      return () => {
        cancelled = true;
      };
    }

    fetchEventParticipants(event.id)
      .then((rows) => {
        if (!cancelled) {
          setParticipants(rows);
          setLoadingParticipants(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setLoadingParticipants(false);
          onToast(
            err instanceof Error
              ? err.message
              : "Could not load registered participants."
          );
        }
      });

    fetchEventCertificates(event.id)
      .then((certs) => {
        if (cancelled) return;
        setEventCertificates(certs);
        if (certs.length > 0) {
          const sample = certs[0];
          if (sample.templateImage) {
            setCertMode("custom");
            setTemplateImage(sample.templateImage);
            setNameX(sample.nameX);
            setNameY(sample.nameY);
            setNameColor(sample.nameColor);
            setFontScale(sample.fontScale);
            setQrPosition((sample.qrPosition as QrPositionOption) || "bottom-right");
          } else {
            setCertMode("auto");
            setTemplateImage(null);
          }
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [event.id, isUuid, onToast]);

  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!date) {
      onToast("Please select an event date.");
      return;
    }
    if (!isUuid) {
      onToast("Only published server events can be updated.");
      return;
    }

    const localDt = new Date(`${date}T${time || "00:00"}`);
    if (Number.isNaN(localDt.getTime())) {
      onToast("Please enter a valid date and time.");
      return;
    }

    const cleanedSpeakers = speakers
      .map((s) => ({ name: s.name.trim(), role: s.role.trim() }))
      .filter((s) => s.name || s.role);

    const trimmedLimit = participantLimit.trim();
    const parsedLimit = trimmedLimit ? Math.floor(Number(trimmedLimit)) : undefined;
    if (trimmedLimit && (!Number.isInteger(Number(trimmedLimit)) || Number(trimmedLimit) < 1)) {
      onToast("Participant limit must be 1 or more.");
      return;
    }

    setSavingEdit(true);
    try {
      const updatedDto = await updateCommunityEvent(event.id, {
        eventDate: localDt.toISOString(),
        eventTime: time || undefined,
        eventMode: mode,
        location: location.trim(),
        registrationDeadline: regDeadline.trim()
          ? new Date(`${regDeadline.trim()}T23:59:59`).toISOString()
          : undefined,
        clearRegistrationDeadline: !regDeadline.trim(),
        participantLimit: parsedLimit,
        clearParticipantLimit: !trimmedLimit,
        speakers: cleanedSpeakers,
      });
      onEventUpdated(apiEventToCoreEvent(updatedDto));
      onToast("Event details updated!");
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Failed to update event.");
    } finally {
      setSavingEdit(false);
    }
  };

  const handlePostAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    const msg = announcementText.trim();
    if (!msg) {
      onToast("Enter an announcement message first.");
      return;
    }
    if (!isUuid) {
      onToast("Only published server events support announcements.");
      return;
    }
    setPostingAnnouncement(true);
    try {
      const updatedDto = await createEventAnnouncement(event.id, msg);
      onEventUpdated(apiEventToCoreEvent(updatedDto));
      setAnnouncementText("");
      onToast("Announcement posted to registered participants!");
    } catch (err) {
      onToast(
        err instanceof Error ? err.message : "Could not post announcement."
      );
    } finally {
      setPostingAnnouncement(false);
    }
  };

  const handleDeleteAnnouncement = async (announcementId: string) => {
    if (!isUuid) return;
    try {
      const updatedDto = await deleteEventAnnouncement(event.id, announcementId);
      onEventUpdated(apiEventToCoreEvent(updatedDto));
      onToast("Announcement removed");
    } catch (err) {
      onToast(
        err instanceof Error ? err.message : "Could not remove announcement."
      );
    }
  };

  const handleToggleRegistrationClosed = async () => {
    if (!isUuid || togglingReg) return;
    const nextClosed = !event.registrationClosed;
    setTogglingReg(true);
    try {
      const updatedDto = await updateCommunityEvent(event.id, {
        registrationClosed: nextClosed,
      });
      onEventUpdated(apiEventToCoreEvent(updatedDto));
      onToast(
        nextClosed
          ? "Registration closed for this event."
          : "Registration reopened for this event."
      );
    } catch (err) {
      onToast(
        err instanceof Error ? err.message : "Could not update registration status."
      );
    } finally {
      setTogglingReg(false);
    }
  };

  const handleStartAttendance = () => {
    const initial: Record<string, boolean> = {};
    for (const p of participants) {
      initial[p.userId] = Boolean(p.attended);
    }
    setAttendanceSelection(initial);
    setMarkingAttendance(true);
  };

  const handleToggleParticipantAttendance = (userId: string) => {
    setAttendanceSelection((prev) => ({
      ...prev,
      [userId]: !prev[userId],
    }));
  };

  const handleCancelAttendance = () => {
    setMarkingAttendance(false);
    setAttendanceSelection({});
  };

  const handleSaveAttendance = async () => {
    if (!isUuid || savingAttendance) return;
    const attendedUserIds = participants
      .filter((p) => attendanceSelection[p.userId])
      .map((p) => p.userId);
    setSavingAttendance(true);
    try {
      const updatedParticipants = await saveEventAttendance(
        event.id,
        attendedUserIds
      );
      setParticipants(updatedParticipants);
      setMarkingAttendance(false);
      setAttendanceSelection({});
      onToast(
        `Attendance saved and XP synced for ${attendedUserIds.length} participant(s).`
      );
    } catch (err) {
      onToast(
        err instanceof Error ? err.message : "Could not save attendance."
      );
    } finally {
      setSavingAttendance(false);
    }
  };

  const st = eventStatus(event);
  const announcements = event.announcements ?? [];

  const attendedParticipants = useMemo(
    () => participants.filter((p) => p.attended),
    [participants]
  );

  const certByUserId = useMemo(() => {
    const map: Record<string, CertificateItem> = {};
    for (const c of eventCertificates) {
      map[c.userId] = c;
    }
    return map;
  }, [eventCertificates]);

  const issuedAttendedCount = useMemo(
    () => attendedParticipants.filter((p) => Boolean(certByUserId[p.userId])).length,
    [attendedParticipants, certByUserId]
  );

  const previewParticipant = attendedParticipants[0] || participants[0];
  const previewCertificate: CertificateRenderInput = useMemo(
    () => ({
      certificateCode:
        (previewParticipant && certByUserId[previewParticipant.userId]?.certificateCode) ||
        "GDG-PREVIEW1",
      recipientName: previewParticipant?.fullName || "Student Name",
      eventTitle: event.name,
      eventCategory: event.category,
      coreTeamDomain: event.coreTeamDomain,
      eventDate: event.date,
      issuedAt: new Date().toISOString(),
      templateImage: certMode === "custom" ? templateImage : null,
      nameX,
      nameY,
      nameColor,
      fontScale,
      qrPosition,
    }),
    [
      previewParticipant,
      certByUserId,
      event.name,
      event.category,
      event.coreTeamDomain,
      event.date,
      certMode,
      templateImage,
      nameX,
      nameY,
      nameColor,
      fontScale,
      qrPosition,
    ]
  );

  const handleUploadTemplateFile = (file: File | undefined) => {
    if (!file || !/^image\//.test(file.type)) {
      onToast("Please upload a valid PNG, JPG, or WebP certificate image.");
      return;
    }
    const rd = new FileReader();
    rd.onload = () => {
      const im = new Image();
      im.onload = () => {
        const max = 1600;
        const scale = Math.min(1, max / im.width);
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(im.width * scale);
        canvas.height = Math.round(im.height * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(im, 0, 0, canvas.width, canvas.height);
        setTemplateImage(canvas.toDataURL("image/jpeg", 0.9));
        setCertMode("custom");
        onToast("Demo certificate template loaded — adjust placement and click Send!");
      };
      im.src = String(rd.result || "");
    };
    rd.readAsDataURL(file);
  };

  const handleIssueCertificates = async () => {
    if (!isUuid || issuingCertificates) return;
    if (!attendedParticipants.length) {
      onToast("Mark at least one participant as Attended before sending certificates.");
      return;
    }
    if (certMode === "custom" && !templateImage) {
      onToast("Upload a demo certificate image or switch to Auto Official Template.");
      return;
    }
    setIssuingCertificates(true);
    try {
      const res = await issueEventCertificates(event.id, {
        templateImage: certMode === "custom" ? templateImage : null,
        nameX,
        nameY,
        nameColor,
        fontScale,
        qrPosition,
      });
      setEventCertificates(res.certificates);
      onToast(
        `QR-verified certificates sent to ${res.issuedCount} verified student(s)!`
      );
    } catch (err) {
      onToast(
        err instanceof Error ? err.message : "Could not send certificates."
      );
    } finally {
      setIssuingCertificates(false);
    }
  };

  return (
    <div className="ev-manage">
      <div className="ev-manage-top">
        <button type="button" className="btn ghost sm" onClick={onBack}>
          <Icon name="back" />
          Back to Chapter Events
        </button>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          {st !== "Past" && (
            <button
              type="button"
              className="btn ghost sm"
              disabled={togglingReg}
              onClick={() => void handleToggleRegistrationClosed()}
            >
              <Icon name={event.registrationClosed ? "check" : "x"} />
              {togglingReg
                ? "Updating..."
                : event.registrationClosed
                  ? "Reopen Registration"
                  : "Close Registration"}
            </button>
          )}
          <button
            type="button"
            className="btn ghost sm"
            style={{ color: "var(--red)" }}
            onClick={() => onDeleteEvent(event)}
          >
            <Icon name="trash" />
            Delete Event
          </button>
        </div>
      </div>

      <div className="page-head sm">
        <div>
          <h1>{event.name}</h1>
          <p>
            {event.coreTeamDomain || "Chapter"} · {fmtDate(event.date)} •{" "}
            {fmtTime(event.time)} · {event.venue || "TBA"}
          </p>
        </div>
        <div className="ph-actions">
          {event.category ? <span className="st mode">{event.category}</span> : null}
          {event.registrationClosed ? (
            <span className="st Past">Registration Closed</span>
          ) : null}
          <span className={`st ${st}`}>{st}</span>
          <span className="st xp">+{nf(event.xp)} XP</span>
        </div>
      </div>

      <div className="grid">
        {st === "Past" ? (
          <div className="card c6" data-k="list">
            <div className="head">
              <h3>Issue QR-Verified Certificates</h3>
              <span className="pill">
                {issuedAttendedCount} / {attendedParticipants.length} Verified Sent
              </span>
            </div>

            <div className="ev-edit-form">
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button
                  type="button"
                  className={certMode === "auto" ? "btn p sm" : "btn ghost sm"}
                  onClick={() => setCertMode("auto")}
                >
                  Auto GDG Template
                </button>
                <button
                  type="button"
                  className={certMode === "custom" ? "btn p sm" : "btn ghost sm"}
                  onClick={() => setCertMode("custom")}
                >
                  Upload Demo Certificate
                </button>
                {certMode === "custom" && (
                  <button
                    type="button"
                    className="btn sm"
                    onClick={() => templateFileRef.current?.click()}
                  >
                    <Icon name="plus" />
                    {templateImage ? "Replace Image" : "Choose Certificate Image"}
                  </button>
                )}
                <input
                  ref={templateFileRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  style={{ display: "none" }}
                  onChange={(e) => {
                    handleUploadTemplateFile(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </div>

              {certMode === "custom" && templateImage && (
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  <div className="ev-edit-row2">
                    <div className="ev-edit-fld">
                      <label>Name Horizontal ({nameX}%)</label>
                      <input
                        type="range"
                        min={15}
                        max={85}
                        value={nameX}
                        onChange={(e) => setNameX(Number(e.target.value))}
                        style={{ padding: 0 }}
                      />
                    </div>
                    <div className="ev-edit-fld">
                      <label>Name Vertical ({nameY}%)</label>
                      <input
                        type="range"
                        min={15}
                        max={85}
                        value={nameY}
                        onChange={(e) => setNameY(Number(e.target.value))}
                        style={{ padding: 0 }}
                      />
                    </div>
                  </div>
                  <div className="ev-edit-row2">
                    <div className="ev-edit-fld">
                      <label>Name Size ({fontScale}%)</label>
                      <input
                        type="range"
                        min={60}
                        max={160}
                        value={fontScale}
                        onChange={(e) => setFontScale(Number(e.target.value))}
                        style={{ padding: 0 }}
                      />
                    </div>
                    <div className="ev-edit-fld">
                      <label>QR Code Position</label>
                      <LiquidSelect
                        value={qrPosition}
                        options={[
                          { value: "bottom-right", label: "Bottom Right" },
                          { value: "bottom-left", label: "Bottom Left" },
                          { value: "bottom-center", label: "Bottom Center" },
                          { value: "top-right", label: "Top Right" },
                        ]}
                        onChange={(val) => setQrPosition(val as QrPositionOption)}
                        triggerStyle={{ padding: "8px 10px" }}
                      />
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    <span style={{ fontSize: 12, color: "var(--muted)", fontWeight: 600 }}>
                      NAME COLOR:
                    </span>
                    {[
                      { label: "Dark Ink", color: "#0f172a" },
                      { label: "White", color: "#f8fafc" },
                      { label: "GDG Blue", color: "#1a73e8" },
                      { label: "Gold", color: "#b45309" },
                    ].map((preset) => (
                      <button
                        key={preset.color}
                        type="button"
                        className={nameColor === preset.color ? "btn p sm" : "btn ghost sm"}
                        onClick={() => setNameColor(preset.color)}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {certMode === "custom" && !templateImage ? (
                <div
                  className="empty"
                  style={{
                    padding: "28px 16px",
                    border: "1px dashed var(--line-2)",
                    borderRadius: 12,
                    cursor: "pointer",
                  }}
                  onClick={() => templateFileRef.current?.click()}
                >
                  Click &ldquo;Choose Certificate Image&rdquo; to upload your demo certificate PNG/JPG. Student names and a scannable QR verification badge will be added automatically.
                </div>
              ) : (
                <div
                  style={{
                    borderRadius: 12,
                    overflow: "hidden",
                    border: "1px solid var(--line-2)",
                    background: "var(--surface-2)",
                  }}
                >
                  <CertificatePreviewCanvas certificate={previewCertificate} />
                </div>
              )}

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                  flexWrap: "wrap",
                }}
              >
                <span style={{ fontSize: 12.5, color: "var(--muted)" }}>
                  {attendedParticipants.length
                    ? `Ready for ${attendedParticipants.length} QR/attendance-verified student(s).`
                    : "Mark participants as Attended below first to unlock certificate sending."}
                </span>
                <button
                  type="button"
                  className="btn p"
                  disabled={
                    issuingCertificates ||
                    attendedParticipants.length === 0 ||
                    (certMode === "custom" && !templateImage)
                  }
                  onClick={() => void handleIssueCertificates()}
                >
                  <Icon name="check" />
                  {issuingCertificates
                    ? "Sending..."
                    : issuedAttendedCount > 0
                      ? `Update & Send (${attendedParticipants.length})`
                      : `Send Certificates (${attendedParticipants.length})`}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="card c6" data-k="list">
            <div className="head">
              <h3>Edit Schedule, Location &amp; Speakers</h3>
            </div>
          <form className="ev-edit-form" onSubmit={handleSaveDetails}>
            <div className="ev-edit-row2">
              <div className="ev-edit-fld">
                <label>Date</label>
                <BorderGlow {...MANAGE_FIELD_GLOW} className="ev-fld-glow">
                  <LiquidDatePicker
                    value={date}
                    onChange={setDate}
                    triggerStyle={{ padding: "10px 12px" }}
                  />
                </BorderGlow>
              </div>
              <div className="ev-edit-fld">
                <label>Time</label>
                <BorderGlow {...MANAGE_FIELD_GLOW} className="ev-fld-glow">
                  <LiquidTimePicker
                    value={time}
                    onChange={setTime}
                    triggerStyle={{ padding: "10px 12px" }}
                  />
                </BorderGlow>
              </div>
            </div>

            <div className="ev-edit-row2">
              <div className="ev-edit-fld">
                <label>Mode</label>
                <BorderGlow {...MANAGE_FIELD_GLOW} className="ev-fld-glow">
                  <LiquidSelect
                    value={mode}
                    options={[
                      { value: "Offline", label: "Offline" },
                      { value: "Online", label: "Online" },
                      { value: "Hybrid", label: "Hybrid" },
                    ]}
                    onChange={(val) => setMode(val as EventMode)}
                    triggerStyle={{ padding: "10px 12px" }}
                  />
                </BorderGlow>
              </div>
              <div className="ev-edit-fld">
                <label>
                  {mode === "Online" ? "Meeting Link" : "Location / Venue"}
                </label>
                <BorderGlow {...MANAGE_FIELD_GLOW} className="ev-fld-glow">
                  <input
                    type="text"
                    value={location}
                    maxLength={140}
                    placeholder={
                      mode === "Online"
                        ? "https://meet.google.com/..."
                        : "e.g. NSEC Auditorium"
                    }
                    onChange={(e) => setLocation(e.target.value)}
                  />
                </BorderGlow>
              </div>
            </div>

            <div className="ev-edit-row2">
              <div className="ev-edit-fld">
                <label>Last Registration Date (optional)</label>
                <BorderGlow {...MANAGE_FIELD_GLOW} className="ev-fld-glow">
                  <LiquidDatePicker
                    value={regDeadline}
                    placeholder="No deadline"
                    onChange={setRegDeadline}
                    triggerStyle={{ padding: "10px 12px" }}
                  />
                </BorderGlow>
              </div>
              <div className="ev-edit-fld">
                <label>Total Participants Limit (optional)</label>
                <BorderGlow {...MANAGE_FIELD_GLOW} className="ev-fld-glow">
                  <input
                    type="number"
                    min={1}
                    max={100000}
                    step={1}
                    placeholder="Unlimited"
                    value={participantLimit}
                    onChange={(e) => setParticipantLimit(e.target.value)}
                  />
                </BorderGlow>
              </div>
            </div>

            <div className="ev-edit-fld">
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 8,
                }}
              >
                <label>Speakers</label>
                <button
                  type="button"
                  className="btn ghost sm"
                  onClick={() =>
                    setSpeakers((prev) => [...prev, { name: "", role: "" }])
                  }
                >
                  <Icon name="plus" />
                  Add Speaker
                </button>
              </div>

              <div className="ev-edit-speakers">
                {speakers.map((sp, idx) => (
                  <div key={idx} className="ev-edit-spk-row">
                    <BorderGlow {...MANAGE_FIELD_GLOW} className="ev-fld-glow">
                      <input
                        type="text"
                        placeholder="Speaker name"
                        maxLength={120}
                        value={sp.name}
                        onChange={(e) => {
                          const val = e.target.value;
                          setSpeakers((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, name: val } : item
                            )
                          );
                        }}
                      />
                    </BorderGlow>
                    <BorderGlow {...MANAGE_FIELD_GLOW} className="ev-fld-glow">
                      <input
                        type="text"
                        placeholder="Designation / Org"
                        maxLength={140}
                        value={sp.role}
                        onChange={(e) => {
                          const val = e.target.value;
                          setSpeakers((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, role: val } : item
                            )
                          );
                        }}
                      />
                    </BorderGlow>
                    {speakers.length > 1 ? (
                      <button
                        type="button"
                        className="ibtn sm"
                        aria-label="Remove speaker"
                        onClick={() =>
                          setSpeakers((prev) => prev.filter((_, i) => i !== idx))
                        }
                      >
                        <Icon name="x" />
                      </button>
                    ) : null}
                  </div>
                ))}
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 4 }}>
              <button type="submit" className="btn" disabled={savingEdit}>
                {savingEdit ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
        )}

        <div className="card c6" data-k="list">
          <div className="head">
            <h3>Create Announcement</h3>
            <span className="pill">{announcements.length}</span>
          </div>
          <form className="ev-edit-form" onSubmit={handlePostAnnouncement}>
            <div className="ev-edit-fld">
              <label>Announcement for registered participants</label>
              <BorderGlow {...MANAGE_FIELD_GLOW} className="ev-fld-glow">
                <textarea
                  rows={3}
                  maxLength={1000}
                  placeholder="Share room updates, Google Form reminders, pre-event instructions, or meeting link changes..."
                  value={announcementText}
                  onChange={(e) => setAnnouncementText(e.target.value)}
                />
              </BorderGlow>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <button
                type="submit"
                className="btn"
                disabled={postingAnnouncement}
              >
                <Icon name="bell" />
                {postingAnnouncement ? "Posting..." : "Post Announcement"}
              </button>
            </div>
          </form>

          <div className="ev-ann-list">
            {announcements.length ? (
              announcements.map((ann) => (
                <div key={ann.id} className="ev-ann-item">
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <p>{ann.message}</p>
                    <span>
                      {formatRegistrationDate(ann.createdAt)} ·{" "}
                      {formatRegistrationTime(ann.createdAt)}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="ibtn sm"
                    aria-label="Delete announcement"
                    onClick={() => void handleDeleteAnnouncement(ann.id)}
                  >
                    <Icon name="trash" />
                  </button>
                </div>
              ))
            ) : (
              <div className="ev-ann-empty">
                No announcements posted for this event yet.
              </div>
            )}
          </div>
        </div>

        <div className="card c12" data-k="list">
          <div className="head">
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <h3>Registered Participants</h3>
              <span className="pill">{participants.length}</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              {st === "Past" && !markingAttendance && (
                <button
                  type="button"
                  className="btn sm"
                  disabled={!participants.length}
                  onClick={handleStartAttendance}
                >
                  <Icon name="check" />
                  Mark Attendance
                </button>
              )}
              {st === "Past" && markingAttendance && (
                <>
                  <button
                    type="button"
                    className="btn ghost sm"
                    disabled={savingAttendance}
                    onClick={handleCancelAttendance}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="btn p sm"
                    disabled={savingAttendance}
                    onClick={() => void handleSaveAttendance()}
                  >
                    <Icon name="check" />
                    {savingAttendance ? "Saving..." : "Save Attendance"}
                  </button>
                </>
              )}
              <button
                type="button"
                className="btn sm"
                disabled={!participants.length}
                onClick={() => {
                  exportParticipantsToExcelCsv(event.name, participants);
                  onToast("Exported participant list for Excel");
                }}
              >
                Export to Excel
              </button>
            </div>
          </div>

          {loadingParticipants ? (
            <GdgLoader label="Loading registered participants..." minHeight={160} />
          ) : participants.length ? (
            <div className="ev-pt-table-wrap">
              <table className="ev-pt-table">
                <thead>
                  <tr>
                    <th>S.No</th>
                    <th>Name</th>
                    <th>Dept</th>
                    <th>Year</th>
                    <th>GitHub</th>
                    <th>LinkedIn</th>
                    <th>Reg. Date</th>
                    <th>Reg. Time</th>
                    {st === "Past" && <th>Attendance</th>}
                  </tr>
                </thead>
                <tbody>
                  {participants.map((p) => {
                    const ghLink =
                      p.githubUrl ||
                      (p.githubUsername
                        ? `https://github.com/${p.githubUsername}`
                        : null);
                    return (
                      <tr key={p.userId}>
                        <td className="mono">{p.serialNo}</td>
                        <td>
                          <b>{p.fullName}</b>
                        </td>
                        <td>{p.department || "—"}</td>
                        <td>{p.collegeYear || "—"}</td>
                        <td>
                          {ghLink ? (
                            <a
                              href={ghLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="ev-pt-link"
                            >
                              {p.githubUsername
                                ? `@${p.githubUsername}`
                                : ghLink}
                            </a>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td>
                          {p.linkedinUrl ? (
                            <a
                              href={p.linkedinUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="ev-pt-link"
                            >
                              {p.linkedinUrl.replace(/^https?:\/\/(www\.)?linkedin\.com\/in\//i, "in/")}
                            </a>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td>{formatRegistrationDate(p.registeredAt)}</td>
                        <td>{formatRegistrationTime(p.registeredAt)}</td>
                        {st === "Past" && (
                          <td>
                            {markingAttendance ? (
                              <label
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: 8,
                                  cursor: "pointer",
                                }}
                              >
                                <input
                                  type="checkbox"
                                  checked={Boolean(attendanceSelection[p.userId])}
                                  onChange={() =>
                                    handleToggleParticipantAttendance(p.userId)
                                  }
                                />
                                <span>
                                  {attendanceSelection[p.userId]
                                    ? "Attended"
                                    : "Absent"}
                                </span>
                              </label>
                            ) : p.attended ? (
                              <div style={{ display: "inline-flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                                <span className="pill ok">Attended</span>
                                {certByUserId[p.userId] ? (
                                  <span className="pill">
                                    Cert · {certByUserId[p.userId].certificateCode}
                                  </span>
                                ) : null}
                              </div>
                            ) : (
                              <span className="pill">Absent</span>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty">
              No participants have registered for this event yet.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
