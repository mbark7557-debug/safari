export const CITY_KEYS = [
    "khartoum",
    "port_sudan",
    "wad_madani",
    "el_obeid",
    "atbara",
    "dongola",
    "kassala",
    "gedaref",
    "kosti",
    "el_fasher"
] as const;

export type CityKey = typeof CITY_KEYS[number];
