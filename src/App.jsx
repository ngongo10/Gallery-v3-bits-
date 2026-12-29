import { lazy, Suspense, useState, useCallback, useRef, useEffect, useMemo } from 'react';
import HomePage from './pages/HomePage';
import LoaderScreen from './components/LoaderScreen';
import SimpleMobileNav from './components/SimpleMobileNav';
import { LiquidNavbar, NimbusIcons } from './components/ui/liquid-glass-navbar';
import AnimatedThemeToggler from './components/AnimatedThemeToggler';
import FlickeringText from './components/ui/flickering-text';
import ErrorBoundary from './components/ErrorBoundary';
import HeroOverlay from './components/HeroOverlay';
import VirtualPet from './components/VirtualPet';

import './App.css';

// Preload tất cả lazy pages ngay khi app khởi động
// Giúp hiệu ứng nav/hero chạy ngay lập tức, không bị block bởi chunk loading
const _galleryPreload = import('./pages/GalleryPage');
const _aboutPreload = import('./pages/AboutPage');
const _contactPreload = import('./pages/ContactPage');
const _schedulePreload = import('./pages/SchedulePage');

const GooeyNav = lazy(() => import('./components/GooeyNav'));
const ModeToggle = lazy(() => import('./components/ModeToggle'));
const GalleryPage = lazy(() => _galleryPreload);
const AboutPage = lazy(() => _aboutPreload);
const ContactPage = lazy(() => _contactPreload);
const SchedulePage = lazy(() => _schedulePreload);

/** Must match OptionWheel reel-spin exit (~1100ms). */
const HOME_EXIT_MS = 1200;

function isMobileDevice() {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(max-width: 768px)').matches ||
    /iPhone|iPad|iPod|Android/i.test(navigator.userAgent)
  );
}

function getScheduledTheme(now = new Date()) {
  const minutes = now.getHours() * 60 + now.getMinutes();
  return minutes >= 6 * 60 + 30 && minutes < 22 * 60 ? 'light' : 'dark';
}

function App() {
  const [theme, setTheme] = useState(() => {
    return getScheduledTheme();
  });

  const [mobile, setMobile] = useState(() => isMobileDevice());
  const [isLoading, setIsLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState('home');
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [navActiveIndex, setNavActiveIndex] = useState(0);

  const [isExitingHome, setIsExitingHome] = useState(false);
  const [heroTransition, setHeroTransition] = useState(null); // { src, fromRect }
  const [heroPhase, setHeroPhase] = useState(null); // 'peel' | 'fly' | 'land' | null
  const [heroToRect, setHeroToRect] = useState(null);
  const exitTimerRef = useRef(null);
  const loaderDoneRef = useRef(false);

  // Mode state (WORK vs MEMORIES)
  const [homeMode, setHomeMode] = useState('art');
  const [pendingMode, setPendingMode] = useState(null);
  const [transitioningMode, setTransitioningMode] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(max-width: 768px)');
    const handleViewportChange = () => setMobile(isMobileDevice());
    mediaQuery.addEventListener('change', handleViewportChange);
    return () => mediaQuery.removeEventListener('change', handleViewportChange);
  }, []);

  const handleModeChange = useCallback((newMode) => {
    if (newMode === homeMode || transitioningMode) return;
    setPendingMode(newMode);
    setTransitioningMode(true);
  }, [homeMode, transitioningMode]);

  const handleModeTransitionDone = useCallback(() => {
    if (pendingMode) {
      setHomeMode(pendingMode);
      setPendingMode(null);
    }
    setTransitioningMode(false);
  }, [pendingMode]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.body.setAttribute('data-theme', theme);
    localStorage.setItem('portfolio_theme', theme);
  }, [theme]);

  useEffect(() => {
    let lastScheduled = getScheduledTheme();
    const timer = setInterval(() => {
      const currentScheduled = getScheduledTheme();
      if (currentScheduled !== lastScheduled) {
        lastScheduled = currentScheduled;
        setTheme((prev) => (prev === currentScheduled ? prev : currentScheduled));
      }
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  useEffect(() => () => {
    if (exitTimerRef.current) clearTimeout(exitTimerRef.current);
  }, []);

  const handleLoaderComplete = useCallback(() => {
    if (loaderDoneRef.current) return;
    loaderDoneRef.current = true;
    // Defer one frame so loader unmount + home mount aren't in the same paint
    requestAnimationFrame(() => {
      setIsLoading(false);
    });
  }, []);

  const navItems = useMemo(() => {
    if (mobile) {
      return [
        {
          label: 'Home',
          href: '#home',
          onClick: () => {
            if (exitTimerRef.current) clearTimeout(exitTimerRef.current);
            setNavActiveIndex(0);
            setIsExitingHome(false);
            setSelectedCategory(null);
            setIsTransitioning(false);
            setCurrentPage('home');
          }
        },
        {
          label: 'About',
          href: '#about',
          onClick: () => {
            setNavActiveIndex(1);
            setCurrentPage('about');
          }
        },
        {
          label: 'Service',
          href: '#service',
          onClick: () => {
            setNavActiveIndex(2);
            setCurrentPage('contact');
          }
        },
        {
          label: 'Lịch · Chi phí',
          href: '#schedule',
          onClick: () => {
            setNavActiveIndex(3);
            setCurrentPage('schedule');
          }
        }
      ];
    }

    return [
      {
        label: 'Home',
        href: '#home',
        onClick: () => {
          if (exitTimerRef.current) clearTimeout(exitTimerRef.current);
          setNavActiveIndex(0);
          setIsExitingHome(false);
          setSelectedCategory(null);
          setIsTransitioning(false);
          setCurrentPage('home');
        }
      },
      {
        label: 'About',
        href: '#about',
        onClick: () => {
          setNavActiveIndex(1);
          setCurrentPage('about');
        }
      },
      {
        label: 'Service',
        href: '#service',
        onClick: () => {
          setNavActiveIndex(2);
          setCurrentPage('contact');
        }
      },
      {
        label: 'Lịch · Chi phí',
        href: '#schedule',
        onClick: () => {
          setNavActiveIndex(3);
          setCurrentPage('schedule');
        }
      }
    ];
  }, [mobile]);

  const handleCategorySelect = useCallback((category, heroInfo) => {
    if (isTransitioning) return;
    setIsTransitioning(true);
    setSelectedCategory(category);
    setIsExitingHome(true);

    if (heroInfo?.src && heroInfo?.fromRect) {
      setHeroTransition(heroInfo);
      setHeroToRect(null);
      setHeroPhase('peel');

      if (exitTimerRef.current) clearTimeout(exitTimerRef.current);
      // Giữ ảnh lơ lửng, đồng thời mount ngay Gallery để bắt đầu trượt vào từ bên phải
      setCurrentPage('gallery');
      exitTimerRef.current = setTimeout(() => {
        setIsTransitioning(false);
      }, 700);
    } else {
      setHeroTransition(null);
      setHeroPhase(null);
      if (exitTimerRef.current) clearTimeout(exitTimerRef.current);
      exitTimerRef.current = setTimeout(() => {
        setCurrentPage('gallery');
        setIsTransitioning(false);
      }, 650);
    }
  }, [isTransitioning]);

  const handleSlotReady = useCallback((rect) => {
    setHeroToRect(rect);
    setHeroPhase('fly');
  }, []);

  const handleHeroLand = useCallback(() => {
    setHeroPhase('land');
  }, []);

  const handleHeroDone = useCallback(() => {
    setHeroTransition(null);
    setHeroPhase(null);
    setHeroToRect(null);
    setIsExitingHome(false);
  }, []);

  const handleBack = useCallback(() => {
    if (isTransitioning) return;
    setIsTransitioning(true);
    if (exitTimerRef.current) clearTimeout(exitTimerRef.current);
    // Luon quay ve trang Home (index 0) cho ca mobile va desktop
    setCurrentPage('home');
    setNavActiveIndex(0);

    // Kích hoạt sự kiện trượt nhẹ sang phải của vòng quay Home
    window.dispatchEvent(new CustomEvent('gallery-backed-to-home'));

    setTimeout(() => {
      setIsExitingHome(false);
      setSelectedCategory(null);
      setIsTransitioning(false);
    }, 100);
  }, [isTransitioning]);

  const handleLogoClick = useCallback(() => {
    if (exitTimerRef.current) clearTimeout(exitTimerRef.current);
    setNavActiveIndex(0);
    setIsExitingHome(false);
    setSelectedCategory(null);
    setIsTransitioning(false);
    // Luon quay ve trang Home khi click Logo
    setCurrentPage('home');
  }, []);

  return (
    <div className="app" data-theme={theme}>
      {isLoading && (
        <LoaderScreen theme={theme} onComplete={handleLoaderComplete} />
      )}

      {!isLoading && (
        <ErrorBoundary>
          {currentPage !== 'gallery' && (
            <>
              <div
                className="app-brand-logo"
                onClick={handleLogoClick}
                role="button"
                tabIndex={0}
                aria-label="Jubi Sataka Home"
              >
                <FlickeringText
                  text="JUBI SATAKA"
                  fontSize={mobile ? "0.95rem" : "1.15rem"}
                  fontWeight={700}
                  textColor={theme === 'dark' ? '#ffffff' : '#0a0a0c'}
                  glowColor={theme === 'dark' ? '#ffffff' : '#0a0a0c'}
                  glowIntensity={theme === 'dark' ? 0.8 : 0.35}
                  glowRadius={1.1}
                />
              </div>

              <div className="app-top-bar">
                {/* Desktop: ThemeToggler ở top-bar */}
                {!mobile && (
                  <AnimatedThemeToggler theme={theme} onToggle={toggleTheme} />
                )}
                {mobile ? (
                  <div style={{ display: 'flex', justifyContent: 'center', width: '100%', padding: '0 16px', transform: 'translateY(-8px)' }}>
                    <LiquidNavbar
                      tone={theme === 'dark' ? 'dark' : 'light'}
                      active={navActiveIndex}
                      compact={false}
                      sound={false}
                      items={navItems.map((item, idx) => ({
                        label: item.label,
                        icon:
                          idx === 0
                            ? NimbusIcons.home
                            : idx === 1
                              ? NimbusIcons.user
                              : idx === 2
                                ? NimbusIcons.camera
                                : NimbusIcons.calendar,
                        fx: idx === 0 ? 'glow' : idx === 1 ? 'wave' : idx === 2 ? 'pop' : 'drop',
                      }))}
                      onChange={(index) => {
                        navItems[index]?.onClick?.();
                      }}
                    />
                  </div>
                ) : (
                  <Suspense fallback={null}>
                    <GooeyNav
                      items={navItems}
                      theme={theme === 'dark' ? 'dark' : 'light'}
                      frame={true}
                      size="md"
                      particleCount={15}
                      spread={56}
                      animationTime={600}
                      timeVariance={300}
                      gooeyness={0.5}
                      wobble={0.5}
                      hoverEffect={true}
                      initialActiveIndex={navActiveIndex}
                      activeIndex={navActiveIndex}
                      onChange={(index) => {
                        navItems[index]?.onClick?.();
                      }}
                    />
                  </Suspense>
                )}
              </div>
            </>
          )}

          {/* ModeToggle góc dưới phải — chỉ desktop, chỉ trang Home */}
          {!mobile && currentPage !== 'about' && currentPage !== 'contact' && currentPage !== 'schedule' && currentPage !== 'gallery' && (
            <div className="app-mode-toggle-bottom">
              <Suspense fallback={null}>
                <ModeToggle mode={homeMode} onChange={handleModeChange} />
              </Suspense>
            </div>
          )}

          {/* Mobile: ThemeToggler góc dưới phải */}
          {mobile && currentPage === 'home' && (
            <div className="app-theme-toggle-bottom">
              <AnimatedThemeToggler theme={theme} onToggle={toggleTheme} />
            </div>
          )}

          {currentPage !== 'about' && currentPage !== 'contact' && currentPage !== 'schedule' && (currentPage !== 'gallery' || isExitingHome) && (
            <div className={`page-wrapper ${isExitingHome ? 'is-gallery-active' : ''}`}>
              <HomePage
                theme={theme}
                mode={homeMode}
                pendingMode={pendingMode}
                transitioning={transitioningMode}
                onTransitionDone={handleModeTransitionDone}
                onCategorySelect={handleCategorySelect}
                isExiting={isExitingHome}
              />
            </div>
          )}

          {currentPage === 'about' && (
            <Suspense fallback={null}>
              <AboutPage theme={theme} />
            </Suspense>
          )}
          {currentPage === 'contact' && (
            <Suspense fallback={null}>
              <ContactPage
                theme={theme}
                onCategorySelect={(category) => {
                  setSelectedCategory(category);
                  setCurrentPage('gallery');
                }}
              />
            </Suspense>
          )}
          {currentPage === 'schedule' && (
            <Suspense fallback={null}>
              <SchedulePage
                onOpenTerms={() => {
                  setNavActiveIndex(2);
                  setCurrentPage('contact');
                  setTimeout(() => {
                    const el = document.getElementById('contact-terms-title');
                    if (el) {
                      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }
                  }, 150);
                }}
              />
            </Suspense>
          )}
          {currentPage === 'gallery' && selectedCategory && (
            <Suspense fallback={null}>
              <GalleryPage
                theme={theme}
                category={selectedCategory}
                onBack={handleBack}
                heroSrc={heroTransition?.src || null}
                rawCover={heroTransition?.rawCover || null}
                onSlotReady={handleSlotReady}
                onHeroLand={handleHeroLand}
              />
            </Suspense>
          )}
        </ErrorBoundary>
      )}

      {/* Thú cưng ảo bơi tự do dưới UI */}
      {!isLoading && <VirtualPet theme={theme} />}

      {/* Hero shared-element transition overlay (Peel -> Fly -> Glow Land) */}
      <HeroOverlay
        heroTransition={heroTransition}
        toRect={heroToRect}
        phase={heroPhase}
        onLandDone={handleHeroDone}
      />
    </div>
  );
}

export default App;
