import { AuthPage } from "./features/auth/AuthPage.jsx";
import { useAuth } from "./features/auth/useAuth.js";
import { Workspace } from "./Workspace.jsx";

export function App() {
  const auth = useAuth();

  if (auth.mode !== "app" || !auth.user) {
    return (
      <AuthPage
        mode={auth.mode}
        notice={auth.notice}
        setupAvailable={auth.setupAvailable}
        startupError={auth.startupError}
        onSubmit={auth.submit}
        onRetry={auth.restore}
      />
    );
  }

  return <Workspace user={auth.user} onUserSaved={auth.syncUser} onLogout={auth.logout} />;
}
