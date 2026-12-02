"use client";

import React from "react";

export function SplitWords({ text }: { text: string }) {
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
