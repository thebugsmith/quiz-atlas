"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Compass,
  House,
  Shapes,
  Play,
  Flag,
  ChartNoAxesCombined,
  Bookmark,
  UserRound,
  CalendarDays,
} from "lucide-react";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { MotionToggle } from "@/components/a11y/motion-toggle";
import { cn } from "@/lib/cn";
const navigation = [
  { href: "/", label: "Discover", Icon: House },
  { href: "/topics", label: "Topic atlas", Icon: Shapes },
  { href: "/play", label: "Play a quiz", Icon: Play },
  { href: "/daily", label: "Daily challenge", Icon: CalendarDays },
  { href: "/exams", label: "Exam room", Icon: Flag },
  { href: "/progress", label: "My progress", Icon: ChartNoAxesCombined },
  { href: "/bookmarks", label: "Saved questions", Icon: Bookmark },
];
export function SiteHeader() {
  const pathname = usePathname();
  return (
    <header className="site-rail">
      <Link href="/" className="atlas-brand" aria-label="Quiz Atlas home">
        <span>
          <Compass size={28} strokeWidth={1.8} aria-hidden="true" />
        </span>
        <span>
          quiz<span className="brand-second">atlas</span>
          <span className="brand-period">.</span>
        </span>
      </Link>
      <p className="rail-caption eyebrow">LET YOUR MIND WANDER</p>
      <nav aria-label="Main" className="rail-nav">
        {navigation.map(({ href, label, Icon }, index) => {
          const active =
            href === "/"
              ? pathname === "/"
              : pathname === href ||
                pathname.startsWith(`${href}/`) ||
                (href === "/exams" && pathname.startsWith("/exam-papers/"));
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn("rail-link", active && "is-active", index === 5 && "rail-divider")}
            >
              <Icon size={19} strokeWidth={1.8} aria-hidden="true" />
              {label}
            </Link>
          );
        })}
      </nav>
      <div className="rail-bottom">
        <div className="rail-note">
          <span aria-hidden="true">✳</span>
          <p>
            You don’t have to know.
            <br />
            <strong>That’s why you’re here.</strong>
          </p>
        </div>
        <Link
          href="/account"
          className="rail-link account-link"
          aria-current={pathname === "/account" ? "page" : undefined}
        >
          <UserRound size={19} aria-hidden="true" />
          <span>My account</span>
        </Link>
        <div className="rail-preferences">
          <span>Make it yours</span>
          <MotionToggle />
          <ThemeToggle />
        </div>
      </div>
      <Link href="/account" className="mobile-account" aria-label="My account">
        <UserRound size={22} aria-hidden="true" />
      </Link>
    </header>
  );
}
