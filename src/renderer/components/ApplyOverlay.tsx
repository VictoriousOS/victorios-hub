import { Box, Button, Flex, Heading, Spinner, Text, VStack } from "@chakra-ui/react";
import { AnimatePresence, motion } from "framer-motion";
import { FaCheck, FaClock, FaPowerOff, FaTriangleExclamation, FaXmark } from "react-icons/fa6";
import type { ApplyResult, Feature, Progress } from "../../shared/types";
import { t } from "../i18n";

export interface ApplyState {
  changes: string[];                       // "id" / "-id" / "id@part+part"
  log: string[];                           // every output line (shown in advanced mode)
  progress: Record<string, Progress>;
  result: ApplyResult | null;
}

interface Props {
  state: ApplyState | null;
  advanced?: boolean;
  features: Record<string, Feature>;
  onClose(): void;
  onRestart(): void;
}

const R = 54;
const CIRC = 2 * Math.PI * R;

/** The feature id of a change token. */
export const changeId = (c: string) => c.replace(/^-/, "").split("@")[0];
const changeParts = (c: string) => c.split("@")[1]?.split("+").length ?? 0;

export function ApplyOverlay({ state, features, onClose, onRestart, advanced = false }: Props) {
  return (
    <AnimatePresence>
      {state && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          style={{ position: "absolute", inset: 0, zIndex: 20, display: "grid", placeItems: "center" }}
        >
          <Box position="absolute" inset="0" bg="rgba(4,5,15,0.6)" backdropFilter="blur(14px)" />
          <motion.div
            initial={{ scale: 0.9, y: 30, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 24 }}
            style={{ position: "relative", width: advanced ? "min(760px, 94vw)" : "min(560px, 92vw)" }}
          >
            <Box rounded="3xl" bg="glass" backdropFilter="blur(30px) saturate(1.5)" borderWidth="1px"
                 borderColor="glassBorder" shadow="2xl" p="8">
              {state.result ? <Finished state={state} features={features} onClose={onClose} onRestart={onRestart} />
                            : <Working state={state} features={features} />}
              {advanced && <LogConsole lines={state.log} />}
            </Box>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function overall(state: ApplyState) {
  const ids = state.changes.map(changeId);
  const sum = ids.reduce((s, id) => s + Math.max(0, state.progress[id]?.percent ?? 0), 0);
  return ids.length ? Math.round(sum / ids.length) : 0;
}

function Working({ state, features }: { state: ApplyState; features: Record<string, Feature> }) {
  const pct = overall(state);
  const started = Object.keys(state.progress).length > 0;
  const currentId = state.changes.map(changeId).find((id) => {
    const p = state.progress[id];
    return p && p.percent >= 0 && p.percent < 100;
  });
  const current = currentId ? state.progress[currentId] : null;
  return (
    <VStack gap="6">
      <Box position="relative" w="140px" h="140px">
        <svg width="140" height="140" viewBox="0 0 140 140" style={{ transform: "rotate(-90deg)" }}>
          <defs>
            <linearGradient id="ring" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#f5c66b" />
              <stop offset="100%" stopColor="#8b5cf6" />
            </linearGradient>
          </defs>
          <circle cx="70" cy="70" r={R} fill="none" stroke="currentColor" strokeOpacity="0.1" strokeWidth="10" />
          <motion.circle
            cx="70" cy="70" r={R} fill="none" stroke="url(#ring)" strokeWidth="10" strokeLinecap="round"
            strokeDasharray={CIRC}
            animate={{ strokeDashoffset: CIRC * (1 - (started ? pct : 4) / 100) }}
            transition={{ type: "spring", stiffness: 60, damping: 18 }}
          />
        </svg>
        {/* a planet in orbit around the progress */}
        <motion.div
          style={{ position: "absolute", inset: 0 }}
          animate={{ rotate: 360 }}
          transition={{ duration: 2.4, repeat: Infinity, ease: "linear" }}
        >
          <Box position="absolute" top="3px" left="50%" w="3.5" h="3.5" ml="-1.75" rounded="full"
               style={{ background: "radial-gradient(circle at 35% 30%, #c7d2fe, #6366f1)" }}
               boxShadow="0 0 14px 4px rgba(129,140,248,0.7)" />
        </motion.div>
        <Flex position="absolute" inset="0" align="center" justify="center" direction="column">
          <Text fontSize="3xl" fontWeight="bold" fontVariantNumeric="tabular-nums">{started ? `${pct}%` : "…"}</Text>
        </Flex>
      </Box>
      <VStack gap="1">
        <Heading size="md" textAlign="center">{t("pleaseWait", { name: "VictoriOS" })}</Heading>
        <Text fontSize="sm" color="fg.muted" textAlign="center" minH="5">
          {!started ? t("waitingPermission") :
            current ? `${features[current.id]?.name ?? current.id}: ${current.text}` : t("finishing")}
        </Text>
      </VStack>
      <ChangeList state={state} features={features} />
    </VStack>
  );
}

function ChangeList({ state, features }: { state: ApplyState; features: Record<string, Feature> }) {
  return (
    <VStack align="stretch" gap="1.5" w="full" maxH="220px" overflowY="auto">
      {state.changes.map((c, i) => {
        const id = changeId(c);
        const parts = changeParts(c);
        const p = state.progress[id];
        const failed = state.result?.failed.some((f) => f.id === id) || (p && p.percent < 0);
        const queued = state.result?.queued.includes(id);
        const done = !failed && !queued && (p?.percent === 100 || (state.result?.ok ?? false));
        return (
          <motion.div key={c} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}>
            <Flex align="center" gap="3" px="3" py="2" rounded="lg" bg="bg.muted/40">
              <Box w="5" display="grid" placeItems="center">
                {failed ? <Box color="red.500"><FaXmark /></Box> :
                  queued ? <Box color="yellow.500"><FaClock /></Box> :
                  done ? (
                    <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 14 }}>
                      <Box color="green.500"><FaCheck /></Box>
                    </motion.div>
                  ) : p ? <Spinner size="xs" color="accent" /> : <Box w="2" h="2" rounded="full" bg="fg.subtle" />}
              </Box>
              <Text fontSize="sm" flex="1">
                {features[id]?.name ?? id}
                {parts > 0 && <Text as="span" color="fg.subtle" fontSize="xs"> · {t("partsCount", { n: parts })}</Text>}
              </Text>
              <Text fontSize="xs" color="fg.muted">{c.startsWith("-") ? t("remove") : t("add")}</Text>
            </Flex>
          </motion.div>
        );
      })}
    </VStack>
  );
}

function Burst() {
  // a supernova: stars flying out from the check mark
  const colors = ["#fff3c4", "#f5c66b", "#c7d2fe", "#8b5cf6", "#38bdf8", "#ffffff"];
  return (
    <Box position="absolute" left="50%" top="50%" pointerEvents="none">
      {Array.from({ length: 18 }, (_, i) => {
        const a = (i / 18) * Math.PI * 2;
        const d = 70 + (i % 3) * 18;
        return (
          <motion.div
            key={i}
            initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
            animate={{ x: Math.cos(a) * d, y: Math.sin(a) * d, opacity: 0, scale: 0.3 }}
            transition={{ duration: 0.9, ease: "easeOut", delay: 0.15 }}
            style={{ position: "absolute", width: 6, height: 6, marginLeft: -3, marginTop: -3, borderRadius: 3,
                     background: colors[i % colors.length], boxShadow: "0 0 10px 2px " + colors[i % colors.length] }}
          />
        );
      })}
    </Box>
  );
}

function Finished({ state, features, onClose, onRestart }: Props & { state: ApplyState }) {
  const r = state.result!;
  const restart = r.ok && state.changes.some((c) => !c.startsWith("-") && features[changeId(c)]?.restart && !r.queued.includes(changeId(c)));
  const bad = r.failed.length > 0;
  return (
    <VStack gap="5">
      <Box position="relative" w="20" h="20">
        {!bad && <Burst />}
        <motion.div initial={{ scale: 0, rotate: -45 }} animate={{ scale: 1, rotate: 0 }}
                    transition={{ type: "spring", stiffness: 300, damping: 12 }}>
          <Box w="20" h="20" rounded="full" display="grid" placeItems="center" color="white" fontSize="3xl" shadow="xl"
               style={{ background: bad ? "linear-gradient(135deg,#f97316,#e11d48)"
                                        : "radial-gradient(circle at 35% 30%, #fff3c4, #f5c66b 45%, #b7791f)",
                        boxShadow: bad ? undefined : "0 0 40px 8px rgba(245,198,107,0.45)" }}>
            {bad ? <FaTriangleExclamation /> : <FaCheck />}
          </Box>
        </motion.div>
      </Box>
      <VStack gap="1">
        <Heading size="lg" textAlign="center">
          {bad ? t("someFailed") : t("completed", { name: "VictoriOS" })}
        </Heading>
        {restart && <Text color="fg.muted" textAlign="center">{t("restartToFinish")}</Text>}
        {r.queued.length > 0 && (
          <Text color="fg.muted" textAlign="center">
            {r.queued.length === 1 ? t("queuedOne") : t("queuedMany", { n: r.queued.length })}
          </Text>
        )}
      </VStack>
      {(bad || r.queued.length > 0) && <ChangeList state={state} features={features} />}
      {bad && (
        <Box w="full" fontSize="xs" color="fg.muted" maxH="80px" overflowY="auto">
          {r.failed.map((f, i) => <Text key={i}>{features[f.id]?.name ?? "VictoriOS"}: {f.text}</Text>)}
        </Box>
      )}
      <Flex gap="3">
        {restart ? (
          <>
            <Button variant="outline" rounded="full" onClick={onClose}>{t("dontRestart")}</Button>
            <Button rounded="full" colorPalette="blue" onClick={onRestart}><FaPowerOff /> {t("restartNow")}</Button>
          </>
        ) : (
          <Button rounded="full" colorPalette="blue" px="8" onClick={onClose}>{t("done")}</Button>
        )}
      </Flex>
    </VStack>
  );
}

/** Advanced mode: the raw output of apt, flatpak, DKMS and the setup scripts, as it happens. */
function LogConsole({ lines }: { lines: string[] }) {
  return (
    <Box mt="5" rounded="lg" bg="rgba(0,0,0,0.45)" borderWidth="1px" borderColor="glassBorder" p="3" maxH="200px"
         overflowY="auto" fontFamily="mono" fontSize="2xs" color="#b9c6ff" whiteSpace="pre-wrap"
         ref={(el: HTMLDivElement | null) => { if (el) el.scrollTop = el.scrollHeight; }}>
      <Text fontSize="2xs" color="fg.subtle" mb="1">{t("log")}</Text>
      {lines.length === 0 ? "…" : lines.slice(-400).join("\n")}
    </Box>
  );
}
