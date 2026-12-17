import styles from "./Shimmer.module.css";

export function Shimmer({ className, width }: { className?: string; width?: string }) {
  return <span className={className ? `${styles.bar} ${className}` : styles.bar} style={width ? { width } : undefined} aria-hidden="true" />;
}

export const shimmerClass = styles;
