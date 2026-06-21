import { useState, useEffect } from "react";

// ── Types ──────────────────────────────────────────────
interface SetEntry { weight: string; reps: string; }
interface DayLog { workoutDay: number | "rest"; log: Record<string, SetEntry[]>; savedAt: string; }
interface AllLogs { [dateKey: string]: DayLog; }
interface Group { name: string; color: string; exercises: string[]; }
interface WorkoutDay { label: string; title: string; groups: Group[]; }
interface ExerciseCardProps {
  exercise: string; sets: SetEntry[]; color: string;
  onSetChange: (i: number, f: "weight" | "reps", v: string) => void;
  onAddSet: () => void; onRemoveSet: (i: number) => void;
}

// ── Data ───────────────────────────────────────────────
const WORKOUT_PLAN: Record<number, WorkoutDay> = {
  1: {
    label: "Day 1", title: "Push + Shoulders + Abs",
    groups: [
      { name: "CHEST", color: "#3B82F6", exercises: ["Inclined Dumbbell Press", "Dumbbell Bench Press", "Dumbbell Flies"] },
      { name: "TRICEPS", color: "#8B5CF6", exercises: ["Tricep Kickbacks", "Dumbbell Overhead Triceps Extension"] },
      { name: "SHOULDERS + ABS", color: "#06B6D4", exercises: ["Arnold Press", "Lateral Raises", "Crunches", "Mountain Climbers"] },
    ],
  },
  2: {
    label: "Day 2", title: "Back + Biceps + Forearms",
    groups: [
      { name: "BACK", color: "#3B82F6", exercises: ["Lat Pulldowns", "Seated Cable Rowing", "Barbell Rowing", "Deadlift"] },
      { name: "BICEPS", color: "#8B5CF6", exercises: ["Ezee Bar Curls", "Inclined Dumbbell Curls", "Preacher Curls"] },
      { name: "FOREARMS", color: "#06B6D4", exercises: ["Wrist Rotations", "Barbell Rotations"] },
    ],
  },
  3: {
    label: "Day 3", title: "Legs",
    groups: [
      { name: "QUADS", color: "#3B82F6", exercises: ["Back Squats", "Leg Press", "Leg Extension", "Calf Raises"] },
      { name: "HAMSTRINGS", color: "#8B5CF6", exercises: ["Walking Lunges", "Hamstring Curls", "Hip Thrusts"] },
    ],
  },
  4: {
    label: "Day 4", title: "Push + Shoulders + Abs",
    groups: [
      { name: "CHEST", color: "#3B82F6", exercises: ["Inclined Barbell Press", "Barbell Bench Press", "Cable Flies / Machine Flies"] },
      { name: "TRICEPS", color: "#8B5CF6", exercises: ["Rope Pushdowns (Drop Set)", "Rope Overhead Triceps Extension"] },
      { name: "SHOULDERS + ABS", color: "#06B6D4", exercises: ["Rear Delt Flies", "Shrugs", "Russian Twist", "Leg Raises"] },
    ],
  },
  5: {
    label: "Day 5", title: "Back + Biceps + Forearms",
    groups: [
      { name: "BACK", color: "#3B82F6", exercises: ["Lat Pull Downs", "Seated Cable Rowing", "Single Arm Dumbbell Rowing", "Hyper-Extensions"] },
      { name: "BICEPS", color: "#8B5CF6", exercises: ["Dumbbell Curls", "Ezee Bar Wide Grip Curls", "Hammer Curls"] },
      { name: "FOREARMS", color: "#06B6D4", exercises: ["Wrist Rotations", "Reverse Curls"] },
    ],
  },
};

const DAY_COLORS: Record<string, string> = {
  "1": "#3B82F6", "2": "#8B5CF6", "3": "#10B981",
  "4": "#F59E0B", "5": "#EF4444", "rest": "#374151",
};
const DAY_ICONS: Record<string, string> = {
  "1": "💪", "2": "🏋️", "3": "🦵", "4": "💪", "5": "🏋️", "rest": "🌊",
};

// ── Helpers ────────────────────────────────────────────
function makeDateKey(date: Date): string { return date.toISOString().split("T")[0]; }

function makeBlankLog(dayNum: number | "rest"): Record<string, SetEntry[]> {
  if (dayNum === "rest") return {};
  const day = WORKOUT_PLAN[dayNum as number];
  const log: Record<string, SetEntry[]> = {};
  day.groups.forEach((g) => g.exercises.forEach((ex) => {
    log[ex] = [{ weight: "", reps: "" }, { weight: "", reps: "" }, { weight: "", reps: "" }];
  }));
  return log;
}

function formatDate(dateKey: string): string {
  const d = new Date(dateKey + "T00:00:00");
  return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
}

function getLast30Days(): string[] {
  const days: string[] = [];
  const today = new Date();
  for (let i = 29; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    days.push(makeDateKey(d));
  }
  return days;
}

function getStreak(allLogs: AllLogs, todayKey: string): number {
  let streak = 0;
  const today = new Date(todayKey + "T00:00:00");
  for (let i = 0; i <= 30; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = makeDateKey(d);
    if (allLogs[key]) streak++;
    else break;
  }
  return streak;
}

const STORAGE_KEY = "workout-log-v2";

// ── App ────────────────────────────────────────────────
export default function App() {
  const [tab, setTab] = useState<"today" | "history">("today");
  const [allLogs, setAllLogs] = useState<AllLogs>({});
  const [workingDayNum, setWorkingDayNum] = useState<number | "rest" | null>(null);
  const [workingLog, setWorkingLog] = useState<Record<string, SetEntry[]>>({});
  const [toast, setToast] = useState("");
  const [viewingHistory, setViewingHistory] = useState<string | null>(null);

  const todayKey = makeDateKey(new Date());

  useEffect(() => {
    async function load() {
      try {
        const result = await (window as any).storage?.get(STORAGE_KEY);
        if (result?.value) {
          const data: AllLogs = JSON.parse(result.value);
          setAllLogs(data);
          const todayEntry = data[todayKey];
          if (todayEntry) {
            setWorkingDayNum(todayEntry.workoutDay);
            setWorkingLog(todayEntry.log || {});
          }
        }
      } catch (_) {}
    }
    load();
  }, []);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 2000);
  }

  async function saveToday() {
    if (workingDayNum === null) return;
    const updated: AllLogs = {
      ...allLogs,
      [todayKey]: { workoutDay: workingDayNum, log: workingLog, savedAt: new Date().toISOString() },
    };
    setAllLogs(updated);
    try {
      await (window as any).storage?.set(STORAGE_KEY, JSON.stringify(updated));
      showToast("Saved ✓");
    } catch (_) {
      // fallback to localStorage
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      showToast("Saved ✓");
    }
  }

  function selectWorkoutDay(dayNum: number | "rest") {
    setWorkingDayNum(dayNum);
    const existing = allLogs[todayKey];
    if (existing && existing.workoutDay === dayNum) {
      setWorkingLog(existing.log || {});
    } else {
      setWorkingLog(makeBlankLog(dayNum));
    }
  }

  function updateSet(exercise: string, setIdx: number, field: "weight" | "reps", value: string) {
    const sets = [...(workingLog[exercise] || [])];
    sets[setIdx] = { ...sets[setIdx], [field]: value };
    setWorkingLog((prev) => ({ ...prev, [exercise]: sets }));
  }

  function addSet(exercise: string) {
    const sets = [...(workingLog[exercise] || [])];
    sets.push({ weight: "", reps: "" });
    setWorkingLog((prev) => ({ ...prev, [exercise]: sets }));
  }

  function removeSet(exercise: string, setIdx: number) {
    const sets = [...(workingLog[exercise] || [])];
    if (sets.length <= 1) return;
    sets.splice(setIdx, 1);
    setWorkingLog((prev) => ({ ...prev, [exercise]: sets }));
  }

  const last30 = getLast30Days();
  const totalLogged = last30.filter((d) => allLogs[d]).length;
  const restDays = last30.filter((d) => allLogs[d]?.workoutDay === "rest").length;
  const workoutDays = totalLogged - restDays;

  return (
    <div style={{ minHeight: "100vh", background: "#07090F", color: "#E2E8F0", fontFamily: "system-ui, -apple-system, sans-serif", paddingBottom: 70 }}>

      {/* Header */}
      <div style={{ background: "linear-gradient(180deg, #0D1B3E 0%, #07090F 100%)", padding: "20px 16px 16px", borderBottom: "1px solid #1E293B" }}>
        <div style={{ maxWidth: 640, margin: "0 auto", display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
          <div>
            <p style={{ margin: 0, fontSize: 10, color: "#3B82F6", letterSpacing: "0.15em", textTransform: "uppercase", fontWeight: 700 }}>5-Day Hypertrophy</p>
            <h1 style={{ margin: "2px 0 0", fontSize: 24, fontWeight: 900, color: "#fff" }}>Training Log</h1>
          </div>
          <div style={{ textAlign: "right" }}>
            <p style={{ margin: 0, fontSize: 11, color: "#64748B" }}>Last 30 days</p>
            <p style={{ margin: 0, fontSize: 18, fontWeight: 800, color: "#3B82F6" }}>{workoutDays} <span style={{ fontSize: 12, color: "#64748B", fontWeight: 400 }}>workouts</span></p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ background: "#07090F", borderBottom: "1px solid #1E293B", position: "sticky", top: 0, zIndex: 10 }}>
        <div style={{ maxWidth: 640, margin: "0 auto", display: "flex" }}>
          {([{ id: "today", label: "Today" }, { id: "history", label: "30-Day History" }] as const).map((t) => (
            <button key={t.id} onClick={() => { setTab(t.id); setViewingHistory(null); }}
              style={{ flex: 1, padding: "13px 0", background: "transparent", border: "none", color: tab === t.id ? "#fff" : "#475569", fontWeight: tab === t.id ? 700 : 500, fontSize: 14, cursor: "pointer", borderBottom: tab === t.id ? "2px solid #3B82F6" : "2px solid transparent" }}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div style={{ maxWidth: 640, margin: "0 auto", padding: "20px 16px" }}>

        {/* TODAY TAB */}
        {tab === "today" && (
          <>
            <div style={{ marginBottom: 20 }}>
              <p style={{ margin: 0, fontSize: 13, color: "#64748B" }}>
                {new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" })}
              </p>
              {allLogs[todayKey] && <p style={{ margin: "4px 0 0", fontSize: 12, color: "#10B981" }}>✓ Logged today</p>}
            </div>

            {workingDayNum === null ? (
              <div>
                <p style={{ fontSize: 13, color: "#94A3B8", marginBottom: 14 }}>What's today's workout?</p>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  {([1, 2, 3, 4, 5] as number[]).map((d) => (
                    <button key={d} onClick={() => selectWorkoutDay(d)}
                      style={{ background: "#0F1724", border: `1px solid ${DAY_COLORS[String(d)]}40`, borderRadius: 14, padding: "14px 12px", cursor: "pointer", textAlign: "left" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                        <span style={{ fontSize: 20 }}>{DAY_ICONS[String(d)]}</span>
                        <span style={{ fontSize: 12, fontWeight: 800, color: DAY_COLORS[String(d)] }}>DAY {d}</span>
                      </div>
                      <p style={{ margin: 0, fontSize: 12, color: "#94A3B8", lineHeight: 1.4 }}>{WORKOUT_PLAN[d].title}</p>
                    </button>
                  ))}
                  <button onClick={() => selectWorkoutDay("rest")}
                    style={{ background: "#0F1724", border: "1px solid #37415140", borderRadius: 14, padding: "14px 12px", cursor: "pointer", textAlign: "left" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                      <span style={{ fontSize: 20 }}>🌊</span>
                      <span style={{ fontSize: 12, fontWeight: 800, color: "#64748B" }}>REST</span>
                    </div>
                    <p style={{ margin: 0, fontSize: 12, color: "#94A3B8" }}>Active Rest Day</p>
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <span style={{ fontSize: 24 }}>{DAY_ICONS[String(workingDayNum)]}</span>
                    <div>
                      <p style={{ margin: 0, fontSize: 11, fontWeight: 800, color: DAY_COLORS[String(workingDayNum)] || "#64748B", letterSpacing: "0.1em" }}>
                        {workingDayNum === "rest" ? "REST DAY" : `DAY ${workingDayNum}`}
                      </p>
                      <p style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "#fff" }}>
                        {workingDayNum === "rest" ? "Active Rest Day" : WORKOUT_PLAN[workingDayNum as number].title}
                      </p>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    <button onClick={() => { setWorkingDayNum(null); setWorkingLog({}); }}
                      style={{ background: "#1E293B", border: "none", borderRadius: 8, padding: "7px 12px", color: "#94A3B8", fontSize: 12, cursor: "pointer" }}>
                      Change
                    </button>
                    <button onClick={saveToday}
                      style={{ background: "linear-gradient(135deg, #1D4ED8, #2563EB)", border: "none", borderRadius: 8, padding: "7px 16px", color: "#fff", fontSize: 13, fontWeight: 700, cursor: "pointer" }}>
                      Save
                    </button>
                  </div>
                </div>

                {workingDayNum === "rest" ? <RestCard /> : (
                  WORKOUT_PLAN[workingDayNum as number].groups.map((group) => (
                    <div key={group.name} style={{ marginBottom: 24 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
                        <div style={{ width: 3, height: 18, background: group.color, borderRadius: 2 }} />
                        <span style={{ fontSize: 11, fontWeight: 800, color: group.color, letterSpacing: "0.1em" }}>{group.name}</span>
                      </div>
                      {group.exercises.map((ex) => (
                        <ExerciseCard key={ex} exercise={ex} color={group.color}
                          sets={workingLog[ex] || [{ weight: "", reps: "" }, { weight: "", reps: "" }, { weight: "", reps: "" }]}
                          onSetChange={(i, f, v) => updateSet(ex, i, f, v)}
                          onAddSet={() => addSet(ex)}
                          onRemoveSet={(i) => removeSet(ex, i)}
                        />
                      ))}
                    </div>
                  ))
                )}
              </>
            )}
          </>
        )}

        {/* HISTORY LIST */}
        {tab === "history" && !viewingHistory && (
          <>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginBottom: 24 }}>
              {[
                { label: "Workouts", value: String(workoutDays), color: "#3B82F6" },
                { label: "Rest Days", value: String(restDays), color: "#10B981" },
                { label: "Streak", value: getStreak(allLogs, todayKey) + "🔥", color: "#F59E0B" },
              ].map((s) => (
                <div key={s.label} style={{ background: "#0F1724", border: "1px solid #1E293B", borderRadius: 14, padding: "14px 12px", textAlign: "center" }}>
                  <p style={{ margin: 0, fontSize: 22, fontWeight: 900, color: s.color }}>{s.value}</p>
                  <p style={{ margin: "2px 0 0", fontSize: 11, color: "#64748B" }}>{s.label}</p>
                </div>
              ))}
            </div>

            <p style={{ fontSize: 12, color: "#64748B", marginBottom: 12 }}>Tap a day to view your log</p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 8 }}>
              {last30.map((dateKey) => {
                const entry = allLogs[dateKey];
                const isToday = dateKey === todayKey;
                const d = new Date(dateKey + "T00:00:00");
                const color = entry ? (DAY_COLORS[String(entry.workoutDay)] || "#374151") : null;
                return (
                  <button key={dateKey} onClick={() => entry && setViewingHistory(dateKey)}
                    style={{ background: entry ? `${color}18` : "#0F1724", border: isToday ? "2px solid #3B82F6" : `1px solid ${entry ? color + "50" : "#1E293B"}`, borderRadius: 12, padding: "10px 4px", cursor: entry ? "pointer" : "default", textAlign: "center" }}>
                    <p style={{ margin: 0, fontSize: 9, color: "#475569" }}>{d.toLocaleDateString("en-US", { month: "short" })}</p>
                    <p style={{ margin: "2px 0", fontSize: 15, fontWeight: 800, color: entry ? color! : "#1E293B" }}>{d.getDate()}</p>
                    <div style={{ width: 6, height: 6, borderRadius: "50%", background: entry ? color! : "transparent", margin: "0 auto" }} />
                    {entry && <p style={{ margin: "3px 0 0", fontSize: 9, color: color!, fontWeight: 700 }}>{entry.workoutDay === "rest" ? "REST" : `D${entry.workoutDay}`}</p>}
                  </button>
                );
              })}
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 20 }}>
              {(["1","2","3","4","5","rest"] as string[]).map((d) => (
                <div key={d} style={{ display: "flex", alignItems: "center", gap: 5 }}>
                  <div style={{ width: 8, height: 8, borderRadius: "50%", background: DAY_COLORS[d] }} />
                  <span style={{ fontSize: 11, color: "#64748B" }}>{d === "rest" ? "Rest" : `Day ${d}`}</span>
                </div>
              ))}
            </div>
          </>
        )}

        {/* HISTORY DETAIL */}
        {tab === "history" && viewingHistory && (() => {
          const entry = allLogs[viewingHistory];
          if (!entry) return null;
          const isRest = entry.workoutDay === "rest";
          const plan = isRest ? null : WORKOUT_PLAN[entry.workoutDay as number];
          const color = DAY_COLORS[String(entry.workoutDay)] || "#374151";
          return (
            <>
              <button onClick={() => setViewingHistory(null)}
                style={{ background: "#1E293B", border: "none", borderRadius: 8, padding: "7px 14px", color: "#94A3B8", fontSize: 13, cursor: "pointer", marginBottom: 16 }}>
                ← Back
              </button>
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20 }}>
                <span style={{ fontSize: 28 }}>{DAY_ICONS[String(entry.workoutDay)]}</span>
                <div>
                  <p style={{ margin: 0, fontSize: 11, fontWeight: 800, color, letterSpacing: "0.1em" }}>
                    {isRest ? "REST DAY" : `DAY ${entry.workoutDay}`}
                  </p>
                  <p style={{ margin: "1px 0 0", fontSize: 17, fontWeight: 700, color: "#fff" }}>{formatDate(viewingHistory)}</p>
                  {!isRest && <p style={{ margin: "1px 0 0", fontSize: 12, color: "#64748B" }}>{plan!.title}</p>}
                </div>
              </div>

              {isRest ? <RestCard /> : plan!.groups.map((group: Group) => (
                <div key={group.name} style={{ marginBottom: 22 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
                    <div style={{ width: 3, height: 18, background: group.color, borderRadius: 2 }} />
                    <span style={{ fontSize: 11, fontWeight: 800, color: group.color, letterSpacing: "0.1em" }}>{group.name}</span>
                  </div>
                  {group.exercises.map((ex: string) => {
                    const sets: SetEntry[] = entry.log?.[ex] || [];
                    const hasData = sets.some((s: SetEntry) => s.weight || s.reps);
                    return (
                      <div key={ex} style={{ background: "#0F1724", border: "1px solid #1E293B", borderRadius: 14, padding: "12px 14px", marginBottom: 8 }}>
                        <p style={{ margin: "0 0 8px", fontSize: 14, fontWeight: 700, color: "#F1F5F9" }}>{ex}</p>
                        {hasData ? (
                          <>
                            <div style={{ display: "grid", gridTemplateColumns: "28px 1fr 1fr", gap: 6, marginBottom: 4 }}>
                              <span style={{ fontSize: 10, color: "#475569", fontWeight: 700 }}>SET</span>
                              <span style={{ fontSize: 10, color: "#475569", fontWeight: 700, textAlign: "center" }}>WEIGHT</span>
                              <span style={{ fontSize: 10, color: "#475569", fontWeight: 700, textAlign: "center" }}>REPS</span>
                            </div>
                            {sets.map((s: SetEntry, i: number) => (
                              <div key={i} style={{ display: "grid", gridTemplateColumns: "28px 1fr 1fr", gap: 6, marginBottom: 4 }}>
                                <div style={{ width: 24, height: 24, borderRadius: 6, background: "#1E293B", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, fontWeight: 800, color: group.color }}>{i + 1}</div>
                                <div style={{ background: "#1E293B", borderRadius: 8, padding: "4px 8px", textAlign: "center", fontSize: 14, fontWeight: 700, color: s.weight ? "#F1F5F9" : "#374151" }}>{s.weight || "—"}</div>
                                <div style={{ background: "#1E293B", borderRadius: 8, padding: "4px 8px", textAlign: "center", fontSize: 14, fontWeight: 700, color: s.reps ? "#F1F5F9" : "#374151" }}>{s.reps || "—"}</div>
                              </div>
                            ))}
                          </>
                        ) : (
                          <p style={{ margin: 0, fontSize: 12, color: "#374151" }}>Not logged</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}
            </>
          );
        })()}
      </div>

      {/* Bottom Nav */}
      <div style={{ position: "fixed", bottom: 0, left: 0, right: 0, background: "#07090F", borderTop: "1px solid #1E293B", display: "flex", zIndex: 20 }}>
        {([{ id: "today", icon: "⚡", label: "Today" }, { id: "history", icon: "📅", label: "History" }] as const).map((t) => (
          <button key={t.id} onClick={() => { setTab(t.id); setViewingHistory(null); }}
            style={{ flex: 1, padding: "10px 0", background: "transparent", border: "none", color: tab === t.id ? "#3B82F6" : "#475569", cursor: "pointer", fontSize: 11, fontWeight: tab === t.id ? 700 : 500, display: "flex", flexDirection: "column", alignItems: "center", gap: 2 }}>
            <span style={{ fontSize: 20 }}>{t.icon}</span>
            {t.label}
          </button>
        ))}
      </div>

      {toast && (
        <div style={{ position: "fixed", bottom: 80, left: "50%", transform: "translateX(-50%)", background: "#1D4ED8", color: "#fff", padding: "10px 24px", borderRadius: 100, fontSize: 14, fontWeight: 700, zIndex: 30, boxShadow: "0 4px 24px rgba(29,78,216,0.4)" }}>
          {toast}
        </div>
      )}
    </div>
  );
}

function RestCard() {
  return (
    <div style={{ background: "#0F1724", border: "1px solid #1E293B", borderRadius: 16, padding: 24, textAlign: "center" }}>
      <div style={{ fontSize: 44, marginBottom: 10 }}>🌊</div>
      <h3 style={{ color: "#60A5FA", margin: "0 0 8px", fontSize: 18 }}>Active Rest Day</h3>
      <p style={{ color: "#64748B", margin: 0, lineHeight: 1.7, fontSize: 13 }}>
        No heavy resistance training.<br />
        Light cardio 20–30 min — walking, cycling, swimming.<br />
        Keep protein intake the same. Stretch & recover.
      </p>
    </div>
  );
}

function ExerciseCard({ exercise, sets, color, onSetChange, onAddSet, onRemoveSet }: ExerciseCardProps) {
  return (
    <div style={{ background: "#0F1724", border: "1px solid #1E293B", borderRadius: 14, padding: "14px 14px 10px", marginBottom: 10 }}>
      <p style={{ fontSize: 14, fontWeight: 700, color: "#F1F5F9", margin: "0 0 10px" }}>{exercise}</p>
      <div style={{ display: "grid", gridTemplateColumns: "28px 1fr 1fr 24px", gap: 6, marginBottom: 6 }}>
        <span style={{ fontSize: 10, color: "#475569", fontWeight: 700 }}>SET</span>
        <span style={{ fontSize: 10, color: "#475569", fontWeight: 700, textAlign: "center" }}>KG / LBS</span>
        <span style={{ fontSize: 10, color: "#475569", fontWeight: 700, textAlign: "center" }}>REPS</span>
        <span />
      </div>
      {sets.map((set: SetEntry, idx: number) => (
        <div key={idx} style={{ display: "grid", gridTemplateColumns: "28px 1fr 1fr 24px", gap: 6, marginBottom: 6, alignItems: "center" }}>
          <div style={{ width: 24, height: 24, borderRadius: 6, background: "#1E293B", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, fontWeight: 800, color }}>{idx + 1}</div>
          <input type="number" inputMode="decimal" placeholder="0" value={set.weight}
            onChange={(e) => onSetChange(idx, "weight", e.target.value)}
            style={{ background: "#1E293B", border: "1px solid #334155", borderRadius: 8, color: "#F1F5F9", fontSize: 15, fontWeight: 700, padding: "6px 8px", width: "100%", boxSizing: "border-box", textAlign: "center", outline: "none" }} />
          <input type="number" inputMode="numeric" placeholder="0" value={set.reps}
            onChange={(e) => onSetChange(idx, "reps", e.target.value)}
            style={{ background: "#1E293B", border: "1px solid #334155", borderRadius: 8, color: "#F1F5F9", fontSize: 15, fontWeight: 700, padding: "6px 8px", width: "100%", boxSizing: "border-box", textAlign: "center", outline: "none" }} />
          <button onClick={() => onRemoveSet(idx)} disabled={sets.length <= 1}
            style={{ background: "transparent", border: "none", color: sets.length <= 1 ? "#1E293B" : "#475569", fontSize: 14, cursor: sets.length <= 1 ? "default" : "pointer", padding: 0 }}>✕</button>
        </div>
      ))}
      <button onClick={onAddSet}
        style={{ background: "transparent", border: `1px dashed ${color}40`, color, borderRadius: 8, padding: "6px", fontSize: 12, fontWeight: 700, cursor: "pointer", width: "100%", marginTop: 4 }}>
        + Add Set
      </button>
    </div>
  );
}