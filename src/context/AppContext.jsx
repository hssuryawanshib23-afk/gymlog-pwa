import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useState,
} from "react";
import {
  createExercise,
  deleteExercise,
  deleteSession,
  ensureSeedData,
  getExercises,
  getLatestSessionByType,
  getSession,
  getSessions,
  reorderExercises,
  saveExercise,
  saveSession,
} from "../db";

const AppContext = createContext(null);

const initialState = {
  exercises: [],
  sessions: [],
  loading: true,
};

function reducer(state, action) {
  switch (action.type) {
    case "bootstrap":
      return {
        ...state,
        exercises: action.exercises,
        sessions: action.sessions,
        loading: false,
      };
    case "set-exercises":
      return { ...state, exercises: action.exercises };
    case "set-sessions":
      return { ...state, sessions: action.sessions };
    default:
      return state;
  }
}

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const [installPrompt, setInstallPrompt] = useState(null);
  const [installDismissed, setInstallDismissed] = useState(false);

  const refreshExercises = async () => {
    const exercises = await getExercises();
    dispatch({ type: "set-exercises", exercises });
  };

  const refreshSessions = async () => {
    const sessions = await getSessions();
    dispatch({ type: "set-sessions", sessions });
  };

  useEffect(() => {
    async function bootstrap() {
      await ensureSeedData();
      const [exercises, sessions] = await Promise.all([getExercises(), getSessions()]);
      dispatch({ type: "bootstrap", exercises, sessions });
    }

    bootstrap();
  }, []);

  useEffect(() => {
    const onBeforeInstallPrompt = (event) => {
      event.preventDefault();
      setInstallPrompt(event);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    return () =>
      window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
  }, []);

  const value = useMemo(
    () => ({
      ...state,
      createExercise: async (payload) => {
        await createExercise(payload);
        await refreshExercises();
      },
      updateExercise: async (exercise) => {
        await saveExercise(exercise);
        await refreshExercises();
      },
      removeExercise: async (id) => {
        await deleteExercise(id);
        await refreshExercises();
      },
      reorderExerciseGroup: async (type, orderedIds) => {
        await reorderExercises(type, orderedIds);
        await refreshExercises();
      },
      persistSession: async (session) => {
        const saved = await saveSession(session);
        await refreshSessions();
        return saved;
      },
      removeSession: async (id) => {
        await deleteSession(id);
        await refreshSessions();
      },
      getLatestSessionByType,
      getSession,
      installPrompt,
      canPromptInstall:
        Boolean(installPrompt) && state.sessions.length >= 2 && !installDismissed,
      dismissInstallPrompt: () => setInstallDismissed(true),
      triggerInstallPrompt: async () => {
        if (!installPrompt) {
          return false;
        }
        await installPrompt.prompt();
        const outcome = await installPrompt.userChoice;
        if (outcome.outcome !== "accepted") {
          setInstallDismissed(true);
        }
        setInstallPrompt(null);
        return outcome.outcome === "accepted";
      },
    }),
    [installDismissed, installPrompt, state],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useApp must be used within AppProvider");
  }
  return context;
}
