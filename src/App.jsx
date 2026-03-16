import { useEffect, useMemo, useRef, useState } from "react";
import { Link, NavLink, Route, Routes, useNavigate, useParams } from "react-router-dom";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { createBlankEntry, emptySet } from "./db";
import { useApp } from "./context/AppContext";

const typeStyles = {
  push: {
    accent: "var(--push)",
    soft: "rgba(239, 68, 68, 0.14)",
  },
  pull: {
    accent: "var(--pull)",
    soft: "rgba(59, 130, 246, 0.14)",
  },
  leg: {
    accent: "var(--leg)",
    soft: "rgba(168, 85, 247, 0.14)",
  },
};

const feelingOrder = ["great", "mid", "low"];

const formatDate = (date) =>
  new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(date));

const formatDateTime = (value) =>
  new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));

const titleCase = (value) => value.charAt(0).toUpperCase() + value.slice(1);

const normalizeName = (value) => value.trim().toLowerCase();

const summarizeSession = (session) =>
  session.entries.reduce((sum, entry) => sum + entry.sets.length, 0);

const vibrate = () => navigator.vibrate?.(10);

function Shell() {
  const { loading } = useApp();

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--bg)] px-5 py-10 text-[var(--text)]">
        <div className="mx-auto max-w-5xl animate-pulse rounded-[32px] border border-white/8 bg-white/4 p-6">
          Loading GymLog...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <div className="mx-auto min-h-screen max-w-5xl px-4 pb-28 pt-5 sm:px-6">
        <header className="mb-6 flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.35em] text-[var(--muted)]">
              GymLog
            </p>
            <h1 className="text-3xl font-black tracking-tight">Train Faster</h1>
          </div>
          <Link to="/history" className="glass-button text-sm">
            Recent Sessions
          </Link>
        </header>
        <InstallBanner />
        <Routes>
          <Route path="/" element={<HomeScreen />} />
          <Route path="/log/:type" element={<LogScreen mode="create" />} />
          <Route path="/history" element={<HistoryScreen />} />
          <Route path="/session/:id" element={<LogScreen mode="edit" />} />
          <Route path="/exercises" element={<ExercisesScreen />} />
          <Route path="/stats" element={<StatsScreen />} />
        </Routes>
      </div>
      <BottomNav />
    </div>
  );
}

function InstallBanner() {
  const { canPromptInstall, triggerInstallPrompt, dismissInstallPrompt } = useApp();

  if (!canPromptInstall) {
    return null;
  }

  return (
    <div className="mb-5 flex items-center justify-between gap-3 rounded-[28px] border border-white/10 bg-[linear-gradient(135deg,rgba(59,130,246,0.18),rgba(239,68,68,0.18))] p-4">
      <div>
        <p className="text-sm font-semibold">Install GymLog</p>
        <p className="text-xs text-[var(--muted)]">Add it to your home screen for offline logging.</p>
      </div>
      <div className="flex gap-2">
        <button className="glass-button text-xs" onClick={dismissInstallPrompt}>
          Later
        </button>
        <button className="action-button text-xs" onClick={triggerInstallPrompt}>
          Install
        </button>
      </div>
    </div>
  );
}

function BottomNav() {
  const items = [
    ["/", "Home"],
    ["/history", "History"],
    ["/exercises", "Exercises"],
    ["/stats", "Stats"],
  ];

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-white/8 bg-[rgba(10,10,10,0.88)] px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3 backdrop-blur-xl">
      <div className="mx-auto grid max-w-5xl grid-cols-4 gap-2">
        {items.map(([to, label]) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `rounded-2xl px-3 py-3 text-center text-sm font-semibold transition ${
                isActive ? "bg-white text-black" : "bg-white/5 text-[var(--muted)]"
              }`
            }
          >
            {label}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}

function HomeScreen() {
  const { sessions, exercises } = useApp();

  const latestByType = useMemo(
    () =>
      ["push", "pull", "leg"].reduce((acc, type) => {
        acc[type] = sessions.find((session) => session.type === type) ?? null;
        return acc;
      }, {}),
    [sessions],
  );

  return (
    <div className="space-y-5">
      <section className="hero-panel">
        <p className="text-sm uppercase tracking-[0.3em] text-[var(--muted)]">Today&apos;s split</p>
        <h2 className="mt-2 max-w-xl text-3xl font-black leading-tight sm:text-4xl">
          Start a session in one tap, then copy the last workout and tweak only what changed.
        </h2>
      </section>
      <div className="grid gap-4 sm:grid-cols-3">
        {["push", "pull", "leg"].map((type) => (
          <Link
            key={type}
            to={`/log/${type}`}
            className="relative overflow-hidden rounded-[32px] border border-white/10 p-5 shadow-[0_24px_60px_rgba(0,0,0,0.35)] transition hover:-translate-y-0.5"
            style={{
              background: `linear-gradient(160deg, ${typeStyles[type].soft}, rgba(255,255,255,0.04))`,
            }}
          >
            <div
              className="mb-10 inline-flex rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.3em]"
              style={{ backgroundColor: typeStyles[type].accent, color: "#0f0f0f" }}
            >
              {type}
            </div>
            <div className="text-3xl font-black">{titleCase(type)}</div>
            <p className="mt-2 text-sm text-[var(--muted)]">
              {latestByType[type]
                ? `Last session ${formatDate(latestByType[type].date)}`
                : "No sessions yet"}
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              {exercises
                .filter((exercise) => exercise.type === type)
                .slice(0, 4)
                .map((exercise) => (
                  <span
                    key={exercise.id}
                    className="rounded-full border border-white/8 bg-black/20 px-3 py-1 text-xs text-[var(--muted)]"
                  >
                    {exercise.name}
                  </span>
                ))}
            </div>
          </Link>
        ))}
      </div>
      <Link
        to="/stats"
        className="block rounded-[32px] border border-white/10 bg-[linear-gradient(135deg,rgba(59,130,246,0.16),rgba(255,255,255,0.04))] p-5"
      >
        <p className="text-xs uppercase tracking-[0.35em] text-[var(--muted)]">Stats</p>
        <h3 className="mt-2 text-2xl font-black">Progress graphs live here</h3>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Open the Stats tab for max-weight charts and your last 10 logged sessions per exercise.
        </p>
      </Link>
    </div>
  );
}

function LogScreen({ mode }) {
  const navigate = useNavigate();
  const params = useParams();
  const { exercises, persistSession, getLatestSessionByType, getSession } = useApp();
  const type = params.type;
  const sessionId = params.id;
  const isEdit = mode === "edit";
  const [session, setSession] = useState(null);
  const [expanded, setExpanded] = useState({});
  const [status, setStatus] = useState("");

  const sessionType = isEdit ? session?.type : type;
  const typeExercises = useMemo(() => {
    if (!sessionType) {
      return [];
    }
    return exercises.filter((exercise) => exercise.type === sessionType);
  }, [exercises, sessionType]);

  useEffect(() => {
    async function loadSession() {
      if (isEdit) {
        const existing = await getSession(sessionId);
        if (!existing) {
          navigate("/history");
          return;
        }
        setSession(existing);
        setExpanded(Object.fromEntries(existing.entries.map((entry) => [entry.exerciseId, true])));
        return;
      }

      const today = new Date().toISOString().slice(0, 10);
      const blank = {
        date: today,
        type,
        entries: typeExercises.map((exercise) => createBlankEntry(exercise.id)),
        note: "",
      };
      setSession(blank);
      setExpanded(Object.fromEntries(typeExercises.map((exercise) => [exercise.id, true])));
    }

    if (!isEdit && !typeExercises.length) {
      return;
    }

    loadSession();
  }, [getSession, isEdit, navigate, sessionId, type, typeExercises]);

  useEffect(() => {
    if (!session || isEdit) {
      return;
    }

    const presentIds = new Set(session.entries.map((entry) => entry.exerciseId));
    const missingEntries = typeExercises
      .filter((exercise) => !presentIds.has(exercise.id))
      .map((exercise) => createBlankEntry(exercise.id));

    if (missingEntries.length) {
      setSession((current) => ({
        ...current,
        entries: [...current.entries, ...missingEntries],
      }));
    }
  }, [isEdit, session, typeExercises]);

  if (!session) {
    return (
      <div className="rounded-[32px] border border-white/8 bg-white/4 p-5 text-sm text-[var(--muted)]">
        Preparing workout...
      </div>
    );
  }

  const sessionTypeLabel = session.type;

  const updateEntry = (exerciseId, nextEntry) => {
    setSession((current) => ({
      ...current,
      entries: current.entries.map((entry) =>
        entry.exerciseId === exerciseId ? nextEntry : entry,
      ),
    }));
  };

  const copyLastWorkout = async () => {
    const last = await getLatestSessionByType(sessionTypeLabel);
    if (!last) {
      setStatus(`No previous ${sessionTypeLabel} workout found.`);
      return;
    }

    const exerciseNameMap = new Map(
      exercises.map((exercise) => [exercise.id, normalizeName(exercise.name)]),
    );
    const lastById = new Map(last.entries.map((entry) => [entry.exerciseId, entry]));
    const lastByName = new Map(
      last.entries
        .filter((entry) => entry.exerciseName)
        .map((entry) => [normalizeName(entry.exerciseName), entry]),
    );

    const entries = typeExercises.map((exercise) => {
      const previous =
        lastById.get(exercise.id) ?? lastByName.get(exerciseNameMap.get(exercise.id));
      if (!previous) {
        return createBlankEntry(exercise.id);
      }
      return {
        exerciseId: exercise.id,
        exerciseName: exercise.name,
        sets: previous.sets.map((set) => ({ ...set, feeling: "great" })),
      };
    });

    setSession((current) => ({ ...current, entries }));
    setStatus(`Copied sets, reps, and weights from your last ${sessionTypeLabel} workout.`);
  };

  const saveCurrentSession = async () => {
    const exerciseLookup = new Map(exercises.map((exercise) => [exercise.id, exercise.name]));
    const cleaned = {
      ...session,
      entries: session.entries.map((entry) => ({
        ...entry,
        exerciseName: exerciseLookup.get(entry.exerciseId) ?? entry.exerciseName,
        sets: entry.sets.filter((set) => set.reps > 0 || set.weight > 0),
      })),
    };
    await persistSession(cleaned);
    navigate("/history");
  };

  return (
    <div className="space-y-4 pb-20">
      <section
        className="rounded-[34px] border border-white/10 p-5"
        style={{
          background: `linear-gradient(145deg, ${typeStyles[sessionType].soft}, rgba(255,255,255,0.03))`,
        }}
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.35em] text-[var(--muted)]">
              {isEdit ? "Edit session" : "Active log"}
            </p>
            <h2 className="mt-2 text-3xl font-black">{titleCase(sessionTypeLabel)} Day</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">{formatDate(session.date)}</p>
          </div>
          {!isEdit && (
            <button className="glass-button" onClick={copyLastWorkout}>
              Copy Last {titleCase(sessionTypeLabel)} Workout
            </button>
          )}
        </div>
        {status ? <p className="mt-3 text-sm text-[var(--muted)]">{status}</p> : null}
      </section>

      {typeExercises.map((exercise) => {
        const entry =
          session.entries.find((candidate) => candidate.exerciseId === exercise.id) ??
          createBlankEntry(exercise.id);

        return (
          <ExerciseCard
            key={exercise.id}
            exercise={exercise}
            entry={entry}
            expanded={expanded[exercise.id] ?? true}
            onToggle={() =>
              setExpanded((current) => ({ ...current, [exercise.id]: !current[exercise.id] }))
            }
            onChange={(nextEntry) => updateEntry(exercise.id, nextEntry)}
          />
        );
      })}

      <section className="rounded-[28px] border border-white/8 bg-white/5 p-4">
        <label className="mb-2 block text-xs uppercase tracking-[0.3em] text-[var(--muted)]">
          Note
        </label>
        <textarea
          className="min-h-24 w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-3 outline-none placeholder:text-white/25"
          placeholder="Anything worth remembering?"
          value={session.note ?? ""}
          onChange={(event) =>
            setSession((current) => ({ ...current, note: event.target.value }))
          }
        />
      </section>

      <button className="fab-button" onClick={saveCurrentSession}>
        Save Session
      </button>
    </div>
  );
}

function ExerciseCard({ exercise, entry, expanded, onToggle, onChange }) {
  const addSet = () => {
    onChange({
      ...entry,
      sets: [...entry.sets, emptySet()],
    });
  };

  return (
    <section className="rounded-[30px] border border-white/8 bg-[var(--card)] p-4 shadow-[0_20px_60px_rgba(0,0,0,0.28)]">
      <button
        className="flex w-full items-center justify-between gap-3 text-left"
        onClick={onToggle}
      >
        <div>
          <p className="text-lg font-bold">{exercise.name}</p>
          <p className="text-xs uppercase tracking-[0.25em] text-[var(--muted)]">
            {entry.sets.length} sets
          </p>
        </div>
        <span className="text-xl text-[var(--muted)]">{expanded ? "−" : "+"}</span>
      </button>

      {expanded ? (
        <div className="mt-4 space-y-3">
          {entry.sets.map((set, index) => (
            <SetRow
              key={`${exercise.id}-${index}`}
              set={set}
              index={index}
              onChange={(nextSet) =>
                onChange({
                  ...entry,
                  sets: entry.sets.map((item, setIndex) => (setIndex === index ? nextSet : item)),
                })
              }
              onDelete={() =>
                onChange({
                  ...entry,
                  sets:
                    entry.sets.length === 1
                      ? [emptySet()]
                      : entry.sets.filter((_, setIndex) => setIndex !== index),
                })
              }
            />
          ))}
          <button className="ghost-button w-full" onClick={addSet}>
            Add Set
          </button>
        </div>
      ) : null}
    </section>
  );
}

function SetRow({ set, index, onChange, onDelete }) {
  const [revealDelete, setRevealDelete] = useState(false);
  const touchStart = useRef(null);

  const adjustValue = (field, delta) => {
    vibrate();
    onChange({
      ...set,
      [field]:
        field === "weight"
          ? Math.max(0, Number((set[field] + delta).toFixed(1)))
          : Math.max(0, set[field] + delta),
    });
  };

  const cycleFeeling = () => {
    const currentIndex = feelingOrder.indexOf(set.feeling);
    const nextFeeling = feelingOrder[(currentIndex + 1) % feelingOrder.length];
    vibrate();
    onChange({ ...set, feeling: nextFeeling });
  };

  const touchProps = {
    onTouchStart: (event) => {
      touchStart.current = event.changedTouches[0].clientX;
    },
    onTouchEnd: (event) => {
      if (touchStart.current == null) {
        return;
      }
      const delta = event.changedTouches[0].clientX - touchStart.current;
      if (delta < -50) {
        setRevealDelete(true);
      }
      if (delta > 30) {
        setRevealDelete(false);
      }
      touchStart.current = null;
    },
  };

  return (
    <div
      className={`rounded-[24px] border px-3 py-3 transition ${
        revealDelete ? "border-red-400/30 bg-red-500/8" : "border-white/8 bg-white/3"
      }`}
      {...touchProps}
    >
      <div className="mb-2 flex items-center justify-between">
        <p className="text-xs uppercase tracking-[0.3em] text-[var(--muted)]">Set {index + 1}</p>
        {revealDelete ? (
          <button className="text-sm font-semibold text-red-300" onClick={onDelete}>
            Delete
          </button>
        ) : (
          <p className="text-xs text-[var(--muted)]">Swipe left to delete</p>
        )}
      </div>
      <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
        <Stepper
          label="Reps"
          value={set.reps}
          step={1}
          onDecrement={() => adjustValue("reps", -1)}
          onIncrement={() => adjustValue("reps", 1)}
        />
        <Stepper
          label="KG"
          value={set.weight}
          step={2.5}
          onDecrement={() => adjustValue("weight", -2.5)}
          onIncrement={() => adjustValue("weight", 2.5)}
          onFastIncrement={() => adjustValue("weight", 5)}
        />
        <button
          className="feeling-button min-h-16"
          data-feeling={set.feeling}
          onClick={cycleFeeling}
        >
          {set.feeling}
        </button>
      </div>
    </div>
  );
}

function Stepper({
  label,
  value,
  onDecrement,
  onIncrement,
  onFastIncrement,
}) {
  let timer;

  return (
    <div className="rounded-[24px] border border-white/8 bg-black/20 p-3">
      <p className="text-xs uppercase tracking-[0.3em] text-[var(--muted)]">{label}</p>
      <div className="mt-2 flex items-center justify-between gap-3">
        <button className="stepper-button" onClick={onDecrement}>
          −
        </button>
        <span className="min-w-14 text-center text-2xl font-black">
          {Number.isInteger(value) ? value : value.toFixed(1)}
        </span>
        <button
          className="stepper-button"
          onClick={onIncrement}
          onMouseDown={() => {
            if (onFastIncrement) {
              timer = window.setTimeout(onFastIncrement, 350);
            }
          }}
          onMouseUp={() => window.clearTimeout(timer)}
          onMouseLeave={() => window.clearTimeout(timer)}
          onTouchStart={() => {
            if (onFastIncrement) {
              timer = window.setTimeout(onFastIncrement, 350);
            }
          }}
          onTouchEnd={() => window.clearTimeout(timer)}
        >
          +
        </button>
      </div>
    </div>
  );
}

function HistoryScreen() {
  const { sessions, exercises, removeSession } = useApp();

  return (
    <div className="space-y-4">
      {sessions.length === 0 ? (
        <EmptyState
          title="No sessions yet"
          body="Start a Push, Pull, or Leg day to build your history."
        />
      ) : (
        sessions.map((session) => (
          <div
            key={session.id}
            className="rounded-[30px] border border-white/8 bg-[var(--card)] p-5 transition hover:border-white/16"
          >
            <div className="mb-4 flex items-start justify-between gap-4">
              <div>
                <div
                  className="mb-3 inline-flex rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.3em]"
                  style={{
                    backgroundColor: typeStyles[session.type].accent,
                    color: "#0f0f0f",
                  }}
                >
                  {session.type}
                </div>
                <h3 className="text-xl font-bold">{formatDate(session.date)}</h3>
                <p className="mt-1 text-sm text-[var(--muted)]">
                  {session.entries.length} exercises · {summarizeSession(session)} total sets
                </p>
                <p className="mt-1 text-sm text-[var(--muted)]">
                  Logged {session.createdAt ? formatDateTime(session.createdAt) : "time unavailable"}
                </p>
              </div>
              <button
                className="rounded-2xl border border-red-400/20 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-200"
                onClick={async () => {
                  if (window.confirm(`Delete the ${formatDate(session.date)} ${session.type} session?`)) {
                    await removeSession(session.id);
                  }
                }}
              >
                Delete
              </button>
            </div>
            <Link to={`/session/${session.id}`} className="block rounded-[24px] border border-white/8 bg-black/20 p-4">
              <div className="flex items-start justify-between gap-4">
                <p className="text-sm text-[var(--muted)]">
                  {session.entries
                    .map(
                      (entry) =>
                        exercises.find((exercise) => exercise.id === entry.exerciseId)?.name,
                    )
                    .filter(Boolean)
                    .slice(0, 3)
                    .join(" · ")}
                </p>
                <span className="text-sm font-semibold text-[var(--muted)]">Open</span>
              </div>
            </Link>
          </div>
        ))
      )}
    </div>
  );
}

function ExercisesScreen() {
  const { exercises, createExercise, removeExercise, reorderExerciseGroup } = useApp();
  const [name, setName] = useState("");
  const [type, setType] = useState("push");
  const [draggingId, setDraggingId] = useState(null);

  const grouped = useMemo(
    () =>
      ["push", "pull", "leg"].map((groupType) => [
        groupType,
        exercises.filter((exercise) => exercise.type === groupType),
      ]),
    [exercises],
  );

  const onSubmit = async (event) => {
    event.preventDefault();
    if (!name.trim()) {
      return;
    }
    await createExercise({ name: name.trim(), type });
    setName("");
  };

  const dropExercise = async (groupType, targetId) => {
    if (!draggingId || draggingId === targetId) {
      return;
    }

    const group = exercises.filter((exercise) => exercise.type === groupType);
    const sourceIndex = group.findIndex((exercise) => exercise.id === draggingId);
    const targetIndex = group.findIndex((exercise) => exercise.id === targetId);
    if (sourceIndex === -1 || targetIndex === -1) {
      return;
    }

    const next = [...group];
    const [moved] = next.splice(sourceIndex, 1);
    next.splice(targetIndex, 0, moved);
    await reorderExerciseGroup(
      groupType,
      next.map((exercise) => exercise.id),
    );
    setDraggingId(null);
  };

  return (
    <div className="space-y-5">
      <section className="rounded-[30px] border border-white/8 bg-[var(--card)] p-5">
        <form className="grid gap-3 sm:grid-cols-[1fr_140px_auto]" onSubmit={onSubmit}>
          <input
            className="min-h-14 rounded-2xl border border-white/10 bg-black/20 px-4 outline-none"
            placeholder="Add a new exercise"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          <select
            className="min-h-14 rounded-2xl border border-white/10 bg-black/20 px-4 outline-none"
            value={type}
            onChange={(event) => setType(event.target.value)}
          >
            <option value="push">Push</option>
            <option value="pull">Pull</option>
            <option value="leg">Leg</option>
          </select>
          <button className="action-button min-h-14" type="submit">
            Add
          </button>
        </form>
      </section>

      {grouped.map(([groupType, items]) => (
        <section key={groupType} className="rounded-[30px] border border-white/8 bg-[var(--card)] p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-bold">{titleCase(groupType)}</h2>
            <p className="text-xs uppercase tracking-[0.3em] text-[var(--muted)]">
              drag to reorder
            </p>
          </div>
          <div className="space-y-3">
            {items.map((exercise) => (
              <div
                key={exercise.id}
                className="flex items-center justify-between gap-3 rounded-[22px] border border-white/8 bg-black/20 p-3"
                draggable
                onDragStart={() => setDraggingId(exercise.id)}
                onDragOver={(event) => event.preventDefault()}
                onDrop={() => dropExercise(groupType, exercise.id)}
              >
                <div className="flex items-center gap-3">
                  <span className="cursor-grab text-lg text-[var(--muted)]">⋮⋮</span>
                  <span className="font-semibold">{exercise.name}</span>
                </div>
                <button
                  className="text-sm font-semibold text-red-300"
                  onClick={() => {
                    if (window.confirm(`Delete ${exercise.name}?`)) {
                      removeExercise(exercise.id);
                    }
                  }}
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function StatsScreen() {
  const { exercises, sessions } = useApp();
  const [exerciseId, setExerciseId] = useState(exercises[0]?.id ?? "");

  useEffect(() => {
    if (!exerciseId && exercises[0]?.id) {
      setExerciseId(exercises[0].id);
    }
  }, [exerciseId, exercises]);

  const selectedExercise = exercises.find((exercise) => exercise.id === exerciseId);
  const rows = useMemo(() => {
    if (!exerciseId) {
      return [];
    }

    return sessions
      .map((session) => {
        const entry = session.entries.find((candidate) => candidate.exerciseId === exerciseId);
        if (!entry) {
          return null;
        }
        const maxWeight = Math.max(...entry.sets.map((set) => set.weight));
        const avgFeeling =
          entry.sets.reduce((sum, set) => sum + (3 - feelingOrder.indexOf(set.feeling)), 0) /
          entry.sets.length;

        return {
          date: formatDate(session.date),
          rawDate: session.date,
          sets: entry.sets.length,
          maxWeight,
          avgFeeling: avgFeeling.toFixed(1),
        };
      })
      .filter(Boolean)
      .sort((a, b) => a.rawDate.localeCompare(b.rawDate));
  }, [exerciseId, sessions]);

  if (!exercises.length) {
    return <EmptyState title="No exercises found" body="Add exercises to unlock stats." />;
  }

  return (
    <div className="space-y-5">
      <section className="rounded-[30px] border border-white/8 bg-[var(--card)] p-5">
        <label className="mb-2 block text-xs uppercase tracking-[0.3em] text-[var(--muted)]">
          Exercise
        </label>
        <select
          className="min-h-14 w-full rounded-2xl border border-white/10 bg-black/20 px-4 outline-none"
          value={exerciseId}
          onChange={(event) => setExerciseId(event.target.value)}
        >
          {exercises.map((exercise) => (
            <option key={exercise.id} value={exercise.id}>
              {exercise.name}
            </option>
          ))}
        </select>
      </section>

      <section className="rounded-[30px] border border-white/8 bg-[var(--card)] p-5">
        <div className="mb-4">
          <p className="text-sm uppercase tracking-[0.3em] text-[var(--muted)]">Progress</p>
          <h2 className="text-2xl font-black">{selectedExercise?.name}</h2>
        </div>
        {rows.length ? (
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={rows}>
                <CartesianGrid stroke="rgba(255,255,255,0.08)" vertical={false} />
                <XAxis dataKey="date" stroke="#8b8b95" tickLine={false} axisLine={false} />
                <YAxis stroke="#8b8b95" tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: "18px",
                    border: "1px solid rgba(255,255,255,0.08)",
                    background: "#161616",
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="maxWeight"
                  stroke={selectedExercise ? typeStyles[selectedExercise.type].accent : "#fff"}
                  strokeWidth={3}
                  dot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="text-sm text-[var(--muted)]">No logged data for this exercise yet.</p>
        )}
      </section>

      <section className="rounded-[30px] border border-white/8 bg-[var(--card)] p-5">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-xl font-bold">Last 10 sessions</h3>
          <p className="text-xs uppercase tracking-[0.3em] text-[var(--muted)]">date · sets · max · mood</p>
        </div>
        <div className="space-y-3">
          {rows
            .slice(-10)
            .reverse()
            .map((row) => (
              <div
                key={`${exerciseId}-${row.rawDate}`}
                className="grid grid-cols-4 gap-3 rounded-[22px] border border-white/8 bg-black/20 p-3 text-sm"
              >
                <span>{row.date}</span>
                <span>{row.sets} sets</span>
                <span>{row.maxWeight} kg</span>
                <span>{row.avgFeeling}</span>
              </div>
            ))}
        </div>
      </section>
    </div>
  );
}

function EmptyState({ title, body }) {
  return (
    <div className="rounded-[30px] border border-dashed border-white/12 bg-white/3 p-8 text-center">
      <h2 className="text-2xl font-black">{title}</h2>
      <p className="mt-2 text-sm text-[var(--muted)]">{body}</p>
    </div>
  );
}

export default Shell;
