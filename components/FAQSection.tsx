"use client";

import { useState } from "react";
import Link from "next/link";

interface FAQItem {
  q: string;
  a: React.ReactNode;
}

const faqs: FAQItem[] = [
  {
    q: "What is SceneCue?",
    a: "SceneCue is an Africa-born, globally accessible AI animation & cinematic prompt library created by DicksonGrafiks Academy. Every prompt is calibrated for leading generative animation engines and includes an authentic video demonstration so you can watch the scene before copying the prompt to bring your ideas to life.",
  },
  {
    q: "Do I need to create an account to use SceneCue?",
    a: "You can explore SceneCue, watch video previews, and access free prompts without creating an account. However, you'll need to sign in with Google to purchase premium prompts and access your personal prompt library. No separate registration form or password is required.",
  },
  {
    q: "How do I create a SceneCue account?",
    a: (
      <>
        Simply click <strong className="text-ink">Sign in with Google</strong> and choose your Google account. SceneCue will automatically create your account and sign you in. There&apos;s no lengthy registration process, password to remember, or email verification code to enter.
      </>
    ),
  },
  {
    q: "How do I purchase a premium prompt?",
    a: (
      <>
        Find a prompt you love, open its page, and click the purchase button. Sign in with Google if you haven&apos;t already, then complete your payment securely through Paystack. Once your payment is confirmed, your purchased prompt will appear in{" "}
        <Link href="/my-purchases" className="font-semibold text-ink underline hover:text-accent">
          My Purchases
        </Link>
        , ready to open, copy, or download.
      </>
    ),
  },
  {
    q: "Do I need to enter my email address or a verification code when purchasing?",
    a: "No. SceneCue uses your verified Google account for authentication and purchase ownership. You won't need to enter your email address again or complete a separate six-digit OTP verification process.",
  },
  {
    q: "Do I have to pay again to access a prompt I've purchased?",
    a: "Absolutely not! Every premium prompt is a one-time purchase. Once purchased, that specific prompt remains available in your SceneCue account without an expiration date. Simply sign in and open it whenever you need it.",
  },
  {
    q: "Can I access my purchased prompts on another device?",
    a: (
      <>
        Yes! Your purchases are connected to your Google account, not just your device. Whether you&apos;re using your phone, laptop, or another computer, sign in with the same Google account and visit{" "}
        <Link href="/my-purchases" className="font-semibold text-ink underline hover:text-accent">
          My Purchases
        </Link>{" "}
        to access your prompts.
      </>
    ),
  },
  {
    q: "What if I purchased a prompt before Google Login was introduced?",
    a: (
      <>
        If your previous purchase was made using the same verified email address as your Google account, SceneCue automatically recognizes and links eligible paid purchases when you sign in. Your previously purchased prompts should then appear in{" "}
        <Link href="/my-purchases" className="font-semibold text-ink underline hover:text-accent">
          My Purchases
        </Link>{" "}
        without another payment or OTP.
        <br className="my-2" />
        If you used a different email address, reach out via our direct{" "}
        <a
          href="https://wa.me/2348146054930"
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-emerald-600 dark:text-emerald-400 underline"
        >
          WhatsApp Support (+234 814 605 4930)
        </a>{" "}
        or contact DicksonGrafiks Academy with your Paystack payment reference for assistance with secure purchase recovery.
      </>
    ),
  },
  {
    q: "What if my payment succeeds but my purchased prompt doesn't appear?",
    a: (
      <>
        First, make sure you&apos;re signed in with the same Google account used for your purchase. Visit{" "}
        <Link href="/my-purchases" className="font-semibold text-ink underline hover:text-accent">
          My Purchases
        </Link>{" "}
        and refresh the page. If your payment is confirmed but the prompt still doesn&apos;t appear, reach out via our direct{" "}
        <a
          href="https://wa.me/2348146054930"
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-emerald-600 dark:text-emerald-400 underline"
        >
          WhatsApp Support (+234 814 605 4930)
        </a>{" "}
        with your Paystack payment reference so the transaction can be investigated and resolved promptly.
      </>
    ),
  },
  {
    q: "Can I copy or download my purchased prompts?",
    a: "Yes! Once you own a prompt, you can open its full content, copy the instructions, and download the available prompt files directly from your SceneCue account.",
  },
  {
    q: "Do you offer free prompts?",
    a: "Yes! A curated selection of prompts in our library is 100% free with no account or credit card required. Simply filter by 'Free' in the library and click 'Download .txt' to start using them right away.",
  },
  {
    q: "What AI models are currently supported?",
    a: "SceneCue is an expanding animation prompt library, launching initially with Seedance 2.0 and Seedance 2.5. Every prompt is calibrated with precise animation directives, camera trajectories, and motion parameters suited to each version. Prompts for additional generative models—including Kling AI, Runway Gen-3, Luma Dream Machine, and Sora—are currently in calibration. Follow our official WhatsApp Channel for alerts when new models launch.",
  },
  {
    q: "Can international creators outside Africa use SceneCue?",
    a: "Yes. SceneCue is open to animators and creators worldwide without location restrictions. All visitors can browse and preview prompts. When purchasing premium prompts, checkout is processed in Nigerian Naira (NGN) via Paystack, which accepts domestic cards, bank transfers, USSD, and eligible international debit and credit cards.",
  },
  {
    q: "How do promotional access codes work?",
    a: "Promotional codes allow creators to unlock premium prompts for free. We regularly share exclusive access codes and giveaways on our official WhatsApp Channel. When signed in with Google, enter your authorized promo code in the checkout dialog to unlock your prompt and bind it permanently to your account.",
  },
  {
    q: "Are the generated videos guaranteed to match the previews?",
    a: "Our prompts are crafted to reproduce the visual style, camera framing, and action demonstrated in the preview. However, because generative AI models involve natural probabilistic variation, individual generations will vary in fine details, exact timing, and secondary motion.",
  },
];

export default function FAQSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const toggle = (idx: number) => {
    setOpenIndex(openIndex === idx ? null : idx);
  };

  return (
    <section id="faq" className="mx-auto max-w-4xl px-4 sm:px-5 py-14 sm:py-20 border-t border-line scroll-mt-20">
      <div className="text-center">
        <span className="text-xs font-semibold uppercase tracking-wider text-accent">
          Questions & Answers
        </span>
        <h2 className="mt-2 font-serif text-2xl sm:text-3xl font-semibold text-ink md:text-4xl">
          Frequently Asked Questions
        </h2>
        <p className="mt-2 text-xs text-mute max-w-xl mx-auto leading-relaxed">
          Everything you need to know about unlocking, previewing, and downloading AI animation prompts on SceneCue.
        </p>
      </div>

      <div className="mt-8 sm:mt-12 space-y-3">
        {faqs.map((faq, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div
              key={faq.q}
              className="card-cinematic overflow-hidden rounded-2xl border border-line bg-card/90 backdrop-blur-xs transition hover:border-accent/40 shadow-2xs"
            >
              <button
                type="button"
                onClick={() => toggle(idx)}
                aria-expanded={isOpen}
                aria-controls={`faq-answer-${idx}`}
                className="flex w-full items-center justify-between p-4 sm:p-5 text-left text-sm sm:text-base font-semibold text-ink focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none min-h-[52px] cursor-pointer"
              >
                <span className="pr-3 sm:pr-4">{faq.q}</span>
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-line text-xs transition-transform duration-200 motion-reduce:transition-none ${
                    isOpen ? "rotate-180 bg-accent text-white border-accent shadow-xs" : "bg-subtle text-mute"
                  }`}
                >
                  ↓
                </span>
              </button>
              {isOpen && (
                <div
                  id={`faq-answer-${idx}`}
                  className="px-4 sm:px-5 pb-4 sm:pb-5 text-xs sm:text-sm leading-relaxed text-mute border-t border-line/40 pt-3"
                >
                  {faq.a}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
