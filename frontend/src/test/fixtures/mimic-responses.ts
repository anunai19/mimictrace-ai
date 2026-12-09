import type { Verdict } from "@/lib/mimic/api";

// Controlled contract fixtures, never used as app fallback results.
export const standardResponse = {
  success: true,
  message: "URL features extracted successfully.",
  analysis: {
    normalized_url: "https://example.com/login",
    hostname: "example.com",
    features: {
      at_symbol_count: 0,
      digit_count: 0,
      dot_count: 1,
      hostname_length: 11,
      hyphen_count: 0,
      path_length: 6,
      suspicious_keyword_count: 1,
      url_length: 25,
      uses_https: 1,
      uses_ip_address: 0,
    },
    prediction: {
      status: "available",
      label: "phishing",
      is_phishing: true,
      disclaimer: "This model output is an estimate, not a guaranteed security verdict.",
    },
  },
};
export function riskAssessment(verdict: Verdict = "inconclusive") {
  return {
    verdict,
    verdict_reason: "Critical infrastructure telemetry was unreachable or unavailable.",
    risk_score: 18,
    risk_level: verdict === "inconclusive" ? "inconclusive" : "low",
    assessment_state: verdict === "inconclusive" ? "inconclusive" : "conclusive",
    evidence_sufficiency: "limited",
    contributing_indicators: [
      {
        signal_id: "ml_predicts_phishing",
        description: "Machine learning model estimates this URL as phishing",
      },
    ],
    negative_indicators: [
      { signal_id: "no_brand_matches", description: "No brand impersonation signals detected" },
    ],
    evidence_summary: {
      source_statuses: { html: "not_run", brand: "observed" },
      positive_signal_count: 2,
      negative_signal_count: 1,
    },
    recommended_actions: [
      "Evidence is insufficient to verify the authenticity of this website. Do not enter credentials until verified.",
    ],
    limitations: ["The absence of negative indicators does not confirm a website is safe."],
  };
}
export function liteResponse(verdict: Verdict = "inconclusive") {
  return {
    ...standardResponse,
    message: "Lightweight assessment completed.",
    risk_assessment: riskAssessment(verdict),
  };
}
const record = (source: string, status = "observed") => ({
  source,
  status,
  observation: { availability: status === "observed" ? "available" : "no_image_uploaded" },
  uncertainty: ["Evidence may change."],
});
export function deeperResponse(verdict: Verdict = "inconclusive") {
  return {
    success: true,
    message: "Deeper analysis completed.",
    risk_assessment: riskAssessment(verdict),
    evidence: {
      html: record("html.static", "unavailable"),
      dns: {
        A: record("dns.a"),
        AAAA: record("dns.aaaa"),
        MX: record("dns.mx"),
        NS: record("dns.ns"),
        TXT: record("dns.txt"),
      },
      domain: record("domain.whois"),
      tls: record("tls.certificate"),
      brand: record("brand.impersonation"),
      visual: record("visual.logo_crop", "not_run"),
      relationships: record("relationship.graph"),
    },
  };
}
