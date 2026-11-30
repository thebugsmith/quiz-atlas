"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { House, Shapes, Play, Flag, ChartNoAxesCombined } from "lucide-react";
const items = [
  { href: "/", label: "Discover", Icon: House },
  { href: "/topics", label: "Topics", Icon: Shapes },
  { href: "/play", label: "Play", Icon: Play },
  { href: "/exams", label: "Exams", Icon: Flag },
  { href: "/progress", label: "Progress", Icon: ChartNoAxesCombined },
];
export function MobileNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Quick navigation" className="mobile-dock">
      <ul>
        {items.map(({ href, label, Icon }) => {
          const active =
            href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
          return (
            <li key={href}>
              <Link href={href} aria-current={active ? "page" : undefined}>
                <Icon size={21} aria-hidden="true" />
                <span>{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
