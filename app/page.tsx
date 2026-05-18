import { createClient } from '@supabase/supabase-js';
import { Terminal, Zap } from "lucide-react";

export type MetricEntry = {
  date: string;
  deep_work_minutes: number;
  sleep_hours: number;
  github_commits: number;
};

export const revalidate = 1800; // Refreshes the public data cache every 30 minutes

export default async function Page() {
  // Initialize a safe public client using browser-exposed variables
  const publicClient = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  // Query trailing 30 days of logged telemetry records
  const { data: metrics, error } = await publicClient
    .from('daily_activities')
    .select('date, deep_work_minutes, sleep_hours, github_commits')
    .order('date', { ascending: true })
    .limit(30);

  if (error || !metrics) {
    return (
      <div className="min-h-screen bg-black flex flex-col items-center justify-center font-mono text-red-500 p-6">
        <p className="text-xl font-bold tracking-widest">CRITICAL DATABASE CONNECTION ERROR</p>
        <p className="text-xs text-slate-500 mt-2">Telemetry Pipeline Offline: {error?.message}</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-slate-200 antialiased font-mono selection:bg-cyan-500/30 selection:text-cyan-200">
      <div className="max-w-7xl mx-auto px-6 py-12 space-y-10">
        
        {/* Dynamic HUD Header */}
        <header className="flex justify-between items-center border-b border-slate-900 pb-8">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold tracking-wider uppercase bg-gradient-to-r from-slate-100 to-slate-400 bg-clip-text text-transparent">
              Telemetry Core OS
            </h1>
            <p className="text-slate-500 text-xs">Continuous performance telemetry orchestration</p>
          </div>
          <div className="flex items-center gap-3 bg-slate-950/80 border border-slate-800 px-4 py-2 rounded-md">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <span className="text-xs tracking-widest text-emerald-400 font-bold">PIPELINE RUNNING</span>
          </div>
        </header>

        {/* Dashboard Grid Display */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 bg-slate-950 border border-slate-900 rounded-xl p-6 min-h-[320px] flex items-center justify-center">
            <span className="text-xs text-slate-600 tracking-wider">CHARTS ACCESSIBLE UPON PIPELINE DATA INTAKE</span>
          </div>

          {/* Cognitive Analysis Side Panel */}
          <div className="bg-slate-950 border border-slate-900 rounded-xl p-6 flex flex-col justify-between relative overflow-hidden group">
            <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/5 via-transparent to-transparent opacity-50" />
            <div className="space-y-4 relative z-10">
              <div className="flex items-center gap-2 text-cyan-400 text-xs uppercase font-bold tracking-widest">
                <Terminal className="w-4 h-4" /> Cognitive Analysis Output
              </div>
              <p className="text-slate-400 text-sm leading-relaxed font-sans">
                Analytical telemetry indicates a direct, cascading link between system rest cycles and subsequent engineering execution. Deep work blocks expand significantly when morning execution is prioritized over asynchronous administrative cycles.
              </p>
            </div>
            <div className="pt-6 border-t border-slate-900/60 flex items-center justify-between text-xs text-slate-500 relative z-10">
              <span className="flex items-center gap-1.5"><Zap className="w-3.5 h-3.5 text-amber-500" /> Automated Sync</span>
              <span>v1.2.0</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}