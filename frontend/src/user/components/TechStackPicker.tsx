"use client";

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { AlertCircle, Check, Plus, Search, Sparkles, X } from "lucide-react";
import BorderGlow from "@/components/BorderGlow";
import {
  MAX_TECH_STACK,
  TECH_CATEGORIES,
  TECH_STACK_DATABASE,
  findTechMeta,
  resolveCanonicalTechName,
  searchTechnologies,
  type TechCategory,
} from "../data/techStackDb";
import { TechIcon } from "./TechIcon";

interface TechStackPickerProps {
  selected: string[];
  expanded: boolean;
  onExpandedChange: (open: boolean) => void;
  onChange: (nextSelected: string[], toastMsg?: string) => void;
}

export function TechStackPicker({
  selected,
  expanded,
  onExpandedChange,
  onChange,
}: TechStackPickerProps) {
  const [query, setQuery] = useState("");
  const [activeTab, setActiveTab] = useState<TechCategory | "popular" | "all">("popular");
  const [feedback, setFeedback] = useState<string | null>(null);

  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);

  const selectedLower = useMemo(
    () => new Set(selected.map((s) => s.toLowerCase())),
    [selected]
  );

  const isLimitReached = selected.length >= MAX_TECH_STACK;
  const progressPct = Math.round((selected.length / MAX_TECH_STACK) * 100);
  const trimmedQuery = query.trim().replace(/\s+/g, " ");
  const hasQuery = trimmedQuery.length > 0;

  const suggestions = useMemo(
    () => searchTechnologies(query, hasQuery ? "all" : activeTab),
    [query, hasQuery, activeTab]
  );

  useLayoutEffect(() => {
    if (!expanded || !drawerRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.fromTo(
      drawerRef.current,
      { opacity: 0, y: -8, scale: 0.985 },
      { opacity: 1, y: 0, scale: 1, duration: 0.32, ease: "expo.out", clearProps: "transform,opacity" }
    );
  }, [expanded]);

  const exactCanonicalQuery = useMemo(
    () => (trimmedQuery ? resolveCanonicalTechName(trimmedQuery) : ""),
    [trimmedQuery]
  );

  const queryMatchesDb = useMemo(
    () => Boolean(exactCanonicalQuery && findTechMeta(exactCanonicalQuery)),
    [exactCanonicalQuery]
  );

  const queryAlreadySelected = useMemo(
    () => Boolean(exactCanonicalQuery && selectedLower.has(exactCanonicalQuery.toLowerCase())),
    [exactCanonicalQuery, selectedLower]
  );

  const canAddCustom =
    hasQuery &&
    !queryMatchesDb &&
    trimmedQuery.length <= 40 &&
    !trimmedQuery.includes(",");

  useEffect(() => {
    if (!expanded) return;
    const focusTimer = setTimeout(() => inputRef.current?.focus(), 40);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onExpandedChange(false);
        setQuery("");
        setFeedback(null);
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (rootRef.current?.contains(target) || target.closest(".ts-head-toggle")) {
        return;
      }
      onExpandedChange(false);
    };

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      clearTimeout(focusTimer);
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [expanded, onExpandedChange]);

  const handleAddTech = (rawName: string) => {
    const canonical = resolveCanonicalTechName(rawName);
    if (!canonical) return;

    if (canonical.includes(",")) {
      setFeedback("Add technologies one by one (without commas).");
      return;
    }

    if (selectedLower.has(canonical.toLowerCase())) {
      setFeedback(`${canonical} is already selected.`);
      return;
    }

    if (selected.length >= MAX_TECH_STACK) {
      setFeedback(`Maximum ${MAX_TECH_STACK}/${MAX_TECH_STACK} reached. Remove one to add another.`);
      return;
    }

    setFeedback(null);
    onChange([...selected, canonical], `Added ${canonical}`);
  };

  const handleRemoveTech = (techName: string) => {
    setFeedback(null);
    const next = selected.filter((item) => item.toLowerCase() !== techName.toLowerCase());
    onChange(next, `Removed ${techName}`);
  };

  const handleToggleOption = (techName: string) => {
    if (selectedLower.has(techName.toLowerCase())) {
      handleRemoveTech(techName);
      return;
    }
    handleAddTech(techName);
  };

  const handleCustomSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!trimmedQuery) return;

    if (trimmedQuery.includes(",")) {
      setFeedback("Add custom technologies one by one (no commas).");
      return;
    }
    if (trimmedQuery.length > 40) {
      setFeedback("Technology name must be 40 characters or fewer.");
      return;
    }
    if (queryAlreadySelected) {
      setFeedback(`${exactCanonicalQuery} is already in your stack.`);
      return;
    }
    if (isLimitReached) {
      setFeedback(`Maximum ${MAX_TECH_STACK}/${MAX_TECH_STACK} reached. Remove one first.`);
      return;
    }

    handleAddTech(exactCanonicalQuery);
    setQuery("");
  };

  return (
    <div ref={rootRef} className="ts-inline-root">
      <div className="ts-progress-track ts-card-progress" aria-hidden="true">
        <div
          className={`ts-progress-fill${isLimitReached ? " full" : ""}`}
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {expanded && (
        <div ref={drawerRef} className="ts-drawer">
          <form onSubmit={handleCustomSubmit} className="ts-search-row">
            <BorderGlow
              backgroundColor="var(--surface-2)"
              borderColor="var(--accent-line)"
              borderRadius={11}
              glowRadius={20}
              glowIntensity={0.8}
              fillOpacity={0.26}
              edgeSensitivity={8}
              coneSpread={34}
              boxShadow="none"
              style={{ flex: 1, minWidth: 0 }}
            >
              <div className="ts-search-inner">
                <Search size={14} className="ts-search-ic" aria-hidden="true" />
                <input
                  ref={inputRef}
                  id="tech-stack-search-input"
                  type="text"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    if (feedback) setFeedback(null);
                  }}
                  placeholder={
                    isLimitReached
                      ? `Limit ${MAX_TECH_STACK}/${MAX_TECH_STACK} reached — remove a tag below`
                      : `Search ${TECH_STACK_DATABASE.length} technologies or add custom...`
                  }
                  aria-label="Search technologies or add custom"
                  role="combobox"
                  aria-autocomplete="list"
                  aria-controls="tech-stack-suggestions"
                  aria-expanded={expanded}
                />
                {query && (
                  <button
                    type="button"
                    className="ts-search-clear"
                    onClick={() => {
                      setQuery("");
                      setFeedback(null);
                      inputRef.current?.focus();
                    }}
                    aria-label="Clear search"
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
            </BorderGlow>

            {canAddCustom && (
              <button
                type="submit"
                className="ts-grad-action"
                disabled={isLimitReached || queryAlreadySelected}
              >
                <Plus size={14} strokeWidth={2.2} />
                <span>Add</span>
              </button>
            )}
          </form>

          {isLimitReached && (
            <div className="ts-limit-banner" role="status">
              <AlertCircle size={14} strokeWidth={2} />
              <span>
                Maximum limit reached ({MAX_TECH_STACK}/{MAX_TECH_STACK}). Remove a tag below to add another.
              </span>
            </div>
          )}

          {feedback && !isLimitReached && (
            <div className="ts-feedback-banner" role="status">
              <AlertCircle size={14} strokeWidth={2} />
              <span>{feedback}</span>
            </div>
          )}

          {!hasQuery && (
            <div className="ts-cat-tabs" role="tablist" aria-label="Technology categories">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "popular"}
                className={`ts-cat-tab${activeTab === "popular" ? " active" : ""}`}
                onClick={() => setActiveTab("popular")}
              >
                <Sparkles size={11} />
                <span>Popular (10)</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "all"}
                className={`ts-cat-tab${activeTab === "all" ? " active" : ""}`}
                onClick={() => setActiveTab("all")}
              >
                All ({TECH_STACK_DATABASE.length})
              </button>
              {TECH_CATEGORIES.map((cat) => (
                <button
                  key={cat.key}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === cat.key}
                  className={`ts-cat-tab${activeTab === cat.key ? " active" : ""}`}
                  onClick={() => setActiveTab(cat.key)}
                >
                  {cat.shortLabel}
                </button>
              ))}
            </div>
          )}

          <div
            id="tech-stack-suggestions"
            className="ts-drawer-results"
            role="listbox"
            aria-label="Technology suggestions"
          >
            <div className="ts-drawer-meta">
              <span className="mono">
                {hasQuery
                  ? `${suggestions.length} match${suggestions.length === 1 ? "" : "es"}`
                  : activeTab === "popular"
                    ? "Popular Suggestions (10)"
                    : activeTab === "all"
                      ? `All Technologies (${TECH_STACK_DATABASE.length})`
                      : activeTab}
              </span>
              {hasQuery && canAddCustom && !isLimitReached && !queryAlreadySelected && (
                <button
                  type="button"
                  className="ts-custom-pill-btn"
                  onClick={() => handleCustomSubmit()}
                >
                  <Plus size={12} strokeWidth={2.3} />
                  <span>Add &ldquo;{trimmedQuery}&rdquo;</span>
                </button>
              )}
            </div>

            {suggestions.length > 0 ? (
              <div className="ts-pop-grid">
                {suggestions.map((item) => {
                  const isSelected = selectedLower.has(item.name.toLowerCase());
                  const disabled = !isSelected && isLimitReached;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      disabled={disabled}
                      onClick={() => handleToggleOption(item.name)}
                      className={`ts-pill-btn${isSelected ? " selected" : ""}`}
                      title={
                        isSelected
                          ? `Remove ${item.name}`
                          : isLimitReached
                            ? `Limit ${MAX_TECH_STACK}/${MAX_TECH_STACK} reached`
                            : `Add ${item.name}`
                      }
                    >
                      <TechIcon name={item.name} size={13} active={isSelected} />
                      <span>{item.name}</span>
                      {isSelected && <Check size={12} strokeWidth={2.5} className="ts-pill-check" />}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="ts-pop-empty-box">
                <span>No predefined match for &ldquo;{trimmedQuery}&rdquo;.</span>
                {canAddCustom && !isLimitReached && !queryAlreadySelected && (
                  <button
                    type="button"
                    className="ts-grad-action sm"
                    onClick={() => handleCustomSubmit()}
                  >
                    <Plus size={13} strokeWidth={2.2} />
                    <span>Add &ldquo;{trimmedQuery}&rdquo;</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {selected.length > 0 ? (
        <div className="tags ts-profile-tags" style={{ marginTop: expanded ? "12px" : 0 }}>
          {selected.map((tech) => (
            <span key={tech} className="chp ts-profile-tag ts-pill-btn">
              <TechIcon name={tech} size={13} />
              <span className="ts-tag-label">{tech}</span>
              <button
                type="button"
                className="ts-profile-rm"
                onClick={() => handleRemoveTech(tech)}
                aria-label={`Remove ${tech}`}
                title={`Remove ${tech}`}
              >
                <X size={12} strokeWidth={2.3} />
              </button>
            </span>
          ))}
        </div>
      ) : (
        !expanded && (
          <button
            type="button"
            className="ts-empty-cta"
            onClick={() => onExpandedChange(true)}
          >
            <Plus size={15} strokeWidth={2.2} />
            <span>Add technologies (0/{MAX_TECH_STACK})</span>
          </button>
        )
      )}
    </div>
  );
}
