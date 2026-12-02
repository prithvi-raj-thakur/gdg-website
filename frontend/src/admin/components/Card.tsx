"use client";

import React from "react";

interface CardProps {
  className?: string;
  dataK?: string;
  children: React.ReactNode;
}

export function Card({ className = "", dataK = "generic", children }: CardProps) {
  return (
    <div className={`card ${className}`.trim()} data-k={dataK}>
      {children}
      <span className="spot" />
    </div>
  );
}
