import { Box, Button, Flex, Heading, Input, SimpleGrid, Spinner, Text } from "@chakra-ui/react";
import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useMemo, useState } from "react";
import { FaMagnifyingGlass, FaTriangleExclamation } from "react-icons/fa6";
import type { Catalog, Feature } from "../shared/types";
import { ApplyOverlay, type ApplyState } from "./components/ApplyOverlay";
import { ChangesBar } from "./components/ChangesBar";
import { FeatureCard } from "./components/FeatureCard";
import { Sidebar } from "./components/Sidebar";
import { Starfield } from "./components/Starfield";
import { hub } from "./hub";

/** What the system has: on, or queued to be turned on. */
const isOn = (f: Feature) => (f.pending ? f.pending === "on" : f.status === "on");

export default function App() {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [group, setGroup] = useState(hub.welcome ? "recommended" : "all");
  const [query, setQuery] = useState("");
  const [wanted, setWanted] = useState<Record<string, boolean>>({});
  const [applying, setApplying] = useState<ApplyState | null>(null);

  const load = useCallback(async () => {
    try {
      const c = await hub.list();
      setCatalog(c);
      setWanted(Object.fromEntries(c.features.map((f) => [f.id, isOn(f)])));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, []);
  useEffect(() => { void load(); }, [load]);

  // the screenshot test: report "ready" once the entrance animations have settled
  useEffect(() => {
    if (hub.screenshot && catalog) {
      const t = setTimeout(() => hub.ready(), 2600);
      return () => clearTimeout(t);
    }
  }, [catalog]);

  const byId = useMemo(() => Object.fromEntries((catalog?.features ?? []).map((f) => [f.id, f])), [catalog]);
  const changes = useMemo(() => {
    const add: string[] = [], remove: string[] = [];
    for (const f of catalog?.features ?? []) {
      if (wanted[f.id] && !isOn(f)) add.push(f.id);
      // a partly installed feature shows as off; switching it on completes it
      if (!wanted[f.id] && isOn(f)) remove.push(f.id);
    }
    return { add, remove };
  }, [catalog, wanted]);

  const groups = useMemo(() => {
    if (!catalog) return [];
    const count = (id: string) => catalog.features.filter((f) => id === "all" || f.group === id);
    return [{ id: "all", name: "All features", description: "Everything you can add to VictoriOS." }, ...catalog.groups]
      .map((g) => ({ ...g, count: count(g.id).length, on: count(g.id).filter(isOn).length }))
      .filter((g) => g.count > 0);
  }, [catalog]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (catalog?.features ?? []).filter((f) =>
      q ? `${f.name} ${f.description} ${f.group_name}`.toLowerCase().includes(q) : group === "all" || f.group === group);
  }, [catalog, group, query]);
  const currentGroup = groups.find((g) => g.id === group);

  const apply = async () => {
    const list = [...changes.add, ...changes.remove.map((id) => `-${id}`)];
    const state: ApplyState = { changes: list, progress: {}, result: null };
    setApplying(state);
    const off = hub.onProgress((p) =>
      setApplying((s) => (s ? { ...s, progress: { ...s.progress, [p.id]: p } } : s)));
    const result = await hub.apply(list);
    off();
    if (result.cancelled) {
      setApplying(null);
      return;
    }
    setApplying((s) => (s ? { ...s, result } : s));
    await load();
  };

  return (
    <Flex h="100vh" position="relative" overflow="hidden">
      <Starfield />
      {catalog && <Sidebar groups={groups} current={query ? "" : group} onSelect={(id) => { setQuery(""); setGroup(id); }} />}
      <Flex direction="column" flex="1" minW="0" position="relative" zIndex={1}>
        <Header welcome={hub.welcome} title={query ? `Results for “${query}”` : currentGroup?.name}
                subtitle={query ? `${visible.length} found` : currentGroup?.description}
                query={query} onQuery={setQuery} />
        <Box flex="1" overflowY="auto" px="8" pb="32" pt="2">
          {error ? <ErrorState error={error} onRetry={load} /> : !catalog ? <Loading /> : (
            <SimpleGrid minChildWidth="300px" gap="5">
              <AnimatePresence mode="popLayout">
                {visible.map((f, i) => (
                  <FeatureCard key={f.id} feature={f} index={i} current={isOn(f)} wanted={!!wanted[f.id]}
                               onToggle={(on) => setWanted((w) => ({ ...w, [f.id]: on }))} />
                ))}
              </AnimatePresence>
            </SimpleGrid>
          )}
          {catalog && visible.length === 0 && (
            <Text color="fg.muted" textAlign="center" mt="16">Nothing in this part of the sky matches “{query}”.</Text>
          )}
        </Box>
        <ChangesBar add={changes.add} remove={changes.remove} onApply={apply}
                    onDiscard={() => setWanted(Object.fromEntries((catalog?.features ?? []).map((f) => [f.id, isOn(f)])))} />
      </Flex>
      <ApplyOverlay state={applying} features={byId} onClose={() => setApplying(null)}
                    onRestart={() => void hub.restart()} />
    </Flex>
  );
}

function Header({ welcome, title, subtitle, query, onQuery }: {
  welcome: boolean; title?: string; subtitle?: string; query: string; onQuery(q: string): void;
}) {
  return (
    <Box px="8" pt="7" pb="5">
      <Flex align="flex-start" gap="6" wrap="wrap">
        <Box flex="1" minW="260px">
          <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
            <Heading size={welcome ? "4xl" : "2xl"} fontWeight="bold" letterSpacing="-0.02em" lineHeight="1.1">
              {welcome ? (
                <>Welcome to <ShimmerText>VictoriOS</ShimmerText></>
              ) : (
                <>Turn <ShimmerText>VictoriOS</ShimmerText> features on or off</>
              )}
            </Heading>
          </motion.div>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.25, duration: 0.6 }}>
            <Text color="fg.muted" mt="2" maxW="680px">
              {welcome
                ? "Your system is ready. Pick what to add: games, drivers, Windows programs, Android apps and more. You can come back any time from the Start menu."
                : "Pick what this computer should have. Changes are made together when you apply them."}
            </Text>
          </motion.div>
        </Box>
        <Box position="relative" w="280px" pt="1">
          <Box position="absolute" left="3.5" top="50%" mt="0.5" transform="translateY(-50%)" color="fg.subtle" zIndex={1}>
            <FaMagnifyingGlass size={13} />
          </Box>
          <Input value={query} onChange={(e) => onQuery(e.target.value)} placeholder="Search the stars…"
                 ps="9" rounded="full" bg="glass" borderColor="glassBorder" backdropFilter="blur(20px)"
                 _focusVisible={{ borderColor: "accent", boxShadow: "0 0 0 3px rgba(245,198,107,0.2)" }} />
        </Box>
      </Flex>
      <AnimatePresence mode="wait">
        {title && (
          <motion.div key={title} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 16 }}
                      transition={{ duration: 0.25 }}>
            <Flex align="baseline" gap="3" mt="6">
              <Text fontSize="lg" fontWeight="semibold">{title}</Text>
              <Text fontSize="sm" color="fg.muted">{subtitle}</Text>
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
      <Text>Charting the stars…</Text>
    </Flex>
  );
}

function ErrorState({ error, onRetry }: { error: string; onRetry(): void }) {
  return (
    <Flex direction="column" align="center" gap="4" mt="20" textAlign="center">
      <Box color="orange.400"><FaTriangleExclamation size={36} /></Box>
      <Heading size="md">The feature list couldn't be read</Heading>
      <Text color="fg.muted" maxW="520px" fontSize="sm">{error}</Text>
      <Button rounded="full" variant="outline" onClick={onRetry}>Try again</Button>
    </Flex>
  );
}
