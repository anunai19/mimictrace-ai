import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Workflow } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Steps, Responsible } from "./index";
import { pageHead } from "@/lib/mimic/meta";
export const Route = createFileRoute("/how-it-works")({
  head: () =>
    pageHead(
      "How It Works",
      "Understand the evidence-first workflow behind MimicTrace AI, from URL submission to backend-reported findings and transparent limitations.",
    ),
  component: HowItWorks,
});
function HowItWorks() {
  return (
    <main>
      <div className="page-container">
        <span className="eyebrow">
          <Workflow size={14} /> THE PATH TO CLARITY
        </span>
        <h1 className="page-title">Look closer. Understand more.</h1>
        <p className="page-intro">
          MimicTrace AI connects a straightforward investigation experience with your existing
          Python analysis engine. No hidden frontend scoring. No invented answers.
        </p>
        <Steps />
        <section className="prose-section">
          <h2>Choose the depth of your investigation.</h2>
          <div className="steps-grid">
            {[
              {
                title: "Quick analysis",
                text: "Checks URL features, an optional local model and brand signals without contacting the target website. Limited evidence may produce an inconclusive verdict.",
              },
              {
                title: "Standard analysis",
                text: "Returns URL features and an optional model estimate only. This endpoint does not return an overall risk assessment or safety verdict.",
              },
              {
                title: "Deeper analysis",
                text: "Collects HTML, DNS, domain, TLS, brand and relationship evidence. An optional logo crop supports MimicTrace AI own-brand matching only. Unavailable sources remain visible.",
              },
            ].map((item) => (
              <div key={item.title}>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </div>
            ))}
          </div>
        </section>
        <section className="prose-section">
          <h2>Five verdicts. No false certainty.</h2>
          <p className="body-copy">
            Likely Safe · Low Concern · Suspicious · High Risk · Inconclusive
          </p>
          <p className="body-copy">
            These are backend-reported categories, not frontend predictions. An offline backend,
            invalid response, or timeout produces an error—not a safety verdict. Inconclusive
            remains inconclusive.
          </p>
          <Button className="mt-7" asChild>
            <Link to="/analyzer">
              Start an investigation <ArrowRight />
            </Link>
          </Button>
        </section>
      </div>
      <Responsible />
    </main>
  );
}
