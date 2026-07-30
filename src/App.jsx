import { useEffect, useRef } from "react";
import { createSatelliteScene } from "./scene/createSatelliteScene.js";
import "./App.css";

export default function App() {
  const mountRef = useRef(null);

  useEffect(() => {
    if (!mountRef.current) return undefined;
    return createSatelliteScene(mountRef.current);
  }, []);

  return (
    <main
      ref={mountRef}
      className="satellite-scene"
      aria-label="Interactive satellite orbiting directly above Earth"
    />
  );
}
