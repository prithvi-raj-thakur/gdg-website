"use client";

import React, { useState } from "react";
import { updateProfile, type AuthUser } from "@/lib/auth";
import { Card } from "../components/Card";
import { SplitWords } from "../components/SplitHeading";
import { Icon } from "../components/SvgSymbols";
import { UserAvatar } from "../components/UserAvatar";

interface ProfileViewProps {
  active: boolean;
  user?: AuthUser | null;
  onUserUpdated?: (user: AuthUser) => void;
  onToast: (msg: string) => void;
}

const DEFAULT_TECH_STACK = ["React", "Next.js", "Python", "Firebase", "Git", "Tailwind CSS"];
const DEPARTMENTS = ["CSE", "IT", "ECE", "EE", "AI & ML", "Other"];
const YEARS = ["1st Year", "2nd Year", "3rd Year", "4th Year"];

export function ProfileView({ active, user, onUserUpdated, onToast }: ProfileViewProps) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  const [fullName, setFullName] = useState("");
  const [department, setDepartment] = useState("");
  const [collegeYear, setCollegeYear] = useState("");
  const [headline, setHeadline] = useState("");
  const [bio, setBio] = useState("");
  const [techStackInput, setTechStackInput] = useState("");
  const [githubUrl, setGithubUrl] = useState("");
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [instagramUrl, setInstagramUrl] = useState("");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [avatarUrlInput, setAvatarUrlInput] = useState("");
  const [removeAvatar, setRemoveAvatar] = useState(false);

  const displayName = user?.fullName || "Participant";

  const deptDisplay = user?.department?.trim() || "blank";
  const yearDisplay = user?.collegeYear?.trim() || "blank";
  const academicDisplay = `${deptDisplay}-${yearDisplay}`;

  const headlineDisplay = user?.headline?.trim() || "GDG on Campus NSEC Participant";
  const bioDisplay =
    user?.bio?.trim() ||
    "Building cool stuff, learning new tech, and contributing to open source.";

  const techChips = user?.techStack?.trim()
    ? user.techStack
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean)
    : DEFAULT_TECH_STACK;

  const openEditor = () => {
    setFullName(user?.fullName || "");
    setDepartment(user?.department || "");
    setCollegeYear(user?.collegeYear || "");
    setHeadline(user?.headline || "");
    setBio(user?.bio || "");
    setTechStackInput(user?.techStack || DEFAULT_TECH_STACK.join(", "));
    setGithubUrl(user?.githubUrl || "");
    setLinkedinUrl(user?.linkedinUrl || "");
    setInstagramUrl(user?.instagramUrl || "");
    setYoutubeUrl(user?.youtubeUrl || "");
    setWebsiteUrl(user?.websiteUrl || "");
    setAvatarUrlInput(user?.avatarUrl || "");
    setRemoveAvatar(false);
    setEditing(true);
  };

  const handleAvatarFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      onToast("Please select an image file");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);

        const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
        setAvatarUrlInput(dataUrl);
        setRemoveAvatar(false);
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    if (!fullName.trim()) {
      onToast("Full name is required");
      return;
    }

    setSaving(true);
    try {
      const trimmedAvatar = avatarUrlInput.trim();
      const updated = await updateProfile({
        fullName: fullName.trim(),
        department: department.trim() || null,
        collegeYear: collegeYear.trim() || null,
        headline: headline.trim() || null,
        bio: bio.trim() || null,
        githubUrl: githubUrl.trim() || null,
        linkedinUrl: linkedinUrl.trim() || null,
        instagramUrl: instagramUrl.trim() || null,
        youtubeUrl: youtubeUrl.trim() || null,
        websiteUrl: websiteUrl.trim() || null,
        techStack: techStackInput.trim() || null,
        avatarUrl: removeAvatar ? null : trimmedAvatar || null,
        removeAvatar: removeAvatar || (!trimmedAvatar && Boolean(user?.avatarUrl)),
      });
      onUserUpdated?.(updated);
      setEditing(false);
      onToast("Profile updated");
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Could not save profile");
    } finally {
      setSaving(false);
    }
  };

  const socialItems: Array<{ label: string; icon: string; url?: string | null }> = [
    { label: "GitHub", icon: "github", url: user?.githubUrl },
    { label: "LinkedIn", icon: "linkedin", url: user?.linkedinUrl },
    { label: "Instagram", icon: "insta", url: user?.instagramUrl },
    { label: "YouTube", icon: "youtube", url: user?.youtubeUrl },
    { label: "Website", icon: "ext", url: user?.websiteUrl },
  ];

  return (
    <section className={`view${active ? " on" : ""}`} data-view="profile">
      <div className="page-head sm">
        <div>
          <h1>
            <SplitWords text="Developer Profile" />
          </h1>
          <p>Showcase your skills, projects and contributions.</p>
        </div>
        <div className="ph-actions">
          <button
            type="button"
            className="btn ghost"
            onClick={() => (editing ? setEditing(false) : openEditor())}
          >
            <Icon name="user" />
            {editing ? "Close Editor" : "Edit Profile"}
          </button>
        </div>
      </div>

      <div className="grid">
        <Card className="c8" dataK="generic">
          <div className="pf">
            <div className="p-av pop">
              <span className="ring-g" />
              <UserAvatar name={displayName} avatarUrl={user?.avatarUrl} />
              <span className="on" />
            </div>
            <div className="pf-info">
              <div className="pf-head">
                <div style={{ minWidth: 0 }}>
                  <h2 data-s>
                    {displayName}{" "}
                    <svg viewBox="0 0 24 24">
                      <path
                        fill="#1a73e8"
                        d="M12 2l2.4 2 3.1-.3 1 3 2.7 1.6-.9 3 .9 3-2.7 1.6-1 3-3.1-.3L12 22l-2.4-2-3.1.3-1-3-2.7-1.6.9-3-.9-3 2.7-1.6 1-3 3.1.3z"
                      />
                      <path
                        d="M8.5 12l2.5 2.5 4.5-5"
                        stroke="#fff"
                        fill="none"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </h2>
                  <div className="h" data-s>
                    {user?.email || "participant@nsec.ac.in"}
                  </div>
                </div>

                <div className="pf-academic" data-s title="Department and College Year">
                  <span className="mono">
                    <i />
                    Dept. · Year
                  </span>
                  <b>{academicDisplay}</b>
                </div>
              </div>

              <div className="role" data-s>
                {headlineDisplay}
              </div>
              <div className="bio" data-s>
                {bioDisplay}
              </div>
              <div className="socials" data-s>
                {socialItems.map((item) =>
                  item.url ? (
                    <a
                      key={item.label}
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="sq"
                      aria-label={item.label}
                      title={item.label}
                    >
                      <Icon name={item.icon} />
                    </a>
                  ) : (
                    <a
                      key={item.label}
                      href="#"
                      className="sq"
                      aria-label={item.label}
                      title={`${item.label} not set`}
                      onClick={(e) => {
                        e.preventDefault();
                        onToast(`${item.label} link not added yet — click Edit Profile`);
                      }}
                    >
                      <Icon name={item.icon} />
                    </a>
                  )
                )}
              </div>
            </div>
          </div>
        </Card>

        <div className="c4 stats">
          <Card className="stat" dataK="stat">
            <div className="top">
              <span className="mono">
                <i style={{ background: "var(--blue)" }} />
                Repos
              </span>
              <span className="ico">
                <Icon name="repo" />
              </span>
            </div>
            <div className="val">
              <b className="num" data-count="120">
                120
              </b>
            </div>
          </Card>

          <Card className="stat" dataK="stat">
            <div className="top">
              <span className="mono">
                <i style={{ background: "var(--green)" }} />
                Commits
              </span>
              <span className="ico">
                <Icon name="commit" />
              </span>
            </div>
            <div className="val">
              <b className="num" data-count="4.8" data-dec="1" data-suf="k">
                4.8k
              </b>
            </div>
          </Card>

          <Card className="stat" dataK="stat">
            <div className="top">
              <span className="mono">
                <i style={{ background: "var(--yellow)" }} />
                Contributions
              </span>
              <span className="ico">
                <Icon name="contrib" />
              </span>
            </div>
            <div className="val">
              <b className="num" data-count="628">
                628
              </b>
            </div>
          </Card>

          <Card className="stat" dataK="stat">
            <div className="top">
              <span className="mono">
                <i style={{ background: "var(--red)" }} />
                Events
              </span>
              <span className="ico">
                <Icon name="cal" />
              </span>
            </div>
            <div className="val">
              <b className="num" data-count="8">
                8
              </b>
            </div>
          </Card>
        </div>

        {editing && (
          <Card className="c12" dataK="generic">
            <div className="head">
              <h3>Edit Profile</h3>
            </div>
            <form onSubmit={handleSave}>
              <div className="pf-edit-grid">
                <div className="pf-edit-field full">
                  <label>Profile Photo</label>
                  <div style={{ display: "flex", alignItems: "center", gap: "14px", flexWrap: "wrap" }}>
                    <div
                      style={{
                        width: "56px",
                        height: "56px",
                        borderRadius: "50%",
                        overflow: "hidden",
                        border: "1px solid var(--line-2)",
                        flexShrink: 0,
                      }}
                    >
                      <UserAvatar
                        name={fullName || displayName}
                        avatarUrl={removeAvatar ? null : avatarUrlInput}
                        className="av-fill"
                      />
                    </div>
                    <label
                      htmlFor="pf-avatar-file"
                      className="btn ghost sm"
                      style={{ cursor: "pointer", textTransform: "none", letterSpacing: "normal" }}
                    >
                      Upload Image
                      <input
                        id="pf-avatar-file"
                        type="file"
                        accept="image/*"
                        onChange={handleAvatarFileChange}
                        style={{ display: "none" }}
                      />
                    </label>
                    <button
                      type="button"
                      className="btn ghost sm"
                      onClick={() => {
                        setAvatarUrlInput("");
                        setRemoveAvatar(true);
                      }}
                    >
                      Use Initials
                    </button>
                    <input
                      id="pf-avatar-url"
                      type="text"
                      value={avatarUrlInput.startsWith("data:image/") ? "" : avatarUrlInput}
                      onChange={(e) => {
                        setAvatarUrlInput(e.target.value);
                        setRemoveAvatar(false);
                      }}
                      placeholder="Or paste profile image URL (https://...)"
                      style={{ flex: "1 1 220px" }}
                    />
                  </div>
                </div>

                <div className="pf-edit-field">
                  <label htmlFor="pf-fullname">Full Name</label>
                  <input
                    id="pf-fullname"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Your full name"
                  />
                </div>

                <div className="pf-edit-field">
                  <label htmlFor="pf-headline">Headline</label>
                  <input
                    id="pf-headline"
                    type="text"
                    value={headline}
                    onChange={(e) => setHeadline(e.target.value)}
                    placeholder="e.g. Full Stack Developer | Open Source"
                  />
                </div>

                <div className="pf-edit-field">
                  <label htmlFor="pf-dept">Department / Branch</label>
                  <select
                    id="pf-dept"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                  >
                    <option value="">blank</option>
                    {DEPARTMENTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="pf-edit-field">
                  <label htmlFor="pf-year">College Year</label>
                  <select
                    id="pf-year"
                    value={collegeYear}
                    onChange={(e) => setCollegeYear(e.target.value)}
                  >
                    <option value="">blank</option>
                    {YEARS.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="pf-edit-field full">
                  <label htmlFor="pf-bio">Bio</label>
                  <textarea
                    id="pf-bio"
                    rows={2}
                    maxLength={300}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Tell the community what you love building..."
                  />
                </div>

                <div className="pf-edit-field full">
                  <label htmlFor="pf-tech">Tech Stack (comma separated)</label>
                  <input
                    id="pf-tech"
                    type="text"
                    value={techStackInput}
                    onChange={(e) => setTechStackInput(e.target.value)}
                    placeholder="React, Next.js, Java, Spring Boot"
                  />
                </div>

                <div className="pf-edit-field">
                  <label htmlFor="pf-github">GitHub URL</label>
                  <input
                    id="pf-github"
                    type="text"
                    value={githubUrl}
                    onChange={(e) => setGithubUrl(e.target.value)}
                    placeholder="https://github.com/username"
                  />
                </div>

                <div className="pf-edit-field">
                  <label htmlFor="pf-linkedin">LinkedIn URL</label>
                  <input
                    id="pf-linkedin"
                    type="text"
                    value={linkedinUrl}
                    onChange={(e) => setLinkedinUrl(e.target.value)}
                    placeholder="https://linkedin.com/in/username"
                  />
                </div>

                <div className="pf-edit-field">
                  <label htmlFor="pf-insta">Instagram URL</label>
                  <input
                    id="pf-insta"
                    type="text"
                    value={instagramUrl}
                    onChange={(e) => setInstagramUrl(e.target.value)}
                    placeholder="https://instagram.com/username"
                  />
                </div>

                <div className="pf-edit-field">
                  <label htmlFor="pf-yt">YouTube URL</label>
                  <input
                    id="pf-yt"
                    type="text"
                    value={youtubeUrl}
                    onChange={(e) => setYoutubeUrl(e.target.value)}
                    placeholder="https://youtube.com/@channel"
                  />
                </div>

                <div className="pf-edit-field full">
                  <label htmlFor="pf-web">Website / Portfolio URL</label>
                  <input
                    id="pf-web"
                    type="text"
                    value={websiteUrl}
                    onChange={(e) => setWebsiteUrl(e.target.value)}
                    placeholder="https://yourportfolio.dev"
                  />
                </div>
              </div>

              <div className="pf-edit-actions">
                <button
                  type="button"
                  className="btn ghost"
                  onClick={() => setEditing(false)}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button type="submit" className="btn pri" disabled={saving}>
                  {saving ? "Saving..." : "Save Profile"}
                </button>
              </div>
            </form>
          </Card>
        )}

        <Card className="c5" dataK="generic">
          <div className="head">
            <h3>Tech Stack</h3>
          </div>
          <div className="tags" style={{ marginTop: 0 }}>
            {techChips.map((tech) => (
              <span key={tech} className="chp" data-s>
                {tech}
              </span>
            ))}
          </div>
        </Card>

        <Card className="c7" dataK="generic">
          <div className="head">
            <h3>Featured Projects</h3>
          </div>
          <div className="proj" data-s>
            <div className="thumb">
              <svg viewBox="0 0 150 96" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
                <rect width="150" height="96" fill="var(--thumb)" />
                <rect x="0" y="0" width="150" height="14" fill="var(--surface-2)" />
                <circle cx="8" cy="7" r="2" fill="#ea4335" />
                <circle cx="15" cy="7" r="2" fill="#fbbc04" />
                <circle cx="22" cy="7" r="2" fill="#34a853" />
                <rect x="14" y="26" width="70" height="8" rx="3" fill="var(--line-2)" />
                <rect x="14" y="40" width="102" height="5" rx="2" fill="var(--line)" />
                <rect x="14" y="50" width="88" height="5" rx="2" fill="var(--line)" />
                <rect x="14" y="66" width="36" height="14" rx="5" fill="#4285f4" />
              </svg>
            </div>
            <div style={{ minWidth: 0 }}>
              <h4>Nidhi Setu</h4>
              <p>AICTE FDR Sentinel Portal</p>
              <div className="bts">
                <button
                  type="button"
                  className="btn ghost sm"
                  data-toast="Live demo link not set yet"
                  onClick={() => onToast("Live demo link not set yet")}
                >
                  <Icon name="ext" />
                  Live Demo
                </button>
                <button
                  type="button"
                  className="btn ghost sm"
                  data-toast="Repository link not set yet"
                  onClick={() => onToast("Repository link not set yet")}
                >
                  <Icon name="github" />
                  View Repo
                </button>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </section>
  );
}
