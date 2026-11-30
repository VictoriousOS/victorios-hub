import type { IconType } from "react-icons";
import {
  FaAndroid, FaBoxOpen, FaChartLine, FaCloud, FaCompactDisc, FaCube, FaDesktop, FaFileWord,
  FaGamepad, FaGauge, FaGlobe, FaHeadset, FaKeyboard, FaLayerGroup, FaLightbulb, FaMicrochip,
  FaPuzzlePiece, FaRocket, FaRotate, FaServer, FaShieldHalved, FaSliders, FaSteam, FaToolbox,
  FaVideo, FaWandMagicSparkles, FaWineGlass,
} from "react-icons/fa6";

// Group and feature icons. Brand marks are used only to name a third-party app (Steam,
// Android); nothing here is a Microsoft logo.
export const groupIcons: Record<string, IconType> = {
  all: FaLayerGroup,
  recommended: FaShieldHalved,
  games: FaGamepad,
  controllers: FaHeadset,
  windows: FaDesktop,
  android: FaAndroid,
  tools: FaToolbox,
};

export const featureIcons: Record<string, IconType> = {
  drivers: FaMicrochip,
  codecs: FaCompactDisc,
  "auto-updates": FaRotate,
  steam: FaSteam,
  "gaming-tools": FaGauge,
  lutris: FaLayerGroup,
  heroic: FaRocket,
  protonup: FaWandMagicSparkles,
  obs: FaVideo,
  xpadneo: FaGamepad,
  xone: FaGamepad,
  "input-remapper": FaKeyboard,
  openrgb: FaLightbulb,
  openrazer: FaSliders,
  wine: FaWineGlass,
  bottles: FaBoxOpen,
  edge: FaGlobe,
  onlyoffice: FaFileWord,
  onedrive: FaCloud,
  waydroid: FaAndroid,
  containers: FaCube,
  "virtual-machines": FaServer,
  "app-tools": FaPuzzlePiece,
  "mission-center": FaChartLine,
  hardinfo: FaMicrochip,
};

export const fallbackIcon = FaPuzzlePiece;
