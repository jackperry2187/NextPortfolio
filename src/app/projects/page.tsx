import { ProjectViewManager } from "./ProjectViewManager";
import { MusicProjects } from "./legacy/music/MusicProjects";
import { PlanetMinecraftProjects } from "./legacy/planetminecraft/PlanetMinecraftProjects";
import { YouTubeProjects } from "./legacy/youtube/YouTubeProjects";
import { ModdingProjects } from "./modding/ModdingProjects";
import { SteamCompletion } from "./steam/SteamCompletion";
import { WebProjects } from "./web/WebProjects";

const Projects = () => (
  <div className="flex w-full flex-col py-1 text-slate-200">
    <ProjectViewManager
      moddingContent={<ModdingProjects />}
      webContent={<WebProjects />}
      steamContent={<SteamCompletion />}
      legacyContent={{
        planetminecraft: <PlanetMinecraftProjects />,
        youtube: <YouTubeProjects />,
        music: <MusicProjects />,
      }}
    />
  </div>
);

export default Projects;
