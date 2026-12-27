export type Look = "campus" | "orbit";
export const LOOK_COOKIE = "look";

/** Looks people can choose. Add "orbit" here to offer it again. */
export const LOOKS: readonly Look[] = ["campus"];

export const parseLook = (value: string | undefined): Look =>
  LOOKS.find((look) => look === value) ?? "campus";
