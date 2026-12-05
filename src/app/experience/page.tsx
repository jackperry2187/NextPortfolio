import { ExperienceViewManager } from "./ExperienceViewManager";
import { BBCPresentations } from "./presentations/bbc/BBCPresentations";
import { OCHMAppearances } from "./presentations/ochm/OCHMAppearances";
import { WorkExperience } from "./work/WorkExperience";

const Experience = () => (
    <div className="flex w-full flex-col py-1 text-slate-200">
        <ExperienceViewManager
            workContent={<WorkExperience />}
            presentationContent={{
                bbc: <BBCPresentations />,
                ochm: <OCHMAppearances />,
            }}
        />
    </div>
);

export default Experience;
