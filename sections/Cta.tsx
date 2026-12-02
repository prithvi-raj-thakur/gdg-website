"use client";
import React from "react";

export default function Cta() {
  return (
    <>
      <section className="ctas" id="cta" data-nav="light" aria-labelledby="cta-h"><div className="ribbons" aria-hidden="true"><div className="rib rib-a"><div className="rt" data-dir="-1" data-sp="1"></div></div><div className="rib rib-b"><div className="rt" data-dir="1" data-sp="1.15"></div></div><div className="rib rib-c"><div className="rt" data-dir="-1" data-sp=".8"></div></div></div>
<div className="ctab"><h2 className="h2" id="cta-h" data-split>Come curious. <span className="g">Leave inspired.</span></h2><p className="lede" data-rv style={{ '--d': '.15s' } as React.CSSProperties}>Meet fellow developers, explore new technologies and build something meaningful with the community.</p><div className="row"><a className="btn btn-ink" data-rv style={{ '--d': '.25s' } as React.CSSProperties} href="https://gdg.community.dev/gdg-on-campus-netaji-subhash-engineering-college-kolkata-india/" target="_blank" rel="noopener">Join Our Community<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg></a><a className="btn btn-line" data-rv style={{ '--d': '.32s' } as React.CSSProperties} href="#events">Explore Events<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg></a></div></div></section>
    </>
  );
}
