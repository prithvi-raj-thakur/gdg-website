"use client";

import React from "react";

interface SplitTextProps {
  text: string;
}

export function SplitWords({ text }: SplitTextProps) {
  const parts = text.split(/(\s+)/);
  return (
    <>
      {parts.map((part, idx) => {
        if (!part) return null;
        if (/^\s+$/.test(part)) {
          return <React.Fragment key={idx}> </React.Fragment>;
        }
        return (
          <span key={idx} className="w">
            <span>{part}</span>
          </span>
        );
      })}
    </>
  );
}
