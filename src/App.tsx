import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { useContent } from './i18n';
import { film, markReady, onTick, startClock } from './film/clock';
import { applyRoom } from './film/rooms';
import { trackWatched } from './film/watched';
import { Film } from './film/Film';
import { Hud } from './film/Hud';
import { TopBar } from './film/TopBar';
import { More } from './sections/More';
import { Path } from './sections/Path';
import { Contact } from './sections/Contact';
import { Footer } from './sections/Footer';

const Stage = lazy(() => import('./scene/Stage'));

function hasWebGL() {
  try {
    return !!document.createElement('canvas').getContext('webgl2');
  } catch {
    return false;
  }
}

/** If the 3D scene fails for any reason, the page carries on as a plain document. */
class SceneGuard extends Component<{ children: ReactNode; onFail: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export default function App() {
  const c = useContent();
  const filmRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [webgl, setWebgl] = useState(hasWebGL);

  useEffect(() => {
    document.documentElement.classList.toggle('no-webgl', !webgl);
    film.plain = !webgl;
    if (!webgl) markReady();
  }, [webgl]);

  useEffect(() => {
    if (!filmRef.current || !stageRef.current) return;
    const offRoom = onTick((f) => applyRoom(f.t));
    const offWatched = trackWatched();
    const stop = startClock({
      film: filmRef.current,
      stage: stageRef.current,
      contact: document.getElementById('contact'),
    });
    // The text never waits for the model for long.
    const fallback = window.setTimeout(markReady, 6000);
    return () => {
      window.clearTimeout(fallback);
      offRoom();
      offWatched();
      stop();
    };
  }, []);

  return (
    <>
      {webgl && (
        <div className="stage3d" aria-hidden="true">
          <SceneGuard onFail={() => setWebgl(false)}>
            <Suspense fallback={null}>
              <Stage c={c} />
            </Suspense>
          </SceneGuard>
        </div>
      )}
      <div className="app">
        <TopBar />
        <main>
          <Film filmRef={filmRef} stageRef={stageRef} />
          {/* An opaque sheet: it slides over the film, and the badge comes back out from under its lower edge. */}
          <div className="sheet">
            <More />
            <Path />
          </div>
          <Contact />
        </main>
        <Footer />
        <Hud />
      </div>
    </>
  );
}
