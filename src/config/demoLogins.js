// Demo accounts shown on the sign-in screen, only when VITE_SHOW_DEMO_LOGINS="true".
// WARNING: when enabled, these passwords are visible to every visitor. Never enable it on a
// workspace with real data. The values are also in Git history, so do not reuse them.
export const demoLogins =
  import.meta.env.VITE_SHOW_DEMO_LOGINS === "true"
    ? [
        {
          label: "Staff access",
          email: "dara.vann@demo.example",
          password: "Demo-3d288e62840fbced1fc7c942ea6ab6df-Aa1!",
        },
        {
          label: "Administrator access",
          email: "admin@inventra.local",
          password: "ERP-wWYwka-iQW5k5sSEwlpObaKa-Aa1!",
        },
      ]
    : [];
