import { BBC, HiveMind, IDTech, Jenks, MonmouthResearcher, NovaGames, StemPlus, StevensCA, ThinkAlpha } from "../experience";

export const WorkExperience = () => {
    return (
        <div className="container mx-auto flex flex-col items-center justify-center pb-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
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
