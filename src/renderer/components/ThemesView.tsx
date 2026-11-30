import { Badge, Box, Button, Flex, Heading, SimpleGrid, Spinner, Text } from "@chakra-ui/react";
import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useState } from "react";
import { FaCheck, FaMoon, FaStar, FaSun } from "react-icons/fa6";
import type { ThemeInfo, ThemeMode } from "../../shared/types";
import { hub } from "../hub";
import { t } from "../i18n";

// The Themes section: VictoriOS's Victorious themes first, then the community originals
// they are based on. Applying one changes the look for the person using the hub.
export function ThemesView() {
  const [themes, setThemes] = useState<ThemeInfo[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<ThemeMode | null>(null);

  const load = useCallback(async () => {
    const [ts, m] = await Promise.all([hub.listThemes(), hub.themeMode()]);
    setThemes(ts);
    setMode(m);
  }, []);
  useEffect(() => { void load(); }, [load]);

  const switchMode = async (m: "light" | "dark") => {
    setBusy(m);
    setError(null);
    try {
      setMode(await hub.setThemeMode(m));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(null);
    }
  };

  const apply = async (id: string) => {
    setBusy(id);
    setError(null);
    try {
      await hub.applyTheme(id);
      setThemes((ts) => ts?.map((x) => ({ ...x, current: x.id === id })) ?? ts);
      setMode(await hub.themeMode());
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(null);
    }
  };

  if (!themes) return <Flex justify="center" mt="20"><Spinner color="accent" /></Flex>;
  const ours = themes.filter((x) => x.victorios);
  const originals = themes.filter((x) => !x.victorios);
  return (
    <Box>
      {error && <Text color="orange.300" mb="4" fontSize="sm">{error}</Text>}
      {mode && <ModeSwitch mode={mode} busy={busy} onSwitch={switchMode} />}
      <Section items={ours} busy={busy} onApply={apply} />
      {originals.length > 0 && (
        <>
          <Heading size="sm" mt="10" mb="1">{t("themesOriginals")}</Heading>
          <Text fontSize="sm" color="fg.muted" mb="4">{t("themesOriginalsNote")}</Text>
          <Section items={originals} busy={busy} onApply={apply} small />
        </>
      )}
    </Box>
  );
}

// Light or dark, like Windows' "Choose your default app mode"
function ModeSwitch({ mode, busy, onSwitch }: {
  mode: ThemeMode; busy: string | null; onSwitch(m: "light" | "dark"): void;
}) {
  const option = (m: "light" | "dark", icon: React.ReactNode, label: string) => {
    const on = mode.mode === m;
    return (
      <Button size="sm" rounded="full" variant={on ? "solid" : "ghost"} aria-pressed={on}
              disabled={busy !== null || (!on && !mode.canSwitch)} onClick={() => !on && onSwitch(m)}
              style={on ? { background: "linear-gradient(90deg, #6366f1, #8b5cf6)", color: "white" } : undefined}>
        {busy === m ? <Spinner size="xs" /> : icon} {label}
      </Button>
    );
  };
  return (
    <Flex mb="6" p="4" gap="4" align="center" wrap="wrap" rounded="2xl" bg="glass" backdropFilter="blur(20px)"
          borderWidth="1px" borderColor="glassBorder">
      <Box flex="1" minW="200px">
        <Text fontWeight="semibold">{t("themeModeTitle")}</Text>
        <Text fontSize="sm" color="fg.muted">
          {mode.canSwitch ? t("themeModeNote") : t("themeModeNone").replace("{theme}", mode.theme || "?")}
        </Text>
      </Box>
      <Flex gap="1" p="1" rounded="full" bg="blackAlpha.300">
        {option("light", <FaSun />, t("themeLight"))}
        {option("dark", <FaMoon />, t("themeDark"))}
      </Flex>
    </Flex>
  );
}

function Section({ items, busy, onApply, small = false }: {
  items: ThemeInfo[]; busy: string | null; onApply(id: string): void; small?: boolean;
}) {
  return (
    <SimpleGrid minChildWidth={small ? "240px" : "320px"} gap="5">
      <AnimatePresence>
        {items.map((th, i) => (
          <motion.div key={th.id} initial={{ opacity: 0, y: 24, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ delay: i * 0.06, type: "spring", stiffness: 260, damping: 24 }} whileHover={{ y: -4 }}>
            <Box rounded="2xl" overflow="hidden" bg="glass" backdropFilter="blur(20px)" borderWidth="1px"
                 borderColor={th.current ? "accent" : "glassBorder"}
                 boxShadow={th.current ? "0 0 24px 2px rgba(245,198,107,0.35)" : "sm"}>
              <Box position="relative" style={{ aspectRatio: "16 / 9" }} bg="#0a0c24" overflow="hidden">
                {th.preview ? (
                  <motion.img src={th.preview} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }}
                              whileHover={{ scale: 1.06 }} transition={{ duration: 0.6 }} />
                ) : (
                  <Flex h="full" align="center" justify="center" color="fg.subtle"><FaStar size={28} /></Flex>
                )}
                {th.current && (
                  <Badge position="absolute" top="3" right="3" colorPalette="yellow" variant="solid" rounded="full">
                    <FaCheck /> {t("themeCurrent")}
                  </Badge>
                )}
              </Box>
              <Flex p="4" gap="3" align="center">
                <Box flex="1" minW="0">
                  <Text fontWeight="semibold">{th.name}</Text>
                  <Text fontSize="sm" color="fg.muted" lineClamp={2}>{th.description}</Text>
                </Box>
                <Button size="sm" rounded="full" disabled={th.current || busy !== null} onClick={() => onApply(th.id)}
                        style={th.current ? undefined : { background: "linear-gradient(90deg, #6366f1, #8b5cf6)", color: "white" }}>
                  {busy === th.id ? <Spinner size="xs" /> : th.current ? t("themeCurrent") : t("themeApply")}
                </Button>
              </Flex>
            </Box>
          </motion.div>
        ))}
      </AnimatePresence>
    </SimpleGrid>
  );
}
