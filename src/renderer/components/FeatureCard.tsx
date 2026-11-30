import { Badge, Box, Flex, HStack, Switch, Text } from "@chakra-ui/react";
import { AnimatePresence, motion, useMotionTemplate, useMotionValue } from "framer-motion";
import type { Feature } from "../../shared/types";
import { featureIcons, fallbackIcon } from "../icons";
import { Components } from "./Components";
import { t } from "../i18n";

// each group its own corner of the sky
const groupGradients: Record<string, [string, string]> = {
  recommended: ["#f5c66b", "#f59e0b"],   // starlight
  games: ["#8b5cf6", "#ec4899"],         // nebula
  controllers: ["#f97316", "#e11d48"],   // red giant
  windows: ["#38bdf8", "#6366f1"],       // comet
  android: ["#2dd4bf", "#22c55e"],       // aurora
  tools: ["#818cf8", "#475569"],         // twilight
};

interface Props {
  feature: Feature;
  needsNames: string[];  // names of the features it turns on too
  wanted: boolean;     // what the switch shows
  current: boolean;    // what the system has (or has queued)
  index: number;
  onToggle(on: boolean): void;
  advanced: boolean;
  partsWanted: Record<string, boolean>;          // advanced mode: parts switched by hand
  onTogglePart(componentId: string, on: boolean): void;
  partsChanging: boolean;                        // some parts differ from the system
}

export function FeatureCard({ feature: f, needsNames, wanted, current, index, onToggle, advanced, partsWanted,
                             onTogglePart, partsChanging }: Props) {
  const Icon = featureIcons[f.id] ?? fallbackIcon;
  const [from, to] = groupGradients[f.group] ?? ["#818cf8", "#8b5cf6"];
  const locked = current && !f.removable;
  const changing = wanted !== current || partsChanging;
  // a soft spotlight that follows the pointer across the card
  const mx = useMotionValue(-200);
  const my = useMotionValue(-200);
  const spotlight = useMotionTemplate`radial-gradient(260px circle at ${mx}px ${my}px, ${from}22, transparent 70%)`;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 24, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.92, transition: { duration: 0.15 } }}
      transition={{ delay: Math.min(index, 12) * 0.035, type: "spring", stiffness: 300, damping: 26 }}
      whileHover={{ y: -4 }}
      onMouseMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        mx.set(e.clientX - r.left);
        my.set(e.clientY - r.top);
      }}
      onMouseLeave={() => { mx.set(-200); my.set(-200); }}
      style={{ position: "relative" }}
    >
      {/* glow behind a card whose switch differs from the system */}
      <AnimatePresence>
        {changing && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: [0.5, 0.9, 0.5] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 2.2, repeat: Infinity }}
            style={{
              position: "absolute", inset: -2, borderRadius: 18, filter: "blur(10px)",
              background: wanted ? `linear-gradient(135deg, ${from}, ${to})` : "linear-gradient(135deg,#f97316,#ef4444)",
            }}
          />
        )}
      </AnimatePresence>
      <Box position="relative" h="full" rounded="2xl" bg="glass" backdropFilter="blur(20px)" borderWidth="1px"
           borderColor={changing ? "transparent" : "glassBorder"} overflow="hidden" shadow="sm"
           cursor={locked ? "default" : "pointer"} onClick={() => !locked && onToggle(!wanted)}>
        <motion.div style={{ position: "absolute", inset: 0, background: spotlight, pointerEvents: "none" }} />
        <Flex position="relative" direction="column" gap="3" p="4" h="full">
          <Flex align="flex-start" gap="3">
            <motion.div whileHover={{ rotate: [0, -8, 8, 0] }} transition={{ duration: 0.5 }}>
              <Box w="11" h="11" rounded="xl" display="grid" placeItems="center" color="white" shadow="md"
                   style={{ background: `linear-gradient(135deg, ${from}, ${to})` }}>
                <Icon size={20} />
              </Box>
            </motion.div>
            <Box flex="1" minW="0">
              <Text fontWeight="semibold" lineHeight="1.25">{f.name}</Text>
              <HStack gap="1.5" mt="1" wrap="wrap">
                <StatusBadge feature={f} wanted={wanted} current={current} />
              </HStack>
            </Box>
            <Box onClick={(e) => e.stopPropagation()}>
              <Switch.Root
                checked={wanted}
                disabled={locked}
                onCheckedChange={(d) => onToggle(d.checked)}
                colorPalette={wanted && !current ? "green" : "purple"}
                size="md"
                aria-label={`${f.name}: ${wanted ? "on" : "off"}`}
              >
                <Switch.HiddenInput />
                <Switch.Control>
                  <Switch.Thumb />
                </Switch.Control>
              </Switch.Root>
            </Box>
          </Flex>
          <Text fontSize="sm" color="fg.muted" lineHeight="1.5">{f.description}</Text>
          {needsNames.length > 0 && (
            <Text fontSize="xs" color="fg.subtle">{t("alsoTurnsOn", { names: needsNames.join(", ") })}</Text>
          )}
          <AnimatePresence>
            {advanced && f.components.length > 0 && (
              <Components feature={f} wanted={partsWanted} onToggle={onTogglePart} />
            )}
          </AnimatePresence>
        </Flex>
      </Box>
    </motion.div>
  );
}

function StatusBadge({ feature: f, wanted, current }: { feature: Feature; wanted: boolean; current: boolean }) {
  let label: string | null = null;
  let palette = "gray";
  if (wanted && !current) { label = t("willBeAdded"); palette = "green"; }
  else if (!wanted && current) { label = t("willBeRemoved"); palette = "orange"; }
  else if (f.pending === "on") { label = t("waitingInternet"); palette = "yellow"; }
  else if (f.status === "on") { label = f.removable ? t("installed") : t("installedAlwaysOn"); palette = "blue"; }
  else if (f.status === "partial") { label = t("partlyInstalled"); palette = "yellow"; }
  return (
    <AnimatePresence mode="popLayout">
      {label && (
        <motion.span key={label} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 6 }}>
          <Badge colorPalette={palette} variant="subtle" size="sm" rounded="full">{label}</Badge>
        </motion.span>
      )}
      {f.restart && wanted && !current && (
        <motion.span key="restart" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <Badge colorPalette="purple" variant="subtle" size="sm" rounded="full">{t("restartNeeded")}</Badge>
        </motion.span>
      )}
    </AnimatePresence>
  );
}
