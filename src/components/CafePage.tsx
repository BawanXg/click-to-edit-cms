"use client";

import Link from "next/link";
import { useContent } from "@/cms/useContent";

/**
 * The public one-page site. Every piece of text comes from useContent(), so
 * each one can be clicked and edited in /admin. Nothing here knows about the
 * editor except `fieldAttr`, used for values that cannot carry a tag.
 */
export function CafePage() {
  const { content, editMode, fieldAttr } = useContent();
  const { hero, menu, about, hours, contact, footer } = content;

  return (
    <main className="min-h-screen bg-stone-50 text-stone-800">
      <section className="bg-emerald-900 px-6 py-24 text-center text-emerald-50">
        <p className="text-sm uppercase tracking-widest text-emerald-300">{hero.eyebrow}</p>
        <h1 className="mt-4 font-serif text-5xl font-bold sm:text-6xl">{hero.title}</h1>
        <p className="mx-auto mt-6 max-w-xl text-lg text-emerald-100">{hero.subtitle}</p>
        <a
          href="#menu"
          className="mt-10 inline-block rounded-full bg-amber-400 px-6 py-3 font-semibold text-emerald-950 hover:bg-amber-300"
        >
          {hero.cta}
        </a>
      </section>

      <section id="menu" className="mx-auto max-w-4xl px-6 py-20">
        <h2 className="text-center font-serif text-3xl font-bold">{menu.heading}</h2>
        <ul className="mt-10 grid gap-6 sm:grid-cols-3">
          {menu.items.map((item, i) => (
            <li key={i} className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-stone-200">
              <h3 className="font-serif text-xl font-semibold">{item.name}</h3>
              <p className="mt-2 text-sm text-stone-600">{item.description}</p>
              {/* A number cannot carry a text tag, so it is marked with an attribute. */}
              <p className="mt-4 font-semibold text-emerald-800" {...fieldAttr(`menu.items.${i}.price`)}>
                €{item.price.toFixed(2)}
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section className="bg-amber-50 px-6 py-20">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="font-serif text-3xl font-bold">{about.heading}</h2>
          <p className="mt-6 text-lg leading-relaxed">{about.body}</p>
        </div>
      </section>

      <section className="mx-auto grid max-w-4xl gap-12 px-6 py-20 sm:grid-cols-2">
        <div>
          <h2 className="font-serif text-3xl font-bold">{hours.heading}</h2>
          <dl className="mt-6 space-y-3">
            {hours.rows.map((row, i) => (
              <div key={i} className="flex justify-between gap-4 border-b border-stone-200 pb-2">
                <dt>{row.days}</dt>
                <dd className="font-medium">{row.hours}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div>
          <h2 className="font-serif text-3xl font-bold">{contact.heading}</h2>
          <address className="mt-6 space-y-2 not-italic">
            <p>{contact.address}</p>
            <p>
              {/* The email is used inside the href, so it is never tagged (see UNTAGGED_KEYS). */}
              <a
                href={`mailto:${contact.email}`}
                className="text-emerald-800 underline"
                {...fieldAttr("contact.email")}
              >
                {contact.email}
              </a>
            </p>
            <p>{contact.phone}</p>
          </address>
        </div>
      </section>

      <footer className="border-t border-stone-200 px-6 py-8 text-center text-sm text-stone-500">
        {footer.note}
      </footer>

      {/* Not part of the café's content: a way into the demo's editor. */}
      {!editMode && (
        <Link
          href="/admin/"
          className="fixed right-4 bottom-4 rounded-full bg-stone-900 px-4 py-2 text-sm font-medium text-white shadow-lg hover:bg-stone-700"
        >
          ✎ Edit this page
        </Link>
      )}
    </main>
  );
}
