import { Box, Button, Flex, Heading, Input, SimpleGrid, Spinner, Text } from "@chakra-ui/react";
import { AnimatePresence, motion } from "framer-motion";
import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import { FaArrowUpRightFromSquare, FaMagnifyingGlass, FaTriangleExclamation } from "react-icons/fa6";
import type { ApplyResult, Catalog, Feature } from "../shared/types";
import { AboutView } from "./components/AboutView";
import { ApplyOverlay, type ApplyState } from "./components/ApplyOverlay";
import { QueueView } from "./components/QueueView";
import { ChangesBar } from "./components/ChangesBar";
import { FeatureCard } from "./components/FeatureCard";
import { Sidebar } from "./components/Sidebar";
import { Starfield } from "./components/Starfield";
import { ThemesView } from "./components/ThemesView";
import { hub } from "./hub";
import { t, type Key } from "./i18n";

/** What the system has: on, or queued to be turned on. */
const isOn = (f: Feature) => (f.pending ? f.pending === "on" : f.status === "on");

export default function App() {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [group, setGroup] = useState(hub.page || (hub.welcome ? "recommended" : "all"));
  const [query, setQuery] = useState("");
  const [wanted, setWanted] = useState<Record<string, boolean>>({});
  const [applying, setApplying] = useState<ApplyState | null>(null);
  // advanced mode: each feature's parts, the queue and the live log (remembered per person)
  const [advanced, setAdvancedState] = useState(() => {
    if (hub.advanced) return true;
    try { return localStorage.getItem("victorios-hub-advanced") === "1"; } catch { return false; }
  });
  const setAdvanced = (on: boolean) => {
    setAdvancedState(on);
    try { localStorage.setItem("victorios-hub-advanced", on ? "1" : "0"); } catch { /* not kept */ }
    if (!on && group === "queue") setGroup("all");
  };
  // parts switched by hand in advanced mode: {feature: {part: on}}
  const [partsWanted, setPartsWanted] = useState<Record<string, Record<string, boolean>>>({});

  const load = useCallback(async () => {
    try {
      const all = await hub.list();
      // features for hardware this computer doesn't have (e.g. NVIDIA) aren't offered
      const c = { ...all, features: all.features.filter((f) => f.available !== false) };
      setCatalog(c);
      setWanted(Object.fromEntries(c.features.map((f) => [f.id, isOn(f)])));
      setPartsWanted({});
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, []);
  useEffect(() => { void load(); }, [load]);

  // the screenshot test: report "ready" once the entrance animations have settled
  useEffect(() => {
    if (hub.screenshot && catalog) {
      const timer = setTimeout(() => hub.ready(), 2600);
      return () => clearTimeout(timer);
    }
  }, [catalog]);

  const byId = useMemo(() => Object.fromEntries((catalog?.features ?? []).map((f) => [f.id, f])), [catalog]);

  /** Switch a feature, with what it needs (on) or what needs it (off), like the backend does. */
  const toggle = (id: string, on: boolean) => {
    setPartsWanted((pw) => { const next = { ...pw }; delete next[id]; return next; });
    setWanted((w) => {
      const next = { ...w };
      const visit = (fid: string) => {
        if (next[fid] === on) return;
        next[fid] = on;
        if (on) (byId[fid]?.needs ?? []).forEach(visit);
        else (catalog?.features ?? []).filter((f) => f.needs?.includes(fid)).forEach((f) => visit(f.id));
      };
      next[id] = !on;          // so visit() runs for the feature itself
      visit(id);
      return next;
    });
  };
  const togglePart = (fid: string, cid: string, on: boolean) =>
    setPartsWanted((pw) => ({ ...pw, [fid]: { ...(pw[fid] ?? {}), [cid]: on } }));

  /** Changes as victorios-features tokens: "id", "-id", and in advanced mode "id@part+part". */
  const changes = useMemo(() => {
    const add: string[] = [], remove: string[] = [];
    for (const f of catalog?.features ?? []) {
      const parts = partsWanted[f.id];
      if (parts && Object.keys(parts).length) {
        const on = f.components.filter((c) => parts[c.id] === true && c.status === "off").map((c) => c.id);
        const off = f.components.filter((c) => parts[c.id] === false && c.status === "on" && c.ours).map((c) => c.id);
        if (on.length) add.push(`${f.id}@${on.join("+")}`);
        if (off.length) remove.push(`-${f.id}@${off.join("+")}`);
        continue;
      }
      if (wanted[f.id] && !isOn(f)) add.push(f.id);
      // a partly installed feature shows as off; switching it on completes it
      if (!wanted[f.id] && isOn(f)) remove.push(`-${f.id}`);
    }
    return { add, remove };
  }, [catalog, wanted, partsWanted]);

  const groups = useMemo(() => {
    if (!catalog) return [];
    const count = (id: string) => catalog.features.filter((f) => id === "all" || f.group === id);
    return [{ id: "all", name: t("allFeatures"), description: t("allFeaturesDescription") }, ...catalog.groups]
      .map((g) => ({ ...g, count: count(g.id).length, on: count(g.id).filter(isOn).length }))
      .filter((g) => g.count > 0)
      .concat([{ id: "themes", name: t("themes"), description: t("themesDescription"), count: 0, on: 0 }])
      .concat([{ id: "about", name: t("about"), description: t("aboutDescription"), count: 0, on: 0 }])
      .concat(advanced ? [{ id: "queue", name: t("queue"), description: t("queueDescription"),
                            count: catalog.queue?.length ?? 0, on: catalog.queue?.length ?? 0 }] : []);
  }, [catalog, advanced]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (catalog?.features ?? []).filter((f) =>
      q ? `${f.name} ${f.description} ${f.group_name}`.toLowerCase().includes(q) : group === "all" || f.group === group);
  }, [catalog, group, query]);
  const currentGroup = groups.find((g) => g.id === group);

  /** Run changes with the progress window (and the log in advanced mode). */
  const run = async (list: string[], go: () => Promise<ApplyResult>) => {
    setApplying({ changes: list, progress: {}, result: null, log: [] });
    const offProgress = hub.onProgress((p) =>
      setApplying((s) => (s ? { ...s, progress: { ...s.progress, [p.id]: p } } : s)));
    const offLog = hub.onLog((line) => setApplying((s) => (s ? { ...s, log: [...s.log, line] } : s)));
    const result = await go();
    offProgress();
    offLog();
    if (result.cancelled) {
      setApplying(null);
      return;
    }
    setApplying((s) => (s ? { ...s, result } : s));
    await load();
  };
  const apply = () => {
    const list = [...changes.add, ...changes.remove];
    return run(list, () => hub.apply(list));
  };
  const retryQueue = () => run(catalog?.queue ?? [], () => hub.retryQueue());
  const unqueue = async (id: string) => {
    try { await hub.unqueue(id); } finally { await load(); }
  };

  return (
    <Flex h="100vh" position="relative" overflow="hidden">
      <Starfield />
      {catalog && <Sidebar groups={groups} current={query ? "" : group} onSelect={(id) => { setQuery(""); setGroup(id); }}
                           advanced={advanced} onAdvanced={setAdvanced} />}
      <Flex direction="column" flex="1" minW="0" position="relative" zIndex={1}>
        <Header welcome={hub.welcome} title={query ? t("resultsFor", { q: query }) : currentGroup?.name}
                subtitle={query ? t("found", { n: visible.length }) : currentGroup?.description}
                action={!query && group === "apps" ? (
                  <Button size="xs" variant="outline" rounded="full" borderColor="glassBorder" onClick={() => hub.openDiscover()}>
                    {t("moreApps")} <FaArrowUpRightFromSquare />
                  </Button>
                ) : null}
                query={query} onQuery={setQuery} />
        <Box flex="1" overflowY="auto" px="8" pb="32" pt="2">
          {hub.welcome && group !== "themes" && group !== "about" && !query && catalog && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}>
              <Flex align="center" gap="3" mb="5" px="4" py="3" rounded="xl" bg="glass" borderWidth="1px"
                    borderColor="glassBorder" backdropFilter="blur(20px)" wrap="wrap">
                <Text fontSize="sm" flex="1">{t("welcomeThemes")}</Text>
                <Button size="xs" rounded="full" variant="outline" borderColor="glassBorder"
                        onClick={() => setGroup("themes")}>{t("seeThemes")}</Button>
              </Flex>
            </motion.div>
          )}
          {group === "themes" && !query ? <ThemesView /> :
           group === "about" && !query ? <AboutView /> :
           group === "queue" && !query && catalog ? (
             <QueueView queue={catalog.queue ?? []} features={byId} onRetry={retryQueue} onRemove={unqueue} />
           ) :
           error ? <ErrorState error={error} onRetry={load} /> : !catalog ? <Loading /> : (
            <SimpleGrid minChildWidth="300px" gap="5">
              <AnimatePresence mode="popLayout">
                {visible.map((f, i) => (
                  <FeatureCard key={f.id} feature={f} index={i} current={isOn(f)} wanted={!!wanted[f.id]}
                               needsNames={(f.needs ?? []).map((n) => byId[n]?.name ?? n)}
                               onToggle={(on) => toggle(f.id, on)}
                               advanced={advanced} partsWanted={partsWanted[f.id] ?? {}}
                               onTogglePart={(cid, on) => togglePart(f.id, cid, on)}
                               partsChanging={[...changes.add, ...changes.remove].some((c) => c.replace(/^-/, "").startsWith(`${f.id}@`))} />
                ))}
              </AnimatePresence>
            </SimpleGrid>
          )}
          {catalog && visible.length === 0 && !["themes", "queue", "about"].includes(group) && (
            <Text color="fg.muted" textAlign="center" mt="16">{t("nothingFound", { q: query })}</Text>
          )}
        </Box>
        <ChangesBar add={changes.add} remove={changes.remove} onApply={apply}
                    onDiscard={() => {
                      setWanted(Object.fromEntries((catalog?.features ?? []).map((f) => [f.id, isOn(f)])));
                      setPartsWanted({});
                    }} />
      </Flex>
      <ApplyOverlay state={applying} features={byId} onClose={() => setApplying(null)} advanced={advanced}
                    onRestart={() => void hub.restart()} />
    </Flex>
  );
}

/** A translated sentence with the product name in shimmering starlight. */
function WithName({ k }: { k: Key }) {
  const mark = "\u0000";
  const parts = t(k, { name: mark }).split(mark);
  return (
    <>
      {parts.map((p, i) => (
        <Fragment key={i}>
          {p}
          {i < parts.length - 1 && <ShimmerText>VictoriOS</ShimmerText>}
        </Fragment>
      ))}
    </>
  );
}

function Header({ welcome, title, subtitle, action, query, onQuery }: {
  welcome: boolean; title?: string; subtitle?: string; action: React.ReactNode; query: string; onQuery(q: string): void;
}) {
  return (
    <Box px="8" pt="7" pb="5">
      <Flex align="flex-start" gap="6" wrap="wrap">
        <Box flex="1" minW="260px">
          <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
            <Heading size={welcome ? "4xl" : "2xl"} fontWeight="bold" letterSpacing="-0.02em" lineHeight="1.1">
              <WithName k={welcome ? "welcomeTitle" : "mainTitle"} />
            </Heading>
          </motion.div>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.25, duration: 0.6 }}>
            <Text color="fg.muted" mt="2" maxW="680px">{t(welcome ? "welcomeBody" : "mainBody")}</Text>
          </motion.div>
        </Box>
        <Box position="relative" w="280px" pt="1">
          <Box position="absolute" left="3.5" top="50%" mt="0.5" transform="translateY(-50%)" color="fg.subtle" zIndex={1}>
            <FaMagnifyingGlass size={13} />
          </Box>
          <Input value={query} onChange={(e) => onQuery(e.target.value)} placeholder={t("search")}
                 ps="9" rounded="full" bg="glass" borderColor="glassBorder" backdropFilter="blur(20px)"
                 _focusVisible={{ borderColor: "accent", boxShadow: "0 0 0 3px rgba(245,198,107,0.2)" }} />
        </Box>
      </Flex>
      <AnimatePresence mode="wait">
        {title && (
          <motion.div key={title} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 16 }}
                      transition={{ duration: 0.25 }}>
            <Flex align="baseline" gap="3" mt="6" wrap="wrap">
              <Text fontSize="lg" fontWeight="semibold">{title}</Text>
              <Text fontSize="sm" color="fg.muted">{subtitle}</Text>
              {action}
            </Flex>
          </motion.div>
        )}
      </AnimatePresence>
    </Box>
  );
}

function ShimmerText({ children }: { children: string }) {
  return (
    <motion.span
      style={{
        backgroundImage: "linear-gradient(90deg, #f5c66b, #fff3c4, #c7d2fe, #8b5cf6, #f5c66b)",
        backgroundSize: "300% 100%",
        WebkitBackgroundClip: "text",
        backgroundClip: "text",
        color: "transparent",
      }}
      animate={{ backgroundPosition: ["0% 50%", "100% 50%", "0% 50%"] }}
      transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
    >
      {children}
    </motion.span>
  );
}

function Loading() {
  return (
    <Flex direction="column" align="center" justify="center" gap="4" mt="24" color="fg.muted">
      <Spinner size="lg" color="accent" />
      <Text>{t("loading")}</Text>
    </Flex>
  );
}

function ErrorState({ error, onRetry }: { error: string; onRetry(): void }) {
  return (
    <Flex direction="column" align="center" gap="4" mt="20" textAlign="center">
      <Box color="orange.400"><FaTriangleExclamation size={36} /></Box>
      <Heading size="md">{t("listFailed")}</Heading>
      <Text color="fg.muted" maxW="520px" fontSize="sm">{error}</Text>
      <Button rounded="full" variant="outline" onClick={onRetry}>{t("tryAgain")}</Button>
    </Flex>
  );
}
