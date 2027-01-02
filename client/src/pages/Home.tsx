import usePageSeo from "@/components/usePageSeo";
import { useEffect, useRef, useState } from "react";
import CoreHeader from "@/components/CoreHeader";
import WorkflowInbox, { type WorkflowInboxStage } from "@/components/WorkflowInbox";
import "./landing-home.css";
import WorkplacePhoto from "@/components/WorkplacePhoto";
import { featuredBuyerSolutions } from "@/content/buyerSolutions";

const chapters = [
  { kicker: "THE REQUEST", first: "Did it", second: "go through?", text: "A customer asks if Friday at two is booked. The booking request timed out, and your team needs a reliable answer before anyone tries again.", label: "The customer’s question" },
  { kicker: "THE DRAFT", first: "Give your team", second: "a starting point.", text: "Keep the request beside a draft reply. Acknowledge the customer while the team checks the calendar.", label: "A useful draft" },
  { kicker: "THE REVIEW", first: "Check the result.", second: "Then decide.", text: "Keep the booking open for review until the receiving system can confirm it. Your team can decide whether to follow up or hold.", label: "Your team’s review" },
] as const;

/** Faithful React implementation of the approved Website-Preview-v1_3.html. */
export default function Home() {
  usePageSeo("/");
  const rootRef = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState<WorkflowInboxStage>(0);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let observer: IntersectionObserver | undefined;
    const setup = () => {
      observer?.disconnect();
      const elements = root.querySelectorAll<HTMLElement>("[data-reveal]");
      elements.forEach(element => element.classList.remove("is-pending"));
      if (reduced.matches || !("IntersectionObserver" in window)) return;
      observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.remove("is-pending");
          observer?.unobserve(entry.target);
        }
      }, { threshold: 0.08 });
      elements.forEach(element => {
        if (element.getBoundingClientRect().top > window.innerHeight) {
          element.classList.add("is-pending");
          observer?.observe(element);
        }
      });
    };
    setup();
    reduced.addEventListener("change", setup);
    return () => { observer?.disconnect(); reduced.removeEventListener("change", setup); };
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    const update = () => {
      frame = 0;
      const progress = reduced.matches ? 0 : Math.min(1, Math.max(0, window.scrollY / 850));
      root.style.setProperty("--landing-lift", `${-22 * progress}px`);
      root.style.setProperty("--landing-tilt", `${reduced.matches ? 0 : 4 - 4 * progress}deg`);
      if (window.innerWidth <= 760) return;
      const sections = Array.from(root.querySelectorAll<HTMLElement>("[data-chapter]"));
      const nearest = sections.map(element => {
        const rect = element.getBoundingClientRect();
        return { index: Number(element.dataset.chapter) as WorkflowInboxStage, distance: Math.abs(rect.top + rect.height / 2 - window.innerHeight * 0.5) };
      }).sort((a, b) => a.distance - b.distance)[0];
      if (nearest) setStage(nearest.index);
    };
    const schedule = () => { if (!frame) frame = window.requestAnimationFrame(update); };
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    reduced.addEventListener("change", schedule);
    update();
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      reduced.removeEventListener("change", schedule);
    };
  }, []);

  return (
    <div id="top" className="landing-home" ref={rootRef} data-wds-mode="Light" data-design-reference="website-v1.3">
      <CoreHeader variant="landing" current="home" />
      <main id="page-content" tabIndex={-1}>
        <section className="landing-hero" aria-labelledby="landing-title">
          <div className="landing-shell">
            <div className="landing-hero-copy">
              <p className="landing-kicker">INTELLIGENCE THAT LEAVES RECEIPTS</p>
              <h1 id="landing-title">Keep work moving.<br /><em>Know what happened.</em></h1>
              <p className="landing-intro">When work passes between people, apps, and AI, Vydrall helps your team see what was approved, what went through, and what still needs checking.</p>
              <div className="landing-actions">
                <a className="landing-button" href="#workspace">Try the sample workflow</a>
                <a className="landing-text-link" href="/consultation">Discuss your workflow</a>
              </div>
            </div>
            <div className="landing-workspace-stage" id="workspace">
              <WorkplacePhoto scene="home" />
              <div className="landing-workspace-backplate" aria-hidden="true" />
              <div className="landing-hero-product"><WorkflowInbox stage={1} /></div>
              <p className="landing-caption">Try a fictional booking request in the interactive workspace.</p>
            </div>
          </div>
        </section>

        <section id="story" className="landing-story" data-stage={stage} aria-labelledby="landing-story-title">
          <div className="landing-shell">
            <div className="landing-section-heading" data-reveal>
              <p className="landing-kicker">FROM A QUESTION TO A CLEAR NEXT STEP</p>
              <h2 id="landing-story-title">Work you recognize.<br /><em>A clearer way through it.</em></h2>
              <p>Follow a sample booking from a lost reply to a draft your team can review.</p>
            </div>
            <div className="landing-story-layout">
              <div className="landing-chapters">
                {chapters.map((chapter, index) => (
                  <article className="landing-chapter" id={`step-${index + 1}`} data-chapter={index} key={chapter.label}>
                    <div data-reveal>
                      <p className="landing-kicker">{chapter.kicker}</p>
                      <h3>{chapter.first}<br />{chapter.second}</h3>
                      <p className="landing-chapter-copy">{chapter.text}</p>
                    </div>
                    <div className="landing-mobile-story"><WorkflowInbox stage={index as WorkflowInboxStage} interactive={false} /></div>
                  </article>
                ))}
              </div>
              <div className="landing-story-visual">
                <div className="landing-story-sticky" id="landing-story-example">
                  <WorkflowInbox stage={stage} interactive={false} compact />
                  <nav className="landing-story-dots" aria-label="Workflow chapters">
                    {chapters.map((chapter, index) => <a className="landing-story-dot" href={`#step-${index + 1}`} aria-label={chapter.label} aria-current={stage === index ? "step" : undefined} key={chapter.label} onClick={() => setStage(index as WorkflowInboxStage)} />)}
                  </nav>
                  <p className="landing-caption">Illustrative workflow · fictional records · human review</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <span id="capabilities" /><span id="services" /><span id="engage" />
        <section id="solutions" className="landing-section landing-shell" aria-labelledby="landing-services-title">
          <div className="landing-section-heading" data-reveal>
            <p className="landing-kicker">START WITH THE WORK YOU DO EVERY DAY</p>
            <h2 id="landing-services-title">Start where work<br /><em>gets hard to trace.</em></h2>
            <p>For automation agencies, software teams, and the people running connected workflows. Bring us a booking, an approval, an account change, or another handoff your team has to check by hand.</p>
          </div>
          <div className="landing-offers">
            {featuredBuyerSolutions.map(solution => (
              <article className="landing-offer" key={solution.id} data-reveal>
                <h3><a href={`${import.meta.env.BASE_URL}solutions#${solution.id}`}>{solution.title}</a></h3>
                <p>{solution.description}</p>
              </article>
            ))}
          </div>
          <div id="work" className="landing-work-strip" data-reveal>
            <div><span id="evidence" /><span id="evidence-frontier" /><span id="current-progress" /><span id="technology" /><h3>See the work behind it.</h3><p>Explore the product studies, engineering, and published research.</p></div>
            <div className="landing-work-links"><a href="/experiences/evidence-engine">Evidence Engine ↗</a><a href="/research">Research ↗</a><a href="/registry">Results ↗</a></div>
          </div>
        </section>

        <section id="about" className="landing-founder landing-shell" aria-labelledby="landing-founder-title">
          <div data-reveal><p className="landing-kicker">A CONVERSATION WITH THE FOUNDER</p><h2 id="landing-founder-title">Bring us the<br /><em>real situation.</em></h2></div>
          <div data-reveal>
            <p>You know the work, the workarounds, and the questions that keep coming back. Start there.</p>
            <p>Talk with Jonathan about the workflow you want to improve. We’ll look at where custom software could help and what a focused first step would involve.</p>
            <p className="landing-founder-signature">Jonathan Chadbourne<br /><span>Founder &amp; chief architect, Vydrall</span></p>
            <a className="landing-text-link" href="/founder">Meet Jonathan <span aria-hidden="true">↗</span></a>
          </div>
        </section>

        <section id="contact" className="landing-close landing-shell" aria-labelledby="landing-close-title" data-reveal>
          <span id="consultation" />
          <p className="landing-kicker">LET’S BUILD SOMETHING USEFUL</p>
          <h2 id="landing-close-title">One workflow.<br /><em>A good place to start.</em></h2>
          <p>Tell us what your team is trying to do. We’ll look at where Vydrall could help, and agree the scope before any paid work begins.</p>
          <a className="landing-button" href="/consultation">Talk through your idea</a>
          <p className="landing-caption">First conversation free. Integrations require testing for the agreed workflow before production use.</p>
        </section>
      </main>
      <footer id="company" className="landing-footer">
        <div className="landing-shell landing-footer-inner"><span>Vydrall · Intelligence that leaves receipts.</span><nav className="landing-footer-links" aria-label="Company and legal"><a href="/founder">Meet Jonathan</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="#top">Back to top ↑</a></nav></div>
      </footer>
    </div>
  );
}
