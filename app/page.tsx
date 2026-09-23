import PaneFocusProvider from "./components/terminal/PaneFocusProvider";
import StatusHeader from "./components/terminal/StatusHeader";
import WhoamiPane from "./components/terminal/WhoamiPane";
import SkillsPane from "./components/terminal/SkillsPane";
import ProjectsPane from "./components/terminal/ProjectsPane";
import VideosPane from "./components/terminal/VideosPane";
import MediumPane from "./components/terminal/MediumPane";
import StatusBar from "./components/terminal/StatusBar";
import siteConfig from "@/site.config";

// Revalidate the page (GitHub + YouTube data re-fetch) every 45 min.
// Keep in sync with siteConfig.videos.revalidateMinutes — Next.js requires
// route segment config to be a static literal.
export const revalidate = 2700;

export default function Home() {
  return (
    <PaneFocusProvider>
      {/* lg+: the page locks to the viewport (header/footer fixed, no window
          scroll) and each pane scrolls inside its own column — tmux style.
          Below lg everything stays in normal document flow so phones scroll
          the whole page as usual. */}
      <div className="flex min-h-screen flex-col lg:h-screen lg:overflow-hidden">
        <StatusHeader />

        <main className="mx-auto w-full max-w-shell flex-1 lg:min-h-0">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:h-full lg:grid-rows-1 lg:grid-cols-5">
            {/* Equal-width columns at every breakpoint: 5 sections spaced
                evenly (1-up on mobile, 2-up at md, 5-up at lg+). Medium
                spans both md columns so the 2-col grid never leaves a hole. */}
            {/* 5-column layout: whoami | skills | projects | videos | medium */}
            <WhoamiPane />
            <SkillsPane skills={siteConfig.skills} />
            <ProjectsPane />
            <VideosPane />
            <MediumPane />
          </div>
        </main>

        <StatusBar />
      </div>
    </PaneFocusProvider>
  );
}
