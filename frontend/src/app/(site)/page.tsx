"use client";

import React, { useState } from "react";
import Bento from "@/sections/Bento";
import SpecularButton from "@/components/SpecularButton";
import SoundToggle from "@/components/SoundToggle";
import Footer from "@/components/Footer";
import LoginPortal from "@/sections/auth/LoginPortal";

export default function Home() {
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [authRole, setAuthRole] = useState<"participant" | "admin">("participant");
  const [authMode, setAuthMode] = useState<"signin" | "signup">("signup");

  const openAuth = (role: "participant" | "admin" = "participant", mode: "signin" | "signup" = "signup") => {
    setAuthRole(role);
    setAuthMode(mode);
    setIsAuthOpen(true);
  };
  return (
    <>
      <nav className="nav" id="nav">
  <a href="#top" aria-label="GDG on Campus NSEC home"><img className="logo logo-light" src="/gdg-logo.png?v=2" alt="GDG on Campus NSEC" /><img className="logo logo-dark" src="/gdg-logo-dark.png" alt="GDG on Campus NSEC" /></a>
  <div className="navr"><button className="burger" id="burger" type="button" aria-label="Open menu" aria-expanded="false" aria-controls="mmenu"><i></i><i></i></button><SoundToggle disabled={isAuthOpen} /><SpecularButton type="button" size="sm" radius={999} className="specular-nav-btn" onClick={() => openAuth("participant", "signup")}><span>Join Community</span><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" style={{ width: "13px", height: "13px" }}><path d="M3 8h10M9 4l4 4-4 4" /></svg></SpecularButton></div>
</nav>
<div className="mmenu" id="mmenu" aria-hidden="true">
  <div className="mmenu-frame">
    <div className="mmenu-grid">
      <div className="mmenu-nav-col">
        <div className="mmenu-kicker">Index · GDG on Campus NSEC</div>
        <nav aria-label="Main navigation">
          <a className="ml on" href="#top" data-sec="top">
            <small>01</small><span className="ml-txt">Home</span><span className="ml-sub">Story &amp; Hero</span><span className="ml-arr">↗</span>
          </a>
          <a className="ml" href="#manifesto" data-sec="manifesto">
            <small>02</small><span className="ml-txt">About</span><span className="ml-sub">Our Manifesto</span><span className="ml-arr">↗</span>
          </a>
          <a className="ml" href="#events" data-sec="events">
            <small>03</small><span className="ml-txt">Events</span><span className="ml-sub">Workshops &amp; Hacks</span><span className="ml-arr">↗</span>
          </a>
          <a className="ml" href="#team" data-sec="team">
            <small>04</small><span className="ml-txt">Community</span><span className="ml-sub">Core Builders</span><span className="ml-arr">↗</span>
          </a>
          <a className="ml" href="#faq" data-sec="faq">
            <small>05</small><span className="ml-txt">FAQ</span><span className="ml-sub">How to Join</span><span className="ml-arr">↗</span>
          </a>
        </nav>
      </div>

      <aside className="mmenu-aside">
        <div className="mmenu-photo mmenu-reveal">
          <img src="/nsec-campus.png" alt="Netaji Subhash Engineering College Campus" />
          <div className="mmenu-photo-cap">
            <span>CAMPUS CHAPTER</span>
            <b>Netaji Subhash Engineering College</b>
          </div>
        </div>

        <div className="mmenu-meta-cols mmenu-reveal">
          <div>
            <span className="mm-label">Chapter</span>
            <p>Garia, Kolkata 700152</p>
            <a
              className="mm-link"
              href="https://gdg.community.dev/gdg-on-campus-netaji-subhash-engineering-college-kolkata-india/"
              target="_blank"
              rel="noopener"
            >
              gdg.community.dev ↗
            </a>
          </div>
          <div>
            <span className="mm-label">Portals</span>
            <a className="mm-link" href="/login?role=participant">Participant Hub ↗</a>
            <a className="mm-link" href="/login?role=core-team">Core Team ↗</a>
            <a className="mm-link" href="/login?role=admin">Admin Console ↗</a>
          </div>
        </div>
      </aside>
    </div>

    <div className="mmenu-bottom mmenu-reveal">
      <span>GDG ON CAMPUS NSEC · KOLKATA</span>
      <div className="mmenu-dots" aria-hidden="true">
        <i style={{ background: "#4285F4" }} />
        <i style={{ background: "#EA4335" }} />
        <i style={{ background: "#FBBC04" }} />
        <i style={{ background: "#34A853" }} />
      </div>
      <button type="button" className="mm-join" onClick={() => openAuth("participant", "signup")}>
        Join Community →
      </button>
    </div>
  </div>
</div>

<main id="top">
<section id="story">
  {/* Hero: its own section. Scrolls away 1:1 like a normal page section, above the pinned card stage. */}
  <header className="hero" id="hero">
    <div className="hero-h" id="heroH" role="heading" aria-level={1} aria-label="Build Together">
      <div className="word" id="word" aria-hidden="true"></div>
      <div className="icons" id="icons" aria-hidden="true"></div>
    </div>
    <div className="plane" id="plane" aria-hidden="true"><svg viewBox="0 0 64 64" aria-hidden="true"><g stroke="#202124" strokeWidth="2.4" strokeLinejoin="round"><path d="M4 14 60 32 20 32Z" fill="#8AB4F8" /><path d="M4 50 60 32 20 32Z" fill="#4285F4" /><path d="M20 32 60 32 32 56Z" fill="#1A73E8" /></g></svg></div>
  </header>
  {/* Pinned stage: cards, process, product sky */}
  <div className="stage" id="stage">

    <div className="proc" id="process">
      <h2 id="procH"><span className="w g">From</span> <span className="w">campus</span> <span className="w"><span className="chip" id="chip" style={{ backgroundImage: 'url("/nsec-campus.png")' }}></span></span> <span className="w g">to</span> <span className="w">community</span><br /><span className="w">built</span> <span className="w g">through</span> <span className="w">real</span> <span className="w">curiosity</span></h2>
      <p id="procP">A community of developers, creators and curious minds building, learning and growing together at NSEC.</p>
      <a className="cta" id="procCta" href="#events">Explore Events<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M3 8h10M9 4l4 4-4 4" /></svg></a>
    </div>

    <div className="cards" id="cards" aria-hidden="true"></div>

    <div className="sky" id="product">
      <div className="plate" id="plate" style={{ backgroundImage: 'url("/nsec-campus.png")' }}></div>
      <div className="t t1" id="skyT1"><span className="w g">Not</span> <span className="w g">just</span> <span className="w">code</span></div>
      <div className="t t2" id="skyT2"><span className="w g">Real</span> <span className="w">people</span> <span className="w g">who</span> <span className="w">build</span></div>
    </div>
    <div className="blackout" id="blackout"></div>
  </div>
</section>

<section id="manifesto" aria-label="Built by curiosity. Driven together and open by community. GDG on Campus NSEC is a student-led, developer and curious community that brings ideas, builders, and Kolkata to life through learning, code, and technology.">
  <div className="mstage" id="mstage"><div className="track" id="track"></div></div>
</section>
<Bento />
<section className="sec" id="team" data-nav="light" aria-labelledby="tm-h"><div className="wrapx"><div className="thead"><div><span className="eyebrow" data-rv><i></i>The team</span><h2 className="h2" id="tm-h" data-split>The people who <span className="g">keep it running.</span></h2></div><p className="lede" data-rv style={{"--d":".15s"} as React.CSSProperties}>Students and faculty who give their time so everyone else can learn something new.</p></div><div className="tgrid"><article className="member" data-rv-m style={{"--c":"var(--blue)","--tint":"var(--blue-t)","--d":"0.0s"} as React.CSSProperties}><a className="mlink" href="https://gdg.community.dev/u/asutosh/" target="_blank" rel="noopener"><div className="mphoto"><span className="init" aria-hidden="true">AK</span><img src="/leads/asutosh-kumar-lead-organizer.jpeg" alt="Asutosh Kumar" loading="lazy" decoding="async" onError={(e) => { e.currentTarget.remove(); }} /></div><h3 className="mname">Asutosh Kumar</h3><p className="mrole">Lead Organizer</p></a></article>
<article className="member" data-rv-m style={{"--c":"var(--red)","--tint":"var(--red-t)","--d":"0.09s"} as React.CSSProperties}><a className="mlink" href="https://gdg.community.dev/u/shruti98/" target="_blank" rel="noopener"><div className="mphoto"><span className="init" aria-hidden="true">SM</span><img src="/leads/20251112_132516%20-%20Shruti%20Mukherjee-lead-organizer.jpg" alt="Shruti Mukherjee" loading="lazy" decoding="async" onError={(e) => { e.currentTarget.remove(); }} /></div><h3 className="mname">Shruti Mukherjee</h3><p className="mrole">Lead Organizer</p></a></article>
<article className="member" data-rv-m style={{"--c":"var(--yellow)","--tint":"var(--yellow-t)","--d":"0.18s"} as React.CSSProperties}><a className="mlink" href="https://gdg.community.dev/u/m7n3n3/" target="_blank" rel="noopener"><div className="mphoto"><span className="init" aria-hidden="true">RG</span><img src="/leads/rupamghosh-lead-organizer.jpeg" alt="Rupam Ghosh" loading="lazy" decoding="async" onError={(e) => { e.currentTarget.remove(); }} /></div><h3 className="mname">Rupam Ghosh</h3><p className="mrole">Lead Organizer</p></a></article>
<article className="member" data-rv-m style={{"--c":"var(--green)","--tint":"var(--green-t)","--d":"0.27s"} as React.CSSProperties}><a className="mlink" href="https://gdg.community.dev/gdg-on-campus-netaji-subhash-engineering-college-kolkata-india/" target="_blank" rel="noopener"><div className="mphoto"><span className="init" aria-hidden="true">PT</span><img src="/leads/-%20Prithvi%20Raj%20Thakur-web.jpeg" alt="Prithvi Raj Thakur" loading="lazy" decoding="async" onError={(e) => { e.currentTarget.remove(); }} /></div><h3 className="mname">Prithvi Raj Thakur</h3><p className="mrole">Web Lead</p></a></article>
<article className="member" data-rv-m style={{"--c":"var(--blue)","--tint":"var(--blue-t)","--d":"0.0s"} as React.CSSProperties}><a className="mlink" href="https://gdg.community.dev/gdg-on-campus-netaji-subhash-engineering-college-kolkata-india/" target="_blank" rel="noopener"><div className="mphoto"><span className="init" aria-hidden="true">AK</span><img src="/leads/IMG_0992%20-%20Archisman%20Kundu-aiml.jpg" alt="Archisman Kundu" loading="lazy" decoding="async" onError={(e) => { e.currentTarget.remove(); }} /></div><h3 className="mname">Archisman Kundu</h3><p className="mrole">AI / ML Lead</p></a></article>
<article className="member" data-rv-m style={{"--c":"var(--red)","--tint":"var(--red-t)","--d":"0.09s"} as React.CSSProperties}><a className="mlink" href="https://gdg.community.dev/gdg-on-campus-netaji-subhash-engineering-college-kolkata-india/" target="_blank" rel="noopener"><div className="mphoto"><span className="init" aria-hidden="true">SN</span><img src="/leads/IMG_20261122_134015%20-%20Samrat%20Natta-cloud.png" alt="Samrat Natta" loading="lazy" decoding="async" onError={(e) => { e.currentTarget.remove(); }} /></div><h3 className="mname">Samrat Natta</h3><p className="mrole">Cloud Lead</p></a></article>
<article className="member" data-rv-m style={{"--c":"var(--yellow)","--tint":"var(--yellow-t)","--d":"0.18s"} as React.CSSProperties}><a className="mlink" href="https://gdg.community.dev/gdg-on-campus-netaji-subhash-engineering-college-kolkata-india/" target="_blank" rel="noopener"><div className="mphoto"><span className="init" aria-hidden="true">RG</span><img src="/leads/-%20RISHI%20GHOSH-open-source.jpg" alt="Rishi Ghosh" loading="lazy" decoding="async" onError={(e) => { e.currentTarget.remove(); }} /></div><h3 className="mname">Rishi Ghosh</h3><p className="mrole">Open Source Lead</p></a></article>
<article className="member" data-rv-m style={{"--c":"var(--green)","--tint":"var(--green-t)","--d":"0.27s"} as React.CSSProperties}><a className="mlink" href="https://gdg.community.dev/gdg-on-campus-netaji-subhash-engineering-college-kolkata-india/" target="_blank" rel="noopener"><div className="mphoto"><span className="init" aria-hidden="true">SG</span><img src="/leads/20261030_133839%20-%20Subhajeet%20Gorai-blockchain.jpg" alt="Subhajeet Gorai" loading="lazy" decoding="async" onError={(e) => { e.currentTarget.remove(); }} /></div><h3 className="mname">Subhajeet Gorai</h3><p className="mrole">Blockchain Lead</p></a></article>
<article className="member" data-rv-m style={{"--c":"var(--blue)","--tint":"var(--blue-t)","--d":"0.0s"} as React.CSSProperties}><a className="mlink" href="https://gdg.community.dev/gdg-on-campus-netaji-subhash-engineering-college-kolkata-india/" target="_blank" rel="noopener"><div className="mphoto"><span className="init" aria-hidden="true">PS</span><img src="/leads/Me%20-%20Pranab%20Singh-competative-programming.jpg" alt="Pranab Singh" loading="lazy" decoding="async" onError={(e) => { e.currentTarget.remove(); }} /></div><h3 className="mname">Pranab Singh</h3><p className="mrole">Competitive Programming Lead</p></a></article>
<article className="member" data-rv-m style={{"--c":"var(--red)","--tint":"var(--red-t)","--d":"0.09s"} as React.CSSProperties}><a className="mlink" href="https://gdg.community.dev/gdg-on-campus-netaji-subhash-engineering-college-kolkata-india/" target="_blank" rel="noopener"><div className="mphoto"><span className="init" aria-hidden="true">AP</span><img src="/leads/AYUSH%20PHIYAK-design.jpg" alt="Ayush Phiyak" loading="lazy" decoding="async" onError={(e) => { e.currentTarget.remove(); }} /></div><h3 className="mname">Ayush Phiyak</h3><p className="mrole">Design Lead</p></a></article>
<article className="member" data-rv-m style={{"--c":"var(--yellow)","--tint":"var(--yellow-t)","--d":"0.18s"} as React.CSSProperties}><a className="mlink" href="https://gdg.community.dev/gdg-on-campus-netaji-subhash-engineering-college-kolkata-india/" target="_blank" rel="noopener"><div className="mphoto"><span className="init" aria-hidden="true">DM</span><img src="/leads/1000471431%20-%20Disa%20Mondal-pr.jpg" alt="Disa Mondal" loading="lazy" decoding="async" onError={(e) => { e.currentTarget.remove(); }} /></div><h3 className="mname">Disa Mondal</h3><p className="mrole">PR &amp; Outreach Lead</p></a></article>
<article className="member" data-rv-m style={{"--c":"var(--green)","--tint":"var(--green-t)","--d":"0.27s"} as React.CSSProperties}><a className="mlink" href="https://gdg.community.dev/m7n3n3/" target="_blank" rel="noopener"><div className="mphoto"><span className="init" aria-hidden="true">RG</span><img src="/leads/Rupam%20Ghosh-cyber-security.png" alt="Rupam Ghosh" loading="lazy" decoding="async" onError={(e) => { e.currentTarget.remove(); }} /></div><h3 className="mname">Rupam Ghosh</h3><p className="mrole">Cybersecurity Lead</p></a></article>
<article className="member" data-rv-m style={{"--c":"var(--blue)","--tint":"var(--blue-t)","--d":"0.0s"} as React.CSSProperties}><a className="mlink" href="https://gdg.community.dev/gdg-on-campus-netaji-subhash-engineering-college-kolkata-india/" target="_blank" rel="noopener"><div className="mphoto"><span className="init" aria-hidden="true">SM</span><img src="/leads/social-media-lead.jpg" alt="Social Media Lead" loading="lazy" decoding="async" onError={(e) => { e.currentTarget.remove(); }} /></div><h3 className="mname">Social Media Lead</h3><p className="mrole">Social Media Lead</p></a></article>
<article className="member mjoin" data-rv-m style={{"--d":".27s"} as React.CSSProperties}><button type="button" className="mlink" style={{ background: "none", border: 0, textAlign: "left", cursor: "pointer", font: "inherit", color: "inherit", width: "100%" }} onClick={() => openAuth("admin", "signup")}><div className="mphoto"><span className="jt">Show up. Contribute. Then apply when recruitment opens.</span><span className="jg"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" /></svg></span></div><h3 className="mname">Your name here?</h3><p className="mrole" style={{"--c":"var(--yellow)"} as React.CSSProperties}>Join the core team</p></button></article></div></div></section>
<section className="sec" id="faq" data-nav="light" aria-labelledby="fq-h"><div className="wrapx faqgrid"><div className="faqside"><span className="eyebrow" data-rv><i></i>FAQ</span><h2 className="h2" id="fq-h" data-split>Everything you <span className="g">need to know.</span></h2><p className="lede" data-rv style={{"--d":".15s"} as React.CSSProperties}>Membership, study jams and joining the core team. Can’t find your answer? Ask us directly.</p><a className="ask" data-rv style={{"--d":".25s"} as React.CSSProperties} href="https://gdg.community.dev/gdg-on-campus-netaji-subhash-engineering-college-kolkata-india/" target="_blank" rel="noopener"><span className="stk" aria-hidden="true"><i style={{"background":"var(--blue)"}}>AK</i><i style={{"background":"var(--red)"}}>AG</i><i style={{"background":"var(--yellow)"}}>SM</i><i style={{"background":"var(--green)"}}>+</i></span><div><b>Still curious?</b><span>Ask on our chapter page</span></div><span className="askgo"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" /></svg></span></a><div className="badge" data-rv style={{"--d":".3s"} as React.CSSProperties} aria-hidden="true"><svg viewBox="0 0 150 150"><defs><path id="bp" d="M75 75m-58 0a58 58 0 1 1 116 0a58 58 0 1 1-116 0" /></defs><text><textPath href="#bp">Ask anything • Ask anything • Ask anything •</textPath></text></svg><i><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12 12 4M5 4h7v7" /></svg></i></div></div><div className="faq"><div className="fi open" data-rv style={{"--c":"var(--blue)","--t":"var(--blue-t)","--d":"0.0s"} as React.CSSProperties}><h3><button className="fq" id="fq0" type="button" aria-expanded="true" aria-controls="fa0"><span className="fn">01</span><span className="ft">Who can join?</span><span className="fp" aria-hidden="true"></span></button></h3><div className="fa" id="fa0" role="region" aria-labelledby="fq0"><div><p>Any NSEC student, any branch, any year. We care about curiosity, not CGPA or prior experience.</p></div></div><i className="fbar"></i></div><div className="fi" data-rv style={{"--c":"var(--red)","--t":"var(--red-t)","--d":"0.07s"} as React.CSSProperties}><h3><button className="fq" id="fq1" type="button" aria-expanded="false" aria-controls="fa1"><span className="fn">02</span><span className="ft">Does it cost anything?</span><span className="fp" aria-hidden="true"></span></button></h3><div className="fa" id="fa1" role="region" aria-labelledby="fq1"><div><p>Workshops, study jams and community access are free. Larger events will state any details up front.</p></div></div><i className="fbar"></i></div><div className="fi" data-rv style={{"--c":"var(--yellow)","--t":"var(--yellow-t)","--d":"0.14s"} as React.CSSProperties}><h3><button className="fq" id="fq2" type="button" aria-expanded="false" aria-controls="fa2"><span className="fn">03</span><span className="ft">I’m a complete beginner. Will I keep up?</span><span className="fp" aria-hidden="true"></span></button></h3><div className="fa" id="fa2" role="region" aria-labelledby="fq2"><div><p>Yes. Study jams start from zero and every beginner is paired with a mentor from the team.</p></div></div><i className="fbar"></i></div><div className="fi" data-rv style={{"--c":"var(--green)","--t":"var(--green-t)","--d":"0.21000000000000002s"} as React.CSSProperties}><h3><button className="fq" id="fq3" type="button" aria-expanded="false" aria-controls="fa3"><span className="fn">04</span><span className="ft">What do members actually get?</span><span className="fp" aria-hidden="true"></span></button></h3><div className="fa" id="fa3" role="region" aria-labelledby="fq3"><div><p>Hands-on sessions, project teams, Google developer resources, speaker talks and a network that outlasts college.</p></div></div><i className="fbar"></i></div><div className="fi" data-rv style={{"--c":"var(--blue)","--t":"var(--blue-t)","--d":"0.28s"} as React.CSSProperties}><h3><button className="fq" id="fq4" type="button" aria-expanded="false" aria-controls="fa4"><span className="fn">05</span><span className="ft">How do I join the core team?</span><span className="fp" aria-hidden="true"></span></button></h3><div className="fa" id="fa4" role="region" aria-labelledby="fq4"><div><p>Show up, contribute, then apply when recruitment opens. Active members are always our first call.</p></div></div><i className="fbar"></i></div></div></div></section>
<section className="ctas" id="cta" data-nav="light" aria-labelledby="cta-h"><div className="ribbons" aria-hidden="true"><div className="rib rib-a"><div className="rt" data-dir="-1" data-sp="1"></div></div><div className="rib rib-b"><div className="rt" data-dir="1" data-sp="1.15"></div></div><div className="rib rib-c"><div className="rt" data-dir="-1" data-sp=".8"></div></div></div>
<div className="ctab"><h2 className="h2" id="cta-h" data-split>Come curious. <span className="g">Leave inspired.</span></h2><p className="lede" data-rv style={{"--d":".15s"} as React.CSSProperties}>Meet fellow developers, explore new technologies and build something meaningful with the community.</p><div className="row"><button type="button" className="btn btn-ink" data-rv style={{"--d":".25s", cursor: "pointer", border: 0, font: "inherit"} as React.CSSProperties} onClick={() => openAuth("participant", "signup")}>Join Our Community<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" /></svg></button><a className="btn btn-line" data-rv style={{"--d":".32s"} as React.CSSProperties} href="#events">Explore Events<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" /></svg></a></div></div></section>
</main>
      <Footer onJoinClick={() => openAuth("participant", "signup")} />
      {isAuthOpen && (
        <LoginPortal
          initialRole={authRole}
          initialMode={authMode}
          onClose={() => setIsAuthOpen(false)}
        />
      )}
    </>
  );
}
