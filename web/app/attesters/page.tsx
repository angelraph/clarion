import { Suspense } from "react";
import { connection } from "next/server";
import { queryRender, safeQuery } from "@/lib/gno";
import { REALMS, gnowebUrl } from "@/lib/config";
import { parseAttesters } from "@/lib/parse";
import {
  SectionHeading,
  Table,
  Tr,
  Td,
  MonoHash,
  UnavailableState,
  TestnetBanner,
} from "@/components/ui";
import Reveal from "@/components/Reveal";

export const metadata = { title: "Attesters — Clearcast" };

async function AttestersContent() {
  await connection();
  const markdown = await safeQuery(() => queryRender(REALMS.oracle));
  const attesters = markdown !== null ? parseAttesters(markdown) : null;

  return (
    <>
      <div className="mb-6 flex items-center justify-between">
        <div className="text-sm text-[var(--muted)]">
          {attesters ? `${attesters.length} registered` : ""}
        </div>
        <a
          href={gnowebUrl(REALMS.oracle)}
          target="_blank"
          rel="noreferrer"
          className="text-sm text-[var(--accent-cyan)]"
        >
          Open the realm on gnoweb →
        </a>
      </div>

      {markdown === null ? (
        <UnavailableState realm={REALMS.oracle} />
      ) : attesters && attesters.length > 0 ? (
        <Reveal>
          <div className="card p-2">
            <Table columns={["Address", "Status"]}>
              {attesters.map((a) => (
                <Tr key={a}>
                  <Td>
                    <MonoHash value={a} chars={16} />
                  </Td>
                  <Td>
                    <span className="inline-flex items-center gap-1.5 text-xs text-[var(--good)]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[var(--good)]" />
                      Authorized
                    </span>
                  </Td>
                </Tr>
              ))}
            </Table>
          </div>
        </Reveal>
      ) : (
        <div className="card p-10 text-center text-sm text-[var(--muted)]">
          No attesters registered yet.
        </div>
      )}
    </>
  );
}

export default function AttestersPage() {
  return (
    <div>
      <TestnetBanner />
      <div className="mx-auto max-w-6xl px-5 py-16">
        <SectionHeading
          eyebrow="r/clearcast/oracle"
          title="Attesters"
          body="Wallets authorized to submit a price. v1 is admin-registered — the stated v2 step replaces this with staking, so anyone can register by bonding GNOT and a bad submission slashes the bond instead of an admin deciding who may speak."
        />

        <Suspense fallback={<div className="card h-40 animate-pulse" />}>
          <AttestersContent />
        </Suspense>
      </div>
    </div>
  );
}
