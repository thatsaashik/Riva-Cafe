import React from "react";
import RivaLogo from "./RivaLogo";

export default function Loader({ subtitle = "Preparing your counter..." }) {
  return (
    <div className="riva-loader-screen">
      <div className="riva-loader-card animate-pop">
        <div className="riva-logo-emblem">
          <div className="riva-ring" />
          <div className="riva-ring riva-ring-2" />
          <div className="riva-cup-circle">
            <RivaLogo size={62} />
          </div>
        </div>
        <h1 className="riva-loader-title">
          Riva <span>Cafe</span>
        </h1>
        <p className="riva-loader-sub">{subtitle}</p>
        <div className="riva-loader-bar">
          <div className="riva-loader-bar-fill" />
        </div>
      </div>
    </div>
  );
}
