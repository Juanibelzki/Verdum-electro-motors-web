import { useEffect, useState } from "react";
import Catalog from "./components/Catalog";
import CarDetailModal from "./components/CarDetailModal";
import Experience from "./components/Experience";
import Financing from "./components/Financing";
import Footer from "./components/Footer";
import Header from "./components/Header";
import Hero from "./components/Hero";
import SellCar from "./components/SellCar";
import ScheduleModal from "./components/ScheduleModal";
import Showroom, { Faq } from "./components/Showroom";
import Testimonials from "./components/Testimonials";
import { ChristmasAmbience } from "./christmas/ChristmasTheme";
import type { Car } from "./data/cars";
import { useHeroScenes } from "./data/useHeroScenes";
import { useShowroomStories } from "./data/useShowroomStories";
import { useVehicles } from "./data/useVehicles";
import { carSlugFromPath, trackWhatsappLinks } from "./data/consultas";

type ScheduleState = { open: boolean; carId?: string };

const SITE_TITLE = document.title;

export default function App() {
  const { cars, categories, featured, loading, error, reload } = useVehicles();
  const { scenes: heroScenes } = useHeroScenes();
  const { stories: showroomStories } = useShowroomStories();
  const [selectedSlug, setSelectedSlug] = useState(carSlugFromPath);
  const [schedule, setSchedule] = useState<ScheduleState>({ open: false });
  const selectedCar = selectedSlug
    ? cars.find((car) => car.slug === selectedSlug) ?? null
    : null;

  useEffect(() => trackWhatsappLinks(), []);

  useEffect(() => {
    const onPopState = () => setSelectedSlug(carSlugFromPath());
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    // Link a un auto que ya no está publicado: volvemos a la home.
    if (!loading && selectedSlug && !selectedCar) {
      window.history.replaceState(null, "", "/");
      setSelectedSlug("");
    }
  }, [loading, selectedSlug, selectedCar]);

  useEffect(() => {
    document.title = selectedCar
      ? `${selectedCar.title} — Verdun Automotores`
      : SITE_TITLE;
  }, [selectedCar]);

  const viewCar = (car: Car) => {
    window.history.pushState(
      { carFromSite: true },
      "",
      `/auto/${encodeURIComponent(car.slug)}`
    );
    setSelectedSlug(car.slug);
  };

  const closeCar = () => {
    if (!selectedSlug) return;
    // Si el auto se abrió desde el sitio, "atrás" vuelve donde estaba.
    if (window.history.state?.carFromSite) window.history.back();
    else window.history.replaceState(null, "", "/");
    setSelectedSlug("");
  };

  const openSchedule = (carId?: string) => {
    closeCar();
    setSchedule({ open: true, carId: carId ?? featured?.id });
  };

  return (
    <div className="min-h-screen bg-cream">
      <Header onSchedule={() => openSchedule()} />

      <main>
        <Hero
          featuredCar={featured}
          heroScenes={heroScenes}
          onSchedule={() => openSchedule()}
          onViewCar={viewCar}
        />
        <Catalog
          cars={cars}
          categories={categories}
          loading={loading}
          error={error}
          onViewCar={viewCar}
          onSchedule={() => openSchedule()}
          onRetry={reload}
        />
        <Showroom stories={showroomStories} onSchedule={() => openSchedule()} />
        <Financing onSchedule={() => openSchedule()} />
        <SellCar onSchedule={() => openSchedule()} />
        <Testimonials />
        <Experience onSchedule={() => openSchedule()} />
        <Faq onSchedule={() => openSchedule()} />
      </main>

      <Footer onSchedule={() => openSchedule()} />
      <ChristmasAmbience />

      {selectedCar && (
        <CarDetailModal
          car={selectedCar}
          onClose={closeCar}
          onSchedule={() => openSchedule(selectedCar.id)}
        />
      )}

      {schedule.open && (
        <ScheduleModal
          cars={cars}
          initialCarId={schedule.carId}
          onClose={() => setSchedule({ open: false })}
        />
      )}
    </div>
  );
}
