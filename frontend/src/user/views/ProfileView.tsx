"use client";

import React, { useEffect, useState } from "react";
import {
  disconnectGitHub,
  getGitHubConnectUrl,
  removeProfileAvatar,
  updateProfile,
  uploadAvatar,
  type AuthUser,
  type FeaturedProject,
} from "@/lib/auth";
import { formatGithubStat } from "../utils";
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

const DEPARTMENTS = ["CSE", "IT", "ECE", "EE", "AI & ML", "Other"];
const YEARS = ["1st Year", "2nd Year", "3rd Year", "4th Year"];

export function ProfileView({ active, user, onUserUpdated, onToast }: ProfileViewProps) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  // Edit Avatar modal state
  const [avatarModalOpen, setAvatarModalOpen] = useState(false);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreviewUrl, setFilePreviewUrl] = useState<string | null>(null);
  const [avatarUrlInput, setAvatarUrlInput] = useState("");
  const [avatarModalError, setAvatarModalError] = useState<string | null>(null);

  // Pen quick-edit modal state (Name, Headline, Bio, Profile URLs)
  const [quickEditOpen, setQuickEditOpen] = useState(false);
  const [quickSaving, setQuickSaving] = useState(false);
  const [quickEditError, setQuickEditError] = useState<string | null>(null);
  const [githubDisconnecting, setGithubDisconnecting] = useState(false);

  // Tech stack inline add state
  const [addingTech, setAddingTech] = useState(false);
  const [newTechInput, setNewTechInput] = useState("");
  const [savingTech, setSavingTech] = useState(false);

  // Featured projects modal state
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [projectTitle, setProjectTitle] = useState("");
  const [projectDescription, setProjectDescription] = useState("");
  const [projectLiveUrl, setProjectLiveUrl] = useState("");
  const [projectRepoUrl, setProjectRepoUrl] = useState("");
  const [savingProject, setSavingProject] = useState(false);
  const [projectError, setProjectError] = useState<string | null>(null);

  // Edit Profile form state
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

  useEffect(() => {
    return () => {
      if (filePreviewUrl) {
        URL.revokeObjectURL(filePreviewUrl);
      }
    };
  }, [filePreviewUrl]);

  useEffect(() => {
    if (!avatarModalOpen && !quickEditOpen && !projectModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (avatarModalOpen && !avatarUploading) setAvatarModalOpen(false);
        if (quickEditOpen && !quickSaving) setQuickEditOpen(false);
        if (projectModalOpen && !savingProject) setProjectModalOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [avatarModalOpen, avatarUploading, quickEditOpen, quickSaving, projectModalOpen, savingProject]);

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
    : [];

  const featuredProjects = user?.featuredProjects || [];

  const openProjectModal = (project?: FeaturedProject) => {
    setEditingProjectId(project?.id || null);
    setProjectTitle(project?.title || "");
    setProjectDescription(project?.description || "");
    setProjectLiveUrl(project?.liveUrl || "");
    setProjectRepoUrl(project?.repoUrl || "");
    setProjectError(null);
    setProjectModalOpen(true);
  };

  const persistFeaturedProjects = async (nextProjects: FeaturedProject[], toastMsg: string) => {
    setSavingProject(true);
    try {
      const updated = await updateProfile({
        fullName: user?.fullName || "Participant",
        department: user?.department || null,
        collegeYear: user?.collegeYear || null,
        headline: user?.headline || null,
        bio: user?.bio || null,
        githubUrl: user?.githubUrl || null,
        linkedinUrl: user?.linkedinUrl || null,
        instagramUrl: user?.instagramUrl || null,
        youtubeUrl: user?.youtubeUrl || null,
        websiteUrl: user?.websiteUrl || null,
        techStack: user?.techStack || null,
        featuredProjects: nextProjects,
      });
      onUserUpdated?.(updated);
      onToast(toastMsg);
      return true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not save featured project.";
      setProjectError(msg);
      onToast(msg);
      return false;
    } finally {
      setSavingProject(false);
    }
  };

  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingProject) return;
    if (!projectTitle.trim()) {
      setProjectError("Project title is required.");
      return;
    }
    setProjectError(null);

    const payload: FeaturedProject = {
      id: editingProjectId || "",
      title: projectTitle.trim(),
      description: projectDescription.trim() || null,
      liveUrl: projectLiveUrl.trim() || null,
      repoUrl: projectRepoUrl.trim() || null,
    };

    const nextList = editingProjectId
      ? featuredProjects.map((p) => (p.id === editingProjectId ? payload : p))
      : [...featuredProjects, payload];

    const ok = await persistFeaturedProjects(
      nextList,
      editingProjectId ? "Project updated" : "Featured project added"
    );
    if (ok) {
      setProjectModalOpen(false);
    }
  };

  const handleDeleteProject = async (projectId: string) => {
    if (savingProject) return;
    const nextList = featuredProjects.filter((p) => p.id !== projectId);
    await persistFeaturedProjects(nextList, "Project removed");
  };

  const openQuickEditModal = () => {
    setFullName(user?.fullName || "");
    setDepartment(user?.department || "");
    setCollegeYear(user?.collegeYear || "");
    setHeadline(user?.headline || "");
    setBio(user?.bio || "");
    setGithubUrl(user?.githubUrl || "");
    setLinkedinUrl(user?.linkedinUrl || "");
    setInstagramUrl(user?.instagramUrl || "");
    setYoutubeUrl(user?.youtubeUrl || "");
    setWebsiteUrl(user?.websiteUrl || "");
    setQuickEditError(null);
    setQuickEditOpen(true);
  };

  const handleSaveQuickEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (quickSaving) return;
    if (!fullName.trim()) {
      setQuickEditError("Full name is required.");
      return;
    }

    setQuickEditError(null);
    setQuickSaving(true);
    try {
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
        techStack: user?.techStack || null,
      });
      onUserUpdated?.(updated);
      setQuickEditOpen(false);
      onToast("Profile details updated");
    } catch (err) {
      setQuickEditError(err instanceof Error ? err.message : "Could not save profile details.");
    } finally {
      setQuickSaving(false);
    }
  };

  const openEditor = () => {
    setFullName(user?.fullName || "");
    setDepartment(user?.department || "");
    setCollegeYear(user?.collegeYear || "");
    setHeadline(user?.headline || "");
    setBio(user?.bio || "");
    setTechStackInput(user?.techStack || "");
    setGithubUrl(user?.githubUrl || "");
    setLinkedinUrl(user?.linkedinUrl || "");
    setInstagramUrl(user?.instagramUrl || "");
    setYoutubeUrl(user?.youtubeUrl || "");
    setWebsiteUrl(user?.websiteUrl || "");
    setEditing(true);
  };

  const saveTechStackList = async (nextChips: string[], toastMsg: string) => {
    if (savingTech) return;
    setSavingTech(true);
    try {
      const updated = await updateProfile({
        fullName: user?.fullName || "Participant",
        department: user?.department || null,
        collegeYear: user?.collegeYear || null,
        headline: user?.headline || null,
        bio: user?.bio || null,
        githubUrl: user?.githubUrl || null,
        linkedinUrl: user?.linkedinUrl || null,
        instagramUrl: user?.instagramUrl || null,
        youtubeUrl: user?.youtubeUrl || null,
        websiteUrl: user?.websiteUrl || null,
        techStack: nextChips.length > 0 ? nextChips.join(", ") : null,
      });
      onUserUpdated?.(updated);
      onToast(toastMsg);
      return true;
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Could not update tech stack");
      return false;
    } finally {
      setSavingTech(false);
    }
  };

  const handleAddTechStack = async (e: React.FormEvent) => {
    e.preventDefault();
    const candidates = newTechInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (candidates.length === 0) return;

    const existingLower = new Set(techChips.map((c) => c.toLowerCase()));
    const additions = candidates.filter((item) => {
      const key = item.toLowerCase();
      if (existingLower.has(key)) return false;
      existingLower.add(key);
      return true;
    });

    if (additions.length === 0) {
      onToast("Tech already in your stack");
      return;
    }

    const ok = await saveTechStackList([...techChips, ...additions], "Tech stack updated");
    if (ok) {
      setNewTechInput("");
      setAddingTech(false);
    }
  };

  const handleRemoveTechStack = async (chip: string) => {
    const next = techChips.filter((c) => c !== chip);
    await saveTechStackList(next, `Removed ${chip}`);
  };

  const openAvatarModal = () => {
    if (filePreviewUrl) {
      URL.revokeObjectURL(filePreviewUrl);
    }
    setSelectedFile(null);
    setFilePreviewUrl(null);
    setAvatarUrlInput(user?.avatarUrl || "");
    setAvatarModalError(null);
    setAvatarModalOpen(true);
  };

  const handleAvatarFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarModalError(null);

    if (!file.type.startsWith("image/")) {
      setAvatarModalError("Please select a JPG, PNG, WebP, or GIF image.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setAvatarModalError("Image must be 5 MB or smaller.");
      return;
    }

    if (filePreviewUrl) {
      URL.revokeObjectURL(filePreviewUrl);
    }
    setSelectedFile(file);
    setFilePreviewUrl(URL.createObjectURL(file));
  };

  const handleSaveAvatar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (avatarUploading) return;
    setAvatarModalError(null);
    setAvatarUploading(true);

    try {
      let updated: AuthUser;
      if (selectedFile) {
        updated = await uploadAvatar(selectedFile);
      } else if (avatarUrlInput.trim()) {
        updated = await updateProfile({
          fullName: user?.fullName || "Participant",
          department: user?.department || null,
          collegeYear: user?.collegeYear || null,
          headline: user?.headline || null,
          bio: user?.bio || null,
          githubUrl: user?.githubUrl || null,
          linkedinUrl: user?.linkedinUrl || null,
          instagramUrl: user?.instagramUrl || null,
          youtubeUrl: user?.youtubeUrl || null,
          websiteUrl: user?.websiteUrl || null,
          techStack: user?.techStack || null,
          avatarUrl: avatarUrlInput.trim(),
          removeAvatar: false,
        });
      } else {
        updated = await removeProfileAvatar();
      }
      onUserUpdated?.(updated);
      setAvatarModalOpen(false);
      onToast(selectedFile ? "Avatar uploaded to Cloudinary" : "Avatar updated");
    } catch (err) {
      setAvatarModalError(
        err instanceof Error ? err.message : "Could not update avatar."
      );
    } finally {
      setAvatarUploading(false);
    }
  };

  const handleRemoveAvatar = async () => {
    if (avatarUploading) return;
    setAvatarModalError(null);
    setAvatarUploading(true);
    try {
      const updated = await removeProfileAvatar();
      onUserUpdated?.(updated);
      setAvatarModalOpen(false);
      onToast("Avatar removed — using initials");
    } catch (err) {
      setAvatarModalError(
        err instanceof Error ? err.message : "Could not remove avatar."
      );
    } finally {
      setAvatarUploading(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    if (!fullName.trim()) {
      onToast("Full name is required");
      return;
    }

    setSaving(true);
    try {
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

  const visibleSocialItems = [
    { label: "GitHub", icon: "github", url: user?.githubUrl?.trim() },
    { label: "LinkedIn", icon: "linkedin", url: user?.linkedinUrl?.trim() },
    { label: "Instagram", icon: "insta", url: user?.instagramUrl?.trim() },
    { label: "YouTube", icon: "youtube", url: user?.youtubeUrl?.trim() },
    { label: "Website", icon: "ext", url: user?.websiteUrl?.trim() },
  ].filter((item): item is { label: string; icon: string; url: string } => Boolean(item.url));

  const modalPreviewSrc = filePreviewUrl || avatarUrlInput.trim() || null;

  const isGithubConnected = Boolean(user?.githubConnected);

  const handleToggleGitHub = async () => {
    if (!isGithubConnected) {
      window.location.href = getGitHubConnectUrl();
      return;
    }
    if (githubDisconnecting) return;
    setGithubDisconnecting(true);
    try {
      const updated = await disconnectGitHub();
      onUserUpdated?.(updated);
      onToast("GitHub profile disconnected");
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Could not disconnect GitHub");
    } finally {
      setGithubDisconnecting(false);
    }
  };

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
            className={`btn ${isGithubConnected ? "bad" : "ghost"}`}
            onClick={handleToggleGitHub}
            disabled={githubDisconnecting}
            title={
              isGithubConnected && user?.githubUsername
                ? `Connected as @${user.githubUsername}`
                : "Connect your GitHub profile via OAuth"
            }
          >
            <Icon name="github" />
            {githubDisconnecting
              ? "Disconnecting..."
              : isGithubConnected
                ? "Disconnect GitHub"
                : "Connect GitHub"}
          </button>
          <button
            type="button"
            className="btn ghost"
            onClick={openAvatarModal}
          >
            <svg viewBox="0 0 24 24" className="ic" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 7h3l2-3h6l2 3h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2z" />
              <circle cx="12" cy="13" r="3.5" />
            </svg>
            Edit Avatar
          </button>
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
              <button
                type="button"
                className="pf-av-edit"
                onClick={openAvatarModal}
                aria-label="Edit avatar"
                title="Edit Avatar"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 7h3l2-3h6l2 3h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2z" />
                  <circle cx="12" cy="13" r="3.2" />
                </svg>
              </button>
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

                <div className="pf-head-right">
                  <div className="pf-academic" data-s title="Department and College Year">
                    <span className="mono">
                      <i />
                      Dept. · Year
                    </span>
                    <b>{academicDisplay}</b>
                  </div>
                  <button
                    type="button"
                    className="pf-pen-btn"
                    onClick={openQuickEditModal}
                    aria-label="Edit name, bio, headline, and profile URLs"
                    title="Edit name, bio, headline, and profile URLs"
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M12 20h9" />
                      <path d="M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4Z" />
                    </svg>
                  </button>
                </div>
              </div>

              <div className="role" data-s>
                {headlineDisplay}
              </div>
              <div className="bio" data-s>
                {bioDisplay}
              </div>
              {visibleSocialItems.length > 0 && (
                <div className="socials" data-s>
                  {visibleSocialItems.map((item) => (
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
                  ))}
                </div>
              )}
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
              <b className="num">{formatGithubStat(isGithubConnected, user?.githubRepos)}</b>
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
              <b className="num">{formatGithubStat(isGithubConnected, user?.githubCommits)}</b>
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
              <b className="num">{formatGithubStat(isGithubConnected, user?.githubContributions)}</b>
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
            <form onSubmit={handleSaveProfile}>
              <div className="pf-edit-grid">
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
            <button
              type="button"
              className="pf-pen-btn"
              style={{ width: "32px", height: "32px", borderRadius: "10px" }}
              onClick={() => {
                setAddingTech((prev) => !prev);
                setNewTechInput("");
              }}
              aria-label="Add tech stack"
              title="Add tech stack"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 5v14M5 12h14" />
              </svg>
            </button>
          </div>

          {addingTech && (
            <form
              onSubmit={handleAddTechStack}
              style={{ display: "flex", gap: "8px", marginBottom: techChips.length > 0 ? "12px" : 0 }}
            >
              <input
                type="text"
                autoFocus
                value={newTechInput}
                onChange={(e) => setNewTechInput(e.target.value)}
                placeholder="e.g. React, TypeScript, Spring Boot"
                disabled={savingTech}
                style={{
                  flex: 1,
                  minWidth: 0,
                  padding: "8px 12px",
                  borderRadius: "10px",
                  border: "1px solid var(--line-2)",
                  background: "var(--surface-2)",
                  color: "var(--text)",
                  font: "inherit",
                  fontSize: "13px",
                  outline: "none",
                }}
              />
              <button type="submit" className="btn pri sm" disabled={savingTech}>
                {savingTech ? "Saving..." : "Add"}
              </button>
            </form>
          )}

          {techChips.length > 0 && (
            <div className="tags" style={{ marginTop: 0 }}>
              {techChips.map((tech) => (
                <span
                  key={tech}
                  className="chp"
                  style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}
                >
                  <span>{tech}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveTechStack(tech)}
                    disabled={savingTech}
                    aria-label={`Remove ${tech}`}
                    title={`Remove ${tech}`}
                    style={{
                      background: "transparent",
                      border: 0,
                      padding: 0,
                      color: "var(--muted)",
                      cursor: "pointer",
                      fontSize: "13px",
                      lineHeight: 1,
                    }}
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}
        </Card>

        <Card className="c7" dataK="generic">
          <div className="head">
            <h3>Featured Projects</h3>
            <button
              type="button"
              className="pf-pen-btn"
              style={{ width: "32px", height: "32px", borderRadius: "10px" }}
              onClick={() => openProjectModal()}
              aria-label="Add featured project"
              title="Add featured project"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 5v14M5 12h14" />
              </svg>
            </button>
          </div>
          {featuredProjects.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {featuredProjects.map((project) => (
                <div key={project.id} className="proj">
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
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "8px" }}>
                      <h4 style={{ margin: 0 }}>{project.title}</h4>
                      <div style={{ display: "inline-flex", gap: "6px", flexShrink: 0 }}>
                        <button
                          type="button"
                          onClick={() => openProjectModal(project)}
                          disabled={savingProject}
                          aria-label={`Edit ${project.title}`}
                          title={`Edit ${project.title}`}
                          style={{
                            background: "transparent",
                            border: 0,
                            padding: "2px 4px",
                            color: "var(--muted)",
                            cursor: "pointer",
                            fontSize: "13px",
                          }}
                        >
                          ✎
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProject(project.id)}
                          disabled={savingProject}
                          aria-label={`Remove ${project.title}`}
                          title={`Remove ${project.title}`}
                          style={{
                            background: "transparent",
                            border: 0,
                            padding: "2px 4px",
                            color: "var(--muted)",
                            cursor: "pointer",
                            fontSize: "15px",
                            lineHeight: 1,
                          }}
                        >
                          ×
                        </button>
                      </div>
                    </div>
                    {project.description && <p>{project.description}</p>}
                    {(project.liveUrl || project.repoUrl) && (
                      <div className="bts" style={{ marginTop: project.description ? 0 : "10px" }}>
                        {project.liveUrl && (
                          <a
                            href={project.liveUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn ghost sm"
                          >
                            <Icon name="ext" />
                            Live Demo
                          </a>
                        )}
                        {project.repoUrl && (
                          <a
                            href={project.repoUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn ghost sm"
                          >
                            <Icon name="github" />
                            View Repo
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {avatarModalOpen && (
        <div
          className="av-modal-scrim"
          role="dialog"
          aria-modal="true"
          aria-labelledby="av-modal-title"
          onClick={() => {
            if (!avatarUploading) setAvatarModalOpen(false);
          }}
        >
          <div className="av-modal" onClick={(e) => e.stopPropagation()}>
            <div className="av-modal-head">
              <h3 id="av-modal-title">Edit Avatar</h3>
              <button
                type="button"
                className="av-modal-close"
                onClick={() => setAvatarModalOpen(false)}
                disabled={avatarUploading}
                aria-label="Close avatar modal"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveAvatar}>
              <div className="av-modal-preview">
                <div className="av-modal-ring">
                  <UserAvatar
                    name={displayName}
                    avatarUrl={modalPreviewSrc}
                    className="av-fill"
                  />
                </div>
                <div className="av-modal-meta">
                  <b>{displayName}</b>
                  <span>
                    {selectedFile
                      ? `Ready to upload to Cloudinary: ${selectedFile.name}`
                      : modalPreviewSrc
                        ? "Current profile photo"
                        : "Showing first & last name initials"}
                  </span>
                </div>
              </div>

              <div className="av-modal-btns">
                <label
                  htmlFor="cloudinary-avatar-file"
                  className="btn ghost sm"
                  style={{ cursor: "pointer" }}
                >
                  Choose Image (Cloudinary)
                  <input
                    id="cloudinary-avatar-file"
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={handleAvatarFileSelect}
                    style={{ display: "none" }}
                  />
                </label>

                <button
                  type="button"
                  className="btn ghost sm"
                  onClick={handleRemoveAvatar}
                  disabled={avatarUploading}
                >
                  Remove Photo (Use Initials)
                </button>
              </div>

              <div className="pf-edit-field">
                <label htmlFor="av-url-input">Or Paste Image URL</label>
                <input
                  id="av-url-input"
                  type="text"
                  value={avatarUrlInput}
                  onChange={(e) => {
                    setAvatarUrlInput(e.target.value);
                    if (selectedFile) {
                      setSelectedFile(null);
                      if (filePreviewUrl) URL.revokeObjectURL(filePreviewUrl);
                      setFilePreviewUrl(null);
                    }
                  }}
                  placeholder="https://res.cloudinary.com/..."
                />
              </div>

              {avatarModalError && (
                <p
                  role="alert"
                  style={{
                    margin: "12px 0 0",
                    fontSize: "13px",
                    fontWeight: 600,
                    color: "var(--red)",
                  }}
                >
                  {avatarModalError}
                </p>
              )}

              <div className="pf-edit-actions">
                <button
                  type="button"
                  className="btn ghost"
                  onClick={() => setAvatarModalOpen(false)}
                  disabled={avatarUploading}
                >
                  Cancel
                </button>
                <button type="submit" className="btn pri" disabled={avatarUploading}>
                  {avatarUploading
                    ? selectedFile
                      ? "Uploading to Cloudinary..."
                      : "Saving..."
                    : selectedFile
                      ? "Upload & Save"
                      : "Save Avatar"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {quickEditOpen && (
        <div
          className="av-modal-scrim"
          role="dialog"
          aria-modal="true"
          aria-labelledby="quick-edit-title"
          onClick={() => {
            if (!quickSaving) setQuickEditOpen(false);
          }}
        >
          <div className="av-modal" style={{ maxWidth: "540px" }} onClick={(e) => e.stopPropagation()}>
            <div className="av-modal-head">
              <h3 id="quick-edit-title">Edit Profile Details</h3>
              <button
                type="button"
                className="av-modal-close"
                onClick={() => setQuickEditOpen(false)}
                disabled={quickSaving}
                aria-label="Close edit modal"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveQuickEdit}>
              <div className="pf-edit-grid">
                <div className="pf-edit-field full">
                  <label htmlFor="qe-fullname">Name</label>
                  <input
                    id="qe-fullname"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Your full name"
                  />
                </div>

                <div className="pf-edit-field full">
                  <label htmlFor="qe-headline">Headline</label>
                  <input
                    id="qe-headline"
                    type="text"
                    value={headline}
                    onChange={(e) => setHeadline(e.target.value)}
                    placeholder="e.g. Full Stack Developer | Open Source"
                  />
                </div>

                <div className="pf-edit-field">
                  <label htmlFor="qe-dept">Department / Branch</label>
                  <select
                    id="qe-dept"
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
                  <label htmlFor="qe-year">College Year</label>
                  <select
                    id="qe-year"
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
                  <label htmlFor="qe-bio">Bio</label>
                  <textarea
                    id="qe-bio"
                    rows={2}
                    maxLength={300}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Tell the community what you love building..."
                  />
                </div>

                <div className="pf-edit-field">
                  <label htmlFor="qe-github">GitHub URL</label>
                  <input
                    id="qe-github"
                    type="text"
                    value={githubUrl}
                    onChange={(e) => setGithubUrl(e.target.value)}
                    placeholder="https://github.com/username"
                  />
                </div>

                <div className="pf-edit-field">
                  <label htmlFor="qe-linkedin">LinkedIn URL</label>
                  <input
                    id="qe-linkedin"
                    type="text"
                    value={linkedinUrl}
                    onChange={(e) => setLinkedinUrl(e.target.value)}
                    placeholder="https://linkedin.com/in/username"
                  />
                </div>

                <div className="pf-edit-field">
                  <label htmlFor="qe-insta">Instagram URL</label>
                  <input
                    id="qe-insta"
                    type="text"
                    value={instagramUrl}
                    onChange={(e) => setInstagramUrl(e.target.value)}
                    placeholder="https://instagram.com/username"
                  />
                </div>

                <div className="pf-edit-field">
                  <label htmlFor="qe-yt">YouTube URL</label>
                  <input
                    id="qe-yt"
                    type="text"
                    value={youtubeUrl}
                    onChange={(e) => setYoutubeUrl(e.target.value)}
                    placeholder="https://youtube.com/@channel"
                  />
                </div>

                <div className="pf-edit-field full">
                  <label htmlFor="qe-web">Website / Portfolio URL</label>
                  <input
                    id="qe-web"
                    type="text"
                    value={websiteUrl}
                    onChange={(e) => setWebsiteUrl(e.target.value)}
                    placeholder="https://yourportfolio.dev"
                  />
                </div>
              </div>

              {quickEditError && (
                <p
                  role="alert"
                  style={{
                    margin: "12px 0 0",
                    fontSize: "13px",
                    fontWeight: 600,
                    color: "var(--red)",
                  }}
                >
                  {quickEditError}
                </p>
              )}

              <div className="pf-edit-actions">
                <button
                  type="button"
                  className="btn ghost"
                  onClick={() => setQuickEditOpen(false)}
                  disabled={quickSaving}
                >
                  Cancel
                </button>
                <button type="submit" className="btn pri" disabled={quickSaving}>
                  {quickSaving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {projectModalOpen && (
        <div
          className="av-modal-scrim"
          role="dialog"
          aria-modal="true"
          aria-labelledby="project-modal-title"
          onClick={() => {
            if (!savingProject) setProjectModalOpen(false);
          }}
        >
          <div className="av-modal" style={{ maxWidth: "500px" }} onClick={(e) => e.stopPropagation()}>
            <div className="av-modal-head">
              <h3 id="project-modal-title">
                {editingProjectId ? "Edit Featured Project" : "Add Featured Project"}
              </h3>
              <button
                type="button"
                className="av-modal-close"
                onClick={() => setProjectModalOpen(false)}
                disabled={savingProject}
                aria-label="Close project modal"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveProject}>
              <div className="pf-edit-grid">
                <div className="pf-edit-field full">
                  <label htmlFor="proj-title">Project Title</label>
                  <input
                    id="proj-title"
                    type="text"
                    required
                    maxLength={100}
                    value={projectTitle}
                    onChange={(e) => setProjectTitle(e.target.value)}
                    placeholder="e.g. GDG Event Tracker"
                  />
                </div>

                <div className="pf-edit-field full">
                  <label htmlFor="proj-desc">Short Description</label>
                  <textarea
                    id="proj-desc"
                    rows={2}
                    maxLength={220}
                    value={projectDescription}
                    onChange={(e) => setProjectDescription(e.target.value)}
                    placeholder="What does this project do?"
                  />
                </div>

                <div className="pf-edit-field full">
                  <label htmlFor="proj-live">Live Demo URL (Optional)</label>
                  <input
                    id="proj-live"
                    type="text"
                    value={projectLiveUrl}
                    onChange={(e) => setProjectLiveUrl(e.target.value)}
                    placeholder="https://your-demo.vercel.app"
                  />
                </div>

                <div className="pf-edit-field full">
                  <label htmlFor="proj-repo">Repository URL (Optional)</label>
                  <input
                    id="proj-repo"
                    type="text"
                    value={projectRepoUrl}
                    onChange={(e) => setProjectRepoUrl(e.target.value)}
                    placeholder="https://github.com/username/repo"
                  />
                </div>
              </div>

              {projectError && (
                <p
                  role="alert"
                  style={{
                    margin: "12px 0 0",
                    fontSize: "13px",
                    fontWeight: 600,
                    color: "var(--red)",
                  }}
                >
                  {projectError}
                </p>
              )}

              <div className="pf-edit-actions">
                <button
                  type="button"
                  className="btn ghost"
                  onClick={() => setProjectModalOpen(false)}
                  disabled={savingProject}
                >
                  Cancel
                </button>
                <button type="submit" className="btn pri" disabled={savingProject}>
                  {savingProject ? "Saving..." : editingProjectId ? "Save Project" : "Add Project"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
