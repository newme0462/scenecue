import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "SceneCue — Privacy Policy | DicksonGrafiks Academy",
  description:
    "Privacy Policy for SceneCue, an AI animation & cinematic prompt library operated by DicksonGrafiks Academy. Learn how your account, authentication, transactions, and data are handled.",
  alternates: {
    canonical: "/privacy",
  },
  openGraph: {
    title: "SceneCue — Privacy Policy",
    description:
      "Privacy Policy for SceneCue, an AI animation & cinematic prompt library operated by DicksonGrafiks Academy.",
    url: "/privacy",
    type: "website",
  },
};

export default function PrivacyPolicyPage() {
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
          <span>Legal & Transparency</span>
        </div>
        <h1 className="mt-4 font-serif text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-semibold text-ink">
          Privacy Policy
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-mute md:text-base">
          This Privacy Policy explains how SceneCue collects, uses, handles, and protects your personal information
          when you explore our AI animation prompt library, sign in with Google, and purchase prompt access.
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

      {/* Policy Content */}
      <div className="mt-8 space-y-6">
        {/* 1. Introduction and Service Operator */}
        <section className="rounded-3xl border border-line bg-card p-6 md:p-8 shadow-xs">
          <h2 className="font-serif text-xl font-semibold text-ink sm:text-2xl">
            1. Introduction & Service Operator
          </h2>
          <div className="mt-3 space-y-3 text-xs md:text-sm leading-relaxed text-mute">
            <p>
              SceneCue (&ldquo;we,&rdquo; &ldquo;us,&rdquo; or &ldquo;our&rdquo;) is an Africa-born, globally accessible AI animation
              and cinematic video prompt library developed and operated by <strong className="text-ink">DicksonGrafiks Academy</strong>,
              an educational and creative technology academy based in the Federal Republic of Nigeria.
            </p>
            <p>
              We endeavor to handle your personal information responsibly, transparently, and in general accordance with the principles
              of the <strong className="text-ink">Nigeria Data Protection Act, 2023 (NDPA)</strong> and recognized fair information practices.
            </p>
            <p>
              By accessing SceneCue, creating an account through Google OAuth, or purchasing digital prompts, you acknowledge the
              practices described in this Policy.
            </p>
          </div>
        </section>

        {/* 2. Information Collected Through Google Sign-In */}
        <section className="rounded-3xl border border-line bg-card p-6 md:p-8 shadow-xs">
          <h2 className="font-serif text-xl font-semibold text-ink sm:text-2xl">
            2. Information Collected via Google Sign-In
          </h2>
          <div className="mt-3 space-y-3 text-xs md:text-sm leading-relaxed text-mute">
            <p>
              SceneCue uses Google OAuth authentication to provide a seamless, passwordless login experience.
              When you click <strong className="text-ink">&ldquo;Sign in with Google,&rdquo;</strong> Google prompts you to authorize
              SceneCue to access basic profile details. We receive and store:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong className="text-ink">Email Address:</strong> Used as your verified primary identifier to associate permanent ownership of purchased prompts and facilitate payment receipt lookups via Paystack.
              </li>
              <li>
                <strong className="text-ink">Full Name:</strong> Displayed on your customer dashboard and account navigation.
              </li>
              <li>
                <strong className="text-ink">Profile Avatar URL:</strong> Used to display your Google profile photo within the navigation bar and account profile header.
              </li>
              <li>
                <strong className="text-ink">Google User ID:</strong> A unique alphanumeric identifier assigned by Google to associate your authenticated session with your SceneCue account.
              </li>
            </ul>
            <p>
              <strong className="text-ink">We do not receive or store your Google password</strong>, contacts, Google Drive files, or any other personal Google account data.
            </p>
          </div>
        </section>

        {/* 3. Account Management via Supabase Authentication */}
        <section className="rounded-3xl border border-line bg-card p-6 md:p-8 shadow-xs">
          <h2 className="font-serif text-xl font-semibold text-ink sm:text-2xl">
            3. Account Management via Supabase Authentication
          </h2>
          <div className="mt-3 space-y-3 text-xs md:text-sm leading-relaxed text-mute">
            <p>
              User accounts, identity verification, and database security are managed through <strong className="text-ink">Supabase</strong>,
              our cloud backend and authentication provider. When you authenticate:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                Supabase records your authenticated user ID and email within its database schema, with database-level access rules designed to protect user data.
              </li>
              <li>
                Session tokens are exchanged via HTTP-only authentication cookies (e.g. <code className="rounded bg-subtle px-1.5 py-0.5 font-mono text-[11px] text-ink">sb-*-auth-token</code>) to verify your identity on server-rendered pages and API routes without exposing credentials to client-side scripts.
              </li>
              <li>
                A cryptographically signed customer session cookie (<code className="rounded bg-subtle px-1.5 py-0.5 font-mono text-[11px] text-ink">scenecue_customer_session</code>) is issued using HMAC-SHA256 to help maintain your session across browser sessions for up to 30 days.
              </li>
            </ul>
          </div>
        </section>

        {/* 4. Purchase Records and Transaction Data */}
        <section className="rounded-3xl border border-line bg-card p-6 md:p-8 shadow-xs">
          <h2 className="font-serif text-xl font-semibold text-ink sm:text-2xl">
            4. Purchase Records & Transaction Information
          </h2>
          <div className="mt-3 space-y-3 text-xs md:text-sm leading-relaxed text-mute">
            <p>
              When you purchase a premium prompt or redeem a promotional access code, SceneCue records transaction data
              necessary to provide prompt access and maintain business records:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li><strong className="text-ink">Prompt Details:</strong> Prompt ID, title, and slug purchased.</li>
              <li><strong className="text-ink">Buyer Email & User ID:</strong> Your verified Google account email and Supabase user ID.</li>
              <li><strong className="text-ink">Payment Reference:</strong> The unique transaction reference generated by Paystack (e.g. <code className="rounded bg-subtle px-1.5 py-0.5 font-mono text-[11px] text-ink">SC-XXXXX</code>).</li>
              <li><strong className="text-ink">Financial Totals:</strong> Amount billed in Nigerian Naira kobo (e.g. ₦1,500 = 150,000 kobo) and transaction currency (NGN).</li>
              <li><strong className="text-ink">Payment Status & Timestamp:</strong> Timestamp when payment was confirmed as paid by Paystack.</li>
              <li><strong className="text-ink">Download Token Hashes:</strong> Cryptographic hashes of time-limited download signatures used to deliver structured prompt files (.txt) and optional character sheet images (.png).</li>
            </ul>
          </div>
        </section>

        {/* 5. Payment Processing Handled by Paystack */}
        <section className="rounded-3xl border border-line bg-card p-6 md:p-8 shadow-xs">
          <h2 className="font-serif text-xl font-semibold text-ink sm:text-2xl">
            5. Payment Processing Handled by Paystack
          </h2>
          <div className="mt-3 space-y-3 text-xs md:text-sm leading-relaxed text-mute">
            <p>
              SceneCue processes customer payments through <strong className="text-ink">Paystack Payments Limited</strong>,
              a licensed payment gateway operating under applicable Central Bank of Nigeria (CBN) regulations and certified to industry PCI-DSS standards.
            </p>
            <div className="rounded-2xl border border-line bg-subtle/40 p-4">
              <p className="font-semibold text-ink">Payment Card & Banking Credential Security:</p>
              <p className="mt-1">
                When you pay, you enter your card number, expiration date, CVV, bank details, or USSD code directly on Paystack&apos;s
                secure checkout interface. <strong className="text-ink">SceneCue never receives, handles, stores, or has access to your full credit/debit card numbers, CVVs, card PINs, or bank account login credentials.</strong>
              </p>
            </div>
            <p>
              Paystack transmits to SceneCue only a confirmation of successful payment, the transaction reference, amount paid, and basic card brand (e.g. Mastercard, Visa, or Verve) for receipt generation.
            </p>
          </div>
        </section>

        {/* 6. How Personal Information Is Used */}
        <section className="rounded-3xl border border-line bg-card p-6 md:p-8 shadow-xs">
          <h2 className="font-serif text-xl font-semibold text-ink sm:text-2xl">
            6. How We Use Personal Information
          </h2>
          <div className="mt-3 space-y-3 text-xs md:text-sm leading-relaxed text-mute">
            <p>We process personal information strictly for legitimate operational purposes:</p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li><strong className="text-ink">Account Authentication:</strong> Verifying your identity upon login and maintaining your authenticated session across page navigation.</li>
              <li><strong className="text-ink">Entitlement Provisioning:</strong> Providing permanent, account-based access to your purchased animation prompts and downloadable assets.</li>
              <li><strong className="text-ink">Duplicate Charge Prevention:</strong> Checking your account ownership before opening checkout to prevent accidental duplicate purchases for the same prompt.</li>
              <li><strong className="text-ink">Customer Assistance:</strong> Investigating payment inquiries, order reconciliations, or purchase recoveries when you provide a Paystack reference.</li>
              <li><strong className="text-ink">Platform Security:</strong> Protecting SceneCue against automated scraping, fraudulent chargebacks, credential misuse, and service disruptions.</li>
              <li><strong className="text-ink">Legal & Accounting Record-Keeping:</strong> Maintaining financial transaction records required under applicable Nigerian tax and corporate standards.</li>
            </ul>
          </div>
        </section>

        {/* 7. Cookies, Sessions and Analytics */}
        <section className="rounded-3xl border border-line bg-card p-6 md:p-8 shadow-xs">
          <h2 className="font-serif text-xl font-semibold text-ink sm:text-2xl">
            7. Cookies, Sessions & Analytics Practices
          </h2>
          <div className="mt-3 space-y-3 text-xs md:text-sm leading-relaxed text-mute">
            <p>
              SceneCue employs a minimal, privacy-conscious approach to browser cookies and local storage:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong className="text-ink">Strictly Necessary Cookies:</strong> We use authentication cookies (<code className="rounded bg-subtle px-1.5 py-0.5 font-mono text-[11px] text-ink">sb-*-auth-token</code>, <code className="rounded bg-subtle px-1.5 py-0.5 font-mono text-[11px] text-ink">scenecue_customer_session</code>) and short-lived OAuth redirect cookies (<code className="rounded bg-subtle px-1.5 py-0.5 font-mono text-[11px] text-ink">scenecue_auth_next</code>) to authenticate users and route logins safely without open redirect vulnerabilities.
              </li>
              <li>
                <strong className="text-ink">Preference Local Storage:</strong> We use your browser&apos;s local storage to save your visual interface choice (<code className="rounded bg-subtle px-1.5 py-0.5 font-mono text-[11px] text-ink">theme</code>: light or dark) and record whether you have dismissed the first-time onboarding guide (<code className="rounded bg-subtle px-1.5 py-0.5 font-mono text-[11px] text-ink">scenecue_onboarding_seen</code>).
              </li>
              <li>
                <strong className="text-ink">No Behavioral Advertising Trackers:</strong> SceneCue does <strong className="text-ink">not</strong> load third-party advertising pixels (such as Meta Pixel, Google Ads remarketing tags, or TikTok Pixel) and does <strong className="text-ink">not</strong> track your browsing activity across other websites.
              </li>
            </ul>
          </div>
        </section>

        {/* 8. Data Storage, Security and Third-Party Infrastructure */}
        <section className="rounded-3xl border border-line bg-card p-6 md:p-8 shadow-xs">
          <h2 className="font-serif text-xl font-semibold text-ink sm:text-2xl">
            8. Data Storage & Technical Infrastructure
          </h2>
          <div className="mt-3 space-y-3 text-xs md:text-sm leading-relaxed text-mute">
            <p>
              We implement reasonable technical and organizational measures designed to protect your personal information:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong className="text-ink">Transmission Security:</strong> Web traffic and API interactions are transmitted using HTTPS encryption provided through our web hosting and infrastructure partners.
              </li>
              <li>
                <strong className="text-ink">Database Protection:</strong> User accounts and purchase logs are stored within managed cloud database infrastructure on Supabase, utilizing database access controls and standard hosting security safeguards.
              </li>
              <li>
                <strong className="text-ink">Cloud Hosting:</strong> SceneCue is hosted on Vercel&apos;s cloud platform, which provides distributed edge delivery and standard hosting protections.
              </li>
              <li>
                <strong className="text-ink">Media Delivery:</strong> Demonstration videos and downloadable assets are hosted on cloud storage services and delivered over HTTPS.
              </li>
            </ul>
            <div className="rounded-2xl border border-line bg-subtle/40 p-4">
              <p className="text-[11px] text-mute">
                <strong className="text-ink">Security Notice:</strong> While we and our third-party infrastructure providers implement commercially reasonable measures, no internet transmission or electronic storage method can be guaranteed to be 100% secure.
              </p>
            </div>
          </div>
        </section>

        {/* 9. When Information May Be Shared */}
        <section className="rounded-3xl border border-line bg-card p-6 md:p-8 shadow-xs">
          <h2 className="font-serif text-xl font-semibold text-ink sm:text-2xl">
            9. When Information May Be Shared
          </h2>
          <div className="mt-3 space-y-3 text-xs md:text-sm leading-relaxed text-mute">
            <p>
              <strong className="text-ink">We do not sell, rent, monetize, or trade your personal information to third parties.</strong>
            </p>
            <p>We share information only under the following limited circumstances:</p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong className="text-ink">Service Providers:</strong> With third-party service providers (such as Supabase, Vercel, and Paystack) strictly to the extent required to host the platform, authenticate accounts, and process transactions.
              </li>
              <li>
                <strong className="text-ink">Legal Mandates:</strong> If required by law, subpoena, court order, or official request by Nigerian law enforcement or regulatory authorities pursuant to valid legal process.
              </li>
              <li>
                <strong className="text-ink">Protection of Rights:</strong> To enforce our Terms of Service, defend against legal claims, or protect the rights, property, or safety of SceneCue, DicksonGrafiks Academy, or our users.
              </li>
            </ul>
          </div>
        </section>

        {/* 10. Data Retention */}
        <section className="rounded-3xl border border-line bg-card p-6 md:p-8 shadow-xs">
          <h2 className="font-serif text-xl font-semibold text-ink sm:text-2xl">
            10. Data Retention & Account Records
          </h2>
          <div className="mt-3 space-y-3 text-xs md:text-sm leading-relaxed text-mute">
            <p>
              Because SceneCue provides account-based access to purchased prompts without a scheduled expiration date,
              we retain your user account ID, verified Google email, and prompt purchase history in our database for as long as
              your SceneCue account remains active, so that you can sign in and reopen your prompts at any time.
            </p>
            <p>
              Financial transaction records (payment references, amounts, and timestamps) are retained for the period
              required by applicable Nigerian tax, corporate, and financial reporting standards.
            </p>
          </div>
        </section>

        {/* 11. User Privacy Rights */}
        <section className="rounded-3xl border border-line bg-card p-6 md:p-8 shadow-xs">
          <h2 className="font-serif text-xl font-semibold text-ink sm:text-2xl">
            11. User Privacy Rights & Inquiries
          </h2>
          <div className="mt-3 space-y-3 text-xs md:text-sm leading-relaxed text-mute">
            <p>
              Depending on applicable data protection laws, you may have rights regarding your personal information:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li><strong className="text-ink">Right to Access:</strong> Inquire about the personal data and purchase records associated with your account.</li>
              <li><strong className="text-ink">Right to Rectification:</strong> Request correction of inaccurate profile data.</li>
              <li><strong className="text-ink">Right to Erasure:</strong> Request deletion of your user account, subject to legal and financial retention requirements. Note that deleting your account will terminate your access to previously purchased prompts.</li>
              <li><strong className="text-ink">Right to Inquire or Object:</strong> Submit questions or objections regarding how your personal information is processed.</li>
            </ul>
            <p>
              To make a privacy inquiry, contact DicksonGrafiks Academy through our direct support link in Section 15. We may verify your account identity before processing requests.
            </p>
          </div>
        </section>

        {/* 12. Children's Privacy */}
        <section className="rounded-3xl border border-line bg-card p-6 md:p-8 shadow-xs">
          <h2 className="font-serif text-xl font-semibold text-ink sm:text-2xl">
            12. Children&apos;s Privacy
          </h2>
          <div className="mt-3 space-y-3 text-xs md:text-sm leading-relaxed text-mute">
            <p>
              SceneCue is designed for professional animators, digital artists, creators, and creative students aged 18 and older.
              Minors under the age of 18 may use SceneCue only under the supervision and with the consent of a parent or legal guardian.
            </p>
            <p>
              We do not knowingly collect personal data from children under the age of 13. If we become aware that personal information
              of a child under 13 has been collected without parental consent, we will take steps to remove that information.
            </p>
          </div>
        </section>

        {/* 13. International Data Processing */}
        <section className="rounded-3xl border border-line bg-card p-6 md:p-8 shadow-xs">
          <h2 className="font-serif text-xl font-semibold text-ink sm:text-2xl">
            13. International Data Processing
          </h2>
          <div className="mt-3 space-y-3 text-xs md:text-sm leading-relaxed text-mute">
            <p>
              SceneCue is operated from Nigeria and serves creators globally. To provide high-availability edge delivery and
              database storage, your data may be processed on secure cloud servers located outside your country of residence
              (such as data centers operated by Supabase and Vercel in the United States and Europe).
            </p>
            <p>
              We rely on established commercial cloud providers that maintain administrative and technical safeguards for data
              hosted across their international networks.
            </p>
          </div>
        </section>

        {/* 14. Changes to this Policy */}
        <section className="rounded-3xl border border-line bg-card p-6 md:p-8 shadow-xs">
          <h2 className="font-serif text-xl font-semibold text-ink sm:text-2xl">
            14. Changes to this Privacy Policy
          </h2>
          <div className="mt-3 space-y-3 text-xs md:text-sm leading-relaxed text-mute">
            <p>
              We may revise this Privacy Policy periodically to reflect changes in our platform features, payment gateways,
              or operational requirements.
            </p>
            <p>
              When updates occur, we will revise the &ldquo;Effective Date&rdquo; at the top of this page. Your continued use of
              SceneCue following the posting of an updated policy signifies your acknowledgment of the changes.
            </p>
          </div>
        </section>

        {/* 15. Customer Support & Contact Information */}
        <section className="rounded-3xl border border-line bg-card p-6 md:p-8 shadow-xs">
          <h2 className="font-serif text-xl font-semibold text-ink sm:text-2xl">
            15. Contact & Support Information
          </h2>
          <div className="mt-3 space-y-3 text-xs md:text-sm leading-relaxed text-mute">
            <p>
              For customer assistance, privacy inquiries, or order support, please reach out through our official channels:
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
                  For payment inquiries, please include your Paystack transaction reference (e.g. <code className="font-mono text-ink">SC-XXXXX</code>) and the Google email address used at checkout.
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
              Operated by DicksonGrafiks Academy • Nigeria.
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
