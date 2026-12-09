import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight, FlaskConical, BrainCircuit, Code2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Responsible } from "./index";
import { pageHead } from "@/lib/mimic/meta";
export const Route = createFileRoute("/about")({
  head: () =>
    pageHead(
      "About MimicTrace AI",
      "MimicTrace AI is a research-focused phishing intelligence project combining a Python Flask analysis engine with transparent evidence presentation.",
    ),
  component: About,
});
function About() {
  return (
    <main>
      <div className="page-container">
        <span className="eyebrow">
          <FlaskConical size={14} /> BUILT FOR CURIOSITY
        </span>
        <h1 className="page-title">MimicTrace AI</h1>
        <p className="page-intro">
          A closer look at digital deception. An AI-assisted phishing and suspicious-website
          analysis project designed to make complex evidence easier to understand.
        </p>
        <section className="prose-section">
          <h2>Intelligence that invites scrutiny.</h2>
          <p className="body-copy">
            MimicTrace AI is designed for college project demonstrations, faculty evaluation,
            technical presentations, and future research. Its purpose is to connect an existing
            Flask-based analysis engine with an accessible, evidence-first experience.
          </p>
          <p className="body-copy">
            The interface never replaces the model, changes its thresholds, or invents a verdict. It
            presents what the connected backend reports and makes unavailable information visible.
          </p>
          <div className="tech-tags">
            <span className="tech-tag">
              <Code2 size={14} /> Python & Flask
            </span>
            <span className="tech-tag">
              <BrainCircuit size={14} /> AI-assisted investigation
            </span>
            <span className="tech-tag">
              <FlaskConical size={14} /> Research & evaluation
            </span>
          </div>
        </section>
        <section className="prose-section">
          <h2>Transparent by intention.</h2>
          <p className="body-copy">
            An analysis may be incomplete. A website may change. A model may be wrong.
            Backend-reported evidence is separated from interface explanations so you can evaluate
            the findings without mistaking presentation for proof.
          </p>
          <p className="body-copy">
            This is a research frontend, not a production-ready security service. Real detection
            requires the existing Flask API to be connected and independently verified.
          </p>
          <Button asChild variant="outline" className="mt-7">
            <Link to="/how-it-works">
              Explore the approach <ArrowUpRight />
            </Link>
          </Button>
        </section>
      </div>
      <Responsible />
    </main>
  );
}
