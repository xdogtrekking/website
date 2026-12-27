"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { type BookingOffer, type BookingStatus, type BookingType } from "@/lib/bookings";
import { Icon } from "@/components/Icon";
import { STATUS_ICONS } from "./statusFlow";
import styles from "./CustomerBooking.module.css";

const OFFLINE_PATH: BookingStatus[] = ["pending", "confirmed", "delivered", "returned", "completed"];
const ONLINE_PATH: BookingStatus[] = ["requested", "pending", "confirmed", "delivered", "returned", "completed"];
const BUY_OFFLINE_PATH: BookingStatus[] = ["pending", "confirmed", "delivered", "completed"];
const BUY_ONLINE_PATH: BookingStatus[] = ["requested", "pending", "confirmed", "delivered", "completed"];

function fulfillmentPath(type: BookingType, offer: BookingOffer): BookingStatus[] {
  if (offer === "buy") return type === "online" ? BUY_ONLINE_PATH : BUY_OFFLINE_PATH;
  return type === "online" ? ONLINE_PATH : OFFLINE_PATH;
}

/** Same trail as admin. Cancelled is the current crumb only. Buy never shows returned. */
export function statusSteps(
  type: BookingType,
  status: BookingStatus,
  paid = true,
  offer: BookingOffer = "rent",
): BookingStatus[] {
  if (status === "cancelled") {
    if (type === "online") return paid ? ["requested", "pending", "confirmed", "cancelled"] : ["requested", "pending", "cancelled"];
    return paid ? ["pending", "confirmed", "cancelled"] : ["pending", "cancelled"];
  }
  return fulfillmentPath(type, offer);
}

export type CrumbPlace = "only" | "start" | "mid" | "end";

function crumbOutlinePath(place: CrumbPlace, width: number, height: number, radius: number): string {
  const notch = 12;
  const s = 0.75;
  const l = s;
  const t = s;
  const r = width - s;
  const b = height - s;
  const mid = height / 2;
  const rad = Math.max(0, Math.min(radius - s, (b - t) / 2));
  const arc = (x: number, y: number) => `A ${rad} ${rad} 0 0 1 ${x} ${y}`;
  const leftRound = `H ${l + rad} ${arc(l, b - rad)} V ${t + rad} ${arc(l + rad, t)}`;
  const rightRound = () => `H ${r - rad} ${arc(r, t + rad)} V ${b - rad} ${arc(r - rad, b)}`;
  if (place === "only") return `M ${l + rad} ${t} ${rightRound()} ${leftRound} Z`;
  if (place === "start") return `M ${l + rad} ${t} H ${r - notch} L ${r} ${mid} L ${r - notch} ${b} ${leftRound} Z`;
  if (place === "end") return `M ${l} ${t} ${rightRound()} H ${l} L ${l + notch} ${mid} Z`;
  return `M ${l} ${t} H ${r - notch} L ${r} ${mid} L ${r - notch} ${b} H ${l} L ${l + notch} ${mid} Z`;
}

function CrumbOutline({ place }: { place: CrumbPlace }) {
  const ref = useRef<SVGSVGElement>(null);
  const [box, setBox] = useState({ w: 0, h: 48, r: 0 });

  useEffect(() => {
    const host = ref.current?.parentElement;
    if (!host) return;
    const read = () => {
      const label =
        host.querySelector<HTMLElement>("[data-crumb-label]") ?? host.querySelector<HTMLElement>(`.${styles.crumbLabel}`);
      const css = label ? getComputedStyle(label) : null;
      const corners = css
        ? [css.borderTopLeftRadius, css.borderTopRightRadius, css.borderBottomRightRadius, css.borderBottomLeftRadius]
        : [];
      const r = Math.max(0, ...corners.map((value) => parseFloat(value) || 0));
      setBox({ w: host.clientWidth, h: host.clientHeight, r });
    };
    read();
    const observer = new ResizeObserver(read);
    observer.observe(host);
    return () => observer.disconnect();
  }, []);

  if (box.w < 8) return <svg ref={ref} className={styles.crumbOutline} aria-hidden="true" />;
  return (
    <svg ref={ref} className={styles.crumbOutline} viewBox={`0 0 ${box.w} ${box.h}`} aria-hidden="true">
      <path
        d={crumbOutlinePath(place, box.w, box.h, box.r)}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

function statusesHref(status: BookingStatus, type: BookingType, offer: BookingOffer): string {
  const params = new URLSearchParams({ status, type, offer });
  return `/bookings/statuses/?${params.toString()}`;
}

/** Read-only status trail. Smooth-scrolls the active crumb, including completed on a phone. */
export function CustomerBookingStatus({
  type,
  status,
  paid = true,
  offer = "rent",
}: {
  type: BookingType;
  status: BookingStatus;
  paid?: boolean;
  offer?: BookingOffer;
}) {
  const steps = statusSteps(type, status, paid, offer);
  const navRef = useRef<HTMLElement>(null);
  const flowRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const nav = navRef.current;
    const flow = flowRef.current;
    if (!nav || !flow) return;
    const active = flow.querySelector<HTMLElement>(`li[data-status="${status}"][data-current="true"]`);
    if (!active) return;
    const reveal = () => {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const navBox = nav.getBoundingClientRect();
      const activeBox = active.getBoundingClientRect();
      const left = nav.scrollLeft + (activeBox.left - navBox.left) - (nav.clientWidth - activeBox.width) / 2;
      const max = Math.max(0, nav.scrollWidth - nav.clientWidth);
      nav.scrollTo({ left: Math.min(max, Math.max(0, left)), behavior: reduce ? "auto" : "smooth" });
    };
    reveal();
    const frame = requestAnimationFrame(reveal);
    return () => cancelAnimationFrame(frame);
  }, [status, type, paid]);

  return (
    <div className={styles.statusTrack} id="status">
      <nav ref={navRef} aria-label="Booking status">
        <div ref={flowRef} className={styles.crumbFlow}>
          <ol className={styles.breadcrumb}>
            {steps.map((step, index) => {
              const current = step === status;
              const place = steps.length === 1 ? "only" : index === 0 ? "start" : index === steps.length - 1 ? "end" : "mid";
              return (
                <li
                  key={step}
                  className={styles.crumb}
                  data-status={step}
                  data-current={current ? "true" : "false"}
                  data-place={place}
                >
                  {current ? <CrumbOutline place={place} /> : null}
                  <span className={styles.crumbShape}>
                    <span data-crumb-label className={styles.crumbLabel} aria-current={current ? "step" : undefined}>
                      <Icon name={STATUS_ICONS[step]} size={16} />
                      <span>{step}</span>
                    </span>
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      </nav>
      <Link className={styles.statusDetails} href={statusesHref(status, type, offer)}>
        status details
      </Link>
    </div>
  );
}
