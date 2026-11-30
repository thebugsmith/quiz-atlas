import Link from "next/link";
import { BookOpen, Timer, Heart, Shuffle, CalendarDays, Play, Flag } from "lucide-react";
import { Container } from "@/components/ui/container";
import { ButtonLink } from "@/components/ui/button";
import { SectionHeading } from "@/components/ui/section-heading";
import { HomeTopicGrid } from "@/features/topics/home-topic-grid";
import { ResumeCard } from "@/features/quiz/resume-card";
import { AtlasArt } from "@/components/brand/atlas-art";
const formats = [
  {
    name: "Classic",
    tag: "YOUR PACE",
    description: "A little of what you know. A little of what you don’t.",
    href: "/play?mode=classic",
    Icon: Shuffle,
    color: "blue",
  },
  {
    name: "Time Rush",
    tag: "BEAT THE CLOCK",
    description: "Quick thinking. One clock. How far can you go?",
    href: "/play?mode=time-rush",
    Icon: Timer,
    color: "peach",
  },
  {
    name: "Survival",
    tag: "THREE LIVES",
    description: "Keep your cool. Every answer keeps you in the game.",
    href: "/play?mode=survival",
    Icon: Heart,
    color: "lilac",
  },
  {
    name: "Practice",
    tag: "MAKE IT CLICK",
    description: "Slow down, read the why, and try the tricky ones again.",
    href: "/play?mode=practice",
    Icon: BookOpen,
    color: "green",
  },
];
export default function Home() {
  return (
    <Container className="home-board">
      <div className="home-intro">
        <div>
          <p className="eyebrow">A LITTLE CURIOSITY GOES A LONG WAY</p>
          <h1>Where to today?</h1>
        </div>
        <span className="club-label">
          THE QUIZ ATLAS CLUB <span aria-hidden="true">✳</span>
        </span>
      </div>
      <ResumeCard />
      <div className="home-feature-grid">
        <section className="atlas-hero" aria-labelledby="quick-heading">
          <div className="hero-copy">
            <span className="hero-label">
              <span aria-hidden="true">✳</span> YOUR NEXT BRAIN BREAK
            </span>
            <h2 id="quick-heading">
              Small quiz.
              <br />
              Big <em>aha.</em>
            </h2>
            <p>
              Ten questions. A few surprises.
              <br />
              Take your curiosity for a spin.
            </p>
            <ButtonLink href="/play?quick=1" size="lg" className="hero-play">
              <Play className="size-4 fill-current" aria-hidden="true" />
              Let’s play
            </ButtonLink>
            <span className="hero-footnote">Mixed topics · No timer · No sign-up needed</span>
          </div>
          <AtlasArt />
        </section>
        <Link href="/daily" className="daily-ticket">
          <div className="ticket-top">
            <CalendarDays size={22} aria-hidden="true" />
            <span>THE DAILY EDITION</span>
          </div>
          <div className="daily-symbol" aria-hidden="true">
            ✺
          </div>
          <h2>
            A fresh day.
            <br />A fresh challenge.
          </h2>
          <p>
            One shared set. One ranked shot.
            <br />
            Make today’s answers count.
          </p>
          <span className="ticket-bottom">Open today’s challenge</span>
        </Link>
      </div>
      <section>
        <SectionHeading
          title="Find your kind of fun"
          description="Same curious mind. Four ways to play."
        />
        <div className="format-grid">
          {formats.map(({ name, tag, description, href, Icon, color }) => (
            <Link href={href} className={`format-card tone-${color}`} key={name}>
              <span className="format-icon">
                <Icon size={24} strokeWidth={1.7} aria-hidden="true" />
              </span>
              <span className="eyebrow">{tag}</span>
              <h3>{name}</h3>
              <p>{description}</p>
            </Link>
          ))}
        </div>
      </section>
      <section>
        <SectionHeading
          title="Follow your curiosity"
          description="Pick a familiar favourite. Or venture somewhere new."
          action={
            <Link className="text-link" href="/topics">
              Explore all topics
            </Link>
          }
        />
        <HomeTopicGrid />
      </section>
      <section className="exam-invitation">
        <span className="exam-invitation-icon">
          <Flag size={28} aria-hidden="true" />
        </span>
        <div>
          <p className="eyebrow">A BIGGER GOAL IN MIND?</p>
          <h2>Turn practice into preparation.</h2>
          <p>Previous-year papers. Your pace. A dedicated workspace to focus.</p>
        </div>
        <ButtonLink href="/exams" variant="secondary">
          Explore exam papers
        </ButtonLink>
      </section>
    </Container>
  );
}
