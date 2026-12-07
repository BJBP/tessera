import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import esResources from "./locales/es.json";
import enResources from "./locales/en.json";

const resources = {
  en: {
    translation: {
      appName: "Tessera",
      login: "Log in",
      email: "Email",
      password: "Password",
      signIn: "Sign in",
      wrongCredentials: "Wrong email or password",
      networkError: "Could not reach the server.",
      demoAdmin: "Demo admin: admin@example.com / admin123",
      demoUser: "Demo user: user@example.com / user123",
      home: "Home",
      blocks: "Here go your blocks",
      signOut: "Sign out",
      user: "User",
      settings: "Settings",
      ...enResources,
    },
  },
  es: {
    translation: {
      appName: "Tessera",
      login: "Iniciar sesión",
      email: "Correo",
      password: "Contraseña",
      signIn: "Entrar",
      wrongCredentials: "Correo o contraseña incorrectos",
      networkError: "No se pudo contactar con el servidor.",
      demoAdmin: "Admin de prueba: admin@example.com / admin123",
      demoUser: "Usuario de prueba: user@example.com / user123",
      home: "Inicio",
      blocks: "Aquí irán tus bloques",
      signOut: "Salir",
      user: "Usuario",
      settings: "Configuración",
      ...esResources,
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
