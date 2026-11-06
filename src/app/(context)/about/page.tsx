import type { Metadata } from "next";
import Link from "next/link";
export const metadata: Metadata = { title: "About | Habitat OS", description: "An accessibility-centered spatial interaction prototype for student housing." };
export default function About() {
  return <>
    <div className="project-intro"><h1>A room understood<br />through use.</h1><div><p>Habitat OS explores a practical question: how could a student understand a room’s arrangement, scale, and everyday possibilities before moving in?</p><Link className="project-text-link" href="/">Step inside Chatham</Link></div></div>
    <section className="project-section"><h2>From plan to experience</h2><div><p>The Chatham case study turns a source plan into a browser-based room you can walk through, rearrange, and compare. Mouse, keyboard, and optional webcam gestures act on the same furniture. A scripted Move-In Day adds choices about bedding, decorations, company, and lighting.</p><p>The room is a procedural approximation of existing conditions. The purpose is to make spatial decisions visible and discussable.</p></div></section>
    <section className="project-section"><h2>Accessibility at the center</h2><div><p>Turning and circulation overlays illustrate how furniture placement can affect clear space. Keyboard alternatives and reduced-motion behavior support additional ways to use the prototype.</p><p>This is an accessibility-centered spatial interaction prototype, not a verified accessibility audit. It does not certify compliance, confirm that a particular resident’s needs are met, or replace an on-site assessment.</p><Link className="project-text-link" href="/research-notes">Review the sources and limits</Link></div></section>
    <section className="project-section"><h2>A shared foundation</h2><div><p>Room geometry, named layouts, and the narrative are kept in the same repository. Contributors read the project brief first, and changes are reviewed against one shared scene and state model.</p><Link className="project-text-link" href="/open-source">Explore the source</Link></div></section>
  </>;
}
