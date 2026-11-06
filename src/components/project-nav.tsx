"use client";
import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { projectLinks } from "@/data/project-links";
export function ProjectNav() {
  const path = usePathname();
  useEffect(() => { document.querySelector(".project-site")?.scrollTo({top:0}); }, [path]);
  return <nav className="project-nav" aria-label="Project pages">{projectLinks.map((item) => <Link key={item.href} href={item.href} aria-current={path === item.href ? "page" : undefined}>{item.label}</Link>)}</nav>;
}
