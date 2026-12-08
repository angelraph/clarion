import { Suspense } from "react";
import { notFound } from "next/navigation";
import { SectionHeading, TestnetBanner } from "@/components/ui";
import UniversalVerifier from "@/components/UniversalVerifier";
import { KINDS, type VerifyKind } from "@/lib/universal";

type Params = Promise<{ kind: string; id: string[] }>;

function decode(id: string[]) {
  return id.map((s) => decodeURIComponent(s)).join("/");
}

export async function generateMetadata({ params }: { params: Params }) {
  const { kind, id } = await params;
  const meta = KINDS.find((k) => k.kind === kind);
  return { title: meta ? `Proof: ${meta.label} ${decode(id)} | Clarion` : "Proof | Clarion" };
}

// A shareable proof page. The server only picks what to check; the check
// itself still runs in the visitor's browser, against the chain.
export default function ProofPage({ params }: { params: Params }) {
  return (
    <div>
      <TestnetBanner />
      <div className="max-w-4xl px-8 py-10">
        <Suspense fallback={<p className="text-sm text-[var(--muted)]">Loading proof…</p>}>
          <ProofBody params={params} />
        </Suspense>
      </div>
    </div>
  );
}

async function ProofBody({ params }: { params: Params }) {
  const { kind, id } = await params;
  const meta = KINDS.find((k) => k.kind === kind);
  if (!meta) notFound();
  const value = decode(id);
  return (
    <>
      <SectionHeading
        eyebrow="Proof"
        title={`${meta.label}: ${value}`}
        body="This page re-runs the verification in your browser every time it's opened. Send the link to anyone: they see the same check, done on their own machine."
      />
      <UniversalVerifier key={`${kind}/${value}`} initialKind={kind as VerifyKind} initialId={value} />
    </>
  );
}
