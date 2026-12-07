"use client";

import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowUpRight, Clock, Mail, Phone } from "lucide-react";

import { cn } from "@/lib/utils";
import { duration, ease, spring } from "@/lib/motion-tokens";

export type Contact6Values = { name: string; email: string; message: string };

export type Contact6Detail = { icon?: React.ReactNode; label: string; href?: string };

export type Contact6Props = {
  brand?: string;
  asideTitle?: string;
  asideText?: string;
  details?: Contact6Detail[];
  image?: string;
  title?: string;
  subtitle?: string;
  ctaLabel?: string;
  onSubmit?: (values: Contact6Values) => void | Promise<void>;
  className?: string;
};

const DEFAULT_DETAILS: Contact6Detail[] = [
  { icon: <Mail />, label: "hello@northwind.com", href: "mailto:hello@northwind.com" },
  { icon: <Phone />, label: "+1 (415) 555 0132", href: "tel:+14155550132" },
  { icon: <Clock />, label: "Mon–Fri, 9 am–6 pm PT" },
];

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const CHECK = "M3.25 6.25 5.25 8.25 8.75 3.75";

function focusNode(el: HTMLElement | null) {
  el?.focus({ preventScroll: true });
}

const LABEL = "block text-[13px] font-medium text-zinc-700 dark:text-zinc-300";

const CONTROL =
  "mt-1.5 block w-full rounded-xl border border-zinc-200 bg-white px-3.5 text-base text-zinc-900 transition-[border-color,box-shadow] duration-150 outline-none placeholder:text-zinc-400 hover:border-zinc-300 focus:border-zinc-400 focus:ring-[3px] focus:ring-zinc-900/[0.06] sm:text-[15px] dark:border-white/10 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-600 dark:hover:border-white/15 dark:focus:border-white/25 dark:focus:ring-white/10";

const ERROR = "border-red-300 focus:border-red-400 focus:ring-red-500/10 dark:border-red-500/40";

export function Contact6({
  brand = "northwind",
  asideTitle = "We read every message",
  asideText = "Write to us here, or reach the team directly.",
  details = DEFAULT_DETAILS,
  image = "https://useplanes.com/images/auth-aside.webp",
  title = "Get in touch",
  subtitle = "Questions, ideas or a project in mind. A person will answer, usually within a day.",
  ctaLabel = "Send message",
  onSubmit,
  className,
}: Contact6Props) {
  const reduced = !!useReducedMotion();
  const uid = React.useId();
  const [broken, setBroken] = React.useState(false);
  const [values, setValues] = React.useState<Contact6Values>({ name: "", email: "", message: "" });
  const [errors, setErrors] = React.useState<Partial<Record<keyof Contact6Values, string>>>({});
  const [state, setState] = React.useState<"idle" | "sending" | "sent" | "error">("idle");

  const set = (key: keyof Contact6Values, value: string) => {
    setValues((v) => ({ ...v, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
    if (state === "error") setState("idle");
  };

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (state === "sending") return;
    const next: typeof errors = {};
    if (!values.name.trim()) next.name = "Enter your name.";
    if (!EMAIL.test(values.email.trim())) next.email = "Enter an email like you@company.com.";
    if (!values.message.trim()) next.message = "Write a short message.";
    setErrors(next);
    const first = (Object.keys(next) as (keyof Contact6Values)[])[0];
    if (first) {
      e.currentTarget.querySelector<HTMLElement>(`#${CSS.escape(`${uid}-${first}`)}`)?.focus();
      return;
    }
    setState("sending");
    try {
      await onSubmit?.({ name: values.name.trim(), email: values.email.trim(), message: values.message.trim() });
      setState("sent");
    } catch {
      setState("error");
    }
  };

  const field = (key: keyof Contact6Values) => ({
    id: `${uid}-${key}`,
    "aria-invalid": !!errors[key] || undefined,
    "aria-describedby": errors[key] ? `${uid}-${key}-error` : undefined,
  });

  return (
    <section className={cn("mx-auto w-full max-w-[1100px] px-4 py-16 sm:px-6 sm:py-24 lg:px-8", className)}>
      <div className="group/contact overflow-hidden rounded-3xl border border-black/10 bg-white shadow-[0_20px_70px_-58px_rgba(15,23,42,0.32)] lg:grid lg:grid-cols-2 dark:border-white/12 dark:bg-black dark:shadow-none">
        <div className="hidden p-3 lg:block">
          <div className="group/aside relative isolate flex h-full min-h-[580px] flex-col justify-between overflow-hidden rounded-2xl bg-zinc-900 p-8 text-white">
            {broken ? null : (
              <img
                src={image}
                alt=""
                loading="lazy"
                draggable={false}
                onError={() => setBroken(true)}
                className="absolute inset-0 -z-10 size-full object-cover grayscale transition-[filter] duration-700 ease-out select-none group-hover/aside:grayscale-0 group-focus-within/contact:grayscale-0 motion-reduce:transition-none"
              />
            )}
            <div
              aria-hidden
              className="absolute inset-0 -z-10 bg-[linear-gradient(to_bottom,rgba(0,0,0,0.25)_0%,transparent_25%,transparent_40%,rgba(0,0,0,0.6)_65%,rgba(0,0,0,0.88)_100%)]"
            />
            <span className="text-[18px] font-medium tracking-[-0.02em]">{brand}</span>
            <div>
              <p className="text-[30px] font-medium leading-[1.15] tracking-[-0.03em] text-balance">{asideTitle}</p>
              {asideText ? <p className="mt-2 text-[14px] leading-6 text-balance text-white/70">{asideText}</p> : null}
              {details.length > 0 ? (
                <ul className="mt-8 flex flex-col gap-2">
                  {details.map((d) => {
                    const inner = (
                      <>
                        {d.icon ? (
                          <span aria-hidden className="grid size-5 shrink-0 place-items-center text-white/70 [&>svg]:size-4 [&>svg]:stroke-[1.75]">
                            {d.icon}
                          </span>
                        ) : null}
                        <span className="min-w-0 flex-1 truncate">{d.label}</span>
                        {d.href ? (
                          <ArrowUpRight aria-hidden className="size-4 shrink-0 text-white/50 transition-transform duration-150 group-hover/row:translate-x-0.5 group-hover/row:-translate-y-0.5" />
                        ) : null}
                      </>
                    );
                    const row =
                      "group/row flex h-13 items-center gap-3 rounded-xl bg-black/35 px-4 text-[14px] text-white/85 ring-1 ring-white/12 backdrop-blur-sm ring-inset";
                    return (
                      <li key={d.label}>
                        {d.href ? (
                          <a
                            href={d.href}
                            className={cn(
                              row,
                              "transition-colors duration-150 outline-none hover:bg-black/50 hover:text-white focus-visible:ring-2 focus-visible:ring-white/60",
                            )}
                          >
                            {inner}
                          </a>
                        ) : (
                          <div className={row}>{inner}</div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              ) : null}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-center px-6 py-10 sm:px-10 lg:px-12 lg:py-12">
          <div className="w-full max-w-[400px]">
            <AnimatePresence mode="wait" initial={false}>
              {state === "sent" ? (
                <motion.div
                  key="sent"
                  ref={focusNode}
                  tabIndex={-1}
                  role="status"
                  initial={reduced ? { opacity: 0 } : { opacity: 0, y: 6, filter: "blur(4px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  exit={{ opacity: 0, transition: { duration: duration.exit } }}
                  transition={reduced ? { duration: 0 } : { duration: 0.3, ease: ease.out }}
                  className="flex min-h-80 flex-col items-center justify-center text-center outline-none"
                >
                  <span className="grid size-11 place-items-center rounded-full bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900">
                    <svg viewBox="0 0 12 12" className="size-4" aria-hidden>
                      <motion.path
                        d={CHECK}
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={1.75}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        initial={(reduced ? { pathLength: 1 } : { pathLength: 0 }) as never}
                        animate={{ pathLength: 1 } as never}
                        transition={reduced ? { duration: 0 } : { duration: 0.28, ease: ease.out, delay: 0.12 }}
                      />
                    </svg>
                  </span>
                  <p className="mt-4 text-[20px] font-semibold tracking-[-0.02em] text-zinc-900 dark:text-zinc-50">
                    Thanks, {values.name.trim().split(/\s+/)[0]}
                  </p>
                  <p className="mt-1.5 max-w-[32ch] text-[15px] leading-6 text-zinc-500 dark:text-zinc-400">
                    We&apos;ll reply to {values.email} soon.
                  </p>
                </motion.div>
              ) : (
                <motion.form key="form" noValidate onSubmit={submit} initial={false} exit={{ opacity: 0, transition: { duration: duration.exit } }}>
                  <h2 className="text-[clamp(1.75rem,3vw,2.25rem)] font-semibold leading-[1.05] tracking-[-0.035em] text-zinc-900 dark:text-zinc-50">
                    {title}
                  </h2>
                  {subtitle ? (
                    <p className="mt-2.5 text-pretty text-[15px] leading-6 text-zinc-500 dark:text-zinc-400">{subtitle}</p>
                  ) : null}

                  <div className="mt-8 space-y-4">
                    <div>
                      <label htmlFor={`${uid}-name`} className={LABEL}>
                        Name
                      </label>
                      <input {...field("name")} autoComplete="name" value={values.name} onChange={(e) => set("name", e.target.value)} className={cn(CONTROL, "h-11", errors.name && ERROR)} />
                      <FieldError id={`${uid}-name-error`} message={errors.name} />
                    </div>
                    <div>
                      <label htmlFor={`${uid}-email`} className={LABEL}>
                        Email
                      </label>
                      <input
                        {...field("email")}
                        type="email"
                        inputMode="email"
                        autoComplete="email"
                        value={values.email}
                        onChange={(e) => set("email", e.target.value)}
                        className={cn(CONTROL, "h-11", errors.email && ERROR)}
                      />
                      <FieldError id={`${uid}-email-error`} message={errors.email} />
                    </div>
                    <div>
                      <label htmlFor={`${uid}-message`} className={LABEL}>
                        Message
                      </label>
                      <textarea
                        {...field("message")}
                        rows={5}
                        value={values.message}
                        onChange={(e) => set("message", e.target.value)}
                        className={cn(CONTROL, "min-h-32 resize-y py-3 leading-6", errors.message && ERROR)}
                      />
                      <FieldError id={`${uid}-message-error`} message={errors.message} />
                    </div>
                  </div>

                  <motion.button
                    type="submit"
                    aria-busy={state === "sending" || undefined}
                    whileTap={reduced ? undefined : { scale: 0.98 }}
                    transition={spring.press}
                    className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-zinc-900 text-[15px] font-medium text-white transition-colors duration-150 outline-none hover:bg-zinc-700 focus-visible:ring-[3px] focus-visible:ring-zinc-900/20 focus-visible:ring-offset-2 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white dark:focus-visible:ring-white/30 dark:focus-visible:ring-offset-black"
                  >
                    {state === "sending" ? (
                      <span
                        aria-hidden
                        className="size-3.5 animate-[spin_0.7s_linear_infinite] rounded-full border-[1.5px] border-white/30 border-t-white motion-reduce:animate-none dark:border-zinc-900/20 dark:border-t-zinc-900"
                      />
                    ) : null}
                    {state === "sending" ? "Sending" : ctaLabel}
                  </motion.button>
                  {state === "error" ? (
                    <p role="alert" className="mt-3 text-[13px] text-red-600 dark:text-red-400">
                      Couldn&apos;t send. Try again.
                    </p>
                  ) : null}
                </motion.form>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1.5 text-[12.5px] text-red-600 dark:text-red-400">
      {message}
    </p>
  );
}

Contact6.displayName = "Contact6";
