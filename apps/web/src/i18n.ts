import i18n from "i18next";
import { initReactI18next } from "react-i18next";

const resources = {
  en: {
    translation: {
      appName: "Tessera",
      login: "Log in",
      email: "Email",
      password: "Password",
      signIn: "Sign in",
      demoAdmin: "Demo admin: admin@example.com / admin123",
      demoUser: "Demo user: user@example.com / user123",
      home: "Home",
      blocks: "Here go your blocks",
      signOut: "Sign out",
      user: "User",
    },
  },
  es: {
    translation: {
      appName: "Tessera",
      login: "Iniciar sesión",
      email: "Correo",
      password: "Contraseña",
      signIn: "Entrar",
      demoAdmin: "Demo admin: admin@example.com / admin123",
      demoUser: "Demo user: user@example.com / user123",
      home: "Inicio",
      blocks: "Aquí irán tus bloques",
      signOut: "Salir",
      user: "Usuario",
    },
  },
};

i18n.use(initReactI18next).init({
  resources,
  lng: "es",
  fallbackLng: "en",
  interpolation: {
    escapeValue: false,
  },
});

export default i18n;
