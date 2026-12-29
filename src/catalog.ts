export const banks =
  "The relay|Moon orchard|Cloud kitchen|Wild frequencies|Fault lines|The lens|Lantern pier|Fossil radio|Weather vane|Afterimage|Glass reef|The aviary|Letter office|Snow factory|Spore vault|Clock attic|Magnet yard|Ink well|The Roundhouse|Rabbit Hole".split(
    "|",
  );
export const codes = [
  "Cinder sunset|Midnight shift|Downpour|Reverse gravity|The second sun|Aurora engine|Milk fog|Rain of light|Blackout|Double rainbow",
  "Ring system|Blood moon|Solar eclipse|Twin crescents|Orbital dust|Prism halo|Satellite parade|Eye of noon|Lunar clock|Meteor scar",
  "Snowfall|Ashfall|Cherry storm|Hot sparks|Hailstones|Acid drizzle|Bubbles|Thunderhead|Confetti|Golden rain",
  "Sky whale|Migrating geese|Paper plane|Lost balloon|Flying saucer|Cloud train|Airship|Giant kite|Ceiling bats|Binary whales",
  "Valley flood|Daybreak city|Basalt teeth|Floating islands|Pine invasion|Volcanic vent|Long bridge|Ghost ridge|Desert pyramids|Radio forest",
  "Mirror east|Turn the world|Negative film|Blue shift|Newsprint|Rust goggles|Mint glass|Soft focus|Night vision|Bleached film",
  "Searchlight|Firefly trail|Landing strip|Light ferry|Moon ladder|Red perimeter|Laser fence|Rescue flare|Window swarm|Twin beams",
  "The crown|The bow|The bear|The needle|The arrow|The anchor|The hourglass|The crown of thorns|The key|The chalice",
  "Headwind|Tailwind|Spiral gust|Wind tunnel|Still air|Solar wind|Vortex|Steam columns|Zigzag front|Ribbon gale",
  "Scanlines|Periscope|Hairline cracks|Crosshairs|Cinema shutters|Compass dial|Grid overlay|Radar sweep|Star chart|Television snow",
].flatMap((s) => s.split("|"));
export const drift = [
  "orbit",
  "waterfall",
  "helix",
  "fountain",
  "tidal wave",
  "pendulum",
  "swarm",
  "spiral",
  "hourglass",
  "escape",
];
export const shapes = [
  "Diamond",
  "Swift",
  "Envelope",
  "Ice crystal",
  "Seed",
  "Minute hand",
  "Magnet",
  "Ink drop",
  "Ring",
  "Rabbit",
];
for (const shape of shapes)
  for (const motion of drift) codes.push(shape + " " + motion);
export const pad = (n: number) => String(n).padStart(3, "0");
export const tags = [
  "Try this in the dark",
  "Pairs well with rain",
  "Look above the tower",
  "Watch the horizon",
  "Try it twice",
];
export const radio = [
  "Hello, station",
  "Try the lit switch",
  "I can help",
  "One more time",
  "Look up",
  "Good find!",
];
export type Player = {
  callno: number;
  found: number[];
  rooms: number[];
  challenge: number[];
  game: number;
  wins: number;
  pairs: number;
  reports: number;
  chain: number[];
};
export type World = {
  me: Player;
  now: number;
  rev: number;
  online: number;
  slots: number[];
  msg: string;
  wait: number[];
  feed: [number, number, string, number, number][];
  log: [number, number, string, number | null, number | null][];
  top: [number, number][];
};
export function eventText([, who, kind, n]: World["feed"][number]) {
  return (
    "OP " +
    pad(who) +
    "  /  " +
    (kind === "say"
      ? radio[n - 1]
      : kind === "file"
        ? "Filed #" + pad(n)
        : kind === "wait"
          ? "Needs help on #" + pad(n)
          : (kind === "pair" ? "Linked " : "") +
            "#" +
            pad(n) +
            " · " +
            codes[n - 1])
  );
}
