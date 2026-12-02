"use client";

import { useEffect } from "react";

export default function ClientInit() {
  useEffect(() => {
    document.documentElement.classList.add("js");
  }, []);

  return null;
}
