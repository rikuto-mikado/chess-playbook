import { useEffect } from "react";
import { useHashRoute } from "./hooks/useHashRoute";
import { AppShell } from "./components/layout/AppShell";
import { HomePage } from "./pages/HomePage";
import { CategoryPage } from "./pages/CategoryPage";
import { LessonPage } from "./pages/LessonPage";
import { GlossaryPage } from "./pages/GlossaryPage";
import { SavedPage } from "./pages/SavedPage";
import { SettingsPage } from "./pages/SettingsPage";
import { SearchPage } from "./pages/SearchPage";
import { NotFound } from "./pages/NotFound";

export default function App() {
  const route = useHashRoute();
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [route.name, route.name === "lesson" ? route.id : route.name === "category" ? route.category : ""]);

  let page;
  switch (route.name) {
    case "home":
      page = <HomePage />;
      break;
    case "category":
      page = <CategoryPage key={route.category} category={route.category} />;
      break;
    case "lesson":
      page = <LessonPage id={route.id} mode={route.mode} />;
      break;
    case "glossary":
      page = <GlossaryPage />;
      break;
    case "saved":
      page = <SavedPage />;
      break;
    case "settings":
      page = <SettingsPage />;
      break;
    case "search":
      page = <SearchPage q={route.q} />;
      break;
    default:
      page = <NotFound />;
  }
  return <AppShell route={route}>{page}</AppShell>;
}
