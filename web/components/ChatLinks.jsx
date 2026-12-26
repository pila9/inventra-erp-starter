"use client";

import { Facebook, MessageCircle, Send } from "lucide-react";

const channels = [
  ["telegram", "Telegram", Send],
  ["whatsapp", "WhatsApp", MessageCircle],
  ["facebook", "Facebook", Facebook],
];

export const chatChannels = (business) => channels.filter(([key]) => business?.[key]);

/** Buttons that open a chat with the shop. Shows only the ones set in Settings. */
export function ChatLinks({ business }) {
  const available = chatChannels(business);
  if (!available.length) return null;
  return (
    <ul className="chat-links">
      {available.map(([key, label, Icon]) => (
        <li key={key}>
          <a className={`chat-link ${key}`} href={business[key]} target="_blank" rel="noopener noreferrer">
            <Icon size={18} aria-hidden="true" /> {label}
          </a>
        </li>
      ))}
    </ul>
  );
}
