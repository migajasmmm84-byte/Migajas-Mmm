import { Menu, Plus, X } from 'lucide-react';
import { useState } from 'react';
import { AppView } from '../types/quiz';

interface HeaderProps {
  currentView: AppView;
  agendaLabel?: string;
  onNavigate: (view: AppView) => void;
  onCreateExam: () => void;
}

export function EduQuizLogo() {
  return (
    <svg
      width="32"
      height="32"
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="36" height="36" rx="9" fill="#FFFFFF" />
      <path
        d="M9.5 11.5C9.5 10.3954 10.3954 9.5 11.5 9.5H20.5C21.6046 9.5 22.5 10.3954 22.5 11.5V24.5C22.5 25.6046 21.6046 26.5 20.5 26.5H11.5C10.3954 26.5 9.5 25.6046 9.5 24.5V11.5Z"
        fill="#1D4ED8"
      />
      <path
        d="M13 14.5H19M13 18.5H17.5"
        stroke="#FFFFFF"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="23.5" cy="22.5" r="6" fill="#7C3AED" stroke="#FFFFFF" strokeWidth="2" />
      <path
        d="M21.2 22.5L22.8 24.1L25.9 20.9"
        stroke="#FFFFFF"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Header({
  currentView,
  agendaLabel = 'Mi Agenda',
  onNavigate,
  onCreateExam,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: { id: AppView; label: string }[] = [
    { id: 'home', label: 'Inicio' },
    { id: 'scanner', label: 'Apuntes' },
    { id: 'games', label: 'Juegos' },
    { id: 'subjects', label: 'Materias' },
    {
      id: 'agenda',
      label: agendaLabel.length > 18 ? `${agendaLabel.slice(0, 16)}…` : agendaLabel,
    },
    { id: 'community', label: 'Comunidad' },
    { id: 'progress', label: 'Progreso' },
  ];

  const handleNavClick = (view: AppView) => {
    onNavigate(view);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#1D4ED8] text-white border-b border-[#1E40AF]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Zone 1: Nombre y logotipo */}
        <button
          type="button"
          onClick={() => handleNavClick('home')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white rounded-md"
        >
          <EduQuizLogo />
          <span className="font-display text-xl font-bold tracking-tight text-white">
            EduQuiz
          </span>
        </button>

        {/* Zone 2: Menú (Laptop/Desktop) */}
        <nav
          aria-label="Menú principal"
          className="hidden lg:flex items-center gap-5 text-sm font-medium"
        >
          {navItems.map((item) => {
            const isActive = currentView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white rounded-sm ${
                  isActive
                    ? 'text-white font-semibold'
                    : 'text-blue-100 hover:text-white'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-1 h-0.5 bg-white rounded-full"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Botón para crear examen */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onCreateExam();
            }}
            className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-lg bg-white text-[#1D4ED8] hover:bg-blue-50 active:bg-blue-100 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white min-h-[40px]"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Crear examen</span>
          </button>

          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg text-white hover:bg-[#1E40AF] transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile & Tablet Navigation Drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Menú móvil y tableta"
          className="lg:hidden bg-[#1E40AF] border-t border-blue-700 px-4 py-3 grid grid-cols-1 sm:grid-cols-2 gap-1.5"
        >
          {navItems.map((item) => {
            const isActive = currentView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`w-full text-left px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer min-h-[44px] flex items-center ${
                  isActive
                    ? 'bg-[#1D4ED8] text-white font-semibold'
                    : 'text-blue-100 hover:bg-[#1D4ED8]/60 hover:text-white'
                }`}
              >
                {item.id === 'scanner'
                  ? 'Escanear apuntes'
                  : item.id === 'subjects'
                  ? 'Materias a mejorar'
                  : item.id === 'agenda'
                  ? agendaLabel
                  : item.id === 'progress'
                  ? 'Mi Progreso'
                  : item.label}
              </button>
            );
          })}
        </nav>
      )}
    </header>
  );
}
