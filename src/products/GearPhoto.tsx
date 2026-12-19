import { Icon } from "@/components/Icon";
import type { IconName } from "@/components/icons";
import styles from "./GearPhoto.module.css";

type Props = { kind: string; label: string };

const icons: Record<string, IconName> = {
  backpacks: "backpack",
  tents: "tent",
  sleeping: "sleeping-bag",
  footwear: "boot",
  jackets: "down-jacket",
  poles: "trekking-pole",
};

/** Category glyph until a real 1:1 photo exists. The parent frame stays square. */
export function GearPhoto({ kind, label }: Props) {
  return (
    <span className={styles.standIn} role="img" aria-label={label}>
      <Icon name={icons[kind] ?? "backpack"} size={48} />
    </span>
  );
}
