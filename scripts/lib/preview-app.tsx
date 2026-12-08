// The live (not yet rendered) view inside the preview page: the Remotion Player draws the video in the browser from
// the same code as the render, so an edit shows up without rendering. Bundled by scripts/preview.mjs (esbuild, in
// memory) and loaded by the page ONLY when the playhead is on a part that isn't rendered yet (keeps the page light).
// A new kind of video = add its component to KINDS.
import React, {useEffect, useRef} from 'react';
import {createRoot} from 'react-dom/client';
import {Player, type PlayerRef} from '@remotion/player';
import {GeoVideo} from '../../src/geometry/GeoVideo';

const KINDS: Record<string, React.FC<any>> = {geometry: GeoVideo};
(window as any).remotion_staticBase = '/public'; // staticFile('x') → /public/x, served by preview.mjs

type Opts = {kind?: string; props: Record<string, unknown>; frames: number; fps: number; w?: number; h?: number;
  onFrame: (f: number) => void; onPlay: (p: boolean) => void; onEnded: () => void};

(window as any).LivePlayer = {
  mount(el: HTMLElement, o: Opts) {
    let ready!: (p: PlayerRef) => void;
    const p = new Promise<PlayerRef>((r) => (ready = r));
    const App = () => {
      const ref = useRef<PlayerRef>(null);
      useEffect(() => {
        const pl = ref.current!;
        const f = (e: any) => o.onFrame(e.detail.frame);
        const on = () => o.onPlay(true), off = () => o.onPlay(false);
        pl.addEventListener('frameupdate', f);
        pl.addEventListener('play', on);
        pl.addEventListener('pause', off);
        pl.addEventListener('ended', o.onEnded);
        ready(pl);
        return () => {
          pl.removeEventListener('frameupdate', f);
          pl.removeEventListener('play', on);
          pl.removeEventListener('pause', off);
          pl.removeEventListener('ended', o.onEnded);
        };
      }, []);
      return (
        <Player ref={ref} component={KINDS[o.kind ?? 'geometry']} inputProps={o.props} durationInFrames={o.frames} fps={o.fps}
          compositionWidth={o.w ?? 1920} compositionHeight={o.h ?? 1080} style={{width: '100%', height: '100%'}}
          clickToPlay={false} doubleClickToFullscreen={false} spaceKeyToPlayOrPause={false} acknowledgeRemotionLicense />
      );
    };
    const root = createRoot(el);
    root.render(<App />);
    return {p, destroy: () => root.unmount()};
  },
};
