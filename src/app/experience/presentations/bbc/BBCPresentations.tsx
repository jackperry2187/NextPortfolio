import { Card, CardBody, CardTitle } from "~/components/Card";
import { formatDate } from "../shared";
import { bbcPresentationsData, type BBCPresentationData } from "./bbcPresentationsData";

const PresentationCard = (
    {
        presentation,
    }: Readonly<{
        presentation: BBCPresentationData;
    }>
) => {
    return (
        <Card>
            <CardTitle>
                <h3 className="text-3xl">{presentation.title}</h3>
                <p className="pt-1 text-lg text-slate-300">{presentation.event}</p>
                <p className="text-sm text-slate-400">
                    {formatDate(presentation.date)} · {presentation.duration}
                </p>
            </CardTitle>
            {/* #t=0.1 makes browsers render a preview frame without a separate poster image. */}
            <video
                controls
                preload="metadata"
                playsInline
                className="mt-6 aspect-video w-full rounded-lg border-2 border-slate-500 bg-black"
                src={`${presentation.video}#t=0.1`}
            >
                Your browser does not support embedded video.{" "}
                <a href={presentation.video} className="underline">Download the recording</a>.
            </video>
            <CardBody>
                <p>{presentation.description}</p>
            </CardBody>
        </Card>
    );
}

export const BBCPresentations = () => {
    return (
        <div className="container mx-auto flex flex-col gap-6 p-3">
            <p className="text-center text-sm text-slate-400">
                Recorded presentations delivered as a Software Engineer at the BBC.
            </p>
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                {bbcPresentationsData.map((presentation) => (
                    <PresentationCard key={presentation.id} presentation={presentation} />
                ))}
            </div>
        </div>
    );
}
