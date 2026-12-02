"use client";

import React from "react";
import type { AdminEvent, GalleryUpload } from "../types";
import { gradStyle } from "../utils";
import { Card } from "../components/Card";
import { SplitWords } from "../components/SplitHeading";
import { Icon, LogoMini } from "../components/SvgSymbols";

interface GalleryViewProps {
  active: boolean;
  events: AdminEvent[];
  uploads: GalleryUpload[];
  onUploadPhotos: () => void;
}

export function GalleryView({ active, events, uploads, onUploadPhotos }: GalleryViewProps) {
  return (
    <section className={`view${active ? " on" : ""}`} data-view="gallery">
      <div className="page-head sm">
        <div>
          <h1>
            <SplitWords text="Gallery" />
          </h1>
          <p>Event albums and photos from the community.</p>
        </div>
        <div className="ph-actions">
          <button type="button" className="btn" data-a="uploadPhotos" onClick={onUploadPhotos}>
            <Icon name="upload" />
            Upload Photos
          </button>
        </div>
      </div>

      <div className="grid">
        <Card className="c12" dataK="generic">
          <div className="head">
            <h3>Albums</h3>
          </div>
          <div className="cgrid" id="galBody">
            {uploads.map((u, i) => (
              <div key={`up-${i}`} className="album row-i">
                <div className="cover">
                  <img src={u.src} alt="" />
                </div>
                <div className="meta">
                  <b>{u.name}</b>
                  <span>Uploaded just now</span>
                </div>
              </div>
            ))}
            {events.map((e, i) => (
              <div key={e.id} className="album row-i">
                <div className="cover" style={gradStyle(i)}>
                  <LogoMini />
                </div>
                <div className="meta">
                  <b>{e.t}</b>
                  <span>{e.date}</span>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </section>
  );
}
