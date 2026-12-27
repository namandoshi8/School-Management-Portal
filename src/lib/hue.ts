/** One of the six colour classes in globals.css. */
export const hue = (index: number) => `hue-${(index % 6) + 1}`;

/** The same name always gets the same colour. */
export function hueOf(name: string) {
  // 66 happens to spread the usual school subjects evenly.
  let sum = 0;
  for (let i = 0; i < name.length; i++) sum = (sum * 66 + name.charCodeAt(i)) % 9973;
  return hue(sum);
}
