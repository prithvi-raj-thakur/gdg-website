"use client";
import React from "react";

export default function Hero() {
  return (
    <>
      <section id="story">
  {/*  Hero: its own section. Scrolls away 1:1 like a normal page section, above the pinned card stage.  */}
  <header className="hero" id="hero">
    <div className="hero-h" id="heroH" role="heading" aria-level={1} aria-label="Build Together">
      <div className="word" id="word" aria-hidden="true"></div>
      <div className="icons" id="icons" aria-hidden="true"></div>
    </div>
    <div className="plane" id="plane" aria-hidden="true"><svg viewBox="0 0 64 64" aria-hidden="true"><g stroke="#202124" strokeWidth="2.4" strokeLinejoin="round"><path d="M4 14 60 32 20 32Z" fill="#8AB4F8"/><path d="M4 50 60 32 20 32Z" fill="#4285F4"/><path d="M20 32 60 32 32 56Z" fill="#1A73E8"/></g></svg></div>
  </header>
  {/*  Pinned stage: cards, process, product sky  */}
  <div className="stage" id="stage">

    <div className="proc" id="process">
      <h2 id="procH"><span className="w g">From</span> <span className="w">campus</span> <span className="w"><span className="chip" id="chip"></span></span> <span className="w g">to</span> <span className="w">community</span><br  /><span className="w">built</span> <span className="w g">through</span> <span className="w">real</span> <span className="w">curiosity</span></h2>
      <p id="procP">A community of developers, creators and curious minds building, learning and growing together at NSEC.</p>
      <a className="cta" id="procCta" href="#events">Explore Events<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M3 8h10M9 4l4 4-4 4"/></svg></a>
    </div>

    <div className="cards" id="cards" aria-hidden="true"></div>

    <div className="sky" id="product">
      <div className="plate" id="plate"></div>
            <div className="cam" id="cam" role="img" aria-label="A cream instant camera"><svg viewBox="0 0 328 300" width="100%" height="100%" aria-hidden="true"><defs><clipPath id="cb"><rect x="14" y="70" width="300" height="214" rx="38"/></clipPath><radialGradient id="lv" cx="50%" cy="50%" r="50%"><stop offset=".55" stopColor="#05070f" stopOpacity="0"/><stop offset="1" stopColor="#05070f" stopOpacity=".78"/></radialGradient><radialGradient id="lg" cx="40%" cy="35%" r="70%"><stop offset="0" stopColor="#5B8DEF"/><stop offset=".45" stopColor="#1a2a55"/><stop offset="1" stopColor="#090d1c"/></radialGradient></defs>
<rect x="44" y="38" width="118" height="52" rx="16" fill="#E9E4D6"/><rect x="58" y="49" width="64" height="26" rx="7" fill="#FDE293"/><rect x="130" y="52" width="20" height="20" rx="6" fill="#202124" opacity=".85"/>
<circle cx="268" cy="62" r="17" fill="#202124"/><circle cx="262" cy="56" r="5" fill="#fff" opacity=".55"/>
<rect x="14" y="70" width="300" height="214" rx="38" fill="#FBF8F1"/>
<g clipPath="url(#cb)"><rect x="14" y="214" width="75" height="16" fill="#4285F4"/><rect x="89" y="214" width="75" height="16" fill="#EA4335"/><rect x="164" y="214" width="75" height="16" fill="#FBBC04"/><rect x="239" y="214" width="75" height="16" fill="#34A853"/><rect x="14" y="70" width="300" height="14" fill="#fff" opacity=".6"/></g>
<rect x="14" y="70" width="300" height="214" rx="38" fill="none" stroke="#202124" strokeWidth="3.5"/>
<circle cx="170" cy="142" r="82" fill="#E9E4D6" stroke="#202124" strokeWidth="3.5"/><circle cx="170" cy="142" r="68" fill="#202124"/>
<circle cx="170" cy="142" r="60" fill="none" stroke="#4285F4" strokeWidth="4" strokeDasharray="46 118" transform="rotate(-80 170 142)"/><circle cx="170" cy="142" r="60" fill="none" stroke="#EA4335" strokeWidth="4" strokeDasharray="46 118" transform="rotate(10 170 142)"/><circle cx="170" cy="142" r="60" fill="none" stroke="#FBBC04" strokeWidth="4" strokeDasharray="46 118" transform="rotate(100 170 142)"/><circle cx="170" cy="142" r="60" fill="none" stroke="#34A853" strokeWidth="4" strokeDasharray="46 118" transform="rotate(190 170 142)"/>
<circle cx="170" cy="142" r="46" fill="url(#lg)"/><clipPath id="lc"><circle cx="170" cy="142" r="46"/></clipPath><image href="https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=240&h=240&q=75" x="124" y="96" width="92" height="92" preserveAspectRatio="xMidYMid slice" clipPath="url(#lc)"/><circle cx="170" cy="142" r="46" fill="url(#lv)"/><circle cx="170" cy="142" r="12" fill="#05070f" opacity=".5"/><ellipse cx="152" cy="122" rx="12" ry="7" fill="#fff" opacity=".7" transform="rotate(-35 152 122)"/><circle cx="188" cy="160" r="4" fill="#fff" opacity=".35"/>
<circle cx="284" cy="108" r="12" fill="#EA4335" stroke="#202124" strokeWidth="3"/>
<circle cx="44" cy="256" r="6" fill="#4285F4"/><circle cx="64" cy="256" r="6" fill="#EA4335"/><circle cx="84" cy="256" r="6" fill="#FBBC04"/><circle cx="104" cy="256" r="6" fill="#34A853"/>
<rect x="216" y="248" width="80" height="12" rx="6" fill="#202124" opacity=".85"/></svg></div>
      <div className="snap s1" id="snap1" aria-hidden="true"><i></i></div><div className="snap s2" id="snap2" aria-hidden="true"><i></i></div>
      <div className="t t1" id="skyT1"><span className="w g">Not</span> <span className="w g">just</span> <span className="w">code</span></div>
      <div className="t t2" id="skyT2"><span className="w g">Real</span> <span className="w">people</span> <span className="w g">who</span> <span className="w">build</span></div>
    </div>
    <div className="blackout" id="blackout"></div>
  </div>
</section>
    </>
  );
}
