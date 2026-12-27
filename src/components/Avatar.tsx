import { hueOf } from "@/lib/hue";
import Image from "next/image";

/** A person's photo, or their initials when they have none. */
function Avatar({
  person,
  large = false,
}: {
  person: { name: string; surname: string; img: string | null };
  large?: boolean;
}) {
  const size = large ? "h-20 w-20 text-2xl" : "h-10 w-10 text-sm";
  if (person.img) {
    return (
      <Image
        src={person.img}
        alt=""
        width={large ? 80 : 40}
        height={large ? 80 : 40}
        className={`${size} shrink-0 rounded-full object-cover`}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={`${hueOf(person.name + person.surname)} ${size} inline-flex shrink-0 items-center justify-center rounded-full bg-hue font-semibold uppercase text-white`}
    >
      {person.name.trim().charAt(0)}
      {person.surname.trim().charAt(0)}
    </span>
  );
}

export default Avatar;
