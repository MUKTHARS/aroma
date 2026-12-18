// All copy and catalogue data in one place.

export type Chapter = {
  when: string; // pill above the headline
  rail: string; // short name on the chapter rail
  title: string;
  body: string;
  side: "left" | "right"; // where the text sits; the 3D subject takes the other side
  cta?: boolean;
};

export const hero = {
  title: "Baked in fire before the city wakes.",
  body: "Aroma has been baking in Arasamaram, Mettupalayam, since 1970. Every croissant takes three days, one oven and a great deal of butter. Scroll to watch one being made.",
};

export const chapters: Chapter[] = [
  {
    when: "Monday, 6 pm",
    rail: "Wheat",
    title: "It starts as wheat.",
    body: "Khapli and sharbati wheat from two farms outside Indore, bought by the season, not by the sack.",
    side: "left",
  },
  {
    when: "Monday, 8 pm",
    rail: "Mill",
    title: "Milled the week we bake.",
    body: "We grind on stone, a little at a time. Fresh flour smells of grain and still carries the germ.",
    side: "right",
  },
  {
    when: "Tuesday, 10 pm",
    rail: "Dough",
    title: "Five ingredients. That is all.",
    body: "Flour, cultured butter, milk, sugar and salt, with a spoon of last night’s starter. If it is not on that list, it is not in the dough.",
    side: "left",
  },
  {
    when: "Wednesday, 2 am",
    rail: "Fold",
    title: "Folded by hand.",
    body: "A cold block of butter is locked inside the dough and folded three times, with a rest in the cold room between each fold. Those layers are the crunch.",
    side: "right",
  },
  {
    when: "Thursday, 5:40 am",
    rail: "Fire",
    title: "Eighteen minutes in the fire.",
    body: "The oven runs at 220 °C on mango wood. The butter turns to steam, the layers lift apart, and the whole street knows it is morning.",
    side: "left",
  },
  {
    when: "Thursday, 6:45 am",
    rail: "Counter",
    title: "On the counter by seven.",
    body: "Still crackling when the shutter goes up. Warm, flaky and made the slow way, every single morning.",
    side: "right",
    },
];

export type Bake = {
  id: "croissant" | "brioche" | "chocolate" | "carrot";
  name: string;
  short: string; // tab label
  line: string;
  body: string;
};

export const bakes: Bake[] = [
  {
    id: "croissant",
    name: "Butter croissant",
    short: "Croissant",
    line: "Three days to make, gone in four bites.",
    body: "Twenty-seven layers of cultured butter and dough. A shell that shatters, and a soft, open honeycomb inside.",
  },
  {
    id: "brioche",
    name: "Brioche buns, three",
    short: "Brioche",
    line: "Soft enough to tear with one finger.",
    body: "Enriched with eggs and butter, brushed with milk and baked to a deep, glossy gold.",
  },
  {
    id: "chocolate",
    name: "Strawberry chocolate cake",
    short: "Chocolate cake",
    line: "For birthdays, or for Tuesdays.",
    body: "Dark chocolate sponge, ganache and Mahabaleshwar strawberries.",
  },
  {
    id: "carrot",
    name: "Carrot cake",
    short: "Carrot cake",
    line: "Spiced, moist, and generous with the frosting.",
    body: "Grated carrot, walnuts and cinnamon under a thick layer of cream cheese frosting.",
  },
];


export const visit = {
  address: "Arasamaram",
  city: "Mettupalayam",
  note: "Look for the green shutter and the queue. Closed on Mondays; the oven needs a day off too.",
  hours: [
    ["Tuesday to Friday", "7 am until sold out"],
    ["Saturday and Sunday", "7:30 am until sold out"],
    ["Monday", "Closed"],
  ] as const,
};

export const quote = {
  text: "Nothing leaves the oven before it is ready. Some mornings that means the queue waits ten minutes. Nobody has complained yet.",
};


export type Sweet = { id: string; name: string; line: string; img: string };

export const sweets: Sweet[] = [
  { id: "jalebi", name: "Jalebi", line: "Piped into hot ghee, then straight into saffron syrup. Best within the hour.", img: "/sweets/tray-jalebi.webp" },
  { id: "gulab-jamun", name: "Gulab jamun", line: "Khoya dumplings fried slowly and soaked overnight in cardamom syrup.", img: "/sweets/tray-gulab-jamun.webp" },
  { id: "laddu", name: "Boondi laddu", line: "Hundreds of gram-flour pearls, bound by hand with ghee, cashews and raisins.", img: "/sweets/tray-laddu.webp" },
  { id: "rasmalai", name: "Rasmalai", line: "Soft chhena discs resting in thickened milk with saffron and pistachio.", img: "/sweets/tray-rasmalai.webp" },
  { id: "mixture", name: "Madras mixture", line: "Sev, boondi, peanuts and curry leaves, fried in small batches every morning.", img: "/sweets/tray-mixture.webp" },
  { id: "kara-boondi", name: "Kara boondi", line: "Crisp pearls with chilli, peanuts and curry leaves. The one for tea time.", img: "/sweets/tray-kara-boondi.webp" },
];

export const cakeReel = [
  { id: "truffle", name: "Chocolate truffle cake", line: "Dark sponge, warm ganache poured over by hand." },
  { id: "strawberry", name: "Strawberry chocolate cake", line: "Ganache, cream and Mahabaleshwar strawberries." },
  { id: "carrot", name: "Carrot cake", line: "Walnuts, cinnamon and cream cheese frosting." },
];
