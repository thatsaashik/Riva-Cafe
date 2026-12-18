import React from "react";

export default function RivaLogo({ size = 38, className = "" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Riva Cafe Logo"
    >
      <defs>
        <linearGradient id="rivaBg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E11D48" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="18" fill="url(#rivaBg)" />
      {/* Steam wisps */}
      <path
        d="M24 19C24 16 26.5 15 26.5 12.5"
        stroke="#FEF3C7"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path
        d="M32 18C32 14.5 34.5 13.5 34.5 11"
        stroke="#FEF3C7"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path
        d="M40 19C40 16 42.5 15 42.5 12.5"
        stroke="#FEF3C7"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      {/* Coffee cup body */}
      <path
        d="M17 26H45V37C45 44.732 38.732 51 31 51C23.268 51 17 44.732 17 37V26Z"
        fill="#FFFFFF"
      />
      {/* Cup handle */}
      <path
        d="M45 29H48.5C51.538 29 54 31.462 54 34.5C54 37.538 51.538 40 48.5 40H45"
        stroke="#FFFFFF"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      {/* R monogram inside cup */}
      <path
        d="M26.5 44V32H32C34.2 32 35.8 33.4 35.8 35.5C35.8 37.2 34.7 38.5 33 38.9L36.2 44M26.5 38.8H32"
        stroke="#E11D48"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Saucer */}
      <path
        d="M14 54.5H48"
        stroke="#FEF3C7"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}
