import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "SceneCue — Terms of Service | DicksonGrafiks Academy",
  description:
    "Terms of Service governing the use of SceneCue, an AI animation & cinematic prompt library operated by DicksonGrafiks Academy. Understand your rights, purchase terms, and content usage licenses.",
  alternates: {
    canonical: "/terms",
  },
  openGraph: {
    title: "SceneCue — Terms of Service",
    description:
      "Terms of Service governing the use of SceneCue, an AI animation & cinematic prompt library operated by DicksonGrafiks Academy.",
    url: "/terms",
    type: "website",
  },
};

export default function TermsOfServicePage() {
  const lastUpdated = "October 31, 2026";

  return (
    <main className="mx-auto max-w-4xl px-4 sm:px-5 py-8 sm:py-12 md:py-20">
      {/* Navigation Breadcrumb */}
      <div className="mb-4 sm:mb-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-mute hover:text-ink transition focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
        >
          <span>←</span>
          <span>Back to SceneCue Library</span>
        </Link>
      </div>

      {/* Header Banner */}
      <header className="rounded-3xl border border-line bg-card p-6 sm:p-8 md:p-12 shadow-xs">
        <div className="inline-flex items-center gap-2 rounded-full border border-line bg-subtle px-3 py-1 text-xs font-semibold text-accent">
          <span>Terms & Conditions</span>
        </div>
        <h1 className="mt-4 font-serif text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-semibold text-ink">
          Terms of Service
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-mute md:text-base">
          Please review these Terms of Service carefully before browsing SceneCue, signing in with your Google account,
          or purchasing premium AI animation prompts.
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-line/60 pt-4 text-xs text-mute">
          <div>
            <strong className="text-ink">Effective Date:</strong> {lastUpdated}
          </div>
          <div>
            <strong className="text-ink">Operator:</strong> DicksonGrafiks Academy
          </div>
          <div>
            <strong className="text-ink">Governing Jurisdiction:</strong> Federal Republic of Nigeria
          </div>
        </div>
      </header>

      {/* Terms Sections */}
      <div className="mt-8 space-y-6">
        {/* 1. Introduction and Acceptance */}
        <section className="rounded-3xl border border-line bg-card p-6 md:p-8 shadow-xs">
          <h2 className="font-serif text-xl font-semibold text-ink sm:text-2xl">
            1. Introduction & Acceptance of Terms
          </h2>
          <div className="mt-3 space-y-3 text-xs md:text-sm leading-relaxed text-mute">
            <p>
              These Terms of Service (&ldquo;Terms&rdquo;) constitute an agreement between you (&ldquo;User,&rdquo;
              &ldquo;Customer,&rdquo; or &ldquo;You&rdquo;) and <strong className="text-ink">DicksonGrafiks Academy</strong>
              (&ldquo;we,&rdquo; &ldquo;us,&rdquo; or &ldquo;our&rdquo;), the operator of <strong className="text-ink">SceneCue</strong>.
            </p>
            <p>
              By browsing the website, watching video demonstrations, signing in with Google, downloading free prompts,
              or purchasing premium prompts, you agree to be bound by these Terms and our{" "}
              <Link href="/privacy" className="font-medium text-accent underline">
                Privacy Policy
              </Link>
              . If you do not agree to these Terms, please do not use SceneCue.
            </p>
          </div>
        </section>

        {/* 2. Description of SceneCue */}
        <section className="rounded-3xl border border-line bg-card p-6 md:p-8 shadow-xs">
          <h2 className="font-serif text-xl font-semibold text-ink sm:text-2xl">
            2. Description of the SceneCue Platform
          </h2>
          <div className="mt-3 space-y-3 text-xs md:text-sm leading-relaxed text-mute">
            <p>
              SceneCue is an Africa-born, globally accessible creative resource library containing curated
              AI animation, 3D stylized, anime, cartoon, and cinematic video prompts.
            </p>
            <p>
              Each prompt in our library is calibrated for generative video engines (including Seedance 2.0, Seedance 2.5,
              and expanding models) and includes an authentic video preview demonstration so creators can evaluate scene
              dynamics, camera motion, and visual style before downloading or purchasing.
            </p>
          </div>
        </section>

        {/* 3. Google Account Authentication */}
        <section className="rounded-3xl border border-line bg-card p-6 md:p-8 shadow-xs">
          <h2 className="font-serif text-xl font-semibold text-ink sm:text-2xl">
            3. Google Account Authentication
          </h2>
          <div className="mt-3 space-y-3 text-xs md:text-sm leading-relaxed text-mute">
            <p>
              To provide account-based ownership without requiring separate passwords or email verification codes,
              SceneCue utilizes <strong className="text-ink">Google OAuth Authentication</strong> managed via Supabase.
            </p>
            <p>
              When you authenticate with Google, SceneCue creates an account associated with your verified Google email address
              and user ID. You are responsible for safeguarding your Google account credentials. Actions performed under your
              authenticated session are treated as authorized by you.
            </p>
          </div>
        </section>

        {/* 4. Account Responsibilities & Authorized Use */}
        <section className="rounded-3xl border border-line bg-card p-6 md:p-8 shadow-xs">
          <h2 className="font-serif text-xl font-semibold text-ink sm:text-2xl">
            4. Account Responsibilities & Authorized Use
          </h2>
          <div className="mt-3 space-y-3 text-xs md:text-sm leading-relaxed text-mute">
            <p>As a condition of using SceneCue, you agree that you will:</p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>Use your own authorized Google account for signing in and purchasing.</li>
              <li>Provide accurate payment details when completing checkout through Paystack.</li>
              <li>Use the platform in compliance with applicable local, national, and international laws.</li>
              <li>Notify us promptly if you suspect unauthorized activity concerning your account or payment reference.</li>
            </ul>
          </div>
        </section>

        {/* 5. Free and Premium Prompts */}
        <section className="rounded-3xl border border-line bg-card p-6 md:p-8 shadow-xs">
          <h2 className="font-serif text-xl font-semibold text-ink sm:text-2xl">
            5. Free vs. Premium Prompts
          </h2>
          <div className="mt-3 space-y-3 text-xs md:text-sm leading-relaxed text-mute">
            <p>SceneCue offers both free and premium creative digital assets:</p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong className="text-ink">Free Prompts:</strong> Prompts designated as &ldquo;Free&rdquo; may be browsed, previewed, copied, and downloaded in structured <code className="rounded bg-subtle px-1.5 py-0.5 font-mono text-[11px] text-ink">.txt</code> format immediately without creating an account or providing payment information.
              </li>
              <li>
                <strong className="text-ink">Premium Prompts:</strong> Production-calibrated scenes require you to sign in with Google and complete a one-time purchase or redeem an authorized promotional code.
              </li>
            </ul>
          </div>
        </section>

        {/* 6. One-Time Purchases Through Paystack */}
        <section className="rounded-3xl border border-line bg-card p-6 md:p-8 shadow-xs">
          <h2 className="font-serif text-xl font-semibold text-ink sm:text-2xl">
            6. One-Time Purchases Through Paystack
          </h2>
          <div className="mt-3 space-y-3 text-xs md:text-sm leading-relaxed text-mute">
            <p>
              Premium prompt purchases on SceneCue are processed through <strong className="text-ink">Paystack</strong>:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li><strong className="text-ink">One-Time Payment:</strong> Every prompt purchase is a single transaction. <strong className="text-ink">SceneCue does not charge recurring subscription fees, automatic renewals, or unannounced membership dues.</strong></li>
              <li><strong className="text-ink">Transparent Pricing:</strong> Prices are displayed in Nigerian Naira (NGN). For international cards, your bank or card issuer converts the amount into your local currency at their prevailing exchange rates.</li>
              <li><strong className="text-ink">Payment Methods:</strong> Paystack supports eligible debit and credit cards (Mastercard, Visa, Verve), bank transfers, USSD, and supported digital payment channels.</li>
              <li><strong className="text-ink">Access Confirmation:</strong> Upon successful verification by Paystack, your prompt is unlocked, entitlement is associated with your account, and a payment confirmation receipt is generated.</li>
            </ul>
          </div>
        </section>

        {/* 7. Permanent Account-Based Access */}
        <section className="rounded-3xl border border-line bg-card p-6 md:p-8 shadow-xs">
          <h2 className="font-serif text-xl font-semibold text-ink sm:text-2xl">
            7. Permanent Account-Based Access
          </h2>
          <div className="mt-3 space-y-3 text-xs md:text-sm leading-relaxed text-mute">
            <p>
              When you purchase a premium prompt, access to that specific prompt is associated with your
              verified Google account:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>Under normal platform operations, a prompt successfully purchased under your verified account remains accessible without requiring another purchase of that specific prompt.</li>
              <li>Your purchased prompt library is preserved across browser sessions and supported devices when you sign in with the same Google account.</li>
              <li>You can sign in on supported desktop, tablet, or mobile browsers to reopen, copy, or download your purchased prompt files.</li>
              <li>Access is subject to continued platform operation, compliance with these Terms, and lawful account standing.</li>
            </ul>
          </div>
        </section>

        {/* 8. Commercial Usage License — APPROVED */}
        <section className="rounded-3xl border border-line bg-card p-6 md:p-8 shadow-xs">
          <h2 className="font-serif text-xl font-semibold text-ink sm:text-2xl">
            8. Permitted Creative Use & Commercial License
          </h2>
          <div className="mt-3 space-y-3 text-xs md:text-sm leading-relaxed text-mute">
            <p>
              When you purchase a prompt or download a free prompt or character sheet from SceneCue, we grant you
              a <strong className="text-ink">worldwide, non-exclusive, perpetual, royalty-free license</strong> to:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong className="text-ink">Input & Adapt:</strong> Use, execute, modify, and adapt the prompt text and styling parameters in third-party generative AI video, animation, and image tools.
              </li>
              <li>
                <strong className="text-ink">Commercial & Creative Productions:</strong> Incorporate resulting AI-generated video and visual creations into personal projects, YouTube videos, animations, advertisements, social media productions, commercial client projects, and freelance creative work without paying royalties to SceneCue.
              </li>
              <li>
                <strong className="text-ink">Character Consistency:</strong> Reference downloaded character-sheet PNG images to guide visual styling and character consistency across your animated sequences.
              </li>
            </ul>
            <p>
              <strong className="text-ink">Third-Party Terms & Output Rights Notice:</strong> Your rights in the final videos, animations, or images generated using these prompts remain subject to applicable copyright laws, local intellectual property statutes, and the terms of service of the third-party AI generation engines you employ. SceneCue does not claim ownership of your generated creative outputs, nor do we guarantee exclusive copyright protection or registrability for AI-generated results under various international legal frameworks.
            </p>
            <div className="rounded-2xl border border-line bg-subtle/40 p-4">
              <p className="font-semibold text-ink">Standalone Resale & Redistribution Restrictions:</p>
              <p className="mt-1">
                You may <strong className="text-ink">not</strong> resell, re-license, redistribute, bundle, scrape, publish, or commercially market SceneCue&apos;s original prompt text files, character-sheet image files, or catalog data as standalone digital products, prompt packs, digital downloads, or competing prompt marketplaces.
              </p>
            </div>
          </div>
        </section>

        {/* 9. Intellectual Property & Redistribution Restrictions */}
        <section className="rounded-3xl border border-line bg-card p-6 md:p-8 shadow-xs">
          <h2 className="font-serif text-xl font-semibold text-ink sm:text-2xl">
            9. Platform Intellectual Property Rights
          </h2>
          <div className="mt-3 space-y-3 text-xs md:text-sm leading-relaxed text-mute">
            <p>
              SceneCue and DicksonGrafiks Academy retain all intellectual property rights in the SceneCue platform,
              branding, logos, website software, catalog compilation, and original demonstration preview assets.
            </p>
            <p>
              Except for the creative license granted in Section 8 above, no license, title, or ownership interest
              in the platform software or catalog structure is transferred to you.
            </p>
          </div>
        </section>

        {/* 10. Promotional Access Codes */}
        <section className="rounded-3xl border border-line bg-card p-6 md:p-8 shadow-xs">
          <h2 className="font-serif text-xl font-semibold text-ink sm:text-2xl">
            10. Promotional Access Codes
          </h2>
          <div className="mt-3 space-y-3 text-xs md:text-sm leading-relaxed text-mute">
            <p>
              DicksonGrafiks Academy may occasionally release promotional access codes through our official announcements Channel
              or educational activities. Promotional codes:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>Allow creators to unlock designated premium prompts without monetary charge.</li>
              <li>Must be redeemed while signed in with a Google account so entitlement is associated with the user.</li>
              <li>Have no cash value, cannot be redeemed for cash or refunds, and are non-transferable.</li>
              <li>May be subject to expiration dates, specific prompt allocations, or maximum redemption limits as published with the code.</li>
            </ul>
          </div>
        </section>

        {/* 11. Payment Issues, Refunds & Consumer Rights — APPROVED */}
        <section className="rounded-3xl border border-line bg-card p-6 md:p-8 shadow-xs">
          <h2 className="font-serif text-xl font-semibold text-ink sm:text-2xl">
            11. Payment Inquiries, Remedies & Refund Protocol
          </h2>
          <div className="mt-3 space-y-3 text-xs md:text-sm leading-relaxed text-mute">
            <p>
              Because SceneCue provides <strong className="text-ink">immediate digital access and downloadable creative prompt assets</strong> upon
              payment verification, purchases of successfully delivered digital prompts are generally considered final once delivered.
            </p>
            <p>
              However, we are committed to transparent customer service and full compliance with mandatory consumer protection principles under the laws of the Federal Republic of Nigeria and other applicable consumer protection legislation. <strong className="text-ink">Nothing in these Terms limits, excludes, or waives any statutory rights or consumer protections that cannot lawfully be disclaimed.</strong>
            </p>
            <p>
              We investigate all genuine transaction complaints without arbitrary barriers and provide appropriate remedies (including technical corrections, access restoration, or monetary refunds where applicable) for:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong className="text-ink">Duplicate Charges:</strong> Multiple charges for the same prompt resulting from network timeouts or payment gateway processing errors will be reviewed and refunded promptly upon verification of the Paystack reference.
              </li>
              <li>
                <strong className="text-ink">Failed or Incomplete Delivery:</strong> If payment is confirmed as successful by Paystack but our system fails to unlock the prompt, generate download files, or display your entitlement, we will manually provision access or issue a full refund if access cannot be restored within a reasonable timeframe.
              </li>
              <li>
                <strong className="text-ink">Incorrect or Materially Misdescribed Content:</strong> In the unlikely event that a delivered digital file is corrupted, substantially incorrect, or materially differs from the verified prompt description, we will correct the file, provide an alternative prompt, or issue a refund upon review.
              </li>
              <li>
                <strong className="text-ink">Persistent Technical Access Failures:</strong> Unresolved server errors preventing access to purchased prompts under your verified account.
              </li>
            </ul>
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-50/50 dark:bg-emerald-950/20 p-4">
              <p className="font-semibold text-ink">How to Submit a Payment or Delivery Complaint:</p>
              <p className="mt-1">
                Reach out to our direct support via{" "}
                <a
                  href="https://wa.me/2348146054930"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-emerald-700 dark:text-emerald-400 underline"
                >
                  Direct WhatsApp Support (+234 814 605 4930) ↗
                </a>{" "}
                with your Paystack payment reference (e.g. <code className="font-mono text-ink">SC-XXXXX</code>) and the Google email address used at checkout. We endeavor to acknowledge and review all inquiries promptly.
              </p>
            </div>
          </div>
        </section>

        {/* 12. AI Output Variability */}
        <section className="rounded-3xl border border-line bg-card p-6 md:p-8 shadow-xs">
          <h2 className="font-serif text-xl font-semibold text-ink sm:text-2xl">
            12. Generative AI Output Variability Notice
          </h2>
          <div className="mt-3 space-y-3 text-xs md:text-sm leading-relaxed text-mute">
            <p>
              Prompts on SceneCue are demonstrated with video previews rendered by the indicated AI models.
              However, generative AI video engines operate on probabilistic machine-learning models.
            </p>
            <p>
              Consequently, <strong className="text-ink">individual video generations will naturally vary in secondary motion, fine detail, rendering artifacts, and exact timing</strong> depending on seed numbers, generation parameters, and model updates made by third-party AI platform operators.
              SceneCue provides calibrated prompts and demonstration proofs, but does not guarantee identical byte-for-byte visual reproduction on external AI platforms.
            </p>
          </div>
        </section>

        {/* 13. Prohibited Conduct */}
        <section className="rounded-3xl border border-line bg-card p-6 md:p-8 shadow-xs">
          <h2 className="font-serif text-xl font-semibold text-ink sm:text-2xl">
            13. Prohibited Conduct & Platform Integrity
          </h2>
          <div className="mt-3 space-y-3 text-xs md:text-sm leading-relaxed text-mute">
            <p>You agree not to engage in any of the following prohibited activities:</p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>Using automated web scrapers, bots, or extraction scripts to harvest prompt text, video previews, or database records.</li>
              <li>Attempting to bypass authentication, reverse-engineer signed tokens, or tamper with download verification endpoints.</li>
              <li>Initiating fraudulent payment chargebacks while retaining access to purchased digital assets.</li>
              <li>Injecting malicious software, scripts, or disruptive traffic into SceneCue infrastructure.</li>
              <li>Impersonating another person, creator, or entity.</li>
            </ul>
          </div>
        </section>

        {/* 14. Platform Availability & Service Modifications */}
        <section className="rounded-3xl border border-line bg-card p-6 md:p-8 shadow-xs">
          <h2 className="font-serif text-xl font-semibold text-ink sm:text-2xl">
            14. Platform Availability & Service Modifications
          </h2>
          <div className="mt-3 space-y-3 text-xs md:text-sm leading-relaxed text-mute">
            <p>
              SceneCue is provided on an &ldquo;as is&rdquo; and &ldquo;as available&rdquo; basis. While we endeavor to maintain
              consistent platform availability, we do not promise or warrant uninterrupted, continuous, or error-free operation.
              Platform access may occasionally be suspended or restricted for scheduled maintenance, updates, or technical troubleshooting.
            </p>
            <p>
              We reserve the right to perform routine system maintenance, introduce new generative AI models, update existing
              prompt parameters for improved model compatibility, or modify catalog features to enhance creator experience.
            </p>
          </div>
        </section>

        {/* 15. Account Suspension and Termination — APPROVED */}
        <section className="rounded-3xl border border-line bg-card p-6 md:p-8 shadow-xs">
          <h2 className="font-serif text-xl font-semibold text-ink sm:text-2xl">
            15. Account Suspension, Restrictions & Appeals
          </h2>
          <div className="mt-3 space-y-3 text-xs md:text-sm leading-relaxed text-mute">
            <p>
              To protect the integrity of the platform and our creator community, SceneCue reserves the right to suspend, restrict, or terminate account access where an account is demonstrably engaged in:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>Payment fraud, unauthorized card use, or fraudulent chargebacks.</li>
              <li>Automated scraping, bulk extraction, or denial-of-service attempts.</li>
              <li>Unauthorized commercial redistribution or resale of SceneCue prompt catalogs.</li>
              <li>Severe or repeated violations of these Terms or applicable laws.</li>
            </ul>
            <p>
              <strong className="text-ink">Protection of Legitimate Purchases:</strong> We avoid automatic forfeiture of purchased entitlements for minor or unintentional infractions. Where an account is restricted, access to legitimately purchased prompts will remain accessible or downloadable wherever reasonably and technically possible, unless the restriction arises directly from payment fraud or illegal conduct concerning those specific items, consistent with applicable consumer protection standards.
            </p>
            <p>
              <strong className="text-ink">Review & Appeal Process:</strong> If you believe your account was restricted in error, you may request an administrative review by contacting us via our direct WhatsApp Support channel at{" "}
              <a
                href="https://wa.me/2348146054930"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-accent underline"
              >
                +234 814 605 4930
              </a>
              . We will review the circumstances in good faith and notify you of the outcome.
            </p>
          </div>
        </section>

        {/* 16. Limitation of Liability — APPROVED WITH SAFEGUARDS */}
        <section className="rounded-3xl border border-line bg-card p-6 md:p-8 shadow-xs">
          <h2 className="font-serif text-xl font-semibold text-ink sm:text-2xl">
            16. Limitation of Liability & Disclaimers
          </h2>
          <div className="mt-3 space-y-3 text-xs md:text-sm leading-relaxed text-mute">
            <p>
              <strong className="text-ink">Third-Party AI Systems Notice:</strong> SceneCue provides creative prompts calibrated and verified with authentic video demonstrations. However, the generation of videos, animations, and images relies on third-party generative artificial intelligence models and external computing platforms that SceneCue does not own, operate, or control. SceneCue cannot guarantee specific output quality, server availability, prompt processing times, or permanent compatibility with third-party AI systems that may alter their underlying neural networks, model weights, or API policies without notice.
            </p>
            <p>
              <strong className="text-ink">Statutory Consumer Rights Preserved:</strong> Nothing in these Terms shall limit or exclude SceneCue&apos;s or DicksonGrafiks Academy&apos;s liability for death or personal injury resulting from negligence, fraudulent misrepresentation, willful misconduct, or any other liability or statutory consumer right that cannot lawfully be excluded or limited under the laws of the Federal Republic of Nigeria or other mandatory consumer protection legislation.
            </p>
            <p>
              <strong className="text-ink">Liability Cap:</strong> To the maximum extent permitted by applicable law, SceneCue and DicksonGrafiks Academy shall not be liable for any indirect, incidental, special, consequential, or punitive damages, or for loss of profits, data, or creative business opportunities resulting from your access to or use of the service.
            </p>
            <p>
              Where liability is established and permitted by law, our total aggregate liability arising out of or related to these Terms or your purchase of a digital prompt shall be reasonably limited to the actual amount paid by you for the specific prompt giving rise to the claim.
            </p>
          </div>
        </section>

        {/* 17. Governing Law & Dispute Resolution */}
        <section className="rounded-3xl border border-line bg-card p-6 md:p-8 shadow-xs">
          <h2 className="font-serif text-xl font-semibold text-ink sm:text-2xl">
            17. Governing Law & Dispute Resolution
          </h2>
          <div className="mt-3 space-y-3 text-xs md:text-sm leading-relaxed text-mute">
            <p>
              These Terms of Service and any claim arising out of them shall be governed by and construed in
              accordance with the laws of the <strong className="text-ink">Federal Republic of Nigeria</strong>, without giving
              effect to principles of conflicts of law.
            </p>
            <p>
              In the event of any disagreement, the parties agree to first attempt to resolve the matter informally
              through good-faith dialogue with DicksonGrafiks Academy. If an informal resolution cannot be reached,
              the dispute shall be subject to the jurisdiction of the competent courts of the Federal Republic of Nigeria.
            </p>
          </div>
        </section>

        {/* 18. Changes to the Terms */}
        <section className="rounded-3xl border border-line bg-card p-6 md:p-8 shadow-xs">
          <h2 className="font-serif text-xl font-semibold text-ink sm:text-2xl">
            18. Changes to these Terms
          </h2>
          <div className="mt-3 space-y-3 text-xs md:text-sm leading-relaxed text-mute">
            <p>
              We may update these Terms periodically to reflect evolving business practices, new model features, or regulatory
              updates. Revisions become effective upon posting to this page, with an updated &ldquo;Effective Date.&rdquo;
            </p>
            <p>
              Your continued use of SceneCue after changes are published constitutes your acceptance of the revised Terms.
            </p>
          </div>
        </section>

        {/* 19. Contact Information */}
        <section className="rounded-3xl border border-line bg-card p-6 md:p-8 shadow-xs">
          <h2 className="font-serif text-xl font-semibold text-ink sm:text-2xl">
            19. Contact & Support Information
          </h2>
          <div className="mt-3 space-y-3 text-xs md:text-sm leading-relaxed text-mute">
            <p>
              For questions regarding these Terms or assistance with your prompt purchases, please reach out through our official channels:
            </p>
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-50/50 dark:bg-emerald-950/20 p-5 space-y-3">
              <div>
                <p className="font-semibold text-ink">Direct Customer Assistance & Payment Inquiries:</p>
                <p className="mt-0.5">
                  <a
                    href="https://wa.me/2348146054930"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-emerald-700 dark:text-emerald-400 underline"
                  >
                    Direct WhatsApp Support (+234 814 605 4930) ↗
                  </a>
                </p>
                <p className="mt-1 text-[11px] text-mute">
                  Please have your Paystack payment reference (e.g. <code className="font-mono text-ink">SC-XXXXX</code>) and account email ready when inquiring about a transaction.
                </p>
              </div>

              <div className="border-t border-emerald-500/20 pt-2.5">
                <p className="font-semibold text-ink">Community Announcements & Releases:</p>
                <p className="mt-0.5">
                  <a
                    href="https://whatsapp.com/channel/0029VbDpgRLAjPXDYj9DmP04"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-emerald-700 dark:text-emerald-400 underline text-xs"
                  >
                    Follow Our Official WhatsApp Channel (Announcements Only) ↗
                  </a>
                </p>
              </div>
            </div>
            <p className="text-[11px] text-mute">
              SceneCue • Developed by DicksonGrafiks Academy • Nigeria.
            </p>
          </div>
        </section>
      </div>

      {/* Footer Navigation Back */}
      <div className="mt-12 text-center">
        <Link
          href="/"
          className="inline-flex items-center justify-center rounded-full bg-accent px-8 py-3 text-xs font-semibold text-paper shadow-xs hover:bg-accent-hover transition"
        >
          Return to Prompt Library
        </Link>
      </div>
    </main>
  );
}
