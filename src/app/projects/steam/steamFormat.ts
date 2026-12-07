const dateFormatter = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "short",
  day: "numeric",
});

export const formatSteamDate = (unixSeconds: number) =>
  dateFormatter.format(new Date(unixSeconds * 1000));

export const formatHours = (minutes: number) => {
  const hours = minutes / 60;
  return `${hours.toLocaleString("en-US", { maximumFractionDigits: hours < 10 ? 1 : 0 })} hrs`;
};

/** Floors so that e.g. 99.6% never displays as 100%. */
export const formatCompletion = (percent: number) => `${Math.floor(percent)}%`;

export const steamHeaderImageUrl = (appid: number) =>
  `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${appid}/header.jpg`;
