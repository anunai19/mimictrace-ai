import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  ArrowUpRight,
  ShieldCheck,
  Globe,
  Fingerprint,
  ScanEye,
  BrainCircuit,
  LockKeyhole,
  Workflow,
  Code2,
  FlaskConical,
  Info,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { NetworkVisual } from "@/components/mimic/network-visual";
import { pageHead } from "@/lib/mimic/meta";
export const Route = createFileRoute("/")({
  head: () =>
    pageHead(
      "See Beyond the Surface",
      "MimicTrace AI brings explainable intelligence to phishing and suspicious website analysis. Explore URL, domain, and website evidence.",
    ),
  component: Home,
});
const features = [
  {
    icon: Globe,
    title: "URL Intelligence",
    description: "Look beneath the link. Examine URL structure and suspicious characteristics.",
    label: "BEYOND THE ADDRESS",
  },
  {
    icon: Fingerprint,
    title: "Domain Analysis",
    description:
      "Explore domain, DNS, and certificate evidence to understand a website’s identity.",
    label: "VERIFY THE IDENTITY",
  },
  {
    icon: ScanEye,
    title: "Visual Evidence",
    description:
      "Investigate website appearance and potential brand imitation when evidence is available.",
    label: "UNCOVER THE IMITATION",
  },
  {
    icon: BrainCircuit,
    title: "Explainable Detection",
    description:
      "Understand the reasoning behind each verdict, with clear evidence and limitations.",
    label: "INTELLIGENCE WITH CLARITY",
  },
];
export function Steps() {
  return (
    <div className="steps-grid">
      {[
        {
          title: "Start with a URL",
          text: "Submit the website you want to investigate. Every analysis starts with a validated HTTP or HTTPS URL.",
        },
        {
          title: "Examine the evidence",
          text: "The connected Flask backend examines the URL and returns the available signals and its assessment.",
        },
        {
          title: "Understand the verdict",
          text: "Review the reported findings, their explanations, and the evidence that could not be obtained.",
        },
      ].map((step, i) => (
        <div key={step.title}>
          <span className="step-number">0{i + 1} /</span>
          <h3>{step.title}</h3>
          <p>{step.text}</p>
        </div>
      ))}
    </div>
  );
}
export function Responsible() {
  return (
    <section className="content-band responsible">
      <div className="section-inner flex gap-5">
        <Info size={22} />
        <div>
          <h3>Built on evidence. Aware of its limits.</h3>
          <p>
            AI-assisted analysis is not a guarantee of safety. Missing evidence and inconclusive
            results are never treated as safe. MimicTrace AI is a research project, not a
            replacement for professional security judgment.
          </p>
        </div>
      </div>
    </section>
  );
}
function Home() {
  return (
    <main>
      <section className="hero">
        <span className="eyebrow hero-badge">
          <span className="status-dot" /> AI-ASSISTED PHISHING INTELLIGENCE{" "}
          <ArrowUpRight size={12} />
        </span>
        <h1>
          See Beyond the Surface.
          <br />
          <span>Detect Digital Deception.</span>
        </h1>
        <p className="hero-description">
          A link tells one story. The evidence tells another.
          <br />
          Uncover suspicious websites with AI-assisted analysis and transparent, explainable
          intelligence.
        </p>
        <div className="hero-actions">
          <Button asChild>
            <Link to="/analyzer">
              <ScanEye /> Analyze a URL <ArrowRight />
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/how-it-works">
              Explore the Technology <ArrowUpRight />
            </Link>
          </Button>
        </div>
        <NetworkVisual />
        <div className="trust-strip">
          <span>
            <ShieldCheck /> Evidence-driven analysis
          </span>
          <span>
            <BrainCircuit /> Explainable by design
          </span>
          <span>
            <LockKeyhole /> No assumptions of safety
          </span>
          <span>
            <FlaskConical /> Research-focused intelligence
          </span>
        </div>
      </section>
      <section className="content-band">
        <div className="section-inner">
          <div className="section-heading">
            <div>
              <span className="eyebrow">THE INTELLIGENCE LAYER</span>
              <h2>More than a link. A complete picture.</h2>
            </div>
            <p>
              Multiple perspectives. One clear assessment.
              <br />
              Explore the signals behind digital deception.
            </p>
          </div>
          <div className="feature-grid">
            {features.map((feature) => (
              <Link to="/how-it-works" key={feature.title} className="feature-card">
                <div className="feature-icon">
                  <feature.icon />
                </div>
                <h3>{feature.title}</h3>
                <p>{feature.description}</p>
                <div className="card-foot">
                  <span>{feature.label}</span>
                  <ArrowUpRight size={13} />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
      <section className="content-band">
        <div className="section-inner">
          <div className="section-heading">
            <div>
              <span className="eyebrow">FROM QUESTION TO CLARITY</span>
              <h2>Three steps. Deeper understanding.</h2>
            </div>
            <Button asChild variant="outline">
              <Link to="/how-it-works">
                How it works <ArrowRight />
              </Link>
            </Button>
          </div>
          <Steps />
        </div>
      </section>
      <section className="content-band">
        <div className="section-inner technology-row">
          <div className="technology-copy">
            <span className="eyebrow">HUMAN CURIOSITY. MACHINE INTELLIGENCE.</span>
            <h2 className="section-title">Built to look a little closer.</h2>
            <p className="body-copy">
              An independent Python and Flask analysis engine, paired with a clear evidence-first
              experience. Connected intelligence, without a black box.
            </p>
            <div className="tech-tags">
              <span className="tech-tag">
                <Code2 size={13} /> Python & Flask
              </span>
              <span className="tech-tag">
                <BrainCircuit size={13} /> AI-assisted analysis
              </span>
              <span className="tech-tag">
                <Workflow size={13} /> Evidence-led reasoning
              </span>
            </div>
          </div>
          <Button asChild variant="outline">
            <Link to="/about">
              Inside MimicTrace AI <ArrowUpRight />
            </Link>
          </Button>
        </div>
      </section>
      <Responsible />
    </main>
  );
}
