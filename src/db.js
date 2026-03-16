import { openDB } from "idb";

const DB_NAME = "gymlog-db";
const DB_VERSION = 1;

export const DEFAULT_EXERCISES = {
  push: ["Bench Press", "Overhead Press", "Lateral Raise", "Tricep Pushdown"],
  pull: ["Pull-ups", "Barbell Row", "Cable Row", "Bicep Curl"],
  leg: ["Squat", "Romanian Deadlift", "Leg Press", "Calf Raise"],
};

const createId = () => crypto.randomUUID();

const dbPromise = openDB(DB_NAME, DB_VERSION, {
  upgrade(db) {
    const exerciseStore = db.createObjectStore("exercises", {
      keyPath: "id",
    });
    exerciseStore.createIndex("by-type", "type");

    const sessionStore = db.createObjectStore("sessions", {
      keyPath: "id",
    });
    sessionStore.createIndex("by-date", "date");
    sessionStore.createIndex("by-type", "type");
  },
});

export const emptySet = () => ({
  reps: 8,
  weight: 20,
  feeling: "great",
});

export const createBlankEntry = (exerciseId) => ({
  exerciseId,
  sets: [emptySet()],
});

export async function ensureSeedData() {
  const db = await dbPromise;
  const count = await db.count("exercises");

  if (count > 0) {
    return;
  }

  const tx = db.transaction("exercises", "readwrite");

  Object.entries(DEFAULT_EXERCISES).forEach(([type, names]) => {
    names.forEach((name, order) => {
      tx.store.add({
        id: createId(),
        name,
        type,
        order,
      });
    });
  });

  await tx.done;
}

export async function getExercises() {
  const db = await dbPromise;
  const exercises = await db.getAll("exercises");
  return exercises.sort((a, b) => {
    if (a.type !== b.type) {
      return a.type.localeCompare(b.type);
    }
    return a.order - b.order;
  });
}

export async function saveExercise(exercise) {
  const db = await dbPromise;
  await db.put("exercises", exercise);
  return exercise;
}

export async function createExercise({ name, type }) {
  const exercises = await getExercises();
  const nextOrder =
    exercises.filter((exercise) => exercise.type === type).length;

  const newExercise = {
    id: createId(),
    name,
    type,
    order: nextOrder,
  };

  await saveExercise(newExercise);
  return newExercise;
}

export async function deleteExercise(id) {
  const db = await dbPromise;
  await db.delete("exercises", id);
}

export async function reorderExercises(type, orderedIds) {
  const db = await dbPromise;
  const tx = db.transaction("exercises", "readwrite");
  const exercises = await tx.store.getAll();

  orderedIds.forEach((id, order) => {
    const exercise = exercises.find((item) => item.id === id && item.type === type);
    if (exercise) {
      tx.store.put({ ...exercise, order });
    }
  });

  await tx.done;
}

export async function getSessions() {
  const db = await dbPromise;
  const sessions = await db.getAll("sessions");
  return sessions.sort((a, b) => {
    const aTime = a.createdAt ?? `${a.date}T00:00:00.000Z`;
    const bTime = b.createdAt ?? `${b.date}T00:00:00.000Z`;

    if (aTime !== bTime) {
      return bTime.localeCompare(aTime);
    }

    return b.date.localeCompare(a.date);
  });
}

export async function getSession(id) {
  const db = await dbPromise;
  return db.get("sessions", id);
}

export async function saveSession(session) {
  const db = await dbPromise;
  const payload = {
    ...session,
    id: session.id ?? createId(),
    createdAt: session.createdAt ?? new Date().toISOString(),
  };
  await db.put("sessions", payload);
  return payload;
}

export async function deleteSession(id) {
  const db = await dbPromise;
  await db.delete("sessions", id);
}

export async function getLatestSessionByType(type) {
  const sessions = await getSessions();
  return sessions.find((session) => session.type === type) ?? null;
}
