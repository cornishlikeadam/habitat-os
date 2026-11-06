import Link from "next/link";
import { ProjectNav } from "@/components/project-nav";
export default function ContextLayout({ children }: { children: React.ReactNode }) {
  return <div className="project-site">
    <a href="#page-content" className="project-skip">Skip to content</a>
    <header className="project-header"><Link href="/" className="project-wordmark">Habitat OS</Link><ProjectNav /><Link href="/" className="project-enter">Enter the room <span aria-hidden="true">↗</span></Link></header>
    <main id="page-content" className="project-main">{children}</main>
    <footer className="project-footer"><p>An accessibility-centered spatial interaction prototype.<br />Not a verified accessibility audit.</p><Link href="/">Explore the Chatham room</Link></footer>
  </div>;
}
