import Assistant from "@/components/Assistant";
export default function Page() {
  return (<div><h1 className="mb-1 text-center text-2xl font-extrabold">Voice assistant</h1><p className="mb-3 text-center text-sm text-bark/70">The conversation keeps its context — say “requirements”, “checklist” or “remind me” without repeating yourself.</p><Assistant full /></div>);
}
