import PaneFocusProvider from "./components/terminal/PaneFocusProvider";
import StatusHeader from "./components/terminal/StatusHeader";
import WhoamiPane from "./components/terminal/WhoamiPane";
import SkillsPane from "./components/terminal/SkillsPane";
import ProjectsPane from "./components/terminal/ProjectsPane";
import VideosPane from "./components/terminal/VideosPane";
import StatusBar from "./components/terminal/StatusBar";
import siteConfig from "@/site.config";

// Revalidate the page (GitHub + YouTube data re-fetch) every 45 min.
// Keep in sync with siteConfig.videos.revalidateMinutes — Next.js requires
// route segment config to be a static literal.
export const revalidate = 2700;

export default function Home() {
  return (
    <PaneFocusProvider>
      <div className="flex min-h-screen flex-col">
        <StatusHeader />

        <main className="mx-auto w-full max-w-7xl flex-1">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)_minmax(0,3fr)_minmax(0,2fr)]">
            {/* 4-column layout: whoami | skills | projects | videos */}
            <WhoamiPane />
            <SkillsPane skills={siteConfig.skills} />
            <ProjectsPane />
            <VideosPane />
          </div>
        </main>

        <StatusBar />
      </div>
    </PaneFocusProvider>
  );
}
