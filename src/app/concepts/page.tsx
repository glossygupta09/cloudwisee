import { ArrowRight, BookOpen, Cpu, Globe2, Lightbulb } from "lucide-react";
import Link from "next/link";
import { SYLLABUS_UNITS } from "@/lib/cloud-concepts";
import { Badge, SectionHeading } from "@/components/UiPrimitives";

export default function ConceptsPage() {
  return (
    <div className="cw-container py-10 sm:py-14 space-y-12">
      <SectionHeading
        eyebrow="Academic Syllabus Integration"
        title="Cloud Computing Concepts (Units 1, 2 & 3)"
        description="Every core syllabus topic in CloudWise goes beyond textbook definitions — each concept maps directly to live interactive calculators, rules, and simulations inside this application."
      />

      <div className="space-y-12">
        {SYLLABUS_UNITS.map((unit) => (
          <section key={unit.unit} className="space-y-5">
            <div
              className={`rounded-2xl bg-gradient-to-r p-6 text-white shadow-card ${unit.accentColor}`}
            >
              <Badge
                variant="navy"
                className="border-white/25 bg-white/15 text-white"
              >
                {unit.unit}
              </Badge>
              <h3 className="mt-2.5 text-2xl font-bold">{unit.title}</h3>
              <p className="mt-1.5 max-w-3xl text-sm text-blue-50/95">
                {unit.summary}
              </p>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              {unit.concepts.map((c) => (
                <article key={c.id} className="cw-card flex flex-col justify-between p-5 sm:p-6">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <h4 className="text-lg font-bold text-navy-900">{c.name}</h4>
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                        <BookOpen className="h-4 w-4" />
                      </span>
                    </div>

                    <div className="space-y-2.5 text-sm text-slate-600">
                      <p>
                        <strong className="text-slate-900">Definition:</strong>{" "}
                        {c.definition}
                      </p>
                      <p className="flex items-start gap-2">
                        <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                        <span>
                          <strong className="text-slate-900">Why it matters:</strong>{" "}
                          {c.importance}
                        </span>
                      </p>
                      <div className="rounded-xl border border-indigo-100 bg-indigo-50/60 p-3 text-xs leading-relaxed text-indigo-950">
                        <p className="flex items-center gap-1.5 font-semibold text-indigo-900">
                          <Cpu className="h-3.5 w-3.5" />
                          Implemented in CloudWise
                        </p>
                        <p className="mt-1">{c.cloudWiseImplementation}</p>
                      </div>
                      <p className="flex items-start gap-2 text-xs text-slate-500">
                        <Globe2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <span>
                          <strong className="text-slate-700">Real-world example:</strong>{" "}
                          {c.realWorldExample}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100">
                    <Link
                      href={c.tryLink}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-600 hover:text-brand-800"
                    >
                      {c.tryLabel}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
