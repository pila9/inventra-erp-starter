// Demo accounts shown on the sign-in screen so testers can fill the form with one click.
// WARNING: these passwords are visible to every visitor. Set VITE_SHOW_DEMO_LOGINS="false"
// before using a workspace with real data. The values are also in Git history, so do not reuse them.
export const demoLogins =
  import.meta.env.VITE_SHOW_DEMO_LOGINS !== "false"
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
