import { BBC, HiveMind, IDTech, Jenks, MonmouthResearcher, NovaGames, StemPlus, StevensCA, ThinkAlpha } from "../experience";

export const WorkExperience = () => {
    return (
        <div className="flex w-full flex-col items-center justify-center px-3 pb-6">
            <div className="grid w-full grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                <BBC />
                <HiveMind />
                <ThinkAlpha />
                <StevensCA />
                <IDTech />
                <NovaGames />
                <Jenks />
                <MonmouthResearcher />
                <StemPlus />
            </div>
        </div>
    )
}
